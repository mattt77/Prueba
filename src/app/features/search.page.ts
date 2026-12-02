import { ConsultasService } from '../services/consultas.service';
import type { ConsultaReciente } from '../services/almacenamiento.service';
import { Component, OnDestroy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { catchError, concat, debounceTime, distinctUntilChanged, forkJoin, map, of, Subject, switchMap } from 'rxjs';
import { FORMATOS } from '../engines/battle-protocol';
import type { ListaApi } from '../models/poke-api.model';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { IdiomaService } from '../services/idioma.service';
import { EquipoService } from '../services/equipo.service';
import { NombresService } from '../services/nombres.service';
import { PokeApiService } from '../services/poke-api.service';
import { PokemonService } from '../services/pokemon.service';
import { TIPOS } from '../services/tipos.service';

interface Resultado { nombre: string; ruta: string; parametros?: Record<string, string> }
interface Grupo { clave: string; resultados: Resultado[] }
interface EstadoBusqueda { grupos: Grupo[]; cargando: boolean; parcial: boolean }

function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase().replaceAll('-', ' ');
}

@Component({
  selector: 'app-search',
  imports: [RouterLink, IonHeader, IonTitle, IonToolbar, IonContent, TraducirPipe],
  template: `
    <ion-header><ion-toolbar color="danger"><ion-title>{{ 'globalSearch.title' | t }}</ion-title></ion-toolbar></ion-header>
    <ion-content>
      <main class="ultimate-workbench">
        <label>{{ 'globalSearch.title' | t }}
          <input #consulta (input)="buscar.next(consulta.value)" type="search" maxlength="70" />
        </label>
        @if (!consulta.value.trim() && recientes().length) {
          <section class="workbench-card">
            <h2>{{ 'globalSearch.recent' | t }}</h2>
            @for (c of recientes(); track c.clase + c.clave) {
              <div class="workbench-actions">
                <a [routerLink]="c.clase === 'pokemon' ? '/tabs/tab1' : '/tabs/encyclopedia'" [queryParams]="parametros(c)">{{ c.nombre }}</a>
                <button type="button" (click)="borrar(c)" [attr.aria-label]="('comun.eliminar' | t) + ' ' + c.nombre">{{ 'comun.eliminar' | t }}</button>
              </div>
            }
            <button type="button" (click)="borrar()">{{ 'globalSearch.clear' | t }}</button>
          </section>
        }
        @if (errorHistorial()) { <p role="alert">{{ 'download.storage' | t }}</p> }
        @if (estado().cargando) { <p role="status">{{ 'comun.cargando' | t }}…</p> }
        @if (estado().parcial) { <p role="status">{{ 'globalSearch.partial' | t }}</p> }
        @for (grupo of estado().grupos; track grupo.clave) {
          @if (grupo.resultados.length) {
            <section class="workbench-card">
              <h2>{{ grupo.clave | t }}</h2>
              <nav class="workbench-links">
                @for (r of grupo.resultados; track r.nombre) {
                  <a [routerLink]="r.ruta" [queryParams]="r.parametros ?? null">{{ r.nombre | t }}</a>
                }
              </nav>
            </section>
          }
        }
        @if (consulta.value.trim().length >= 2 && !estado().cargando && sinCoincidencias()) {
          <p>{{ 'globalSearch.empty' | t }}</p>
        }
      </main>
    </ion-content>
  `,
})
export class SearchPage implements OnDestroy {
  readonly recientes = signal<ConsultaReciente[]>([]);
  readonly errorHistorial = signal(false);
  readonly buscar = new Subject<string>();
  readonly estado = signal<EstadoBusqueda>({ grupos: [], cargando: false, parcial: false });
  private readonly busqueda = this.buscar.pipe(map(normalizar), debounceTime(180), distinctUntilChanged(),
    switchMap((q) => {
      if (q.length < 2) return of({ grupos: [], cargando: false, parcial: false });
      const coincide = (s: string) => normalizar(s).includes(q);
      const local: Grupo[] = [
        { clave: 'tabs.equipo', resultados: this.equipos.listar().filter((e) => coincide(e.nombre)).slice(0, 8)
          .map((e) => ({ nombre: e.nombre, ruta: '/tabs/tab2/equipo/' + e.id })) },
        { clave: 'tipos.titulo', resultados: TIPOS.filter((t) => coincide(t) || coincide(this.nombres.tipo(t))).slice(0, 8)
          .map((t) => ({ nombre: this.nombres.tipo(t), ruta: '/tabs/tab1', parametros: { tipo: t } })) },
        { clave: 'v2.formats', resultados: FORMATOS.filter((f) => coincide(f.name) || coincide(f.id)).slice(0, 8)
          .map((f) => ({ nombre: f.name, ruta: '/tabs/encyclopedia', parametros: { clase: 'format', consulta: f.id } })) },
        { clave: 'v2.tools', resultados: ['v2.damage', 'v2.speed', 'v2.spread', 'v2.compare', 'v2.threat', 'battle.title']
          .filter((clave) => coincide(this.idioma.t(clave))).map((clave) =>
            ({ nombre: clave, ruta: clave === 'battle.title' ? '/tabs/battle' : '/tabs/tools',
              parametros: { modo: clave.split('.')[1] } })) },
      ];
      const remoto = <T>(datos: import('rxjs').Observable<T>, vacio: T) => datos.pipe(
        map((valor) => ({ valor, fallo: false })), catchError(() => of({ valor: vacio, fallo: true })));
      const consulta = forkJoin({
        pokemon: remoto(this.pokemon.getTodos(), []),
        recursos: forkJoin((['move', 'ability', 'item'] as const).map((clase) =>
          remoto(this.api.get<ListaApi>(`${clase}?limit=2500`).pipe(map((r) => r.results)), []).pipe(
            map((r) => ({ ...r, clase }))))),
      }).pipe(map(({ pokemon, recursos }) => ({
        cargando: false, parcial: pokemon.fallo || recursos.some((r) => r.fallo),
        grupos: [
          { clave: 'tabs.pokedex', resultados: pokemon.valor.filter((p) =>
              coincide(p.name) || String(p.id) === q.replace(/^#/, '')).slice(0, 8).map((p) =>
              ({ nombre: this.nombres.formatear(p.name), ruta: '/tabs/tab1',
                parametros: { ficha: String(p.id), nombre: p.name } })) },
          ...recursos.map(({ clase, valor }) => ({
            clave: { move: 'v2.moves', ability: 'v2.abilities', item: 'v2.items' }[clase],
            resultados: valor.filter((r) => coincide(r.name) || (clase === 'move' && coincide(this.nombres.ataque(r.name))))
              .slice(0, 8).map((r) => ({
                nombre: clase === 'move' ? this.nombres.ataque(r.name) : this.nombres.formatear(r.name),
                ruta: '/tabs/encyclopedia', parametros: { clase, consulta: r.name },
              })),
          })),
          ...local,
        ],
      })));
      return concat(of({ grupos: local, cargando: true, parcial: false }), consulta);
    }),
  ).subscribe((estado) => this.estado.set(estado));

  constructor(private api: PokeApiService, private pokemon: PokemonService, private equipos: EquipoService,
    private nombres: NombresService, private idioma: IdiomaService, private historial: ConsultasService) {
    this.nombres.cargar().subscribe({ error: () => undefined });
  }

  ionViewWillEnter() { this.recientes.set(this.historial.listar()); }

  parametros(c: ConsultaReciente) {
    return c.clase === 'pokemon'
      ? { ficha: c.clave, nombre: c.nombre }
      : { clase: c.clase, consulta: c.clave };
  }

  borrar(c?: ConsultaReciente) {
    this.errorHistorial.set(false);
    try {
      this.historial.quitar(c?.clase, c?.clave);
      this.recientes.set(this.historial.listar());
    } catch { this.errorHistorial.set(true); }
  }

  sinCoincidencias() { return !this.estado().grupos.some((g) => g.resultados.length); }

  ngOnDestroy() { this.busqueda.unsubscribe(); }
}
