import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, shareReplay, tap, throwError } from 'rxjs';
import { AuthStore, SKIP_AUTH } from './auth.store';

interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
}

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly http = inject(HttpClient);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  private refreshRequest$: Observable<AuthTokens> | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const accessToken = this.authStore.accessToken();
      const expiresAt = this.authStore.accessTokenExpiresAt();
      this.clearRefreshTimer();

      if (!accessToken || expiresAt === null) return;

      const refreshDelay = Math.max(0, expiresAt - Date.now() - 60_000);
      this.refreshTimer = setTimeout(() => this.refreshBeforeExpiry(), refreshDelay);
    });
  }

  refresh(): Observable<AuthTokens> {
    const refreshToken = this.authStore.refreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token is available.'));
    }

    if (!this.refreshRequest$) {
      this.refreshRequest$ = this.http
        .post<AuthTokens>(
          '/v1/auth/refresh',
          { refresh_token: refreshToken },
          { context: new HttpContext().set(SKIP_AUTH, true) },
        )
        .pipe(
          tap((tokens) =>
            this.authStore.setSession(
              tokens.access_token,
              tokens.refresh_token,
              this.authStore.handle() ?? undefined,
              tokens.expires_in,
            ),
          ),
          finalize(() => {
            this.refreshRequest$ = null;
          }),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
    }

    return this.refreshRequest$;
  }

  handleRefreshFailure(error: unknown): void {
    if (!(error instanceof HttpErrorResponse) || error.status === 400 || error.status === 401) {
      this.expireSession();
    }
  }

  expireSession(): void {
    if (!this.authStore.isAuthenticated()) return;

    this.clearRefreshTimer();
    this.authStore.clearSession();
    void this.router.navigate(['/auth/login'], {
      queryParams: { reason: 'session-expired' },
    });
  }

  private refreshBeforeExpiry(): void {
    this.refreshTimer = null;
    this.refresh().subscribe({
      error: (error: unknown) => {
        this.handleRefreshFailure(error);
        if (this.authStore.isAuthenticated()) {
          this.refreshTimer = setTimeout(() => this.refreshBeforeExpiry(), 30_000);
        }
      },
    });
  }

  private clearRefreshTimer(): void {
    if (this.refreshTimer !== null) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }
}
