import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { StatusChip } from '../../../shared/components/status-chip/status-chip';
import { PatientContacts } from '../patient-contacts/patient-contacts';
import { ClinicalRecordSection } from '../clinical-record-section/clinical-record-section';
import { TreatmentPlansSection } from '../treatment-plans-section/treatment-plans-section';
import { PatientSummarySection } from '../patient-summary-section/patient-summary-section';
import { PatientDetailTab, PatientFichaTabs } from '../patient-ficha-tabs/patient-ficha-tabs';
import { Patient } from '../../../core/models/patient.model';
import { documentTypeLabel, sexLabel } from '../../../core/constants/patient-options.const';

export type { PatientDetailTab };

@Component({
  selector: 'app-patient-detail',
  imports: [StatusChip, PatientFichaTabs, PatientContacts, ClinicalRecordSection, TreatmentPlansSection, PatientSummarySection],
  templateUrl: './patient-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientDetail {
  patient = input.required<Patient>();

  edit = output<void>();
  deactivate = output<void>();

  activeTab = signal<PatientDetailTab>('resumen');

  setTab(tab: PatientDetailTab): void {
    this.activeTab.set(tab);
  }

  documentLabel(patient: Patient): string {
    return `${documentTypeLabel(patient.document_type)} ${patient.document_number}`.trim();
  }

  sexLabel(value: string | null): string {
    return value ? sexLabel(value) : '—';
  }

  // Edad en años a partir de birth_date — no hay ningún helper equivalente
  // en el proyecto todavía, cálculo simple sin librería de fechas.
  ageLabel(birthDate: string | null): string {
    if (!birthDate) return '—';
    const birth = new Date(birthDate);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const beforeBirthday =
      now.getMonth() < birth.getMonth() ||
      (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
    if (beforeBirthday) age--;
    return `${age} años`;
  }

  formatDate(iso: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
  }
}
