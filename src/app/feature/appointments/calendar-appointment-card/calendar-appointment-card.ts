import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Appointment, AppointmentStatus } from '../../../core/models/appointment.model';
import { APPOINTMENT_STATUS_LABELS } from '../../../core/constants/appointment-status.const';

export const APPOINTMENT_CARD_SURFACE: Record<AppointmentStatus, string> = {
  scheduled: 'border-border bg-surface text-fg hover:border-brand/50',
  confirmed: 'border-brand/25 bg-brand-soft text-fg hover:border-brand/60',
  checked_in: 'border-warning-line bg-warning-soft text-fg hover:border-warning/60',
  in_progress: 'border-brand bg-brand text-white shadow-[0_2px_8px_rgb(14_107_117/0.35)]',
  completed: 'border-border bg-surface-alt text-muted hover:border-subtle',
  cancelled: 'border-dashed border-danger-line bg-surface text-muted hover:border-danger/60',
  no_show: 'border-dashed border-danger-line bg-surface text-muted hover:border-danger/60',
};

export const APPOINTMENT_STATUS_ICON: Record<AppointmentStatus, string> = {
  scheduled: 'clock',
  confirmed: 'circle-check',
  checked_in: 'door-enter',
  in_progress: 'player-play',
  completed: 'checks',
  cancelled: 'x',
  no_show: 'user-off',
};

const time = (iso: string) => new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

@Component({
  selector: 'app-calendar-appointment-card',
  imports: [],
  templateUrl: './calendar-appointment-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: '@container flex h-full w-full min-w-0 flex-col justify-center' },
})
export class CalendarAppointmentCard {
  appointment = input.required<Appointment>();
  compact = input(false);

  readonly status = computed<AppointmentStatus>(() => this.appointment().status ?? 'scheduled');
  readonly icon = computed(() => APPOINTMENT_STATUS_ICON[this.status()]);
  readonly statusLabel = computed(() => APPOINTMENT_STATUS_LABELS[this.status()]);
  readonly inactive = computed(() => this.status() === 'cancelled' || this.status() === 'no_show');
  readonly start = computed(() => time(this.appointment().starts_at));
  readonly end = computed(() => time(this.appointment().ends_at));
  readonly title = computed(() => this.appointment().patient_name || this.appointment().reason || 'Cita');
}
