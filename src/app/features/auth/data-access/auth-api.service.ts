import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { AuthStore, SKIP_AUTH } from '@core/auth/auth.store';

export interface LoginPayload {
  identifier: string;
  password: string;
  device_fp: string;
  device_key: string;
  device_name: string;
}

export interface RegisterPayload {
  handle: string;
  email: string;
  password: string;
  pin: string;
  currency: 'KES' | 'USD';
  device_fp: string;
  device_key: string;
  device_name: string;
}

export interface AuthResponse {
  user_id?: string;
  main_account_id?: string;
  access_token: string;
  refresh_token: string;
  expires_in?: number;
}

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);
  private readonly authStore = inject(AuthStore);
  private readonly baseUrl = '/v1/auth';
  private readonly skipContext = new HttpContext().set(SKIP_AUTH, true);

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/login`, payload, { context: this.skipContext })
      .pipe(
        tap((res) =>
          this.authStore.setSession(
            res.access_token,
            res.refresh_token,
            payload.identifier,
            res.expires_in,
          ),
        ),
      );
  }

  register(payload: RegisterPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/register`, payload, { context: this.skipContext })
      .pipe(
        tap((res) =>
          this.authStore.setSession(
            res.access_token,
            res.refresh_token,
            payload.handle,
            res.expires_in,
          ),
        ),
      );
  }
}
