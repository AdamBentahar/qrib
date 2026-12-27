import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { map } from 'rxjs';

type RenameKey = (key: string) => string;

const toCamelCase: RenameKey = (key) =>
  key.replace(/_([a-z0-9])/g, (_, character: string) => character.toUpperCase());

const toSnakeCase: RenameKey = (key) =>
  key.replace(/[A-Z]/g, (character) => `_${character.toLowerCase()}`);

export function renameKeys(value: unknown, rename: RenameKey): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => renameKeys(item, rename));
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [rename(key), renameKeys(item, rename)]),
    );
  }
  return value;
}

/** The API speaks snake_case, like Ruby. The app speaks camelCase, like TypeScript. */
export const caseInterceptor: HttpInterceptorFn = (request, next) =>
  next(request.clone({ body: renameKeys(request.body, toSnakeCase) })).pipe(
    map((event) =>
      event instanceof HttpResponse
        ? event.clone({ body: renameKeys(event.body, toCamelCase) })
        : event,
    ),
  );
