import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map, Observable } from 'rxjs';

/**
 * Wraps successful REST responses in `{ success: true, data, timestamp }`
 * while preserving pre-formatted paginated envelopes that include `meta`.
 */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, unknown> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<unknown> {
    return next.handle().pipe(
      map((payload: unknown) => {
        if (
          payload &&
          typeof payload === 'object' &&
          'success' in (payload as Record<string, unknown>) &&
          'data' in (payload as Record<string, unknown>)
        ) {
          return {
            ...(payload as Record<string, unknown>),
            timestamp: new Date().toISOString(),
          };
        }
        return {
          success: true,
          data: payload,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
