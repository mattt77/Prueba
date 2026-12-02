import { DescargaGeneracionService } from '../services/descarga-generacion.service';
import { ConsultasService } from '../services/consultas.service';
import { Component, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { FichaFormato, FORMATOS, PeticionBatalla, RespuestaBatalla } from '../engines/battle-protocol';
import { NombreApi, ReferenciaApi } from '../models/poke-api.model';
import { TraducirPipe } from '../pipes/traducir.pipe';
import { IdiomaService } from '../services/idioma.service';
import { NombresService } from '../services/nombres.service';
import { PokeApiService } from '../services/poke-api.service';

type Recurso = 'move' | 'ability' | 'item';
interface Ficha {
  name: string;
  names: NombreApi[];
  effect_entries?: { effect: string; language: ReferenciaApi }[];
  flavor_text_entries?: { flavor_text?: string; text?: string; language: ReferenciaApi }[];
  type?: ReferenciaApi;
  damage_class?: ReferenciaApi;
  generation?: ReferenciaApi;
  category?: ReferenciaApi;
  sprites?: { default: string };
  power?: number;
  accuracy?: number;
  pp?: number;
  priority?: number;
  pokemon?: { pokemon: ReferenciaApi; is_hidden: boolean }[];
  learned_by_pokemon?: ReferenciaApi[];
}

@Component({
  selector: 'app-encyclopedia',
  imports: [FormsModule, IonHeader, IonTitle, IonToolbar, IonContent, TraducirPipe],
  templateUrl: './encyclopedia.page.html',
})
export class EncyclopediaPage {
  readonly formatos = FORMATOS;
  readonly grupos = [
    { id: 'move', label: 'v2.moves' }, { id: 'ability', label: 'v2.abilities' },
    { id: 'item', label: 'v2.items' }, { id: 'format', label: 'v2.formats' },
  ] as const;
  grupo: Recurso | 'format' = 'move';
  consulta = '';
  readonly ficha = signal<Ficha | undefined>(undefined);
  readonly regla = signal<FichaFormato | undefined>(undefined);
  readonly mensajeDescarga = signal('');
  readonly ocupado = signal(false);
  readonly error = signal(false);

  constructor(private api: PokeApiService, public nombres: NombresService, private idioma: IdiomaService, private ruta: ActivatedRoute, private consultas: ConsultasService, private descarga: DescargaGeneracionService) {}

  ionViewWillEnter() {
    const clase = this.ruta.snapshot.queryParamMap.get('clase');
    const consulta = this.ruta.snapshot.queryParamMap.get('consulta');
    if ((clase === 'move' || clase === 'ability' || clase === 'item' || clase === 'format') && consulta) {
      this.grupo = clase;
      this.consulta = consulta;
      void this.abrir(consulta);
    }
  }

  elegir() {
    this.mensajeDescarga.set('');
    this.ficha.set(undefined);
    this.regla.set(undefined);
    this.error.set(false);
    this.consulta = '';
  }

  async abrir(valor = this.consulta) {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.mensajeDescarga.set('');
    this.ficha.set(undefined);
    this.regla.set(undefined);
    this.error.set(false);
    try {
      if (this.grupo === 'format') {
        if (!FORMATOS.some((f) => f.id === valor)) throw new Error();
        const formato = await this.leerFormato(valor);
        this.regla.set(formato);
        this.consultas.registrar('format', valor, formato.nombre);
      } else {
        const slug = valor.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()
          .replace(/[^0-9a-z]+/g, '-').replace(/^-|-$/g, '');
        if (!slug || slug.length > 80) throw new Error();
        const clase = this.grupo;
        const ficha = await firstValueFrom(this.api.get<Ficha>(`${clase}/${encodeURIComponent(slug)}`));
        this.ficha.set(ficha);
        this.consultas.registrar(clase, ficha.name, this.nombre(ficha));
      }
    } catch { this.error.set(true); }
    finally { this.ocupado.set(false); }
  }

  async guardarOffline() {
    const ficha = this.ficha();
    if (!ficha || this.grupo === 'format' || this.ocupado()) return;
    this.ocupado.set(true);
    try {
      await this.descarga.guardarEntrada(this.grupo, ficha.name, this.nombre(ficha), ficha);
      this.mensajeDescarga.set('download.entrySaved');
    } catch { this.mensajeDescarga.set('download.storage'); }
    finally { this.ocupado.set(false); }
  }

  private leerFormato(formato: string): Promise<FichaFormato> {
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL('../workers/battle.worker', import.meta.url), { type: 'module' });
      const cerrar = () => { clearTimeout(timeout); worker.terminate(); };
      const timeout = setTimeout(() => { cerrar(); reject(new Error()); }, 35_000);
      worker.onmessage = ({ data }: MessageEvent<RespuestaBatalla>) => {
        cerrar();
        if (data.tipo === 'format') resolve(data.ficha);
        else reject(new Error());
      };
      worker.onerror = () => { cerrar(); reject(new Error()); };
      worker.postMessage({ tipo: 'format', formato } satisfies PeticionBatalla);
    });
  }

  nombre(f: Ficha) {
    return f.names.find((n) => n.language.name === this.idioma.idioma)?.name ??
      f.names.find((n) => n.language.name === 'en')?.name ?? this.nombres.formatear(f.name);
  }

  descripcion(f: Ficha) {
    const elegir = (idioma: string) => {
      const efecto = f.effect_entries?.find((e) => e.language.name === idioma);
      const sabor = f.flavor_text_entries?.find((e) => e.language.name === idioma);
      return efecto?.effect ?? sabor?.flavor_text ?? sabor?.text;
    };
    return (elegir(this.idioma.idioma) ?? elegir('en'))?.replace(/\s+/g, ' ');
  }
}
