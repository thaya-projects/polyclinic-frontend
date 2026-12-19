import { DestroyRef, Directive, ElementRef, afterNextRender, afterRenderEffect, inject, signal, untracked } from '@angular/core';
import { NavDrawerService } from '../../core/services/nav-drawer.service';

type DrawerState = 'open' | 'closing' | 'closed';

// Scroller con dos snap stops (abierto/cerrado): el swipe lo resuelve el scroll nativo.
@Directive({
  selector: '[appNavDrawerScroller]',
  host: { '[attr.data-state]': 'state()', '[attr.data-ready]': "ready() ? '' : null", '(click)': 'onClick($event)' },
})
export class NavDrawerScroller {
  private readonly drawer = inject(NavDrawerService);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  readonly state = signal<DrawerState>('closed');
  readonly ready = signal(false);

  constructor() {
    afterRenderEffect(() => {
      const open = this.drawer.open();
      const desktop = this.drawer.isDesktop();
      untracked(() => {
        if (desktop) this.state.set('closed');
        else if (open) this.slideIn();
        else this.slideOut(this.drawer.takeInstantClose());
      });
    });

    afterNextRender(() => {
      this.host.scrollTo({ left: this.closedLeft(), behavior: 'instant' });
      this.ready.set(true);
      const sheet = this.host.firstElementChild;
      if (!sheet || typeof IntersectionObserver === 'undefined') return;
      const observer = new IntersectionObserver(
        entries => {
          const ratio = entries.at(-1)!.intersectionRatio;
          if (ratio >= 0.99 && !this.drawer.open()) this.drawer.show();
          if (ratio > 0.01) return;
          this.state.set('closed');
          this.drawer.close();
        },
        { root: this.host, threshold: [0.01, 0.99] },
      );
      observer.observe(sheet);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  onClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target === this.host || target.closest('[data-drawer-spacer]')) this.drawer.close();
  }

  private slideIn(): void {
    const draggedOpen = this.host.scrollLeft <= 1;
    if (!draggedOpen) this.host.scrollTo({ left: this.closedLeft(), behavior: 'instant' });
    this.state.set('open');
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        this.host.querySelector<HTMLElement>('[data-drawer-autofocus]')?.focus({ preventScroll: true });
        if (!draggedOpen) this.host.scrollTo({ left: 0, behavior: 'auto' });
      }),
    );
  }

  private slideOut(instant: boolean): void {
    const closedLeft = this.closedLeft();
    if (instant || this.state() === 'closed' || this.host.scrollLeft >= closedLeft - 1) {
      this.host.scrollTo({ left: closedLeft, behavior: 'instant' });
      this.state.set('closed');
      return;
    }
    this.state.set('closing');
    this.host.scrollTo({ left: closedLeft, behavior: 'auto' });
  }

  private closedLeft(): number {
    return this.host.scrollWidth - this.host.clientWidth;
  }
}
