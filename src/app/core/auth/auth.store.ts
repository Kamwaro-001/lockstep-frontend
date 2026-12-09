import { HttpContextToken } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';

export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly _accessToken = signal<string | null>(sessionStorage.getItem('ls_access_token'));
  private readonly _refreshToken = signal<string | null>(localStorage.getItem('ls_refresh_token'));
  readonly handle = signal<string | null>(localStorage.getItem('ls_handle'));

  readonly accessToken = this._accessToken.asReadonly();
  readonly refreshToken = this._refreshToken.asReadonly();
  readonly isAuthenticated = computed(() => !!this._accessToken());

  setSession(accessToken: string, refreshToken: string, handle?: string): void {
    this._accessToken.set(accessToken);
    this._refreshToken.set(refreshToken);
    sessionStorage.setItem('ls_access_token', accessToken);
    localStorage.setItem('ls_refresh_token', refreshToken);
    if (handle) {
      this.handle.set(handle);
      localStorage.setItem('ls_handle', handle);
    }
  }

  clearSession(): void {
    this._accessToken.set(null);
    this._refreshToken.set(null);
    sessionStorage.removeItem('ls_access_token');
    localStorage.removeItem('ls_refresh_token');
  }
}
