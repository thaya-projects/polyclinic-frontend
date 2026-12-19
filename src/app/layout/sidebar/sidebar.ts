import {
  ChangeDetectionStrategy, Component, PLATFORM_ID, computed, effect, inject, signal, untracked,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ThemeService } from '../../core/services/theme.service';
import { SessionService } from '../../core/services/session.service';
import { CurrentUserService } from '../../core/services/current-user.service';
import { FeaturesService } from '../../core/services/features.service';
import { EncounterLookupsService } from '../../core/services/encounter-lookups.service';
import { AuthStore } from '../../core/services/auth-store.service';
import { NavDrawerService } from '../../core/services/nav-drawer.service';
import {
  ADMIN_SECTION, CLINIC_ADMIN_EXTRA_NAV_ITEMS, CLINIC_NAV_ITEMS, COLLAPSE_KEY, NavEntry, NavGroup, NavLeaf, OpenFlyout, SUPERADMIN_NAV_ITEMS,
} from './sidebar-nav.const';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar {
  theme = inject(ThemeService);
  private session = inject(SessionService);
  private currentUser = inject(CurrentUserService);

  private platformId = inject(PLATFORM_ID);
  private closeTimer?: ReturnType<typeof setTimeout>;

  private features = inject(FeaturesService);
  private encounterLookups = inject(EncounterLookupsService);
  private authStore = inject(AuthStore);

  // Último veredicto conocido de acceso a Encuentros: no se oculta/muestra mientras una pantalla
  // recarga los lookups (evita parpadeo). Arranca oculto hasta saberlo (default cerrado).
  private readonly encountersVisible = signal(false);

  readonly drawer = inject(NavDrawerService);
  private readonly collapsedPref = signal<boolean>(this.loadCollapsed());
  readonly mobile = computed(() => !this.drawer.isDesktop());
  readonly collapsed = computed(() => this.collapsedPref() && !this.mobile());
  openFlyout = signal<OpenFlyout | null>(null);

  // Entries con moduleKey quedan ocultas hasta que cargue el mapa de features.
  readonly navItems = computed<NavEntry[]>(() => {
    const base = this.currentUser.isSuperAdmin()
      ? SUPERADMIN_NAV_ITEMS
      : this.currentUser.hasRole('admin')
        ? [...CLINIC_NAV_ITEMS, ADMIN_SECTION, ...CLINIC_ADMIN_EXTRA_NAV_ITEMS]
        : CLINIC_NAV_ITEMS;

    const enabled = this.features.enabledMap();
    const loaded = this.features.loaded();
    const encountersVisible = this.encountersVisible();
    return base
      .map(entry => {
        if (entry.kind === 'section') return entry;
        if (entry.kind === 'group') {
          return { ...entry, children: entry.children.filter(c => this.showLeaf(c, enabled, loaded, encountersVisible)) };
        }
        return this.showLeaf(entry, enabled, loaded, encountersVisible) ? entry : null;
      })
      .filter((e): e is NavEntry => e !== null && !(e.kind === 'group' && e.children.length === 0));
  });

  constructor() {
    // Solo usuarios de un tenant (el super admin no tiene profesionales: evita un 403 + toast).
    effect(() => {
      if (this.authStore.tenant()) untracked(() => this.encounterLookups.ensureProfessionalsLoaded());
    });
    effect(() => {
      const access = this.encounterLookups.encountersAccess();
      if (access === 'allowed') this.encountersVisible.set(true);
      else if (access === 'denied' || access === 'error') this.encountersVisible.set(false);
    });
  }

  private showLeaf(leaf: NavLeaf, enabled: Record<string, boolean>, loaded: boolean, encountersVisible: boolean): boolean {
    if (leaf.requiresEncountersAccess && !encountersVisible) return false;
    if (!leaf.moduleKey) return true;
    return loaded && enabled[leaf.moduleKey] === true;
  }

  private collapsedGroups = signal<Set<string>>(new Set());

  readonly userName = computed(() => this.authStore.user()?.full_name ?? '');
  readonly userContext = computed(() =>
    this.currentUser.isSuperAdmin() ? 'Equipo de plataforma' : (this.authStore.tenant()?.name ?? ''),
  );
  readonly initials = computed(() =>
    this.userName()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0]!.toUpperCase())
      .join(''),
  );

  logout(): void {
    this.session.logout();
  }

  toggleCollapsed(): void {
    this.collapsedPref.update(v => !v);
    this.openFlyout.set(null);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(COLLAPSE_KEY, this.collapsed() ? '1' : '0');
    }
  }

  toggleGroup(label: string): void {
    this.collapsedGroups.update(current => {
      const next = new Set(current);
      next.has(label) ? next.delete(label) : next.add(label);
      return next;
    });
  }

  isExpanded(label: string): boolean {
    return !this.collapsedGroups().has(label);
  }

  onGroupHeaderClick(event: MouseEvent, item: NavGroup): void {
    if (!this.collapsed()) {
      this.toggleGroup(item.label);
      return;
    }
    event.preventDefault();
    const current = this.openFlyout();
    if (current?.item.label === item.label) {
      this.openFlyout.set(null);
    } else {
      this.positionFlyout(event.currentTarget as HTMLElement, item);
    }
  }

  onGroupMouseEnter(event: MouseEvent, item: NavGroup): void {
    if (!this.collapsed()) return;
    this.cancelClose();
    this.positionFlyout(event.currentTarget as HTMLElement, item);
  }

  onGroupMouseLeave(): void {
    if (!this.collapsed()) return;
    this.scheduleClose();
  }

  cancelClose(): void {
    if (this.closeTimer) clearTimeout(this.closeTimer);
  }

  scheduleClose(): void {
    this.closeTimer = setTimeout(() => this.openFlyout.set(null), 150);
  }

  private positionFlyout(el: HTMLElement, item: NavGroup): void {
    const rect = el.getBoundingClientRect();
    this.openFlyout.set({ item, top: rect.top, left: rect.right + 8 });
  }

  private loadCollapsed(): boolean {
    if (!isPlatformBrowser(this.platformId)) return false;
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  }
}