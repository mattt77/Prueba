import { FORMATOS } from '../../engines/battle-protocol';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  AlertController,
  IonItemSliding,
  ReorderEndCustomEvent,
  LoadingController,
  ModalController,
  NavController,
  SegmentCustomEvent,
  ToastController,
} from '@ionic/angular';
import { catchError, firstValueFrom, from, mergeMap, of, toArray } from 'rxjs';
import { PokeApiService } from '../../services/poke-api.service';
import { estadisticasFinales } from '../../utils/competitivo';
import { ReferenciaApi } from '../../models/poke-api.model';
import { addIcons } from 'ionicons';
import { add, create, shareOutline, sparkles, trash } from 'ionicons/icons';
import { Equipo, MAX_MIEMBROS, MiembroEquipo } from '../../models/equipo.model';
import { PokemonItem } from '../../models/pokemon.model';
import { EquipoService } from '../../services/equipo.service';
import { IdiomaService } from '../../services/idioma.service';
import { NombresService } from '../../services/nombres.service';
import { PokemonService } from '../../services/pokemon.service';
import { TIPOS, ResumenTipo, TiposService } from '../../services/tipos.service';
import { SelectorPokemonComponent } from '../../components/selector-pokemon/selector-pokemon.component';
import { EditorMiembroComponent } from '../../components/editor-miembro/editor-miembro.component';
import { ExportarEquipoComponent } from '../../components/exportar-equipo/exportar-equipo.component';

@Component({
  selector: 'app-editor-equipo',
  templateUrl: './editor-equipo.page.html',
  styleUrls: ['./editor-equipo.page.scss'],
  standalone: false,
})
export class EditorEquipoPage implements OnInit {
  readonly formatosCompetitivos = FORMATOS;
  equipo?: Equipo;
  libres: number[] = [];
  maxMiembros = MAX_MIEMBROS;
  cobertura: string[] = [];
  perfiles: Record<string, number> = {};
  velocidadMedia = 0;
  analisisCargando = false;
  analisisParcial = false;
  private analisisVersion = 0;
  get sinRespaldo() {
    return this.resumen.filter((r) => r.resistentes === 0 && r.inmunes === 0).map((r) => r.tipo);
  }
  private id = '';

  vista: 'miembros' | 'debilidades' = 'miembros';
  resumen: ResumenTipo[] = [];
  tiposListos = false;
  tiposError = false;

  constructor(
    private route: ActivatedRoute,
    private navCtrl: NavController,
    private equipoService: EquipoService,
    private api: PokeApiService,
    private pokemonService: PokemonService,
    private tiposService: TiposService,
    public nombres: NombresService,
    private idioma: IdiomaService,
    private alertCtrl: AlertController,
    private modalCtrl: ModalController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({ add, create, shareOutline, sparkles, trash });
  }

  ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    // Los nombres traducidos de los tipos y ataques se usan en la lista
    this.nombres.cargar().subscribe(() => this.cdr.markForCheck());
    this.cargarTipos();
  }

  ionViewWillEnter() {
    this.cargar();
  }

  cargar() {
    const equipo = this.equipoService.obtener(this.id);
    if (!equipo) {
      this.navCtrl.navigateBack('/tabs/tab2');
      return;
    }
    this.equipo = equipo;
    this.refrescar();
  }

  // Carga la tabla de tipos para calcular las debilidades
  cargarTipos() {
    this.tiposError = false;
    this.tiposService.cargar().subscribe({
      next: () => {
        this.tiposListos = true;
        this.refrescar();
      },
      error: () => {
        this.tiposError = true;
        this.cdr.markForCheck();
      },
    });
  }

  cambiarVista(ev: SegmentCustomEvent) {
    this.vista = ev.detail.value === 'debilidades' ? 'debilidades' : 'miembros';
    if (this.vista === 'debilidades') void this.analizar();
  }

  async exportar() {
    if (!this.equipo) return;
    const id = this.equipo.id;
    const modal = await this.modalCtrl.create({
      component: ExportarEquipoComponent,
      componentProps: { equipo: this.equipo },
    });
    await modal.present();
    const { data, role } = await modal.onDidDismiss<MiembroEquipo[]>();
    if (role !== 'importar' || !data) return;

    const alerta = await this.alertCtrl.create({
      header: this.idioma.t('importar.sobrescribir'),
      buttons: [
        { text: this.idioma.t('comun.cancelar'), role: 'cancel' },
        { text: this.idioma.t('comun.guardar'), role: 'confirm' },
      ],
    });
    await alerta.present();
    if ((await alerta.onDidDismiss()).role !== 'confirm') return;
    const actual = this.equipoService.obtener(id);
    if (!actual) return;
    actual.miembros = data;
    if (data.some((m) => m.tera)) actual.formato = 'tera';
    if (!this.equipoService.guardar(actual)) {
      await this.mostrarToast('importar.fichas');
      return;
    }
    this.equipo = actual;
    this.refrescar();
  }

  async renombrar() {
    const equipo = this.equipo;
    if (!equipo) return;

    const alerta = await this.alertCtrl.create({
      header: this.idioma.t('editor.renombrar'),
      inputs: [
        {
          name: 'nombre',
          type: 'text',
          value: equipo.nombre,
          attributes: { maxlength: 30 },
        },
      ],
      buttons: [
        { text: this.idioma.t('comun.cancelar'), role: 'cancel' },
        {
          text: this.idioma.t('comun.guardar'),
          handler: (datos) => {
            const nombre = (datos.nombre ?? '').trim();
            if (nombre) {
              equipo.nombre = nombre;
              this.equipoService.guardar(equipo);
              this.refrescar();
            }
          },
        },
      ],
    });
    await alerta.present();
  }

  async agregar() {
    const equipo = this.equipo;
    if (!equipo || equipo.miembros.length >= MAX_MIEMBROS) return;

    const modal = await this.modalCtrl.create({ component: SelectorPokemonComponent });
    await modal.present();
    const { data, role } = await modal.onWillDismiss<PokemonItem>();
    if (role !== 'elegido' || !data) return;

    const cargando = await this.loadingCtrl.create({
      message: this.idioma.t('editor.agregando'),
    });
    await cargando.present();

    this.pokemonService.getDetalle(data.id).subscribe({
      next: (detalle) => {
        const vigente = this.equipoService.obtener(equipo.id);
        if (vigente && vigente.miembros.length < MAX_MIEMBROS) {
          vigente.miembros.push(this.equipoService.crearMiembro(detalle));
          this.equipoService.guardar(vigente);
          this.equipo = vigente;
        }
        cargando.dismiss();
        this.refrescar();
      },
      error: async () => {
        cargando.dismiss();
        const toast = await this.toastCtrl.create({
          message: this.idioma.t('editor.errorAgregar'),
          duration: 2500,
          color: 'danger',
          position: 'bottom',
        });
        await toast.present();
      },
    });
  }

  async editar(indice: number) {
    const equipo = this.equipo;
    if (!equipo) return;

    const original = equipo.miembros[indice];
    const modal = await this.modalCtrl.create({
      component: EditorMiembroComponent,
      // Se pasa una copia: si se cancela, el original no cambia
      componentProps: {
        miembro: structuredClone(original),
        permiteTera: equipo.formato === 'tera',
        formatoCompetitivo: equipo.formatoCompetitivo,
      },
    });
    await modal.present();
    const { data, role } = await modal.onWillDismiss<MiembroEquipo>();
    if (role !== 'guardado' || !data) return;

    equipo.miembros[indice] = data;
    if (!this.equipoService.guardar(equipo)) {
      equipo.miembros[indice] = original;
      await this.mostrarToast('importar.fichas');
      return;
    }
    this.refrescar();
    if (original.shiny !== data.shiny) {
      void this.mostrarToast(data.shiny ? 'editor.fichaUsada' : 'editor.fichaDevuelta');
    }
  }

  resumenAtaques(miembro: MiembroEquipo): string {
    return miembro.ataques.map((a) => this.nombres.ataque(a)).join(' · ');
  }

  imagen(miembro: MiembroEquipo): string {
    return this.equipoService.imagenDe(miembro);
  }

  async quitar(indice: number, deslizable: IonItemSliding) {
    const equipo = this.equipo;
    if (!equipo) return;

    await deslizable.close();
    const quitado = equipo.miembros.splice(indice, 1)[0];
    if (quitado.shiny) {
      this.mostrarToast('editor.fichaDevuelta');
    }
    this.equipoService.guardar(equipo);
    this.refrescar();
  }

  duplicar() {
    if (!this.equipo) return;
    const copia = this.equipoService.duplicar(this.equipo, `${this.equipo.nombre} · ${this.idioma.t('editor.copia')}`);
    void this.navCtrl.navigateForward(['/tabs/tab2/equipo', copia.id]);
  }

  fijarFormato(id: string) {
    if (!this.equipo || (id && !FORMATOS.some((opcion) => opcion.id === id))) return;
    this.equipo.formatoCompetitivo = id || undefined;
    this.equipoService.guardar(this.equipo);
  }

  metadatos(notas: string, etiquetas: string, plantilla: boolean) {
    const equipo = this.equipo;
    if (!equipo) return;
    equipo.notas = notas.trim().slice(0, 1000);
    equipo.etiquetas = [...new Set(etiquetas.split(',').map((e) => e.trim().slice(0, 24)).filter(Boolean))].slice(0, 8);
    equipo.plantilla = plantilla;
    this.equipoService.guardar(equipo);
  }

  abrirBattleLab() {
    if (this.equipo?.miembros.length) {
      void this.navCtrl.navigateForward(['/tabs/battle'], { queryParams: { equipo: this.equipo.id } });
    }
  }

  formato(tera: boolean) {
    if (!this.equipo) return;
    this.equipo.formato = tera ? 'tera' : 'standard';
    this.equipoService.guardar(this.equipo);
  }

  reordenar(evento: ReorderEndCustomEvent) {
    if (!this.equipo) {
      void evento.detail.complete(false);
      return;
    }
    const { from, to } = evento.detail;
    const [miembro] = this.equipo.miembros.splice(from, 1);
    this.equipo.miembros.splice(to, 0, miembro);
    void evento.detail.complete(false);
    this.equipoService.guardar(this.equipo);
    this.refrescar();
  }

  private async analizar() {
    const equipo = this.equipo;
    if (!equipo || !this.tiposListos || !equipo.miembros.length) return;
    const version = ++this.analisisVersion;
    this.analisisCargando = true;
    const movimientos = [...new Set(equipo.miembros.flatMap((m) => m.ataques))];
    const [stats, ataques] = await Promise.all([
      firstValueFrom(from(equipo.miembros).pipe(mergeMap(async (m) => {
        try {
          const detalle = await firstValueFrom(this.pokemonService.getDetalle(m.pokemonId));
          return estadisticasFinales(detalle.stats, m);
        } catch { return []; }
      }, 3), toArray())),
      firstValueFrom(from(movimientos).pipe(mergeMap((m) =>
        this.api.get<{ type: ReferenciaApi; damage_class: ReferenciaApi }>(`move/${m}`).pipe(catchError(() => of(null))), 4),
      toArray())),
    ]);
    if (version !== this.analisisVersion) return;
    const ofensivos = ataques.filter((a) => a && a.damage_class.name !== 'status');
    this.cobertura = TIPOS.filter((defensor) => ofensivos.some((a) =>
      a && this.tiposService.multiplicador(a.type.name, [defensor]) > 1));
    this.perfiles = {};
    let velocidad = 0;
    for (const lista of stats.filter((s) => s.length)) {
      const valor = (clave: string) => lista.find((s) => s.clave === clave)?.valor ?? 0;
      const fisico = valor('attack');
      const especial = valor('special-attack');
      const incremento = (clave: string) => this.perfiles[clave] = (this.perfiles[clave] ?? 0) + 1;
      incremento(fisico > especial * 1.15 ? 'editor.fisico' : especial > fisico * 1.15 ? 'editor.especial' : 'editor.mixto');
      const mayorAtaque = Math.max(fisico, especial);
      const defensa = (valor('defense') + valor('special-defense')) / 2;
      incremento(mayorAtaque > defensa * 1.2 ? 'editor.rolOfensivo' :
        defensa > mayorAtaque * 1.2 ? 'editor.rolDefensivo' : 'editor.rolEquilibrado');
      velocidad += valor('speed');
    }
    this.velocidadMedia = Math.round(velocidad / Math.max(1, stats.filter((s) => s.length).length));
    this.analisisParcial = stats.some((s) => !s.length) || ataques.some((a) => !a);
    this.analisisCargando = false;
    this.cdr.markForCheck();
  }

  private async mostrarToast(clave: string) {
    const toast = await this.toastCtrl.create({
      message: this.idioma.t(clave),
      duration: 2000,
      color: 'warning',
      position: 'bottom',
    });
    await toast.present();
  }

  // Recalcula los lugares libres y las debilidades, y avisa a Angular que redibuje
  private refrescar() {
    const ocupados = this.equipo?.miembros.length ?? 0;
    this.libres = Array.from({ length: MAX_MIEMBROS - ocupados }, (_, i) => i);
    if (this.tiposListos && this.equipo) {
      this.resumen = this.tiposService.resumenEquipo(
        this.equipo.miembros.map((m) => m.tipos)
      );
    }
    if (this.vista === 'debilidades') void this.analizar();
    this.cdr.markForCheck();
  }
}