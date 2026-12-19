import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { PatientDetailTab } from '../patient-ficha-tabs/patient-ficha-tabs';
import { AppointmentsService } from '../../../core/services/appointments.service';
import { TreatmentPlansService } from '../../../core/services/treatment-plans.service';
import { AttachmentsService } from '../../../core/services/attachments.service';
import { InvoicesApi } from '../../../core/services/invoices-api';
import { ENCOUNTERS_REPOSITORY } from '../../../core/services/encounters-repository';
import { ODONTOGRAM_REPOSITORY } from '../../../core/services/odontogram-repository';
import { Appointment } from '../../../core/models/appointment.model';
import { TreatmentPlan, TreatmentPlanProgress } from '../../../core/models/treatment-plan.model';
import { Odontogram, dentitionLabel } from '../../../core/models/odontogram.model';
import { XRAY_CATEGORY } from '../../../core/models/attachment.model';
import { EncounterSummary } from '../../../core/models/encounter.model';
import { Invoice } from '../../../core/models/invoice.model';

const UPCOMING_STATUSES = new Set(['scheduled', 'confirmed', 'checked_in', 'in_progress']);

// Home de la ficha: compone datos que ya exponen el resto de las pestañas
// (sin inventar ningún endpoint nuevo). Cada card tiene su propio loading/
// vacío/error — ninguna bloquea a las demás.
@Component({
  selector: 'app-patient-summary-section',
  imports: [],
  templateUrl: './patient-summary-section.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientSummarySection {
  private router = inject(Router);
  private appointmentsSvc = inject(AppointmentsService);
  private plansSvc = inject(TreatmentPlansService);
  private attachmentsSvc = inject(AttachmentsService);
  private invoicesApi = inject(InvoicesApi);
  private encountersRepo = inject(ENCOUNTERS_REPOSITORY);
  private odontogramRepo = inject(ODONTOGRAM_REPOSITORY);

  patientId = input.required<string>();
  openTab = output<PatientDetailTab>();

  readonly appointmentsLoading = this.appointmentsSvc.loading;
  readonly nextAppointment = computed<Appointment | null>(() => {
    const upcoming = this.appointmentsSvc
      .getAll()()
      .filter(a => UPCOMING_STATUSES.has(a.status ?? 'scheduled'))
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    return upcoming[0] ?? null;
  });

  readonly plansLoading = this.plansSvc.loading;
  readonly activePlan = computed<TreatmentPlan | null>(() => {
    const plans = this.plansSvc.getAll()();
    return plans.find(p => p.status === 'in_progress') ?? plans.find(p => p.status === 'accepted') ?? plans[0] ?? null;
  });
  planProgress = signal<TreatmentPlanProgress | null>(null);

  odontogram = signal<Odontogram | null>(null);
  odontogramState = signal<'loading' | 'none' | 'ready' | 'error'>('loading');
  readonly dentitionLabel = dentitionLabel;

  readonly attachmentsLoading = this.attachmentsSvc.loading;
  readonly recentAttachments = this.attachmentsSvc.getAll();

  recentEncounters = signal<EncounterSummary[]>([]);
  encountersLoading = signal(true);

  recentInvoices = signal<Invoice[]>([]);
  invoicesLoading = signal(true);

  constructor() {
    effect(() => {
      const id = this.patientId();
      const from = new Date().toISOString();
      const to = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
      untracked(() => {
        this.appointmentsSvc.load({ patient_id: id, from, to });
        this.plansSvc.loadForPatient(id);
        this.attachmentsSvc.load(id, { category: XRAY_CATEGORY, page: 1, limit: 3 });
        this.loadOdontogram(id);
        this.loadRecentEncounters(id);
        this.loadRecentInvoices(id);
      });
    });

    // El plan "activo" solo se conoce una vez que cargó el listado — se
    // pide su avance cuando activePlan() se resuelve (o se limpia si no hay).
    effect(() => {
      const plan = this.activePlan();
      untracked(() => {
        if (!plan) { this.planProgress.set(null); return; }
        this.plansSvc.getProgress(plan.id).subscribe(progress => this.planProgress.set(progress));
      });
    });
  }

  private loadOdontogram(patientId: string): void {
    this.odontogramState.set('loading');
    this.odontogramRepo.getCurrent(patientId).subscribe({
      next: o => {
        this.odontogram.set(o);
        this.odontogramState.set('ready');
      },
      error: (err: unknown) => {
        this.odontogramState.set(err instanceof HttpErrorResponse && err.status === 404 ? 'none' : 'error');
      },
    });
  }

  private loadRecentEncounters(patientId: string): void {
    this.encountersLoading.set(true);
    this.encountersRepo.list({ patient_id: patientId, page: 1, limit: 3 }).subscribe({
      next: res => {
        this.recentEncounters.set(res.items);
        this.encountersLoading.set(false);
      },
      error: () => this.encountersLoading.set(false),
    });
  }

  private loadRecentInvoices(patientId: string): void {
    this.invoicesLoading.set(true);
    this.invoicesApi.getAll({ patient_id: patientId }).subscribe({
      next: invoices => {
        const sorted = [...invoices].sort((a, b) => b.issued_at.localeCompare(a.issued_at));
        this.recentInvoices.set(sorted.slice(0, 3));
        this.invoicesLoading.set(false);
      },
      error: () => this.invoicesLoading.set(false),
    });
  }

  goToPlans(): void {
    this.openTab.emit('plans');
  }

  goToOdontogram(): void {
    this.router.navigate(['/patients', this.patientId(), 'odontogram']);
  }

  goToAttachments(): void {
    this.router.navigate(['/patients', this.patientId(), 'attachments']);
  }

  goToEncounters(): void {
    this.router.navigate(['/encounters'], { queryParams: { patient_id: this.patientId() } });
  }

  goToInvoices(): void {
    this.router.navigate(['/patients', this.patientId(), 'invoices']);
  }

  formatDateTime(iso: string): string {
    return new Date(iso).toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatAmount(amount: number, currency: string): string {
    return `${amount.toFixed(2)} ${currency}`;
  }
}
