import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { InvoicesSection } from '../invoices-section/invoices-section';
import { PageTitleService } from '../../../core/services/page-title.service';

@Component({
  selector: 'app-invoices-page',
  imports: [InvoicesSection],
  templateUrl: './invoices-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoicesPage {
  constructor() {
    inject(PageTitleService).set('Facturas');
  }
}
