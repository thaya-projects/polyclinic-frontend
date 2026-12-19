import { ChangeDetectionStrategy, Component, input, output, signal, viewChildren } from '@angular/core';
import { TreatmentPlanItemStatusForm } from '../treatment-plan-item-status-form/treatment-plan-item-status-form';
import {
  CompleteTreatmentPlanItemDto,
  TreatmentPlanItem,
  TreatmentPlanItemStatusChangeDto,
} from '../../../core/models/treatment-plan-item.model';
import { TreatmentPlanAppointmentOption } from '../../../core/services/treatment-plan-options.service';

export interface TreatmentPlanItemStatusChangeEvent {
  itemId: string;
  dto: TreatmentPlanItemStatusChangeDto;
}

export interface TreatmentPlanItemCompleteEvent {
  itemId: string;
  dto: CompleteTreatmentPlanItemDto;
}

// Items que todavía admiten la acción dedicada "Completar" (distinta del
// cambio de estado genérico).
const COMPLETABLE_STATUSES = ['pending', 'scheduled', 'in_progress'] as const;

// Desacoplado de la fuente de datos (criterio de aceptación T3): recibe
// los items y las citas ya resueltas, no sabe de dónde salen.
@Component({
  selector: 'app-treatment-plan-items-status-list',
  imports: [TreatmentPlanItemStatusForm],
  templateUrl: './treatment-plan-items-status-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreatmentPlanItemsStatusList {
  items = input.required<TreatmentPlanItem[]>();
  appointments = input.required<TreatmentPlanAppointmentOption[]>();
  savingItemId = input<string | null>(null);
  // IDs de item ya facturados (ninguna factura server-side lo marca —
  // calculado cruzando las facturas no anuladas del paciente).
  billedItemIds = input<ReadonlySet<string>>(new Set());

  changed = output<TreatmentPlanItemStatusChangeEvent>();
  remove = output<string>();
  bill = output<TreatmentPlanItem>();
  complete = output<TreatmentPlanItemCompleteEvent>();

  private readonly statusForms = viewChildren(TreatmentPlanItemStatusForm);

  // Item cuyo mini-form de "Completar" está abierto (null = ninguno).
  completingId = signal<string | null>(null);
  completingAppointmentId = signal('');

  // Error 400/422 del cambio de estado de un item: lo marca en el form de ESE item. false = no es de
  // un campo del form (el caller muestra el mensaje general).
  applyServerError(itemId: string, err: unknown): boolean {
    return this.statusForms().find(f => f.item().id === itemId)?.applyServerError(err) ?? false;
  }

  subtotal(item: TreatmentPlanItem): number {
    return item.quantity * item.unit_price;
  }

  canComplete(item: TreatmentPlanItem): boolean {
    return (COMPLETABLE_STATUSES as readonly string[]).includes(item.status);
  }

  toggleComplete(itemId: string): void {
    this.completingAppointmentId.set('');
    this.completingId.set(this.completingId() === itemId ? null : itemId);
  }

  confirmComplete(itemId: string): void {
    this.complete.emit({ itemId, dto: { appointment_id: this.completingAppointmentId() || null } });
    this.completingId.set(null);
  }
}
