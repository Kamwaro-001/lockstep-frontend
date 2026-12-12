import { HttpContextToken } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';

export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

function storedAccessTokenExpiry(): number | null {
  const expiry = Number(sessionStorage.getItem('ls_access_token_expires_at'));
  return Number.isFinite(expiry) && expiry > 0 ? expiry : null;
}

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly _accessToken = signal<string | null>(sessionStorage.getItem('ls_access_token'));
  private readonly _refreshToken = signal<string | null>(localStorage.getItem('ls_refresh_token'));
  private readonly _accessTokenExpiresAt = signal<number | null>(storedAccessTokenExpiry());
  readonly handle = signal<string | null>(localStorage.getItem('ls_handle'));

  readonly accessToken = this._accessToken.asReadonly();
  readonly refreshToken = this._refreshToken.asReadonly();
  readonly accessTokenExpiresAt = this._accessTokenExpiresAt.asReadonly();
  readonly isAuthenticated = computed(() => !!this._accessToken());

  setSession(accessToken: string, refreshToken: string, handle?: string, expiresIn?: number): void {
    this._accessToken.set(accessToken);
    this._refreshToken.set(refreshToken);
    sessionStorage.setItem('ls_access_token', accessToken);
    localStorage.setItem('ls_refresh_token', refreshToken);
    const expiresAt =
      typeof expiresIn === 'number' && Number.isFinite(expiresIn) && expiresIn > 0
        ? Date.now() + expiresIn * 1000
        : null;
    this._accessTokenExpiresAt.set(expiresAt);
    if (expiresAt) {
      sessionStorage.setItem('ls_access_token_expires_at', expiresAt.toString());
    } else {
      sessionStorage.removeItem('ls_access_token_expires_at');
    }
    if (handle) {
      this.handle.set(handle);
      localStorage.setItem('ls_handle', handle);
    }
  }

  clearSession(): void {
    this._accessToken.set(null);
    this._refreshToken.set(null);
    this._accessTokenExpiresAt.set(null);
    this.handle.set(null);
    sessionStorage.removeItem('ls_access_token');
    sessionStorage.removeItem('ls_access_token_expires_at');
    localStorage.removeItem('ls_refresh_token');
    localStorage.removeItem('ls_handle');
  }
}
