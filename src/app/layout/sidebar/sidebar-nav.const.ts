import { FeatureKey } from '../../core/models/features.model';

export interface NavLeaf {
  kind: 'leaf'; label: string; icon: string; route?: string; comingSoon?: boolean;
  // T6 FF: si viene, el sidebar oculta la entry cuando FeaturesService.enabled(key) es false.
  // Sin key, la entry es siempre visible (menús admin como Clínicas/Planes).
  moduleKey?: FeatureKey;
  // Fase 4: visible solo si el usuario puede leer encounters (profesional activo o clinical.void).
  requiresEncountersAccess?: boolean;
}
export interface NavGroup { kind: 'group'; label: string; icon: string; children: NavLeaf[]; }
export interface NavSection { kind: 'section'; label: string; }
export type NavEntry = NavLeaf | NavGroup | NavSection;

export interface OpenFlyout { item: NavGroup; top: number; left: number; }

export const COLLAPSE_KEY = 'mc_sidebar_collapsed';

// Sidebar de la plataforma (super admin): solo lo global de la plataforma.
// Nunca se le muestra el menú de clínica (ni pacientes ni agenda).
export const SUPERADMIN_NAV_ITEMS: NavEntry[] = [
  { kind: 'leaf', label: 'Inicio', icon: 'layout-dashboard', route: '/' },
  { kind: 'leaf', label: 'Clínicas', icon: 'building-hospital', route: '/superadmin/tenants' },
  { kind: 'leaf', label: 'Planes', icon: 'package', route: '/superadmin/plans' },
  // Fase 10 T3: solo aparece acá (nunca en CLINIC_NAV_ITEMS) — junto con
  // superadminGuard en la ruta, cumple "la ruta se oculta y se protege".
  { kind: 'leaf', label: 'Reportes', icon: 'report-analytics', route: '/superadmin/reports' },
];

// Sidebar de clínica v1: mismo menú para admin/recepcion/profesional — no
// se le oculta Pacientes a recepción.
export const CLINIC_NAV_ITEMS: NavEntry[] = [
  { kind: 'leaf', label: 'Agenda', icon: 'calendar-event', route: '/appointments' },
  // Encuentros y Odontograma ya no van sueltos acá: se llega a ellos desde la
  // ficha del paciente (único lugar, evita duplicar la entrada a lo mismo).
  { kind: 'leaf', label: 'Pacientes', icon: 'user-heart', route: '/patients' },
  { kind: 'leaf', label: 'Servicios', icon: 'stethoscope', route: '/services' },
  // Fase 6: catálogo de condiciones dentales — gated por feature 'odontogram'.
  { kind: 'leaf', label: 'Catálogo dental', icon: 'dental', route: '/odontology/catalog', moduleKey: 'odontogram' },
  // Fase 8: gated por feature 'invoicing' — mismo criterio que Odontología.
  { kind: 'leaf', label: 'Facturas', icon: 'file-invoice', route: '/invoices', moduleKey: 'invoicing' },
  // Fase 9: gated por feature 'whatsapp' (es la key existente más cercana
  // a "notificaciones" — no hay un FeatureKey 'notifications' propio).
  { kind: 'leaf', label: 'Notificaciones', icon: 'message-2', route: '/notification-templates', moduleKey: 'whatsapp' },
];

// Extra solo para role.code === 'admin'. Sucursales/Especialidades/
// Profesionales/Salas/Horarios eran de 'develop' (antes de que existiera
// este split por rol); son configuración de la propia clínica, no de la
// plataforma, así que van acá y no en SUPERADMIN_NAV_ITEMS.
export const ADMIN_SECTION: NavSection = { kind: 'section', label: 'Administración' };

export const CLINIC_ADMIN_EXTRA_NAV_ITEMS: NavEntry[] = [
  { kind: 'leaf', label: 'Sucursales', icon: 'building', route: '/branches' },
  { kind: 'leaf', label: 'Especialidades', icon: 'certificate', route: '/specialties' },
  { kind: 'leaf', label: 'Profesionales', icon: 'stethoscope', route: '/professionals' },
  { kind: 'leaf', label: 'Salas', icon: 'door', route: '/rooms' },
  // feature/inventories: catálogo de materiales + stock. Escritura requiere organization.manage
  // (lo aplica el backend) — mismo criterio admin-only que Reportes/Roles/Sucursales.
  { kind: 'leaf', label: 'Inventario', icon: 'package', route: '/inventory' },
  // Horarios ya no va suelto acá: se llega desde la tabla de Profesionales
  // (botón "Horarios" por fila) — único lugar, con el profesional ya elegido.
  { kind: 'leaf', label: 'Roles', icon: 'shield-lock', route: '/roles' },
  // Fase 10: reportes con datos financieros (facturación) — mismo
  // criterio que Roles/Sucursales, solo admin.
  { kind: 'leaf', label: 'Reportes', icon: 'report-analytics', route: '/reports' },
  { kind: 'leaf', label: 'Configuración', icon: 'settings', comingSoon: true },
];
