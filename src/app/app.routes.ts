import { Routes } from '@angular/router';
import { authGuard } from '@core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('@features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'wallet/budgets',
    canActivate: [authGuard],
    loadComponent: () =>
      import('@features/budgeting/pages/budgeting/budgeting.page').then((m) => m.BudgetingPage),
  },
  {
    path: 'wallet/automation',
    canActivate: [authGuard],
    loadComponent: () =>
      import('@features/automation/pages/automation/automation.page').then((m) => m.AutomationPage),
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
    path: 'wallet/lending',
    canActivate: [authGuard],
    loadComponent: () =>
      import('@features/lending/pages/lending/lending.page').then((m) => m.LendingPage),
  },
  {
    path: 'wallet/goals',
    canActivate: [authGuard],
    loadComponent: () => import('@features/goals/pages/goals/goals.page').then((m) => m.GoalsPage),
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
