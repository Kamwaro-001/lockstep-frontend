import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthStore, SKIP_AUTH } from '@core/auth/auth.store';
import { DeviceCryptoService } from '@core/auth/device-crypto.service';

export const authSignatureInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SKIP_AUTH) || req.url.includes('/v1/auth/')) {
    return next(req);
  }

  const authStore = inject(AuthStore);
  const cryptoService = inject(DeviceCryptoService);

  const url = new URL(req.url, window.location.origin);
  const timestamp = Math.floor(Date.now() / 1000).toString();

  return from(cryptoService.signRequest(req.method, url.pathname, timestamp)).pipe(
    switchMap((signature) => {
      const headers: Record<string, string> = {
        'X-Timestamp': timestamp,
        'X-Device-Signature': signature,
      };

      const token = authStore.accessToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      return next(req.clone({ setHeaders: headers }));
    }),
  );
};
