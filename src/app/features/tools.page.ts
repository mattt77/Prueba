import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import type { GenerationNum } from '@smogon/calc';
import type { CampoCalculo, PokemonCalculo } from '../engines/damage-engine';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { EquipoService } from '../services/equipo.service';
import { especieShowdown } from '../utils/showdown';
import { MiembroEquipo } from '../models/equipo.model';
import { NATURALEZAS } from '../utils/competitivo';
import { NombresService } from '../services/nombres.service';

function participante(): PokemonCalculo {
  return { nombre: '', estado: '', tera: false, nivel: 100, naturaleza: 'Hardy', objeto: '', habilidad: '', velocidad: 0 };
}

@Component({
  selector: 'app-tools',
  imports: [FormsModule, IonContent, IonHeader, IonTitle, IonToolbar, TraducirPipe],
  templateUrl: './tools.page.html',
})
export class ToolsPage implements OnInit {
  lados = [participante(), participante()];
  opciones: { label: string; miembro: MiembroEquipo }[] = [];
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
  modo: 'damage' | 'speed' = 'damage';
  readonly calculando = signal(false);
  readonly error = signal(false);
  readonly resultado = signal<ReturnType<typeof import('../engines/damage-engine')['danos']>>([]);
  readonly velocidad = signal<ReturnType<typeof import('../engines/damage-engine')['compararVelocidad']> | undefined>(undefined);

  constructor(private equipos: EquipoService, public nombres: NombresService) {}

  ngOnInit() {
    this.ionViewWillEnter();
    this.nombres.cargar().subscribe({ error: () => undefined });
  }

  ionViewWillEnter() {
    this.opciones = this.equipos.listar().flatMap((e) => e.miembros.map((miembro) =>
      ({ label: `${e.nombre} · ${miembro.apodo || especieShowdown(miembro.name)}`, miembro })));
  }

  cargar(indice: number, posicion: string) {
    const m = this.opciones[Number(posicion)]?.miembro;
    if (!m) return;
    this.lados[indice] = {
      ...participante(), nombre: especieShowdown(m.name), miembro: m,
      nivel: m.nivel, naturaleza: m.naturaleza, objeto: m.objeto ?? '', habilidad: m.habilidad ?? '',
    };
    if (indice === 0) this.movimientos = m.ataques.map((a) => this.nombres.ataqueShowdown(a)).join(', ');
  }

  invertir() {
    this.lados = [this.lados[1], this.lados[0]];
    [this.vientoA, this.vientoB] = [this.vientoB, this.vientoA];
    this.movimientos = this.lados[0].miembro?.ataques.map((a) => this.nombres.ataqueShowdown(a)).join(', ') ?? '';
    this.resultado.set([]);
    this.velocidad.set(undefined);
  }

  async calcular() {
    if (this.calculando()) return;
    this.calculando.set(true);
    this.error.set(false);
    this.resultado.set([]);
    this.velocidad.set(undefined);
    try {
      const motor = await import('../engines/damage-engine');
      if (this.modo === 'speed') {
        this.velocidad.set(motor.compararVelocidad(this.lados[0], this.lados[1], this.vientoA, this.vientoB));
      } else {
        const lista = this.movimientos.split(',').map((m) => m.trim()).filter(Boolean);
        if (!lista.length || lista.length > 4) throw new Error('v2.failure');
        this.resultado.set(motor.danos(this.gen, this.lados[0], this.lados[1], lista, this.campo));
      }
    } catch { this.error.set(true); }
    finally { this.calculando.set(false); }
  }
}
