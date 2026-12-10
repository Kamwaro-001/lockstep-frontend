import { Routes } from '@angular/router';
import { authGuard } from '@core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('@features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'wallet',
    canActivate: [authGuard],
    loadComponent: () =>
      import('@features/ledger/pages/dashboard/dashboard.page').then((m) => m.DashboardPage),
  },
  {
    path: 'wallet/links',
    canActivate: [authGuard],
    loadComponent: () =>
      import('@features/links/pages/links-manager/links-manager.page').then(
        (m) => m.LinksManagerPage,
      ),
  },
  {
    path: 'pay/:code',
    loadComponent: () =>
      import('@features/links/pages/public-checkout/public-checkout.page').then(
        (m) => m.PublicCheckoutPage,
      ),
  },
  {
    path: '',
    redirectTo: 'wallet',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'wallet',
  },
];
