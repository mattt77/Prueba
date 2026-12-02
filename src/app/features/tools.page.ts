import { LogrosService } from '../services/logros.service';
import { TIPOS } from '../services/tipos.service';
import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { DatePipe, PercentPipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import type { GenerationNum } from '@smogon/calc';
import type { PeticionCalculo, ResultadoCalculo } from '../engines/damage-protocol';
import type { CampoCalculo, PokemonCalculo } from '../engines/damage-engine';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { NaturalezaConEfectoPipe } from '../pipes/naturaleza-con-efecto.pipe';
import { EquipoService } from '../services/equipo.service';
import { especieShowdown } from '../utils/showdown';
import { CLAVES_STATS, ClaveStat, Equipo, MiembroEquipo, Stats } from '../models/equipo.model';
import { NATURALEZAS } from '../utils/competitivo';
import { NombresService } from '../services/nombres.service';
import { DatosMetajuego, FORMATOS_META, FormatoMeta, MetajuegoService, UsoPokemon } from '../services/metajuego.service';

function deMiembro(m: MiembroEquipo): PokemonCalculo {
  return { ...participante(), nombre: especieShowdown(m.name), miembro: m,
    nivel: m.nivel, naturaleza: m.naturaleza, objeto: m.objeto ?? '', habilidad: m.habilidad ?? '' };
}

function participante(): PokemonCalculo {
  return { nombre: '', estado: '', tera: false, nivel: 100, naturaleza: 'hardy', objeto: '', habilidad: '', velocidad: 0 };
}

@Component({
  selector: 'app-tools',
  imports: [DatePipe, PercentPipe, FormsModule, IonContent, IonHeader, IonTitle, IonToolbar, TraducirPipe, NaturalezaConEfectoPipe],
  templateUrl: './tools.page.html',
})
export class ToolsPage implements OnInit, OnDestroy {
  lados = [participante(), participante()];
  opciones: { label: string; miembro: MiembroEquipo }[] = [];
  grupos: Equipo[] = [];
  grupo = '';
  formatoMeta: FormatoMeta = 'gen9ou';
  readonly formatosMeta = FORMATOS_META;
  readonly estadisticasMeta = signal<DatosMetajuego | null>(null);
  readonly cargandoMeta = signal(false);
  readonly errorMeta = signal(false);
  naturalezas = NATURALEZAS;
  generaciones: GenerationNum[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  gen: GenerationNum = 9;
  movimientos = '';
  campo: CampoCalculo = {
    clima: '', terreno: '', reflect: false, lightScreen: false, veil: false,
    rocks: false, spikes: 0, helping: false, crit: false, doubles: false,
  };
  readonly modificadores = ['reflect', 'lightScreen', 'veil', 'rocks', 'helping', 'crit', 'doubles'] as const;
  vientoA = false;
  vientoB = false;
  espacioRaro = false;
  readonly stats = CLAVES_STATS;
  readonly tipos = [...TIPOS, 'stellar'];
  readonly modos = ['damage', 'speed', 'spread', 'compare', 'threat'] as const;
  modo: PeticionCalculo['modo'] = 'damage';
  readonly variante = { objeto: '', naturaleza: 'hardy' };
  defensa: 'defense' | 'special-defense' = 'defense';
  readonly salida = signal<ResultadoCalculo | null>(null);
  private worker?: Worker;
  private reloj?: ReturnType<typeof setTimeout>;
  readonly calculando = signal(false);

  constructor(private equipos: EquipoService, public nombres: NombresService, private ruta: ActivatedRoute,
    private logros: LogrosService, private metajuego: MetajuegoService) {}

  async cargarMetajuego() {
    if (this.cargandoMeta()) return;
    this.cargandoMeta.set(true);
    this.errorMeta.set(false);
    this.estadisticasMeta.set(null);
    try { this.estadisticasMeta.set(await this.metajuego.cargar(this.formatoMeta)); }
    catch { this.errorMeta.set(true); }
    finally { this.cargandoMeta.set(false); }
  }

  prepararAmenaza(pokemon: UsoPokemon, movimiento: string, formato: FormatoMeta) {
    this.cancelar();
    this.lados[0] = { ...participante(), nombre: pokemon.especie,
      nivel: formato === 'gen9vgc2025' ? 50 : 100 };
    this.gen = Number(formato[3]) as GenerationNum;
    this.movimientos = movimiento;
    this.salida.set(null);
  }

  ngOnInit() {
    this.ionViewWillEnter();
    this.nombres.cargar().subscribe({ error: () => undefined });
  }

  ionViewWillEnter() {
    const solicitado = this.ruta.snapshot.queryParamMap.get('modo');
    if (solicitado === 'damage' || solicitado === 'speed' || solicitado === 'spread' ||
      solicitado === 'compare' || solicitado === 'threat') this.cambiarModo(solicitado);
    this.grupos = this.equipos.listar().filter((e) => e.miembros.length);
    this.opciones = this.grupos.flatMap((e) => e.miembros.map((miembro) =>
      ({ label: `${e.nombre} · ${miembro.apodo || especieShowdown(miembro.name)}`, miembro })));
  }

  cargar(indice: number, posicion: string) {
    const m = this.opciones[Number(posicion)]?.miembro;
    if (!m) return;
    this.lados[indice] = deMiembro(m);
    if (indice === 0) this.movimientos = m.ataques.map((a) => this.nombres.ataqueShowdown(a)).join(', ');
  }

  invertir() {
    this.lados = [this.lados[1], this.lados[0]];
    [this.vientoA, this.vientoB] = [this.vientoB, this.vientoA];
    this.movimientos = this.lados[0].miembro?.ataques.map((a) => this.nombres.ataqueShowdown(a)).join(', ') ?? '';
    this.salida.set(null);
  }

  ajustar(lado: PokemonCalculo, grupo: 'evs' | 'ivs' | 'etapas', clave: ClaveStat, valor: number | null) {
    if (grupo === 'etapas') {
      lado.etapas = { ...lado.etapas, [clave]: valor ?? 0 };
      return;
    }
    const porDefecto = grupo === 'evs' ? 0 : 31;
    const original = lado[grupo] ?? lado.miembro?.[grupo] ?? Object.fromEntries(
      CLAVES_STATS.map((clave) => [clave, porDefecto]),
    ) as Stats;
    lado[grupo] = { ...original, [clave]: valor ?? porDefecto };
  }

  cambiarModo(modo: PeticionCalculo['modo']) {
    this.cancelar();
    this.modo = modo;
    this.salida.set(null);
  }

  cancelar() {
    clearTimeout(this.reloj);
    this.worker?.terminate();
    this.worker = undefined;
    this.calculando.set(false);
  }

  ngOnDestroy() { this.cancelar(); }
  ionViewWillLeave() { this.cancelar(); }

  calcular() {
    if (this.calculando()) return;
    const lista = this.movimientos.split(',').map((m) => m.trim()).filter(Boolean);
    this.salida.set(null);
    const equipo = this.grupos.find((e) => e.id === this.grupo)?.miembros.map(deMiembro) ?? [];
    if (this.modo === 'threat' && !equipo.length) {
      this.salida.set({ tipo: 'error', mensaje: 'v2.threatTeam' });
      return;
    }
    if (this.modo !== 'speed' && (!lista.length || lista.length > 4 || (this.modo === 'spread' && lista.length !== 1))) {
      this.salida.set({ tipo: 'error', mensaje: 'v2.failure' });
      return;
    }
    this.calculando.set(true);
    try {
      const worker = this.worker ??= new Worker(new URL('../workers/damage.worker', import.meta.url), { type: 'module' });
      worker.onmessage = ({data}: MessageEvent<ResultadoCalculo>) => {
        clearTimeout(this.reloj);
        this.salida.set(data);
        if (data.tipo !== 'error') this.logros.calcular();
        this.calculando.set(false);
      };
      const fallo = () => {
        this.cancelar();
        this.salida.set({ tipo: 'error', mensaje: 'v2.failure' });
      };
      worker.onerror = fallo;
      this.reloj = setTimeout(fallo, 30_000);
      worker.postMessage({
        modo: this.modo, gen: this.gen, atacante: this.lados[0], defensor: this.lados[1], equipo, movimientos: lista,
        campo: this.campo, vientoA: this.vientoA, vientoB: this.vientoB, defensa: this.defensa, variante: this.variante,
      } satisfies PeticionCalculo);
    } catch {
      this.cancelar();
      this.salida.set({ tipo: 'error', mensaje: 'v2.failure' });
    }
  }
}
