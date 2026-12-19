import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { Professional } from '../../../core/models/professional.model';
import { Branch } from '../../../core/models/branch.model';
import { startOfWeek } from '../calendar-view/week.util';

@Component({
  selector: 'app-calendar-toolbar',
  imports: [],
  templateUrl: './calendar-toolbar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarToolbar {
  // Desacoplado de la fuente de datos: solo recibe las listas ya resueltas.
  professionals = input.required<Professional[]>();
  branches = input.required<Branch[]>();
  // Un profesional no elige "a quién ver": la página ya fuerza el filtro a sí mismo.
  hideProfessionalFilter = input(false);

  selectedProfessionalId = model('');
  selectedBranchId = model('');
  viewMode = model<'day' | 'week'>('week');
  referenceDate = model<Date>(new Date());

  readonly rangeLabel = computed(() => {
    const ref = this.referenceDate();
    if (this.viewMode() === 'day') {
      const label = ref.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      return label.charAt(0).toUpperCase() + label.slice(1);
    }
    const start = startOfWeek(ref);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const month = (d: Date) => d.toLocaleDateString('es-ES', { month: 'long' });
    if (start.getMonth() === end.getMonth()) {
      return `${start.getDate()} – ${end.getDate()} de ${month(end)} de ${end.getFullYear()}`;
    }
    const startYear = start.getFullYear() === end.getFullYear() ? '' : ` de ${start.getFullYear()}`;
    return `${start.getDate()} de ${month(start)}${startYear} – ${end.getDate()} de ${month(end)} de ${end.getFullYear()}`;
  });

  setViewMode(mode: 'day' | 'week'): void {
    this.viewMode.set(mode);
  }

  goToday(): void {
    this.referenceDate.set(new Date());
  }

  goPrev(): void {
    this.shift(-1);
  }

  goNext(): void {
    this.shift(1);
  }

  private shift(direction: 1 | -1): void {
    const days = this.viewMode() === 'day' ? 1 : 7;
    const next = new Date(this.referenceDate());
    next.setDate(next.getDate() + direction * days);
    this.referenceDate.set(next);
  }

  selectProfessional(value: string): void {
    this.selectedProfessionalId.set(value);
  }

  selectBranch(value: string): void {
    this.selectedBranchId.set(value);
  }
}
