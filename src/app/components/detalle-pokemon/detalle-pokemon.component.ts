import { EquipoService } from '../../services/equipo.service';
import { IdiomaService } from '../../services/idioma.service';
import { MAX_MIEMBROS } from '../../models/equipo.model';
import { idDeReferencia, NodoEvolucion, RespuestaEspecie } from '../../models/poke-api.model';
import { quitarImagenRota } from '../../utils/tipos';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { AlertController, ModalController, ToastController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { PokemonDetalle, PokemonItem } from '../../models/pokemon.model';
import { NombresService } from '../../services/nombres.service';
import { PokemonService } from '../../services/pokemon.service';
import { Efectividad, TiposService } from '../../services/tipos.service';

@Component({
  selector: 'app-detalle-pokemon',
  templateUrl: './detalle-pokemon.component.html',
  styleUrls: ['./detalle-pokemon.component.scss'],
  standalone: false,
})
export class DetallePokemonComponent implements OnInit {
  @Input() pokemon!: PokemonItem;

  detalle?: PokemonDetalle;
  debilidades: Efectividad[] = [];
  resistencias: Efectividad[] = [];
  inmunidades: Efectividad[] = [];

  especie?: RespuestaEspecie;
  evolucion?: NodoEvolucion;
  secundarioError = false;
  secundarioCargando = false;
  mostrandoShiny = false;
  movimientosAbiertos = false;
  evolucionCargando = false;
  evolucionError = false;
  etiquetas: Record<string, { name: string; language: { name: string } }[]> = {};
  quitarImagenRota = quitarImagenRota;
  cargando = true;
  error = false;

  constructor(
    private modalCtrl: ModalController,
    private pokemonService: PokemonService,
    private tiposService: TiposService,
    public nombres: NombresService,
    private equipos: EquipoService,
    private alertas: AlertController,
    private toasts: ToastController,
    public idioma: IdiomaService,
    private cdr: ChangeDetectorRef
  ) {}
  ngOnInit() {
    this.cargar();
  }

  async cargar(id: number | string = this.pokemon.id) {
    this.cargando = true;
    this.error = false;
    this.especie = undefined;
    this.evolucion = undefined;
    this.evolucionError = false;
    this.mostrandoShiny = false;
    this.movimientosAbiertos = false;
    try {
      this.detalle = await firstValueFrom(this.pokemonService.getDetalle(id));
      void this.cargarSecundarios();
    } catch {
      this.error = true;
    } finally {
      this.cargando = false;
      this.cdr.markForCheck();
    }
  }

  async cargarSecundarios() {
    const detalle = this.detalle;
    if (!detalle) return;
    this.secundarioCargando = true;
    this.secundarioError = false;
    const resultados = await Promise.allSettled([
      firstValueFrom(this.tiposService.cargar()).then(() => {
        if (this.detalle !== detalle) return;
        const todas = this.tiposService.efectividades(detalle.tipos);
        this.debilidades = todas.filter((e) => e.multiplicador > 1);
        this.resistencias = todas.filter((e) => e.multiplicador > 0 && e.multiplicador < 1);
        this.inmunidades = todas.filter((e) => e.multiplicador === 0);
      }),
      firstValueFrom(this.nombres.cargar()),
      firstValueFrom(this.pokemonService.getEspecie(detalle.especie)).then((especie) => {
        if (this.detalle === detalle) this.especie = especie;
      }),
    ]);
    if (this.detalle !== detalle) return;
    this.secundarioError = resultados.some((r) => r.status === 'rejected');
    this.secundarioCargando = false;
    this.cdr.markForCheck();
    for (const habilidad of detalle.habilidades) {
      void firstValueFrom(this.pokemonService.getNombre('ability', habilidad.clave)).then((r) => {
        this.etiquetas[habilidad.clave] = r.names;
        this.cdr.markForCheck();
      }).catch(() => undefined);
    }
  }

  get descripcion(): string {
    const textos = this.especie?.flavor_text_entries ?? [];
    return (textos.find((t) => t.language.name === this.idioma.idioma)?.flavor_text ??
      textos.find((t) => t.language.name === 'en')?.flavor_text ?? '').replace(/\s+/g, ' ');
  }

  get generacion(): string {
    return this.especie?.generation.name.split('-').at(-1)?.toUpperCase() ?? '';
  }

  get total(): number {
    return this.detalle?.stats.reduce((suma, stat) => suma + stat.valor, 0) ?? 0;
  }

  nombreHabilidad(clave: string): string {
    const nombres = this.etiquetas[clave] ?? [];
    return nombres.find((n) => n.language.name === this.idioma.idioma)?.name ??
      nombres.find((n) => n.language.name === 'en')?.name ?? this.nombres.formatear(clave);
  }

  async cargarEvolucion() {
    const url = this.especie?.evolution_chain?.url;
    if (!url || this.evolucion || this.evolucionCargando) return;
    const especie = this.especie;
    this.evolucionCargando = true;
    this.evolucionError = false;
    try {
      const evolucion = await firstValueFrom(this.pokemonService.getEvolucion(idDeReferencia({ name: '', url })));
      if (this.especie === especie) this.evolucion = evolucion;
    } catch {
      if (this.especie === especie) this.evolucionError = true;
    } finally {
      this.evolucionCargando = false;
      this.cdr.markForCheck();
    }
  }

  async agregar() {
    const detalle = this.detalle;
    if (!detalle) return;
    const disponibles = this.equipos.listar().filter((e) => e.miembros.length < MAX_MIEMBROS);
    const alerta = await this.alertas.create({
      header: this.idioma.t('detalle.agregar'),
      message: disponibles.length ? undefined : this.idioma.t('detalle.sinCupo'),
      inputs: disponibles.map((e, i) => ({ type: 'radio', label: e.nombre, value: e.id, checked: i === 0 })),
      buttons: disponibles.length ? [
        { text: this.idioma.t('comun.cancelar'), role: 'cancel' },
        { text: this.idioma.t('comun.guardar'), handler: (id: string) => {
          const equipo = this.equipos.obtener(id);
          if (!equipo || equipo.miembros.length >= MAX_MIEMBROS) return false;
          equipo.miembros.push(this.equipos.crearMiembro(detalle));
          this.equipos.guardar(equipo);
          void this.toasts.create({ message: this.idioma.t('detalle.agregado'), duration: 1800 })
            .then((toast) => toast.present());
          return true;
        } },
      ] : [this.idioma.t('comun.cerrar')],
    });
    await alerta.present();
  }

  porcentaje(valor: number): number {
    return Math.min(valor / 255, 1);
  }

  cerrar() {
    this.modalCtrl.dismiss();
  }
}