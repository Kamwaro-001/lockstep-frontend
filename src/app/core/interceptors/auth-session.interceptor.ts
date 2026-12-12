import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthSessionService } from '@core/auth/auth-session.service';
import { AuthStore, SKIP_AUTH } from '@core/auth/auth.store';

export const authSessionInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SKIP_AUTH)) {
    return next(req);
  }

  const authStore = inject(AuthStore);
  const authSession = inject(AuthSessionService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (
        !(error instanceof HttpErrorResponse) ||
        error.status !== 401 ||
        !authStore.accessToken()
      ) {
        return throwError(() => error);
      }

      if (!authStore.refreshToken()) {
        authSession.expireSession();
        return throwError(() => error);
      }

      return authSession.refresh().pipe(
        catchError((refreshError: unknown) => {
          authSession.handleRefreshFailure(refreshError);
          return throwError(() => error);
        }),
        switchMap(() => next(req)),
      );
    }),
  );
};
