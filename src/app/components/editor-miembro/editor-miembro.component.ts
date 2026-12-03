import { addIcons } from 'ionicons';
import { cubeOutline } from 'ionicons/icons';
import { environment } from '../../../environments/environment';
import { ObjetoEquipable } from '../../data/objetos-equipables';
import { buscarObjetoEquipable, OBJETOS_COMPETITIVOS } from '../../utils/objetos-equipables';
import { claveShowdown } from '../../utils/showdown';
import { PokemonDetalle } from '../../models/pokemon.model';
import { IdiomaService } from '../../services/idioma.service';
import { TIPOS } from '../../services/tipos.service';
import { estadisticasFinales, validarValores } from '../../utils/competitivo';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import {
  AlertController,
  InputCustomEvent,
  ModalController,
  RangeCustomEvent,
  SelectCustomEvent,
  ToggleCustomEvent,
} from '@ionic/angular';
import { catchError, firstValueFrom, forkJoin, map, of, switchMap } from 'rxjs';
import {
  CLAVES_STATS,
  ClaveStat,
  MAX_ATAQUES,
  MAX_EV,
  MAX_EVS_TOTAL,
  MAX_IV,
  MiembroEquipo,
} from '../../models/equipo.model';
import { EquipoService } from '../../services/equipo.service';
import { FichasService } from '../../services/fichas.service';
import { NombresService } from '../../services/nombres.service';
import { PokemonService } from '../../services/pokemon.service';

@Component({
  selector: 'app-editor-miembro',
  templateUrl: './editor-miembro.component.html',
  styleUrls: ['./editor-miembro.component.scss'],
  standalone: false,
})
export class EditorMiembroComponent implements OnInit {
  @Input() miembro!: MiembroEquipo;

  @Input() permiteTera = false;
  detalle?: PokemonDetalle;
  formas: { clave: string; etiqueta: string }[] = [];
  generos: ('M' | 'F')[] = [];
  tipos = TIPOS;
  @Input() formatoCompetitivo?: string;
  selectorObjetos = false;
  objetosFiltrados: ObjetoEquipable[] = [];
  limiteObjetos = 30;
  readonly spritesObjetosUrl = environment.spritesObjetosUrl;
  readonly spritesNoDisponibles = new Set<string>();
  guardando = false;
  campoInvalido = '';
  nombresHabilidades: Record<string, string> = {};

  claves = CLAVES_STATS;
  maxEv = MAX_EV;
  posiciones = Array.from({ length: MAX_ATAQUES }, (_, i) => i);

  slots: string[] = [];        // los 4 ataques mientras se editan ('' = vacío)
  disponibles: string[] = [];  // ataques que puede aprender
  naturalezas: string[] = [];

  eraShiny = false; // si ya era shiny al abrir el editor
  fichas = 0;

  cargando = true;
  error = false;

  constructor(
    private modalCtrl: ModalController,
    private pokemonService: PokemonService,
    private fichasService: FichasService,
    public equipoService: EquipoService,
    public nombres: NombresService,
    private alerta: AlertController,
    private idioma: IdiomaService,
    private cdr: ChangeDetectorRef
  ) { addIcons({ cubeOutline }); }

  ngOnInit() {
    this.slots = this.posiciones.map((i) => this.miembro.ataques[i] ?? '');
    this.eraShiny = this.miembro.shiny;
    this.fichas = this.fichasService.cantidad();
    this.cargar();
  }

  cargar(id: number | string = this.miembro.pokemonId) {
    this.cargando = true;
    this.error = false;

    forkJoin([
      this.pokemonService.getDetalle(id).pipe(switchMap((detalle) =>
        this.pokemonService.getEspecie(detalle.especie).pipe(
          catchError(() => of(null)),
          map((especie) => ({ detalle, especie })),
        ))),
      this.nombres.cargar(),
    ]).subscribe({
      next: ([{ detalle, especie }]) => {
        this.detalle = detalle;
        if (especie) {
          this.formas = especie.varieties.map((v) => ({
            clave: v.pokemon.name, etiqueta: this.nombres.formatear(v.pokemon.name),
          }));
          this.generos = especie.gender_rate < 0 ? [] : especie.gender_rate === 0 ? ['M'] :
            especie.gender_rate === 8 ? ['F'] : ['M', 'F'];
          if (this.miembro.genero && !this.generos.includes(this.miembro.genero)) this.miembro.genero = undefined;
        }
        this.miembro.pokemonId = detalle.id;
        this.miembro.name = detalle.name;
        this.miembro.imagen = detalle.imagen;
        this.miembro.tipos = detalle.tipos;
        if (this.miembro.habilidad && !detalle.habilidades.some((h) => h.clave === this.miembro.habilidad)) {
          this.miembro.habilidad = undefined;
        }
        this.slots = this.slots.map((a) => detalle.ataques.includes(a) ? a : '');
        for (const h of detalle.habilidades) {
          void this.nombreHabilidad(h.clave).then((nombre) => {
            this.nombresHabilidades[h.clave] = nombre;
            this.cdr.markForCheck();
          }).catch(() => undefined);
        }
        this.disponibles = [...detalle.ataques].sort((a, b) =>
          this.nombres.ataque(a).localeCompare(this.nombres.ataque(b))
        );
        this.naturalezas = this.nombres
          .clavesNaturalezas()
          .sort((a, b) =>
            this.nombres.naturaleza(a).localeCompare(this.nombres.naturaleza(b))
          );
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        this.error = true;
        this.cdr.markForCheck();
      },
    });
  }

  get evsRestantes(): number {
    const usados = CLAVES_STATS.reduce((suma, c) => suma + this.miembro.evs[c], 0);
    return MAX_EVS_TOTAL - usados;
  }

  // Se puede tocar si ya era shiny (no cuesta nada) o si hay fichas disponibles
  get puedeCambiarShiny(): boolean {
    return this.eraShiny || this.fichas > 0;
  }

  // Opciones de un lugar: todos los ataques menos los elegidos en los otros lugares
  opciones(posicion: number): string[] {
    const elegidosEnOtros = this.slots.filter((a, i) => a && i !== posicion);
    return this.disponibles.filter((a) => !elegidosEnOtros.includes(a));
  }

  cambiarNivel(ev: RangeCustomEvent) {
    this.miembro.nivel = Number(ev.detail.value);
  }

  cambiarNaturaleza(ev: SelectCustomEvent) {
    this.miembro.naturaleza = ev.detail.value;
  }

  cambiarShiny(ev: ToggleCustomEvent) {
    this.miembro.shiny = ev.detail.checked;
  }

  cambiarAtaque(posicion: number, ev: SelectCustomEvent) {
    this.slots[posicion] = ev.detail.value ?? '';
  }

  cambiarEv(clave: ClaveStat, ev: RangeCustomEvent) {
    const pedido = Number(ev.detail.value);
    const maximoPosible = this.evsRestantes + this.miembro.evs[clave];
    const valor = Math.max(0, Math.min(pedido, maximoPosible, MAX_EV));
    this.campoInvalido = valor !== pedido ? 'miembro.errorValores' : '';
    this.miembro.evs[clave] = valor;
    ev.target.value = valor; // si se pasó del total, la barra vuelve al máximo permitido
  }

  cambiarIv(clave: ClaveStat, ev: InputCustomEvent) {
    this.campoInvalido = ev.detail.value === '' || !Number.isInteger(Number(ev.detail.value)) ||
      Number(ev.detail.value) < 0 || Number(ev.detail.value) > MAX_IV ? 'miembro.errorValores' : '';
    const numero = Math.round(Number(ev.detail.value));
    const valor = isNaN(numero) ? 0 : Math.min(Math.max(numero, 0), MAX_IV);
    this.miembro.ivs[clave] = valor;
    ev.target.value = valor; // corrige valores fuera de 0-31
  }

  get finales() {
    return this.detalle ? estadisticasFinales(this.detalle.stats, this.miembro) : [];
  }

  get objetoSeleccionado() {
    return this.miembro.objeto ? buscarObjetoEquipable(this.miembro.objeto) : undefined;
  }

  get nombreObjetoActual(): string {
    const actual = this.objetoSeleccionado;
    if (actual) return this.nombreObjeto(actual);
    return this.miembro.objeto ? this.nombres.formatear(this.miembro.objeto) : this.idioma.t('miembro.sinObjeto');
  }

  nombreObjeto(objeto: ObjetoEquipable): string {
    return this.idioma.idioma === 'es' ? objeto.es ?? objeto.en : objeto.en;
  }

  objetoProhibido(objeto: ObjetoEquipable | undefined): boolean {
    return !!(this.formatoCompetitivo && objeto?.prohibido?.includes(this.formatoCompetitivo));
  }

  alternarObjetos() {
    this.selectorObjetos = !this.selectorObjetos;
    if (this.selectorObjetos) this.filtrarObjetos('');
  }

  filtrarObjetos(texto: string) {
    const consulta = claveShowdown(texto);
    const collator = new Intl.Collator(this.idioma.idioma);
    const equipado = this.objetoSeleccionado;
    const actual = !consulta && equipado?.competitivo ? equipado : undefined;
    this.limiteObjetos = 30;
    this.objetosFiltrados = OBJETOS_COMPETITIVOS.filter((objeto) =>
      objeto !== actual && [objeto.clave, objeto.en, objeto.es].some((opcion) => opcion && claveShowdown(opcion).includes(consulta)),
    ).sort((a, b) => collator.compare(this.nombreObjeto(a), this.nombreObjeto(b)));
    if (actual) this.objetosFiltrados.unshift(actual);
  }

  elegirObjeto(objeto?: ObjetoEquipable) {
    this.miembro.objeto = objeto?.clave;
    this.selectorObjetos = false;
  }

  private async nombreHabilidad(clave: string) {
    const respuesta = await firstValueFrom(this.pokemonService.getNombre('ability', clave));
    return respuesta.names.find((n) => n.language.name === this.idioma.idioma)?.name ??
      respuesta.names.find((n) => n.language.name === 'en')?.name ?? this.nombres.formatear(clave);
  }

  async guardar() {
    if (this.guardando || !validarValores(this.miembro)) return;
    this.guardando = true;
    try {
      if (this.miembro.shiny && !this.eraShiny) {
        const alerta = await this.alerta.create({
          header: this.idioma.t('editor.confirmarFicha'),
          buttons: [
            { text: this.idioma.t('comun.cancelar'), role: 'cancel' },
            { text: this.idioma.t('comun.guardar'), role: 'confirm' },
          ],
        });
        await alerta.present();
        if ((await alerta.onDidDismiss()).role !== 'confirm') return;
      }
      this.miembro.ataques = this.slots.filter((a) => a);
      await this.modalCtrl.dismiss(this.miembro, 'guardado');
    } finally {
      this.guardando = false;
      this.cdr.markForCheck();
    }
  }

  cancelar() {
    this.modalCtrl.dismiss(null, 'cancel');
  }
}
