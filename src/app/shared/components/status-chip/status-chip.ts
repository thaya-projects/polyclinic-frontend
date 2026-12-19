import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type StatusChipTone = 'ok' | 'wait' | 'info' | 'neutral' | 'danger';

@Component({
  selector: 'app-status-chip',
  imports: [],
  templateUrl: './status-chip.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusChip {
  label = input.required<string>();
  tone = input<StatusChipTone>('neutral');

  toneClass = computed(() => {
    switch (this.tone()) {
      case 'ok':   return 'bg-success-soft text-success';
      case 'wait': return 'bg-warning-soft text-warning';
      case 'danger': return 'bg-danger-soft text-danger';
      case 'info': return 'bg-brand-soft text-brand-fg';
      default:     return 'bg-surface-alt text-muted';
    }
  });
}
