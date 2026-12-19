import { Route, Routes } from '@angular/router';
import { Shell } from './layout/shell/shell';
import { superadminGuard } from './core/guards/superadmin.guard';
import { clinicGuard } from './core/guards/clinic.guard';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { featureEnabledGuard } from './core/guards/feature.guard';
import { ODONTOGRAM_DISABLED_MESSAGE } from './shared/utils/module-disabled.util';
import type { ModuleDisabledRouteData } from './shared/components/module-disabled-page/module-disabled-page';

// Fase 6 FF: rutas del módulo "odontogram". Cada una matchea solo con el módulo activo (canMatch); si
// está apagado, el router cae en el fallback del mismo path → "Módulo no habilitado" (no un 403 crudo).
// Ambas llevan authGuard: sin sesión, el fallback también redirige a login.
export function odontologyRoutes(routes: Route[]): Route[] {
  const data: ModuleDisabledRouteData = { moduleTitle: 'Odontología', message: ODONTOGRAM_DISABLED_MESSAGE };
  return routes.flatMap(route => [
    { ...route, canMatch: [featureEnabledGuard('odontogram')] },
    {
      path: route.path,
      loadComponent: () =>
        import('./shared/components/module-disabled-page/module-disabled-page').then(m => m.ModuleDisabledPage),
      canActivate: [authGuard],
      data,
    },
  ]);
}

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./feature/auth/login/login-page').then(m => m.LoginPage),
    canActivate: [guestGuard],
  },
  {
    path: 'superadmin/login',
    redirectTo: '/login',
    pathMatch: 'full',
  },
  {
    path: '',
    component: Shell,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./feature/superadmin/home/home-page/home-page').then(m => m.HomePage),
        canActivate: [authGuard, superadminGuard],
      },
      {
        path: 'superadmin/tenants',
        loadComponent: () =>
          import('./feature/superadmin/tenants/tenants-page/tenants-page').then(m => m.TenantsPage),
        canActivate: [authGuard, superadminGuard],
      },
      {
        path: 'superadmin/plans',
        loadComponent: () =>
          import('./feature/superadmin/plans/plans-page/plans-page').then(m => m.PlansPage),
        canActivate: [authGuard, superadminGuard],
      },
      {
        // Fase 10 T3: reportes de plataforma (tenants/suscripciones/MRR). Protegida por
        // superadminGuard — criterio de aceptación: "la ruta se oculta y se protege".
        path: 'superadmin/reports',
        loadComponent: () =>
          import('./feature/superadmin/platform-reports/platform-reports-page/platform-reports-page')
            .then(m => m.PlatformReportsPage),
        canActivate: [authGuard, superadminGuard],
      },
      {
        // T8/T9: panel super admin de subscription de un tenant específico. No aparece en el
        // sidebar — se llega desde el detalle del tenant o navegando directo con el id.
        path: 'superadmin/tenants/:id/subscription',
        loadComponent: () =>
          import('./feature/superadmin/subscriptions/subscription-admin-page/subscription-admin-page')
            .then(m => m.SubscriptionAdminPage),
        canActivate: [authGuard, superadminGuard],
      },
      {
        // T7 FF: panel super admin de módulos del tenant (toggles enabled_modules).
        path: 'superadmin/tenants/:id/settings',
        loadComponent: () =>
          import('./feature/superadmin/tenants/tenant-settings-modules-page/tenant-settings-modules-page')
            .then(m => m.TenantSettingsModulesPage),
        canActivate: [authGuard, superadminGuard],
      },
      {
        // T10: la clínica ve su plan y status. Sin cambios (los mueve el super admin desde su
        // panel). Sin guard fuerte todavía — igual que /roles, se refuerza cuando el layout
        // de clínica exista.
        path: 'settings/subscription',
        loadComponent: () =>
          import('./feature/clinic/subscription/subscription-settings-page')
            .then(m => m.SubscriptionSettingsPage),
      },
      {
        // Fase 2 T6/T7: gestión de sucursales por el propio tenant. authGuard exige token válido
        // + app_user activo — cualquier usuario logueado (tenant user o super admin) puede
        // acceder; el backend rechaza al super admin con 403 vía policy TenantUser.
        path: 'branches',
        loadComponent: () =>
          import('./feature/clinic/branches/branches-page/branches-page').then(m => m.BranchesPage),
        canActivate: [authGuard],
      },
      {
        // Fase 2 T4/T5: especialidades del tenant.
        path: 'specialties',
        loadComponent: () =>
          import('./feature/clinic/specialties/specialties-page/specialties-page')
            .then(m => m.SpecialtiesPage),
        canActivate: [authGuard],
      },
      {
        // Fase 2 T7/T8: profesionales del tenant.
        path: 'professionals',
        loadComponent: () =>
          import('./feature/clinic/professionals/professionals-page/professionals-page')
            .then(m => m.ProfessionalsPage),
        canActivate: [authGuard],
      },
      {
        // feature/inventories: catálogo de materiales + stock por sucursal (movimientos/transferencias).
        path: 'inventory',
        loadComponent: () =>
          import('./feature/inventory/inventory-page/inventory-page').then(m => m.InventoryPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        // Fase 2 Rooms T4/T5: salas por sucursal del tenant.
        path: 'rooms',
        loadComponent: () =>
          import('./feature/clinic/rooms/rooms-page/rooms-page').then(m => m.RoomsPage),
        canActivate: [authGuard],
      },
      {
        // Fase 2 Horarios T6-T8: grilla semanal + excepciones por tenant.
        path: 'schedules',
        loadComponent: () =>
          import('./feature/clinic/schedules/schedules-page/schedules-page').then(m => m.SchedulesPage),
        canActivate: [authGuard],
      },
      {
        // Fase 4 T6/T7: encuentros clínicos (notas de evolución). Mismo criterio que professionals:
        // authGuard; el backend aplica la policy TenantUser.
        path: 'encounters',
        loadComponent: () =>
          import('./feature/encounters/encounters-page/encounters-page').then(m => m.EncountersPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        path: 'encounters/:id',
        loadComponent: () =>
          import('./feature/encounters/encounter-detail-page/encounter-detail-page')
            .then(m => m.EncounterDetailPage),
        canActivate: [authGuard, clinicGuard],
        // B6: si la nota tiene cambios sin guardar, pregunta antes de salir.
        canDeactivate: [(page: { canLeave(): boolean | Promise<boolean> }) => page.canLeave()],
      },
      ...odontologyRoutes([
        {
          // Fase 6 T5: Odontología > Catálogo de condiciones dentales. authGuard; el backend aplica
          // la policy TenantUser y el feature flag "odontogram" (403 si está apagado).
          path: 'odontology/catalog',
          loadComponent: () =>
            import('./feature/odontology/dental-conditions/dental-conditions-page/dental-conditions-page')
              .then(m => m.DentalConditionsPage),
          canActivate: [authGuard],
        },
        {
          // Fase 6 T5: Odontología > Odontograma desde el menú (sin paciente): selector de paciente.
          path: 'odontology/odontogram',
          loadComponent: () =>
            import('./feature/odontology/odontogram/odontogram-page/odontogram-page').then(m => m.OdontogramPage),
          canActivate: [authGuard],
        },
        {
          // Fase 6 T5: odontograma current del paciente (desde la ficha del paciente, el detalle del
          // encounter con ?encounter_id= o el selector de arriba).
          path: 'patients/:patientId/odontogram',
          loadComponent: () =>
            import('./feature/odontology/odontogram/odontogram-page/odontogram-page').then(m => m.OdontogramPage),
          canActivate: [authGuard],
        },
      ]),
      {
        // Sin guard a propósito — todavía no se definió si hace falta
        // restringir esto a role.code === 'admin' a nivel de ruta (hoy
        // solo se oculta el link en el sidebar para quien no es admin).
        path: 'roles',
        loadComponent: () => import('./feature/roles/roles-page/roles-page').then(m => m.RolesPage),
      },
      {
        // Mismo criterio que 'roles' (sin guard de ruta todavía).
        path: 'user-roles',
        loadComponent: () =>
          import('./feature/roles/user-roles-page/user-roles-page').then(m => m.UserRolesPage),
      },
      {
        // Home de clínica: cualquier usuario de clínica (admin/recepcion/
        // profesional/sin rol) aterriza acá después de loguearse.
        path: 'appointments',
        loadComponent: () =>
          import('./feature/appointments/appointments-page/appointments-page').then(m => m.AppointmentsPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        // Fase 4 T3/T4: signos vitales del paciente. Se llega desde la ficha ("Signos vitales").
        // Mismo criterio que encounters: authGuard; el acceso clínico lo decide la pantalla
        // (profesional activo o clinical.void) y el backend.
        path: 'patients/:patientId/measurements',
        loadComponent: () =>
          import('./feature/measurements/patient-measurements-page/patient-measurements-page')
            .then(m => m.PatientMeasurementsPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        // Fase 4 Recetas T4/T5: recetas del paciente (con y sin encuentro). Se llega desde la ficha
        // ("Recetas"). Mismo criterio que signos vitales: [authGuard, clinicGuard]; el acceso clínico
        // lo decide la pantalla (profesional activo o clinical.void) y el backend.
        path: 'patients/:patientId/prescriptions',
        loadComponent: () =>
          import('./feature/prescriptions/patient-prescriptions-page/patient-prescriptions-page')
            .then(m => m.PatientPrescriptionsPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        // Radiografías del paciente (reorden de ficha): primer feature de subida de archivos.
        // Se llega desde la ficha ("Radiografías").
        path: 'patients/:patientId/attachments',
        loadComponent: () =>
          import('./feature/patients/patient-attachments-page/patient-attachments-page')
            .then(m => m.PatientAttachmentsPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        // Facturas del paciente (reorden de ficha): mismo cuerpo que /invoices, paciente fijo.
        // Se llega desde la ficha ("Facturas").
        path: 'patients/:patientId/invoices',
        loadComponent: () =>
          import('./feature/patients/patient-invoices-page/patient-invoices-page').then(m => m.PatientInvoicesPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        path: 'patients',
        loadComponent: () => import('./feature/patients/patients-page/patients-page').then(m => m.PatientsPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        // Ficha del paciente: página propia (antes modal) — se llega desde el listado.
        path: 'patients/:patientId',
        loadComponent: () =>
          import('./feature/patients/patient-detail-page/patient-detail-page').then(m => m.PatientDetailPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        path: 'services',
        loadComponent: () => import('./feature/services/services-page/services-page').then(m => m.ServicesPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        // Fase 8: facturación del tenant.
        path: 'invoices',
        loadComponent: () => import('./feature/invoices/invoices-page/invoices-page').then(m => m.InvoicesPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        // Fase 9: plantillas de notificación del tenant.
        path: 'notification-templates',
        loadComponent: () =>
          import('./feature/notification-templates/notification-templates-page/notification-templates-page')
            .then(m => m.NotificationTemplatesPage),
        canActivate: [authGuard, clinicGuard],
      },
      {
        // Fase 10: reportes operativos de la clínica.
        path: 'reports',
        loadComponent: () => import('./feature/clinic-reports/clinic-reports-page/clinic-reports-page').then(m => m.ClinicReportsPage),
        canActivate: [authGuard, clinicGuard],
      },
    ],
  },
  {
    // Wildcard — tiene que ser la última entry. Sin esto, cualquier URL
    // que no matchee ningún route de arriba (ej. tipeada a mano) no la
    // resuelve el Router, y el SSR (server.ts) cae al 404 genérico de
    // Express ("Cannot GET ...") en vez de mostrar una página propia.
    path: '**',
    loadComponent: () => import('./feature/not-found/not-found-page/not-found-page').then(m => m.NotFoundPage),
  },
];