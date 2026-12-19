import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { distinctUntilChanged, filter, map, skip } from 'rxjs';
import { Sidebar } from '../sidebar/sidebar';
import { Header } from '../header/header';
import { ImpersonationBanner } from '../impersonation-banner/impersonation-banner';
import { FeaturesService } from '../../core/services/features.service';
import { NavDrawerService } from '../../core/services/nav-drawer.service';
import { NavDrawerScroller } from '../nav-drawer-scroller/nav-drawer-scroller';

@Component({
  selector: 'app-shell',
  imports: [Sidebar, Header, ImpersonationBanner, RouterOutlet, NavDrawerScroller],
  templateUrl: './shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'drawer.close()' },
})
export class Shell {
  readonly drawer = inject(NavDrawerService);
  private readonly injector = inject(Injector);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  constructor() {
    // Super admin sin tenant: el service traga el 403 y deja los menús gated ocultos.
    inject(FeaturesService).loadMine();

    inject(Router)
      .events.pipe(
        filter(e => e instanceof NavigationEnd),
        map(e => e.urlAfterRedirects.split(/[?#]/)[0]),
        distinctUntilChanged(),
        skip(1),
        takeUntilDestroyed(),
      )
      .subscribe(() =>
        afterNextRender(() => {
          const main = this.main().nativeElement;
          main.scrollTop = 0;
          main.focus({ preventScroll: true });
        }, { injector: this.injector }),
      );
  }
}
