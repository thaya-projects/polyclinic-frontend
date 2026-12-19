import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { InvoiceStatus } from '../../../core/models/invoice.model';

@Component({
  selector: 'app-invoice-settlement',
  imports: [],
  templateUrl: './invoice-settlement.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceSettlement {
  total = input.required<number>();
  paid = input.required<number>();
  currency = input.required<string>();
  status = input.required<InvoiceStatus>();

  readonly voided = computed(() => this.status() === 'voided');
  readonly collectable = computed(() => this.status() !== 'draft' && !this.voided());
  readonly balance = computed(() => Math.max(0, this.total() - this.paid()));
  readonly paidPercent = computed(() =>
    this.total() > 0 ? Math.min(100, Math.round((this.paid() / this.total()) * 100)) : 0,
  );

  amount(value: number): string {
    return `${value.toFixed(2)} ${this.currency()}`;
  }
}
