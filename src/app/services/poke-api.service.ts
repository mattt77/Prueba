import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, ReplaySubject, retry, share, throwError, timeout, timer } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PokeApiService {
  private readonly cache = new Map<string, Observable<unknown>>();

  constructor(private http: HttpClient) {}

  get<T>(ruta: string): Observable<T> {
    const anterior = this.cache.get(ruta);
    if (anterior) {
      this.cache.delete(ruta);
      this.cache.set(ruta, anterior);
      return anterior as Observable<T>;
    }

    const peticion = this.http.get<T>(`${environment.pokeApiUrl}/${ruta}`).pipe(
      timeout(15000),
      retry({
        count: 1,
        delay: (error: unknown) =>
          error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500)
            ? timer(500)
            : throwError(() => error),
      }),
      share({ connector: () => new ReplaySubject<T>(1), resetOnComplete: false, resetOnRefCountZero: () => timer(0) }),
    );
    this.cache.set(ruta, peticion);
    if (this.cache.size > 180) {
      const primera = this.cache.keys().next();
      if (!primera.done) this.cache.delete(primera.value);
    }
    return peticion;
  }
}
