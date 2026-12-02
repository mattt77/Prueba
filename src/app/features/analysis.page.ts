import { NavController } from '@ionic/angular';
import { IdiomaService } from '../services/idioma.service';
import { Component, signal } from '@angular/core';
import { DatePipe, PercentPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { catchError, firstValueFrom, from, map, mergeMap, of, toArray } from 'rxjs';
import { defensa, recomendar, utilidad, DatosMovimiento } from '../engines/team-analysis';
import { Equipo } from '../models/equipo.model';
import type { PokemonDetalle } from '../models/pokemon.model';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { EquipoService } from '../services/equipo.service';
import { NombresService } from '../services/nombres.service';
import { PokeApiService } from '../services/poke-api.service';
import { PokemonService } from '../services/pokemon.service';
import { TiposService } from '../services/tipos.service';
import { DatosMetajuego, FORMATOS_META, FormatoMeta, MetajuegoService } from '../services/metajuego.service';

@Component({
  selector: 'app-analysis',
  imports: [DatePipe, PercentPipe, FormsModule, IonContent, IonHeader, IonTitle, IonToolbar, TraducirPipe],
  templateUrl: './analysis.page.html',
})
export class AnalysisPage {
  equipos: Equipo[] = [];
  equipo?: Equipo;
  bloqueos: boolean[] = [];
  peso = 3;
  candidatos = '';
  formatoMeta: FormatoMeta | '' = '';
  readonly formatosMeta = FORMATOS_META;
  readonly estadisticasMeta = signal<DatosMetajuego | null>(null);
  readonly errorMeta = signal(false);
  readonly ocupado = signal(false);
  readonly error = signal(false);
  readonly inicial = signal<ReturnType<typeof defensa> | null>(null);
  readonly cobertura = signal<string[]>([]);
  readonly funciones = signal<{ nombre: string; roles: string[] }[]>([]);
  readonly opciones = signal<ReturnType<typeof recomendar>>([]);

  constructor(private equiposService: EquipoService, private tipos: TiposService,
    private pokemon: PokemonService, public nombres: NombresService, private api: PokeApiService, private idioma: IdiomaService,
    private nav: NavController, private metajuego: MetajuegoService) {}

  ionViewWillEnter() { this.equipos = this.equiposService.listar().filter((e) => e.miembros.length > 0); }

  seleccionar(id: string) {
    this.equipo = this.equipos.find((e) => e.id === id);
    this.formatoMeta = '';
    this.estadisticasMeta.set(null);
    this.errorMeta.set(false);
    this.bloqueos = this.equipo?.miembros.map(() => false) ?? [];
    this.inicial.set(null);
    this.opciones.set([]);
    this.funciones.set([]);
    this.cobertura.set([]);
  }

  aplicar(propuesta: ReturnType<typeof recomendar>[number]) {
    if (!this.equipo || this.ocupado()) return;
    const base = this.equiposService.obtener(this.equipo.id);
    if (!base || base.actualizado !== this.equipo.actualizado) { this.error.set(true); return; }
    const copia: Equipo = {
      ...base, id: crypto.randomUUID(), nombre: base.nombre + ' · ' + this.idioma.t('v2.proposal'),
      miembros: base.miembros.map((m) => ({ ...m, shiny: false })),
      historial: undefined, plantilla: false,
    };
    copia.miembros[propuesta.posicion] = this.equiposService.crearMiembro(propuesta.pokemon);
    if (!this.equiposService.guardar(copia)) { this.error.set(true); return; }
    this.opciones.set([]);
    void this.nav.navigateForward(['/tabs/tab2/equipo', copia.id]);
  }

  async analizar() {
    const equipo = this.equipo;
    if (this.ocupado() || !equipo) return;
    const tipos = equipo.miembros.map((m) => m.tipos);
    this.ocupado.set(true);
    this.error.set(false);
    this.errorMeta.set(false);
    this.estadisticasMeta.set(null);
    this.opciones.set([]);
    this.funciones.set([]);
    this.cobertura.set([]);
    try {
      await Promise.all([firstValueFrom(this.tipos.cargar()), firstValueFrom(this.nombres.cargar())]);
      const inicial = defensa(tipos, this.tipos, this.peso);
      this.inicial.set(inicial);
      const movimientos = [...new Set(equipo.miembros.flatMap((m) => m.ataques))];
      const fichas = await firstValueFrom(from(movimientos).pipe(mergeMap((m) =>
        this.api.get<DatosMovimiento>(`move/${m}`).pipe(
          map((d) => [m, d] as const), catchError(() => of(null))), 4), toArray()));
      const datos = new Map(fichas.filter((dato) => dato !== null));
      const roles = equipo.miembros.map((p) => ({ nombre: p.apodo || p.name, ...utilidad(p.ataques, datos) }));
      const ofensivos = [...new Set(roles.flatMap((r) => r.tipos))];
      this.cobertura.set(this.tipos.efectividades([]).map((t) => t.tipo).filter((tipo) =>
        ofensivos.some((m) => this.tipos.multiplicador(m, [tipo]) > 1)));
      this.funciones.set(roles);
      const ocupados = new Set(equipo.miembros.map((m) => m.name));
      const ingresados = [...new Set(this.candidatos.toLowerCase().split(',').map((p) => p.trim().replace(/\s+/g, '-')).filter(Boolean))].slice(0, 12);
      let lista: (string | number)[] = ingresados;
      const usos = new Map<string | number, number>();
      if (this.formatoMeta) {
        try {
          const datosMeta = await this.metajuego.cargar(this.formatoMeta);
          this.estadisticasMeta.set(datosMeta);
          for (const fila of datosMeta.pokemon) {
            const clave = fila.especie.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
            if (!ocupados.has(clave)) usos.set(clave, fila.uso);
          }
          if (!lista.length) lista = [...usos.keys()].slice(0, 12);
        } catch { this.errorMeta.set(true); }
      }
      if (!lista.length) {
        const tiposCandidatos = this.tipos.efectividades([]).map((e) => e.tipo).sort((a, b) =>
          inicial.sinRespuesta.filter((t) => this.tipos.multiplicador(t.tipo, [b]) < 1).length -
          inicial.sinRespuesta.filter((t) => this.tipos.multiplicador(t.tipo, [a]) < 1).length).slice(0, 4);
        const grupos = await Promise.all(tiposCandidatos.map((tipo) => firstValueFrom(this.tipos.miembros(tipo))));
        const todos = (await firstValueFrom(this.pokemon.getTodos())).filter((p) => !ocupados.has(p.name));
        lista = [...new Set(grupos.flatMap((ids) => {
          const candidatos = todos.filter((p) => ids.has(p.id));
          return [0, Math.floor(candidatos.length / 3), Math.floor(candidatos.length * 2 / 3)]
            .flatMap((i) => candidatos[i] ? [candidatos[i].id] : []);
        }))];
      }
      const resultados = await firstValueFrom(from(lista).pipe(mergeMap((id) =>
        this.pokemon.getDetalle(id).pipe(catchError(() => of(null))), 3), toArray()));
      const existentes = resultados.filter((p): p is PokemonDetalle => p !== null && !ocupados.has(p.name));
      this.error.set(resultados.some((p) => !p) || fichas.some((m) => !m));
      this.opciones.set(recomendar(tipos, existentes, this.bloqueos, this.tipos, this.peso, usos));
    } catch { this.error.set(true); }
    finally { this.ocupado.set(false); }
  }
}
