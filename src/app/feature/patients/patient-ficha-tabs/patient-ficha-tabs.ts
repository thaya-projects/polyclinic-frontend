import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import { EncounterLookupsService } from '../../../core/services/encounter-lookups.service';
import { FeaturesService } from '../../../core/services/features.service';

export type PatientDetailTab = 'resumen' | 'personal' | 'historia' | 'contacts' | 'plans';
export type PatientQuickAction =
  | 'odontogram' | 'radiographs' | 'encounters' | 'measurements' | 'prescriptions' | 'invoices';

export interface PatientFichaTabEntry {
  key: string;
  label: string;
  testId: string;
  active: boolean;
  disabled: boolean;
  title: string;
  onClick: () => void;
}

// Barra única del flujo dental, reutilizada en la ficha y en sus páginas ruteadas.
// `entries` resuelve cada posición ya con su estado final (active/disabled/title).
@Component({
  selector: 'app-patient-ficha-tabs',
  imports: [],
  templateUrl: './patient-ficha-tabs.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientFichaTabs {
  private router = inject(Router);
  private encounterLookups = inject(EncounterLookupsService);
  private features = inject(FeaturesService);

  patientId = input.required<string>();
  activeContentTab = input<PatientDetailTab | null>(null);
  activeQuickAction = input<PatientQuickAction | null>(null);

  contentTabClick = output<PatientDetailTab>();

  readonly encountersAccess = this.encounterLookups.encountersAccess;
  private readonly encountersButtonDisabledReason = computed(() => {
    switch (this.encountersAccess()) {
      case 'loading': return 'Cargando…';
      case 'error': return this.encounterLookups.professionalsError() ?? 'No se pudo verificar el acceso.';
      default: return null;
    }
  });
  private readonly odontogramEnabled = computed(() => this.features.enabledMap()['odontogram'] === true);

  readonly entries = computed<PatientFichaTabEntry[]>(() => {
    const list: PatientFichaTabEntry[] = [
      this.content('resumen', 'Resumen'),
      this.content('personal', 'Datos'),
      this.content('historia', 'Historia'),
      this.content('plans', 'Planes de tratamiento'),
    ];

    if (this.odontogramEnabled()) {
      list.push({
        key: 'odontogram', label: 'Odontograma', testId: 'patient-odontogram',
        active: this.activeQuickAction() === 'odontogram', disabled: false, title: '',
        onClick: () => this.goToOdontogram(),
      });
    }

    list.push({
      key: 'radiographs', label: 'Radiografías', testId: 'patient-radiographs',
      active: this.activeQuickAction() === 'radiographs', disabled: false, title: '',
      onClick: () => this.goToRadiographs(),
    });

    if (this.encountersAccess() !== 'denied') {
      const reason = this.encountersButtonDisabledReason();
      list.push(
        this.quickAction('encounters', 'Encuentros', reason, () => this.goToEncounters()),
        this.quickAction('prescriptions', 'Recetas', reason, () => this.goToPrescriptions()),
        this.quickAction('measurements', 'Signos vitales', reason, () => this.goToMeasurements()),
      );
    }

    list.push({
      key: 'invoices', label: 'Facturas', testId: 'patient-invoices',
      active: this.activeQuickAction() === 'invoices', disabled: false, title: '',
      onClick: () => this.goToInvoices(),
    });
    list.push(this.content('contacts', 'Contactos'));
    return list;
  });

  constructor() {
    this.encounterLookups.loadProfessionals();
  }

  private content(key: PatientDetailTab, label: string): PatientFichaTabEntry {
    return {
      key, label, testId: `patient-tab-${key}`,
      active: this.activeContentTab() === key, disabled: false, title: '',
      onClick: () => this.contentTabClick.emit(key),
    };
  }

  private quickAction(
    key: PatientQuickAction, label: string, disabledReason: string | null, onClick: () => void,
  ): PatientFichaTabEntry {
    return {
      key, label, testId: `patient-${key}`,
      active: this.activeQuickAction() === key, disabled: !!disabledReason, title: disabledReason ?? '',
      onClick,
    };
  }

  private goToEncounters(): void {
    if (this.encountersButtonDisabledReason()) return;
    this.router.navigate(['/encounters'], { queryParams: { patient_id: this.patientId() } });
  }

  private goToOdontogram(): void {
    this.router.navigate(['/patients', this.patientId(), 'odontogram']);
  }

  private goToMeasurements(): void {
    if (this.encountersButtonDisabledReason()) return;
    this.router.navigate(['/patients', this.patientId(), 'measurements']);
  }

  private goToPrescriptions(): void {
    if (this.encountersButtonDisabledReason()) return;
    this.router.navigate(['/patients', this.patientId(), 'prescriptions']);
  }

  private goToInvoices(): void {
    this.router.navigate(['/patients', this.patientId(), 'invoices']);
  }

  private goToRadiographs(): void {
    this.router.navigate(['/patients', this.patientId(), 'attachments']);
  }
}
