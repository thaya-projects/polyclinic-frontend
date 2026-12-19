import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { InvoiceForm, InvoiceSubmitPayload } from '../invoice-form/invoice-form';
import { InvoiceItemForm } from '../invoice-item-form/invoice-item-form';
import { InvoiceItemsPreview, InvoiceItemDraft } from '../invoice-items-preview/invoice-items-preview';
import { PaymentForm } from '../payment-form/payment-form';
import { PaymentsList } from '../payments-list/payments-list';
import { InvoiceSettlement } from '../invoice-settlement/invoice-settlement';
import { InvoiceStatusBadge } from '../invoice-status-badge/invoice-status-badge';
import { Modal } from '../../../shared/components/modal/modal';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { InvoicesService } from '../../../core/services/invoices.service';
import { InvoiceItemsService } from '../../../core/services/invoice-items.service';
import { InvoiceOptionsService } from '../../../core/services/invoice-options.service';
import { PaymentsService } from '../../../core/services/payments.service';
import { PatientsService } from '../../../core/services/patients.service';
import { Invoice, InvoiceStatus } from '../../../core/models/invoice.model';
import { InvoiceItemDto } from '../../../core/models/invoice-item.model';
import { PaymentDto } from '../../../core/models/payment.model';
import { canVoid } from '../../../core/constants/invoice-status.const';
import { invoiceDetailErrorMessage, invoiceIssueErrorMessage, invoiceSaveErrorMessage, invoiceVoidErrorMessage } from '../../../shared/utils/invoices-error.util';
import { invoiceItemSaveErrorMessage } from '../../../shared/utils/invoice-items-error.util';
import { paymentSaveErrorMessage } from '../../../shared/utils/payments-error.util';

const PAYABLE_STATUSES: InvoiceStatus[] = ['issued', 'partial'];

// Detalle/edición de una factura — extraído de InvoicesSection (mismo
// criterio que BillTreatmentPlanItemModal: modal con su propia lógica,
// el padre solo abre/cierra por id).
@Component({
  selector: 'app-invoice-detail-modal',
  imports: [
    InvoiceForm, InvoiceItemForm, InvoiceItemsPreview, PaymentForm, PaymentsList, InvoiceSettlement, InvoiceStatusBadge, Modal, ConfirmDialog,
  ],
  templateUrl: './invoice-detail-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceDetailModal {
  private invoicesSvc = inject(InvoicesService);
  private itemsSvc = inject(InvoiceItemsService);
  private optionsSvc = inject(InvoiceOptionsService);
  private paymentsSvc = inject(PaymentsService);
  private patientsSvc = inject(PatientsService);

  // null = cerrado.
  invoiceId = input<string | null>(null);
  closed = output<void>();

  private allInvoices = this.invoicesSvc.getAll();
  private allItems = this.itemsSvc.getAll();
  private allPayments = this.paymentsSvc.getAll();
  private patients = this.patientsSvc.getAll();
  private branches = this.optionsSvc.branches();

  private readonly editForm = viewChild<InvoiceForm>('editForm');
  private readonly itemForm = viewChild<InvoiceItemForm>('itemForm');
  private readonly paymentForm = viewChild<PaymentForm>('paymentForm');

  editing = signal(false);
  detailLoading = signal(false);
  detailError = signal<string | null>(null);
  saving = signal(false);
  actionError = signal<string | null>(null);

  readonly itemsLoading = this.itemsSvc.loading;
  readonly itemsError = this.itemsSvc.error;
  itemActionError = signal<string | null>(null);

  readonly paymentsLoading = this.paymentsSvc.loading;
  readonly paymentsError = this.paymentsSvc.error;
  paymentActionError = signal<string | null>(null);

  confirmingIssue = signal(false);
  confirmingVoid = signal(false);

  readonly canVoid = canVoid;
  readonly canRegisterPayment = (status: InvoiceStatus) => PAYABLE_STATUSES.includes(status);

  readonly invoice = computed<Invoice | null>(() => {
    const id = this.invoiceId();
    return id ? (this.allInvoices().find(i => i.id === id) ?? null) : null;
  });

  readonly items = computed<InvoiceItemDraft[]>(() =>
    this.allItems().map(item => ({
      tempId: item.id,
      dto: {
        service_id: item.service_id,
        treatment_plan_item_id: item.treatment_plan_item_id,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
      },
    })),
  );

  readonly payments = computed(() => this.allPayments());

  readonly paid = computed(() => this.payments().reduce((sum, p) => sum + p.amount, 0));

  readonly balance = computed(() => Math.max(0, (this.invoice()?.total ?? 0) - this.paid()));

  constructor() {
    effect(() => {
      const id = this.invoiceId();
      if (!id) return;
      this.editing.set(false);
      this.actionError.set(null);
      this.itemActionError.set(null);
      this.paymentActionError.set(null);
      this.detailError.set(null);
      this.detailLoading.set(true);

      this.invoicesSvc.loadDetail(id).subscribe({
        next: () => this.detailLoading.set(false),
        error: err => {
          this.detailLoading.set(false);
          this.detailError.set(invoiceDetailErrorMessage(err));
        },
      });
      this.itemsSvc.loadForInvoice(id);
      this.paymentsSvc.loadForInvoice(id);
    });
  }

  close(): void {
    this.editing.set(false);
    this.actionError.set(null);
    this.confirmingIssue.set(false);
    this.confirmingVoid.set(false);
    this.closed.emit();
  }

  requestIssue(): void {
    if (this.items().length === 0) return;
    this.confirmingIssue.set(true);
  }

  cancelIssue(): void {
    this.confirmingIssue.set(false);
  }

  confirmIssue(): void {
    const invoice = this.invoice();
    if (!invoice) return;
    this.invoicesSvc.issue(invoice.id).subscribe({
      next: () => this.confirmingIssue.set(false),
      error: err => {
        this.confirmingIssue.set(false);
        this.actionError.set(invoiceIssueErrorMessage(err));
      },
    });
  }

  requestVoid(): void {
    this.confirmingVoid.set(true);
  }

  cancelVoid(): void {
    this.confirmingVoid.set(false);
  }

  confirmVoid(): void {
    const invoice = this.invoice();
    if (!invoice) return;
    this.invoicesSvc.void(invoice.id).subscribe({
      next: () => this.confirmingVoid.set(false),
      error: err => {
        this.confirmingVoid.set(false);
        this.actionError.set(invoiceVoidErrorMessage(err));
      },
    });
  }

  openEdit(): void {
    this.actionError.set(null);
    this.editing.set(true);
  }

  cancelEdit(): void {
    this.actionError.set(null);
    this.editing.set(false);
  }

  onSaveEdit(payload: InvoiceSubmitPayload): void {
    const invoice = this.invoice();
    if (!invoice) return;
    this.saving.set(true);
    this.actionError.set(null);
    this.invoicesSvc.update(invoice.id, payload.invoice).subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(false);
      },
      error: err => {
        this.saving.set(false);
        this.actionError.set(this.editForm()?.applyServerError(err) ? null : invoiceSaveErrorMessage(err));
      },
    });
  }

  onItemAdded(dto: InvoiceItemDto): void {
    const invoice = this.invoice();
    if (!invoice) return;
    this.itemActionError.set(null);
    this.itemsSvc.create(invoice.id, dto).subscribe({
      error: err =>
        this.itemActionError.set(this.itemForm()?.applyServerError(err, dto) ? null : invoiceItemSaveErrorMessage(err)),
    });
  }

  onItemRemoved(itemId: string): void {
    const invoice = this.invoice();
    if (!invoice) return;
    this.itemActionError.set(null);
    this.itemsSvc.remove(invoice.id, itemId).subscribe({
      error: err => this.itemActionError.set(invoiceItemSaveErrorMessage(err)),
    });
  }

  onPaymentAdded(dto: PaymentDto): void {
    const invoice = this.invoice();
    if (!invoice) return;
    this.paymentActionError.set(null);
    this.paymentsSvc.create(invoice.id, dto).subscribe({
      error: err =>
        this.paymentActionError.set(this.paymentForm()?.applyServerError(err, dto) ? null : paymentSaveErrorMessage(err)),
    });
  }

  patientName(patientId: string): string {
    const patient = this.patients().find(p => p.id === patientId);
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Paciente desconocido';
  }

  branchName(branchId: string | null): string {
    if (!branchId) return '—';
    return this.branches().find(b => b.id === branchId)?.name ?? '—';
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatAmount(amount: number, currency: string): string {
    return `${amount.toFixed(2)} ${currency}`;
  }
}
