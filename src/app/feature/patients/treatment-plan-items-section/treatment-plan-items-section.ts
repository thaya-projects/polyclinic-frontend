import { ChangeDetectionStrategy, Component, effect, inject, input, signal, viewChild } from '@angular/core';
import { TreatmentPlanItemForm } from '../treatment-plan-item-form/treatment-plan-item-form';
import {
  TreatmentPlanItemCompleteEvent,
  TreatmentPlanItemsStatusList,
  TreatmentPlanItemStatusChangeEvent,
} from '../treatment-plan-items-status-list/treatment-plan-items-status-list';
import { BillTreatmentPlanItemModal } from '../bill-treatment-plan-item-modal/bill-treatment-plan-item-modal';
import { TreatmentPlansService } from '../../../core/services/treatment-plans.service';
import { TreatmentPlanItemsService } from '../../../core/services/treatment-plan-items.service';
import { TreatmentPlanOptionsService } from '../../../core/services/treatment-plan-options.service';
import { InvoicesService } from '../../../core/services/invoices.service';
import { TreatmentPlan, TreatmentPlanProgress } from '../../../core/models/treatment-plan.model';
import { TreatmentPlanItem, TreatmentPlanItemDto } from '../../../core/models/treatment-plan-item.model';
import {
  treatmentPlanItemSaveErrorMessage,
  treatmentPlanItemStatusErrorMessage,
} from '../../../shared/utils/treatment-plan-items-error.util';

// Items de un plan abierto en el detalle (alta, cambio de estado, Completar,
// Facturar con dedupe, barra de avance) — extraído de TreatmentPlansSection,
// que queda con la lista de planes y la edición del plan en sí.
@Component({
  selector: 'app-treatment-plan-items-section',
  imports: [TreatmentPlanItemForm, TreatmentPlanItemsStatusList, BillTreatmentPlanItemModal],
  templateUrl: './treatment-plan-items-section.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreatmentPlanItemsSection {
  private plansSvc = inject(TreatmentPlansService);
  private itemsSvc = inject(TreatmentPlanItemsService);
  private optionsSvc = inject(TreatmentPlanOptionsService);
  private invoicesSvc = inject(InvoicesService);
  private readonly addItemForm = viewChild(TreatmentPlanItemForm);
  private readonly itemsStatusList = viewChild(TreatmentPlanItemsStatusList);

  plan = input.required<TreatmentPlan>();
  patientId = input.required<string>();

  readonly appointmentOptions = this.optionsSvc.appointments();
  readonly items = this.itemsSvc.getAll();
  readonly itemsLoading = this.itemsSvc.loading;
  readonly itemsError = this.itemsSvc.error;

  addingItem = signal(false);
  itemActionError = signal<string | null>(null);
  itemStatusSavingId = signal<string | null>(null);
  billingItem = signal<TreatmentPlanItem | null>(null);
  billedItemIds = signal<ReadonlySet<string>>(new Set());
  planProgress = signal<TreatmentPlanProgress | null>(null);

  constructor() {
    effect(() => {
      const planId = this.plan().id;
      this.itemsSvc.loadForPlan(planId);
      this.refreshProgress(planId);
    });
    effect(() => {
      this.loadBilledItemIds(this.patientId());
    });
  }

  // GET /tenants/treatment-plans/:id/progress — se repite tras cada acción
  // que cambia el estado de un item (status/complete).
  private refreshProgress(planId: string): void {
    this.plansSvc.getProgress(planId).subscribe(progress => this.planProgress.set(progress));
  }

  // Sin flag server-side de "ya facturado" — se recalcula también al
  // cerrar el modal de "Facturar" (se haya guardado o no, es barato).
  private loadBilledItemIds(patientId: string): void {
    this.invoicesSvc.getBilledTreatmentPlanItemIds(patientId).subscribe(ids => this.billedItemIds.set(ids));
  }

  openAddItem(): void {
    this.itemActionError.set(null);
    this.addingItem.set(true);
  }

  // POST /tenants/treatment-plans/:id/items — create() ya refresca el
  // total del plan tras guardar.
  onItemAdded(dto: TreatmentPlanItemDto): void {
    this.itemActionError.set(null);
    this.itemsSvc.create(this.plan().id, dto).subscribe({
      next: () => this.addingItem.set(false),
      // El form conserva los valores ([resetOnAdd]="false"): el campo rechazado queda marcado.
      error: err =>
        this.itemActionError.set(this.addItemForm()?.applyServerError(err) ? null : treatmentPlanItemSaveErrorMessage(err)),
    });
  }

  // DELETE /tenants/treatment-plans/:id/items/:itemId — remove() ya
  // refresca el total del plan tras guardar.
  onItemRemoved(itemId: string): void {
    this.itemActionError.set(null);
    this.itemsSvc.remove(this.plan().id, itemId).subscribe({
      error: err => this.itemActionError.set(treatmentPlanItemSaveErrorMessage(err)),
    });
  }

  // POST .../items/:itemId/status — changeStatus ya vuelve a pedir el
  // detalle del plan tras el POST (total_estimated recalculado) y deja
  // done_at/done_by reales en el item.
  onItemStatusChanged(event: TreatmentPlanItemStatusChangeEvent): void {
    const planId = this.plan().id;
    this.itemStatusSavingId.set(event.itemId);
    this.itemActionError.set(null);
    this.itemsSvc.changeStatus(planId, event.itemId, event.dto).subscribe({
      next: () => {
        this.itemStatusSavingId.set(null);
        this.refreshProgress(planId);
      },
      error: err => {
        this.itemStatusSavingId.set(null);
        this.itemActionError.set(
          this.itemsStatusList()?.applyServerError(event.itemId, err) ? null : treatmentPlanItemStatusErrorMessage(err),
        );
      },
    });
  }

  // POST .../items/:itemId/complete — acción dedicada ("Completar"),
  // distinta del cambio de estado genérico de arriba.
  onItemCompleted(event: TreatmentPlanItemCompleteEvent): void {
    const planId = this.plan().id;
    this.itemStatusSavingId.set(event.itemId);
    this.itemActionError.set(null);
    this.itemsSvc.complete(planId, event.itemId, event.dto).subscribe({
      next: () => {
        this.itemStatusSavingId.set(null);
        this.refreshProgress(planId);
      },
      error: err => {
        this.itemStatusSavingId.set(null);
        this.itemActionError.set(treatmentPlanItemStatusErrorMessage(err));
      },
    });
  }

  openBill(item: TreatmentPlanItem): void {
    if (this.billedItemIds().has(item.id)) return;
    this.billingItem.set(item);
  }

  closeBill(): void {
    this.billingItem.set(null);
    this.loadBilledItemIds(this.patientId());
  }
}
