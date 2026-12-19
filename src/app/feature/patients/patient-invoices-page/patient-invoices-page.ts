import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { PatientFichaTabs } from '../patient-ficha-tabs/patient-ficha-tabs';
import { InvoicesSection } from '../../invoices/invoices-section/invoices-section';
import { PageTitleService } from '../../../core/services/page-title.service';

// Facturas de un paciente puntual (/patients/:patientId/invoices) — mismo
// cuerpo que /invoices (InvoicesSection), con el paciente fijo.
@Component({
  selector: 'app-patient-invoices-page',
  imports: [PatientFichaTabs, InvoicesSection],
  templateUrl: './patient-invoices-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientInvoicesPage {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly patientId = signal('');

  constructor() {
    inject(PageTitleService).set('Facturas');
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      this.patientId.set(params.get('patientId') ?? '');
    });
  }

  goToFicha(): void {
    this.router.navigate(['/patients', this.patientId()]);
  }
}
