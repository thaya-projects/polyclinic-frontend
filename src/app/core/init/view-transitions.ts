import { ActivatedRouteSnapshot, ViewTransitionInfo, withViewTransitions } from '@angular/router';

function leafPath(snapshot: ActivatedRouteSnapshot): string {
  let route = snapshot;
  while (route.firstChild) route = route.firstChild;
  return route.pathFromRoot.flatMap(r => r.url.map(s => s.path)).join('/');
}

// Solo cambios de página animan; filtros por query params no.
function skipSamePage({ transition, from, to }: ViewTransitionInfo): void {
  if (leafPath(from) === leafPath(to)) transition.skipTransition();
}

export const pageViewTransitions = () =>
  withViewTransitions({ skipInitialTransition: true, onViewTransitionCreated: skipSamePage });
