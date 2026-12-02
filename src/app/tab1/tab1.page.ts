import { ActivatedRoute } from '@angular/router';
import { TemaService } from '../services/tema.service';
import { Subscription, catchError, forkJoin, from, map, mergeMap, of } from 'rxjs';
import { TIPOS, TiposService } from '../services/tipos.service';
import { NombresService } from '../services/nombres.service';
import { ESTILO_TIPO, quitarImagenRota } from '../utils/tipos';
import { idDeReferencia } from '../models/poke-api.model';
import { ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import {
  InfiniteScrollCustomEvent,
  IonContent,
  ModalController,
  SearchbarCustomEvent,
  SegmentCustomEvent,
} from '@ionic/angular';
import { PokemonItem } from '../models/pokemon.model';
import { PokemonService } from '../services/pokemon.service';
import { DetallePokemonComponent } from '../components/detalle-pokemon/detalle-pokemon.component';
import { addIcons } from 'ionicons';
import { language } from 'ionicons/icons';
import { IdiomaService } from '../services/idioma.service';
@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  standalone: false,
})
export class Tab1Page implements OnInit, OnDestroy {
  generaciones = [
    { id: 1, etiqueta: 'Gen I' },
    { id: 2, etiqueta: 'Gen II' },
    { id: 3, etiqueta: 'Gen III' },
    { id: 4, etiqueta: 'Gen IV' },
    { id: 5, etiqueta: 'Gen V' },
    { id: 6, etiqueta: 'Gen VI' },
    { id: 7, etiqueta: 'Gen VII' },
    { id: 8, etiqueta: 'Gen VIII' },
    { id: 9, etiqueta: 'Gen IX' },
  ];
  generacionActual = 1;
  vista = 'pokedex';
  tipos = TIPOS;
  estilo = ESTILO_TIPO;
  quitarImagenRota = quitarImagenRota;
  tipo = '';
  ordenarNombre = false;
  tiposPorId: Record<number, string[]> = {};
  private carga?: Subscription;
  private tarjetas?: Subscription;
  private adicionales = new Subscription();
  @ViewChild(IonContent) private contenido?: IonContent;
  private cuadricula?: HTMLElement;
  private desplazamiento?: HTMLElement;
  private observador?: ResizeObserver;
  desde = 0;
  private hasta = 12;
  readonly altoFila = 192;
  columnas = 2;

  @ViewChild('cuadricula') set cuadrar(ref: ElementRef<HTMLElement> | undefined) {
    this.observador?.disconnect();
    this.cuadricula = ref?.nativeElement;
    if (!this.cuadricula) return;
    if (typeof ResizeObserver !== 'undefined') {
      this.observador = new ResizeObserver(() => this.actualizarVentana());
      this.observador.observe(this.cuadricula);
    }
    void this.contenido?.getScrollElement?.().then((elemento) => {
      if (ref?.nativeElement !== this.cuadricula) return;
      this.desplazamiento = elemento;
      this.observador?.observe(elemento);
      this.actualizarVentana();
    });
  }

  pokemons: PokemonItem[] = [];
  filtrados: PokemonItem[] = [];
  mostrados = 30;
  texto = '';

  cargando = true;
  error = false;

  constructor(
    private pokemonService: PokemonService,
    private modalCtrl: ModalController,
    public idioma: IdiomaService,
    public tema: TemaService,
    private tiposService: TiposService,
    public nombres: NombresService,
    private cdr: ChangeDetectorRef,
    private ruta: ActivatedRoute
  ) {
    addIcons({ language });
  }

  ngOnInit() {
    this.cargarGeneracion(this.generacionActual);
    this.adicionales.add(this.nombres.cargar().subscribe({
      next: () => this.cdr.markForCheck(), error: () => undefined,
    }));
    this.adicionales.add(this.pokemonService.getGeneraciones().subscribe({
      next: (lista) => {
        this.generaciones = lista.map((g) => {
          const id = idDeReferencia(g);
          return { id, etiqueta: this.generaciones.find((x) => x.id === id)?.etiqueta ?? `Gen ${id}` };
        });
        this.cdr.markForCheck();
      },
      error: () => undefined,
    }));
  }

  ionViewDidEnter() {
    this.actualizarVentana();
    const params = this.ruta.snapshot.queryParamMap;
    const ficha = Number(params.get('ficha'));
    const nombre = params.get('nombre');
    const tipo = params.get('tipo');
    if (Number.isSafeInteger(ficha) && ficha > 0 && nombre && /^[a-z0-9-]{1,80}$/.test(nombre)) {
      void this.abrirDetalle({ id: ficha, name: nombre, imagen: this.pokemonService.imagen(ficha) });
    } else if (tipo && this.tipos.includes(tipo)) this.verTipo(tipo);
  }

  get visibles(): PokemonItem[] {
    return this.filtrados.slice(this.desde, this.hasta);
  }

  get espacioAntes(): number {
    return Math.floor(this.desde / this.columnas) * this.altoFila;
  }

  get altoCuadricula(): number {
    return Math.ceil(Math.min(this.mostrados, this.filtrados.length) / this.columnas) * this.altoFila;
  }

  actualizarVentana(index?: number) {
    if (!this.cuadricula || !this.desplazamiento || this.cargando || this.error || !this.cuadricula.clientWidth) return;
    const ancho = this.cuadricula.clientWidth;
    const columnas = ancho < 576 ? 2 : ancho < 768 ? 3 : ancho < 992 ? 4 : 6;
    const rect = this.cuadricula.getBoundingClientRect();
    const ventana = this.desplazamiento.getBoundingClientRect();
    const primera = index === undefined
      ? Math.max(0, Math.floor((ventana.top - rect.top) / this.altoFila))
      : Math.floor(index / columnas);
    const filas = Math.ceil(ventana.height / this.altoFila);
    const limite = Math.min(this.mostrados, this.filtrados.length);
    const desde = Math.min(Math.max(0, primera - 2) * columnas,
      Math.max(0, Math.ceil(limite / columnas) - filas) * columnas);
    const hasta = Math.min(limite, (primera + filas + 3) * columnas);
    if (desde === this.desde && hasta === this.hasta && columnas === this.columnas) return;
    this.columnas = columnas;
    this.desde = desde;
    this.hasta = hasta;
    this.cargarTiposVisibles();
    this.cdr.markForCheck();
  }

  recorrerTarjetas(evento: KeyboardEvent) {
    if (evento.key !== 'Tab') return;
    const tarjeta = (evento.target as HTMLElement).closest<HTMLButtonElement>('button[data-posicion]');
    if (!tarjeta) return;
    const pos = Number(tarjeta.dataset['posicion']);
    const siguiente = pos + (evento.shiftKey ? -1 : 1);
    if (siguiente < 0 || siguiente >= this.filtrados.length || (siguiente >= this.desde && siguiente < this.hasta)) return;
    evento.preventDefault();
    if (siguiente >= this.mostrados) this.mostrados += 30;
    this.actualizarVentana(siguiente);
    this.cdr.detectChanges();
    const destino = this.cuadricula?.querySelector<HTMLButtonElement>(`[data-posicion="${siguiente}"]`);
    if (!destino || !this.cuadricula || !this.desplazamiento) return;
    const inicio = this.cuadricula.getBoundingClientRect().top - this.desplazamiento.getBoundingClientRect().top;
    const fila = Math.floor(siguiente / this.columnas);
    this.desplazamiento.scrollTo({ top: this.desplazamiento.scrollTop + inicio + fila * this.altoFila, behavior: 'instant' });
    destino.focus({ preventScroll: true });
  }

  get hayMas(): boolean {
    return this.mostrados < this.filtrados.length;
  }

  cargarGeneracion(numero: number) {
    this.generacionActual = numero;
    this.cargando = true;
    this.error = false;

    this.carga?.unsubscribe();
    this.tarjetas?.unsubscribe();
    this.tiposPorId = {};
    this.carga = forkJoin({
      lista: numero ? this.pokemonService.getGeneracion(numero) : this.pokemonService.getTodos(),
      ids: this.tipo ? this.tiposService.miembros(this.tipo) : of(null),
    }).subscribe({
      next: ({ lista, ids }) => {
        this.pokemons = ids ? lista.filter((p) => ids.has(p.id)) : lista;
        this.cargando = false;
        this.aplicarFiltro();
        this.cdr.markForCheck();
      },
      error: () => {
        if (numero !== this.generacionActual) return;
        this.cargando = false;
        this.error = true;
        this.cdr.markForCheck();
      },
    });
  }

  cambiarGeneracion(ev: SegmentCustomEvent) {
    this.cargarGeneracion(Number(ev.detail.value));
  }

  buscar(ev: SearchbarCustomEvent) {
    this.texto = this.normalizar(ev.detail.value ?? '');
    this.aplicarFiltro();
  }

  cargarMas(ev: InfiniteScrollCustomEvent) {
    this.mostrados += 30;
    this.actualizarVentana();
    void ev.target.complete();
  }
  async abrirDetalle(pokemon: PokemonItem) {
    const modal = await this.modalCtrl.create({
      component: DetallePokemonComponent,
      componentProps: { pokemon },
    });
    await modal.present();
  }
  verTipo(tipo: string) {
    this.vista = 'pokedex';
    this.tipo = tipo;
    this.cargarGeneracion(0);
  }

  cambiarTipo(tipo: string) {
    this.tipo = tipo;
    this.cargarGeneracion(this.generacionActual);
  }

  cambiarOrden(valor: string) {
    this.ordenarNombre = valor === 'nombre';
    this.aplicarFiltro();
  }

  ngOnDestroy() {
    this.carga?.unsubscribe();
    this.tarjetas?.unsubscribe();
    this.adicionales.unsubscribe();
    this.observador?.disconnect();
  }

  private cargarTiposVisibles() {
    this.tarjetas?.unsubscribe();
    this.tarjetas = from(this.visibles.filter((p) => !this.tiposPorId[p.id])).pipe(
      mergeMap((p) => this.pokemonService.getDetalle(p.id).pipe(
        map((d) => ({ id: p.id, tipos: d.tipos })),
        catchError(() => of(null)),
      ), 4),
    ).subscribe((dato) => {
      if (!dato) return;
      this.tiposPorId[dato.id] = dato.tipos;
      this.cdr.markForCheck();
    });
  }

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim().replaceAll('-', ' ');
  }

  private aplicarFiltro() {
    this.mostrados = 30;
    this.desde = 0;
    this.hasta = 12;
    if (this.desplazamiento) this.desplazamiento.scrollTop = 0;
    this.filtrados = this.pokemons.filter(
      (p) => this.normalizar(p.name).includes(this.texto) || String(p.id) === this.texto.replace(/^#?0*/, '')
    );
    if (this.ordenarNombre) this.filtrados.sort((a, b) => a.name.localeCompare(b.name));
    if (!this.cargando) {
      this.cargarTiposVisibles();
      this.actualizarVentana();
    }
  }
}
