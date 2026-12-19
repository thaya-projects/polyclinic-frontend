import { ChangeDetectionStrategy, Component, inject, input, signal, viewChild } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { Modal } from '../../../shared/components/modal/modal';
import { TreatmentPlanForm, TreatmentPlanSubmitPayload } from '../treatment-plan-form/treatment-plan-form';
import { TreatmentPlansService } from '../../../core/services/treatment-plans.service';
import { TreatmentPlanItemsService } from '../../../core/services/treatment-plan-items.service';
import { treatmentPlanSaveErrorMessage } from '../../../shared/utils/treatment-plans-error.util';
import { treatmentPlanItemSaveErrorMessage } from '../../../shared/utils/treatment-plan-items-error.util';

// Botón + modal de alta de plan — extraído de TreatmentPlansSection. Sin
// output: TreatmentPlansService.create() ya actualiza el listado compartido
// (tap en el service), el padre no necesita enterarse del éxito.
@Component({
  selector: 'app-create-treatment-plan-modal',
  imports: [Modal, TreatmentPlanForm],
  templateUrl: './create-treatment-plan-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateTreatmentPlanModal {
  private plansSvc = inject(TreatmentPlansService);
  private itemsSvc = inject(TreatmentPlanItemsService);
  private readonly createPlanForm = viewChild<TreatmentPlanForm>('createPlanForm');

  patientId = input.required<string>();

  creating = signal(false);
  saving = signal(false);
  actionError = signal<string | null>(null);

  openCreate(): void {
    this.actionError.set(null);
    this.creating.set(true);
  }

  closeCreate(): void {
    this.creating.set(false);
  }

  // POST /tenants/patients/:patientId/treatment-plans — el alta persiste y
  // aparece en el listado sin recargar la página. Cada item se crea con un
  // POST real (create() de TreatmentPlanItemsService ya refresca el total
  // del plan después de cada uno).
  onCreate(payload: TreatmentPlanSubmitPayload): void {
    this.saving.set(true);
    this.actionError.set(null);
    this.plansSvc.create(this.patientId(), payload.plan).subscribe({
      next: plan => {
        const itemRequests = payload.items.map(dto => this.itemsSvc.create(plan.id, dto));
        (itemRequests.length ? forkJoin(itemRequests) : of([])).subscribe({
          next: () => {
            this.saving.set(false);
            this.creating.set(false);
          },
          error: err => {
            // El plan ya quedó creado (y visible en el listado) aunque
            // algún item haya fallado — el error se muestra igual.
            this.saving.set(false);
            this.actionError.set(treatmentPlanItemSaveErrorMessage(err));
          },
        });
      },
      error: err => {
        this.saving.set(false);
        this.actionError.set(this.createPlanForm()?.applyServerError(err) ? null : treatmentPlanSaveErrorMessage(err));
      },
    });
  }
}
