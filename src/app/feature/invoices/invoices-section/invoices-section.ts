import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { InvoicesFilters } from '../invoices-filters/invoices-filters';
import { InvoicesTable, InvoiceRow } from '../invoices-table/invoices-table';
import { InvoiceDetailModal } from '../invoice-detail-modal/invoice-detail-modal';
import { InvoicesService } from '../../../core/services/invoices.service';
import { PatientsService } from '../../../core/services/patients.service';
import { Invoice, InvoicesQuery, InvoiceStatus } from '../../../core/models/invoice.model';

// Cuerpo real de la gestión de facturas — lista/filtros acá; el detalle/
// edición/items/pagos de una factura abierta vive en InvoiceDetailModal.
// Reusado también desde la ficha del paciente (patientId fijo, sin su
// propio filtro de paciente). InvoicesPage y PatientInvoicesPage son
// wrappers finos que solo ponen título/breadcrumb y montan esto.
@Component({
  selector: 'app-invoices-section',
  imports: [InvoicesFilters, InvoicesTable, InvoiceDetailModal],
  templateUrl: './invoices-section.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoicesSection {
  private invoicesSvc = inject(InvoicesService);
  private patientsSvc = inject(PatientsService);

  // Fijo desde la ficha del paciente — si viene seteado, el filtro de
  // paciente de InvoicesFilters se oculta y este valor manda siempre.
  lockedPatientId = input<string | null>(null);

  private allInvoices = this.invoicesSvc.getAll();
  private patients = this.patientsSvc.getAll();

  search = signal('');
  filters = signal<Record<string, string>>({});
  dateFrom = signal('');
  dateTo = signal('');

  readonly listLoading = this.invoicesSvc.loading;
  readonly listError = this.invoicesSvc.error;

  selectedInvoiceId = signal<string | null>(null);

  // Join local con el mock de pacientes — solo para mostrar el nombre;
  // invoice.patient_id sigue siendo la fuente de verdad.
  private readonly rows = computed<InvoiceRow[]>(() =>
    this.allInvoices().map(invoice => {
      const patient = this.patients().find(p => p.id === invoice.patient_id);
      return { ...invoice, patient_name: patient ? `${patient.first_name} ${patient.last_name}` : 'Paciente desconocido' };
    }),
  );

  // patient_id/status/from/to ya los filtra el backend (GET /tenants/
  // invoices?...); el buscador de N° de factura sigue siendo client-side
  // porque ese endpoint no expone un filtro de texto libre.
  readonly filteredInvoices = computed(() => {
    const term = this.search().toLowerCase().trim();
    return this.rows().filter(row => !term || row.invoice_number?.toLowerCase().includes(term));
  });

  constructor() {
    this.patientsSvc.load({ page: 1, limit: 100 });

    effect(() => {
      this.invoicesSvc.load(this.currentQuery());
    });
  }

  private currentQuery(): InvoicesQuery {
    return {
      patient_id: this.lockedPatientId() ?? (this.filters()['patient_id'] || undefined),
      status: (this.filters()['status'] as InvoiceStatus) || undefined,
      from: this.dateFrom() || undefined,
      to: this.dateTo() || undefined,
    };
  }

  openDetail(invoice: Invoice): void {
    this.selectedInvoiceId.set(invoice.id);
  }

  closeDetail(): void {
    this.selectedInvoiceId.set(null);
  }
}
