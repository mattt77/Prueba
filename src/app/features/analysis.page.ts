import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { catchError, firstValueFrom, from, mergeMap, of, toArray } from 'rxjs';
import { defensa, recomendar } from '../engines/team-analysis';
import { Equipo } from '../models/equipo.model';
import type { PokemonDetalle } from '../models/pokemon.model';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { EquipoService } from '../services/equipo.service';
import { NombresService } from '../services/nombres.service';
import { PokemonService } from '../services/pokemon.service';
import { TiposService } from '../services/tipos.service';

@Component({
  selector: 'app-analysis',
  imports: [FormsModule, IonContent, IonHeader, IonTitle, IonToolbar, TraducirPipe],
  templateUrl: './analysis.page.html',
})
export class AnalysisPage {
  equipos: Equipo[] = [];
  equipo?: Equipo;
  bloqueos: boolean[] = [];
  peso = 3;
  candidatos = '';
  readonly ocupado = signal(false);
  readonly error = signal(false);
  readonly inicial = signal<ReturnType<typeof defensa> | null>(null);
  readonly opciones = signal<ReturnType<typeof recomendar>>([]);

  constructor(private equiposService: EquipoService, private tipos: TiposService,
    private pokemon: PokemonService, public nombres: NombresService) {}

  ionViewWillEnter() { this.equipos = this.equiposService.listar().filter((e) => e.miembros.length > 0); }

  seleccionar(id: string) {
    this.equipo = this.equipos.find((e) => e.id === id);
    this.bloqueos = this.equipo?.miembros.map(() => false) ?? [];
    this.inicial.set(null);
    this.opciones.set([]);
  }

  async analizar() {
    const equipo = this.equipo;
    if (this.ocupado() || !equipo) return;
    const tipos = equipo.miembros.map((m) => m.tipos);
    this.ocupado.set(true);
    this.error.set(false);
    this.opciones.set([]);
    try {
      await Promise.all([firstValueFrom(this.tipos.cargar()), firstValueFrom(this.nombres.cargar())]);
      const inicial = defensa(tipos, this.tipos, this.peso);
      this.inicial.set(inicial);
      const ocupados = new Set(equipo.miembros.map((m) => m.name));
      const ingresados = [...new Set(this.candidatos.toLowerCase().split(',').map((p) => p.trim().replace(/\s+/g, '-')).filter(Boolean))].slice(0, 12);
      let lista: (string | number)[] = ingresados;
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
      this.error.set(resultados.some((p) => !p));
      this.opciones.set(recomendar(tipos, existentes, this.bloqueos, this.tipos, this.peso));
    } catch { this.error.set(true); }
    finally { this.ocupado.set(false); }
  }
}
