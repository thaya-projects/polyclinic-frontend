import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, computed, inject, input, output, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Appointment, AppointmentType } from '../../../core/models/appointment.model';
import { ScheduleBlock } from '../../../core/models/schedule.model';
import { APPOINTMENT_STATUSES, APPOINTMENT_STATUS_LABELS, APPOINTMENT_STATUS_TONES } from '../../../core/constants/appointment-status.const';
import { CalendarAppointmentCard, APPOINTMENT_CARD_SURFACE, APPOINTMENT_STATUS_ICON } from '../calendar-appointment-card/calendar-appointment-card';
import { startOfWeek } from './week.util';
import { StatusChip } from '../../../shared/components/status-chip/status-chip';
import { computeDayLayout } from './calendar-layout.util';

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function timeOf(iso: string): number {
  return new Date(iso).getTime();
}

const APPOINTMENT_TYPE_LABELS: Record<AppointmentType, string> = {
  in_person: 'Presencial',
  online: 'Online',
  hybrid: 'Híbrida',
};

// position fixed: el overflow-x-auto del calendario recortaría un popover absoluto.
type HoverCard =
  | { kind: 'appointment'; appt: Appointment; top: number; left: number }
  | { kind: 'day'; day: Date; top: number; left: number };

const POPOVER_WIDTH = 288;
const POPOVER_GAP = 8;
const VIEWPORT_MARGIN = 12;
const POPOVER_MIN_HEIGHT = 240;

@Component({
  selector: 'app-calendar-view',
  imports: [StatusChip, CalendarAppointmentCard],
  templateUrl: './calendar-view.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:scroll)': 'closeHover()', '(window:resize)': 'closeHover()' },
})
export class CalendarView {
  appointments = input.required<Appointment[]>();
  viewMode = input.required<'day' | 'week'>();
  referenceDate = input.required<Date>();
  professionalId = input('');
  scheduleBlocks = input<ScheduleBlock[]>([]);

  select = output<Appointment>();
  createAt = output<Date>();

  readonly startHour = 7;
  readonly endHour = 20;
  readonly rowHeight = 64;
  readonly hours = Array.from({ length: this.endHour - this.startHour }, (_, i) => this.startHour + i);
  readonly popoverWidth = POPOVER_WIDTH;

  readonly hoverCard = signal<HoverCard | null>(null);
  private hoverTimer?: ReturnType<typeof setTimeout>;

  readonly days = computed(() => {
    const ref = this.referenceDate();
    if (this.viewMode() === 'day') return [ref];
    const start = startOfWeek(ref);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  });

  readonly dayLayouts = computed(() =>
    this.days().map(day => computeDayLayout(this.appointmentsFor(day), day, this.startHour, this.endHour, this.rowHeight)));

  readonly now = signal(new Date());
  readonly legend = APPOINTMENT_STATUSES.map(status => ({
    status, label: APPOINTMENT_STATUS_LABELS[status], icon: APPOINTMENT_STATUS_ICON[status], surface: APPOINTMENT_CARD_SURFACE[status],
  }));
  readonly nowTop = computed(() => {
    const now = this.now();
    const minutes = (now.getHours() - this.startHour) * 60 + now.getMinutes();
    if (minutes < 0 || minutes > (this.endHour - this.startHour) * 60) return null;
    return (minutes * this.rowHeight) / 60;
  });

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const timer = setInterval(() => this.now.set(new Date()), 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  readonly gridTemplate = computed(() => `4rem repeat(${this.days().length}, minmax(0, 1fr))`);

  appointmentsFor(day: Date): Appointment[] {
    return this.appointments()
      .filter(a => isSameDay(new Date(a.starts_at), day))
      .sort((a, b) => timeOf(a.starts_at) - timeOf(b.starts_at) || timeOf(b.ends_at) - timeOf(a.ends_at));
  }

  isToday(day: Date): boolean {
    return isSameDay(day, new Date());
  }

  durationMinutes(appt: Appointment): number {
    return Math.round((timeOf(appt.ends_at) - timeOf(appt.starts_at)) / 60000);
  }

  timeLabel(hour: number): string {
    return `${hour.toString().padStart(2, '0')}:00`;
  }

  weekdayLabel(day: Date): string {
    return day.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '');
  }

  longDayLabel(day: Date): string {
    return day.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  apptTimeRange(appt: Appointment): string {
    const fmt = (iso: string) => new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    return `${fmt(appt.starts_at)}–${fmt(appt.ends_at)}`;
  }

  apptTitle(appt: Appointment): string {
    return appt.patient_name || appt.reason || 'Cita';
  }

  cardSurface(appt: Appointment): string {
    return APPOINTMENT_CARD_SURFACE[appt.status ?? 'scheduled'];
  }

  statusLabel(appt: Appointment): string | null {
    return appt.status ? APPOINTMENT_STATUS_LABELS[appt.status] : null;
  }

  statusTone(appt: Appointment) {
    return appt.status ? APPOINTMENT_STATUS_TONES[appt.status] : 'neutral';
  }

  typeLabel(appt: Appointment): string | null {
    return appt.type ? APPOINTMENT_TYPE_LABELS[appt.type] : null;
  }

  isInactive(appt: Appointment): boolean {
    return appt.status === 'cancelled' || appt.status === 'no_show';
  }

  showAppointment(event: Event, appt: Appointment): void {
    this.openHover({ kind: 'appointment', appt, ...this.positionFor(event.currentTarget as HTMLElement) });
  }

  showDay(event: Event, day: Date): void {
    if (this.appointmentsFor(day).length === 0) return;
    this.openHover({ kind: 'day', day, ...this.positionFor(event.currentTarget as HTMLElement) });
  }

  hideHover(): void {
    clearTimeout(this.hoverTimer);
    this.hoverTimer = setTimeout(() => this.hoverCard.set(null), 80);
  }

  closeHover(): void {
    clearTimeout(this.hoverTimer);
    this.hoverCard.set(null);
  }

  private openHover(card: HoverCard): void {
    clearTimeout(this.hoverTimer);
    if (this.hoverCard()) this.hoverCard.set(card);
    else this.hoverTimer = setTimeout(() => this.hoverCard.set(card), 250);
  }

  onSelect(appt: Appointment): void {
    this.closeHover();
    this.select.emit(appt);
  }

  // Bloquea reservar en un horario que ya pasó (la hora completa cuenta como pasada).
  isPastCell(day: Date, hour: number): boolean {
    const cellEnd = new Date(day);
    cellEnd.setHours(hour + 1, 0, 0, 0);
    return cellEnd <= new Date();
  }

  // Solo con un profesional filtrado se bloquean las horas fuera de su horario.
  isOutsideSchedule(day: Date, hour: number): boolean {
    if (!this.professionalId()) return false;
    const weekday = day.getDay();
    const cellStart = hour * 60;
    const cellEnd = cellStart + 60;
    return !this.scheduleBlocks().some(b => {
      if (b.weekday !== weekday) return false;
      const [sh, sm] = b.start_time.split(':').map(Number);
      const [eh, em] = b.end_time.split(':').map(Number);
      return cellStart < eh * 60 + em && cellEnd > sh * 60 + sm;
    });
  }

  isBlockedCell(day: Date, hour: number): boolean {
    return this.isPastCell(day, hour) || this.isOutsideSchedule(day, hour);
  }

  onCellClick(day: Date, hour: number): void {
    if (this.isBlockedCell(day, hour)) return;
    const at = new Date(day);
    at.setHours(hour, 0, 0, 0);
    this.createAt.emit(at);
  }

  private positionFor(el: HTMLElement): { top: number; left: number } {
    const rect = el.getBoundingClientRect();
    const fitsRight = rect.right + POPOVER_GAP + POPOVER_WIDTH <= window.innerWidth - VIEWPORT_MARGIN;
    const left = fitsRight
      ? rect.right + POPOVER_GAP
      : Math.max(VIEWPORT_MARGIN, rect.left - POPOVER_GAP - POPOVER_WIDTH);
    const top = Math.max(VIEWPORT_MARGIN, Math.min(rect.top, window.innerHeight - VIEWPORT_MARGIN - POPOVER_MIN_HEIGHT));
    return { top, left };
  }
}
