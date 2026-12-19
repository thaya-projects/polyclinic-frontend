import { DestroyRef, Injectable, Injector, PLATFORM_ID, afterNextRender, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

export const NAV_DRAWER_TRIGGER_ID = 'nav-drawer-trigger';
const DESKTOP_QUERY = '(min-width: 64rem)';

@Injectable({ providedIn: 'root' })
export class NavDrawerService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly injector = inject(Injector);

  readonly isDesktop = signal(true);
  readonly open = signal(false);
  private instantClose = false;

  constructor() {
    if (!this.browser || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(DESKTOP_QUERY);
    this.isDesktop.set(media.matches);
    const onChange = (e: MediaQueryListEvent) => {
      this.isDesktop.set(e.matches);
      if (e.matches) this.open.set(false);
    };
    media.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => media.removeEventListener('change', onChange));

    inject(Router)
      .events.pipe(filter(e => e instanceof NavigationEnd))
      .subscribe(() => {
        if (!this.open()) return;
        this.instantClose = true;
        this.open.set(false);
      });
  }

  show(): void {
    this.open.set(true);
  }

  takeInstantClose(): boolean {
    const instant = this.instantClose;
    this.instantClose = false;
    return instant;
  }

  close(): void {
    if (!this.open()) return;
    this.open.set(false);
    afterNextRender(() => document.getElementById(NAV_DRAWER_TRIGGER_ID)?.focus(), { injector: this.injector });
  }
}
