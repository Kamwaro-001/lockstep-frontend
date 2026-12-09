import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { idempotencyInterceptor } from './core/interceptors/idempotency.interceptor';
import { authSignatureInterceptor } from './core/interceptors/auth-signature.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([idempotencyInterceptor, authSignatureInterceptor])),
  ],
};
