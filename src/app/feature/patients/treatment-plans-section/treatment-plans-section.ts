import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { TreatmentPlansTable } from '../treatment-plans-table/treatment-plans-table';
import { TreatmentPlanStatusBadge } from '../treatment-plan-status-badge/treatment-plan-status-badge';
import { TreatmentPlanForm, TreatmentPlanSubmitPayload } from '../treatment-plan-form/treatment-plan-form';
import { TreatmentPlanStatusForm } from '../treatment-plan-status-form/treatment-plan-status-form';
import { TreatmentPlanItemsSection } from '../treatment-plan-items-section/treatment-plan-items-section';
import { Modal } from '../../../shared/components/modal/modal';
import { CreateTreatmentPlanModal } from '../create-treatment-plan-modal/create-treatment-plan-modal';
import { TreatmentPlansService } from '../../../core/services/treatment-plans.service';
import { TreatmentPlan, TreatmentPlanStatusChangeDto } from '../../../core/models/treatment-plan.model';
import { treatmentPlanDetailErrorMessage, treatmentPlanSaveErrorMessage } from '../../../shared/utils/treatment-plans-error.util';

@Component({
  selector: 'app-treatment-plans-section',
  imports: [
    TreatmentPlansTable,
    TreatmentPlanStatusBadge,
    TreatmentPlanForm,
    TreatmentPlanStatusForm,
    TreatmentPlanItemsSection,
    Modal,
    CreateTreatmentPlanModal,
  ],
  templateUrl: './treatment-plans-section.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreatmentPlansSection {
  private plansSvc = inject(TreatmentPlansService);
  private statusForm = viewChild(TreatmentPlanStatusForm);
  private readonly editPlanForm = viewChild<TreatmentPlanForm>('editPlanForm');

  patientId = input.required<string>();

  // GET /tenants/patients/:patientId/treatment-plans — ya viene scopeado
  // al paciente desde el backend, no hace falta filtrar en el cliente.
  readonly plans = this.plansSvc.getAll();
  readonly listLoading = this.plansSvc.loading;
  readonly listError = this.plansSvc.error;

  selectedPlanId = signal<string | null>(null);
  editing = signal(false);
  detailLoading = signal(false);
  detailError = signal<string | null>(null);

  saving = signal(false);
  actionError = signal<string | null>(null);

  planStatusSaving = signal(false);
  planStatusError = signal<string | null>(null);

  readonly selectedPlan = computed<TreatmentPlan | null>(() => {
    const id = this.selectedPlanId();
    return id ? (this.plans().find(p => p.id === id) ?? null) : null;
  });

  constructor() {
    effect(() => {
      this.plansSvc.loadForPatient(this.patientId());
    });
  }

  openDetail(plan: TreatmentPlan): void {
    this.selectedPlanId.set(plan.id);
    this.editing.set(false);
    this.detailError.set(null);
    this.detailLoading.set(true);

    // GET /tenants/treatment-plans/:id — refresca con lo último del
    // backend; mientras tanto ya se ve la copia cacheada del listado
    // (sin pantalla en blanco).
    this.plansSvc.loadDetail(plan.id).subscribe({
      next: () => this.detailLoading.set(false),
      error: err => {
        this.detailLoading.set(false);
        this.detailError.set(treatmentPlanDetailErrorMessage(err));
      },
    });
  }

  closeDetail(): void {
    this.selectedPlanId.set(null);
    this.editing.set(false);
    this.actionError.set(null);
  }

  openEdit(): void {
    this.actionError.set(null);
    this.editing.set(true);
  }

  cancelEdit(): void {
    this.actionError.set(null);
    this.editing.set(false);
  }

  // POST /tenants/treatment-plans/:id/status — changeStatus ya vuelve a
  // pedir el detalle tras el POST, así que total_estimated queda como lo
  // dejó el backend (nunca se calcula acá).
  onPlanStatusChanged(dto: TreatmentPlanStatusChangeDto): void {
    const plan = this.selectedPlan();
    if (!plan) return;
    this.planStatusSaving.set(true);
    this.planStatusError.set(null);
    this.plansSvc.changeStatus(plan.id, dto).subscribe({
      next: () => {
        this.planStatusSaving.set(false);
        this.statusForm()?.resetAfterSuccess();
      },
      error: err => {
        this.planStatusSaving.set(false);
        // Error de un campo: se marca en su input; el banner queda para lo que no es de un campo.
        this.planStatusError.set(this.statusForm()?.applyServerError(err) ? null : treatmentPlanSaveErrorMessage(err));
      },
    });
  }

  // PATCH /tenants/treatment-plans/:id — solo notes/currency (los items
  // se manejan en TreatmentPlanItemsSection).
  onSaveEdit(payload: TreatmentPlanSubmitPayload): void {
    const plan = this.selectedPlan();
    if (!plan) return;
    this.saving.set(true);
    this.actionError.set(null);
    this.plansSvc.update(plan.id, payload.plan).subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(false);
      },
      error: err => {
        this.saving.set(false);
        this.actionError.set(this.editPlanForm()?.applyServerError(err) ? null : treatmentPlanSaveErrorMessage(err));
      },
    });
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatAmount(amount: number, currency: string): string {
    return `${amount.toFixed(2)} ${currency}`;
  }
}
