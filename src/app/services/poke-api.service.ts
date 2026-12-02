import { DescargasPokemon } from '../core/descargas-pokemon';
import { CachePokemon, VIGENCIA_CACHE } from '../core/cache-pokemon';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, ReplaySubject, TimeoutError, catchError, defer, of, retry, share, switchMap, tap, throwError, timeout, timer } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PokeApiService {
  private readonly cache = new Map<string, { observable: Observable<unknown>; vence: number }>();

  constructor(private http: HttpClient, private persistente: CachePokemon, private descargas: DescargasPokemon) {}

  async limpiarCache() {
    await this.persistente.limpiar();
    this.cache.clear();
  }

  descargar<T>(ruta: string): Observable<T> {
    return this.http.get<T>(`${environment.pokeApiUrl}/${ruta}`).pipe(timeout(15_000));
  }

  invalidar() { this.cache.clear(); }

  get<T>(ruta: string): Observable<T> {
    const anterior = this.cache.get(ruta);
    if (anterior && anterior.vence > Date.now()) {
      this.cache.delete(ruta);
      this.cache.set(ruta, anterior);
      return anterior.observable as Observable<T>;
    }

    const clave = `${environment.pokeApiUrl}/${ruta}`;
    const red = this.http.get<T>(`${environment.pokeApiUrl}/${ruta}`).pipe(
      timeout(15000),
      retry({
        count: 1,
        delay: (error: unknown) =>
          error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500)
            ? timer(500)
            : throwError(() => error),
      }),
      tap((datos) => { void this.persistente.guardar(clave, datos); }),
    );
    const peticion = defer(() => this.persistente.leer(clave)).pipe(
      switchMap((entrada) => {
        if (entrada && Date.now() - entrada.fecha < VIGENCIA_CACHE) return of(entrada.datos as T);
        return defer(() => this.descargas.leer(ruta)).pipe(switchMap((guardada) =>
          guardada !== undefined ? of(guardada as T) : red.pipe(catchError((error: unknown) => {
          const transitorio = error instanceof TimeoutError ||
            (error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500));
          return entrada && transitorio ? of(entrada.datos as T) : throwError(() => error);
        }))));
      }),
      share({ connector: () => new ReplaySubject<T>(1), resetOnComplete: false, resetOnRefCountZero: () => timer(0) }),
    );
    this.cache.set(ruta, { observable: peticion, vence: Date.now() + VIGENCIA_CACHE });
    if (this.cache.size > 180) {
      const primera = this.cache.keys().next();
      if (!primera.done) this.cache.delete(primera.value);
    }
    return peticion;
  }
}
