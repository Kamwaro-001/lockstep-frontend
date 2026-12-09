import { HttpInterceptorFn } from '@angular/common/http';

const IDEMPOTENT_PATHS = ['/v1/transfers', '/v1/links', '/v1/ious', '/v1/splits', '/p/'];

export const idempotencyInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'POST' || req.headers.has('Idempotency-Key')) {
    return next(req);
  }

  const requiresKey = IDEMPOTENT_PATHS.some((prefix) => req.url.includes(prefix));
  if (!requiresKey) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: {
        'Idempotency-Key': crypto.randomUUID(),
      },
    }),
  );
};
