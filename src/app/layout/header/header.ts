import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { PageTitleService } from '../../core/services/page-title.service';
import { AuthStore } from '../../core/services/auth-store.service';
import { NAV_DRAWER_TRIGGER_ID, NavDrawerService } from '../../core/services/nav-drawer.service';

@Component({
  selector: 'app-header',
  imports: [],
  templateUrl: './header.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  private pageTitle = inject(PageTitleService);
  private authStore = inject(AuthStore);
  private title = inject(Title);
  readonly drawer = inject(NavDrawerService);
  readonly triggerId = NAV_DRAWER_TRIGGER_ID;

  readonly context = computed(() =>
    this.authStore.user()?.is_superadmin ? 'Plataforma MedConnect' : (this.authStore.tenant()?.name ?? 'MedConnect'),
  );
  readonly today = computed(() => {
    const label = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    return label.charAt(0).toUpperCase() + label.slice(1);
  });

  constructor() {
    effect(() => this.title.setTitle(`${this.pageTitle.title()} | MedConnect`));
  }
}
