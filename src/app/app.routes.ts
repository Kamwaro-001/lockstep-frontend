import { Routes } from '@angular/router';
import { HomePage } from './features/home/home-page';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  // {
  //   path: '',
  //   component: HomePage,
  //   pathMatch: 'full'
  // },
  // {
  //   path: '**',
  //   redirectTo: ''
  // }
  // {
  //   path: '',
  //   loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  // },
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
    path: '',
    redirectTo: 'wallet',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'wallet',
  },
];
