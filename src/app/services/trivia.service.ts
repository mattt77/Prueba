import { idDeReferencia, NodoEvolucion, NombreApi } from '../models/poke-api.model';
import { PokemonItem } from '../models/pokemon.model';
import { Injectable } from '@angular/core';
import { Observable, catchError, forkJoin, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import {
  CATEGORIAS,
  Categoria,
  ConfigDificultad,
  DIFICULTADES,
  Dificultad,
  FIN_GENERACION,
  Pregunta,
  ROMANOS,
} from '../models/trivia.model';
import { IdiomaService } from './idioma.service';
import { NombresService } from './nombres.service';
import { PokemonService } from './pokemon.service';
import { TIPOS, TiposService } from './tipos.service';

@Injectable({ providedIn: 'root' })
export class TriviaService {
  private descargados: PokemonItem[] | undefined;
  constructor(
    private pokemonService: PokemonService,
    private tiposService: TiposService,
    private nombres: NombresService,
    private idioma: IdiomaService
  ) {}

  // Carga lo necesario antes de empezar: lista de Pokémon, tabla de tipos y nombres
  preparar(soloDescargas = false): Observable<void> {
    this.descargados = undefined;
    const catalogo = soloDescargas ? this.pokemonService.getDescargados() : this.pokemonService.getTodos();
    return forkJoin([
      catalogo,
      this.tiposService.cargar(),
      this.nombres.cargar(),
    ]).pipe(map(([pokemon]) => {
      if (!pokemon.length) throw new Error('trivia.errorDatos');
      if (soloDescargas) this.descargados = pokemon;
    }));
  }

  categorias(dificultad: Dificultad): Categoria[] {
    if (!this.descargados) return CATEGORIAS[dificultad];
    return dificultad === 'facil' ? ['tipos', 'generacion'] :
      dificultad === 'normal' ? ['tipos', 'generacion', 'stats', 'evolucion'] : ['efectividad', 'stats', 'evolucion'];
  }

  categoriaAlAzar(dificultad: Dificultad): Categoria {
    return this.alAzar(this.categorias(dificultad));
  }

  private catalogo() { return this.descargados ? of(this.descargados) : this.pokemonService.getTodos(); }

  private pool(todos: PokemonItem[], config: ConfigDificultad) {
    const candidatos = todos.filter((p) => p.id <= config.maxId);
    return this.descargados && candidatos.length < config.opciones ? todos : candidatos;
  }

  generar(categoria: Categoria, dificultad: Dificultad): Observable<Pregunta> {
    const datos = this.generarPregunta(categoria, dificultad);
    return this.descargados ? datos.pipe(map((pregunta) => ({ ...pregunta, imagen: undefined }))) : datos;
  }

  private generarPregunta(categoria: Categoria, dificultad: Dificultad): Observable<Pregunta> {
    const config = DIFICULTADES[dificultad];
    if (categoria === 'habilidad') return this.preguntaHabilidad(config);
    if (categoria === 'efectividad') return this.preguntaEficacia(config, 'efectividad');
    if (categoria === 'stats') return this.preguntaEstadistica(config);
    if (categoria === 'evolucion') return this.preguntaEvolucion(config);
    if (categoria === 'pistas') return this.preguntaPistas(config);
    if (categoria === 'silueta') {
      return this.preguntaSilueta(config);
    }
    if (categoria === 'generacion') {
      return this.preguntaGeneracion(config);
    }
    // Tipos: mitad de las veces "tipo de un Pokémon", mitad "qué es súper eficaz"
    return Math.random() < 0.5 ? this.preguntaTipoPokemon(config) : this.preguntaEficacia(config);
  }

  generacionDe(id: number): number {
    const indice = FIN_GENERACION.findIndex((fin) => id <= fin);
    return indice === -1 ? FIN_GENERACION.length : indice + 1;
  }

  // ---------- Categorías ----------

  private preguntaSilueta(config: ConfigDificultad): Observable<Pregunta> {
    return this.catalogo().pipe(
      map((todos) => {
        const pool = this.pool(todos, config);
        const elegidos = this.variosAlAzar(pool, config.opciones);
        const correcto = elegidos[0];
        const opciones = this.mezclar(elegidos);
        return {
          categoria: 'silueta',
          enunciado: () => this.idioma.t('trivia.preguntaSilueta'),
          imagen: this.artwork(correcto.id),
          silueta: true,
          opciones: () => opciones.map((p) => this.nombres.formatear(p.name)),
          correcta: opciones.indexOf(correcto),
        };
      })
    );
  }

  private preguntaTipoPokemon(config: ConfigDificultad): Observable<Pregunta> {
    return this.catalogo().pipe(
      switchMap((todos) => {
        const pokemon = this.alAzar(this.pool(todos, config));
        return this.pokemonService.getDetalle(pokemon.id);
      }),
      map((detalle) => {
        const correcto = this.alAzar(detalle.tipos);
        const otros = this.variosAlAzar(
          TIPOS.filter((t) => !detalle.tipos.includes(t)),
          config.opciones - 1
        );
        const opciones = this.mezclar([correcto, ...otros]);
        return {
          categoria: 'tipos',
          enunciado: () => this.idioma
            .t('trivia.preguntaTipoPokemon')
            .replace('{nombre}', this.nombres.formatear(detalle.name)),
          imagen: detalle.imagen,
          silueta: false,
          opciones: () => opciones.map((t) => this.nombres.tipo(t)),
          correcta: opciones.indexOf(correcto),
        };
      })
    );
  }

  private preguntaEficacia(config: ConfigDificultad, categoria: Categoria = 'tipos'): Observable<Pregunta> {
    const resistencia = categoria === 'efectividad' && Math.random() < 0.5;
    const objetivo = resistencia ? 0.5 : 2;
    const coincide = (tipo: string, defensor: string) => this.tiposService.multiplicador(tipo, [defensor]) === objetivo;
    const defensor = this.alAzar(TIPOS.filter((d) => TIPOS.some((t) => coincide(t, d))));
    const fuertes = TIPOS.filter((t) => coincide(t, defensor));
    const resto = TIPOS.filter((t) => !coincide(t, defensor));
    const correcto = this.alAzar(fuertes);
    const opciones = this.mezclar([correcto, ...this.variosAlAzar(resto, config.opciones - 1)]);

    return of({
      categoria,
      enunciado: () => this.idioma
        .t(resistencia ? 'trivia.preguntaResistencia' : 'trivia.preguntaEficacia')
        .replace('{tipo}', this.nombres.tipo(defensor)),
      silueta: false,
      opciones: () => opciones.map((t) => this.nombres.tipo(t)),
      correcta: opciones.indexOf(correcto),
    });
  }

  private preguntaGeneracion(config: ConfigDificultad): Observable<Pregunta> {
    return this.catalogo().pipe(
      map((todos) => {
        // Siempre con todas las generaciones, si no en Fácil la respuesta sería siempre Gen I
        const pokemon = this.alAzar(todos);
        const generacion = this.generacionDe(pokemon.id);
        const otras = this.variosAlAzar(
          ROMANOS.map((_, i) => i + 1).filter((g) => g !== generacion),
          config.opciones - 1
        );
        const opciones = this.mezclar([generacion, ...otras]);
        return {
          categoria: 'generacion',
          enunciado: () => this.idioma
            .t('trivia.preguntaGeneracion')
            .replace('{nombre}', this.nombres.formatear(pokemon.name)),
          imagen: this.artwork(pokemon.id),
          silueta: false,
          opciones: () => opciones.map((g) => `${this.idioma.t('trivia.generacion')} ${ROMANOS[g - 1]}`),
          correcta: opciones.indexOf(generacion),
        };
      })
    );
  }

  private muestra(config: ConfigDificultad): Observable<PokemonItem[]> {
    return this.catalogo().pipe(
      map((todos) => this.variosAlAzar(this.pool(todos, config), config.opciones)),
    );
  }

  private preguntaHabilidad(config: ConfigDificultad): Observable<Pregunta> {
    return this.muestra(config).pipe(switchMap((elegidos) =>
      forkJoin(elegidos.map((p) => this.pokemonService.getDetalle(p.id)))),
      switchMap(([p, ...otros]) => {
        const correctas = p.habilidades.map((h) => h.clave);
        const incorrectas = [...new Set(otros.flatMap((otro) => otro.habilidades.map((h) => h.clave)))]
          .filter((clave) => !correctas.includes(clave));
        if (!correctas.length || incorrectas.length < config.opciones - 1) return this.preguntaEstadistica(config);
        const correcta = this.alAzar(correctas);
        const claves = [correcta, ...this.variosAlAzar(incorrectas, config.opciones - 1)];
        return forkJoin(claves.map((clave) => this.pokemonService.getNombre('ability', clave).pipe(
          map((r) => r.names),
          catchError(() => of([] as NombreApi[])),
        ))).pipe(switchMap((nombres) => {
          const etiqueta = (clave: string, idioma: 'es' | 'en') => {
            const nombresClave = nombres[claves.indexOf(clave)];
            return nombresClave.find((n) => n.language.name === idioma)?.name ??
              nombresClave.find((n) => n.language.name === 'en')?.name ?? this.nombres.formatear(clave);
          };
          if (['es', 'en'].some((idioma) =>
            new Set(claves.map((c) => etiqueta(c, idioma as 'es' | 'en'))).size !== claves.length)) {
            return this.preguntaEstadistica(config);
          }
          return of(this.opciones('habilidad',
            () => this.idioma.t('trivia.preguntaHabilidad').replace('{nombre}', this.nombres.formatear(p.name)),
            correcta, claves.slice(1), p.imagen, (clave) => etiqueta(clave, this.idioma.idioma)));
        }));
      }),
    );
  }

  private preguntaEstadistica(config: ConfigDificultad): Observable<Pregunta> {
    return this.muestra(config).pipe(
      switchMap(([p]) => this.pokemonService.getDetalle(p.id)),
      map((p) => {
        const stat = this.alAzar(p.stats);
        return this.opciones('stats', () => this.idioma.t('trivia.preguntaStats')
          .replace('{nombre}', this.nombres.formatear(p.name)).replace('{stat}', this.idioma.t('stat.' + stat.clave)),
        String(stat.valor), Array.from({ length: config.opciones - 1 }, (_, i) => String(stat.valor + (i + 1) * 10)), p.imagen);
      }),
    );
  }

  private preguntaEvolucion(config: ConfigDificultad): Observable<Pregunta> {
    return this.catalogo().pipe(
      switchMap((todos) => {
        const pool = this.pool(todos, config);
        const elegido = this.alAzar(pool);
        return this.pokemonService.getEspecie(elegido.name).pipe(switchMap((e) => {
          const url = e.evolution_chain?.url;
          if (!url) return this.preguntaEstadistica(config);
          return this.pokemonService.getEvolucion(idDeReferencia({ name: '', url })).pipe(switchMap((cadena) => {
            const pares = this.evoluciones(cadena);
            if (!pares.length) return this.preguntaEstadistica(config);
            const [anterior, siguiente] = this.alAzar(pares);
            const relacionadas = new Set(pares.flat());
            const distractores = this.variosAlAzar(pool.filter((p) => !relacionadas.has(p.name)), config.opciones - 1);
            return of(this.opciones('evolucion', () => this.idioma.t('trivia.preguntaEvolucion')
              .replace('{nombre}', this.nombres.formatear(siguiente)), this.nombres.formatear(anterior),
            distractores.map((p) => this.nombres.formatear(p.name))));
          }));
        }));
      }),
    );
  }

  private evoluciones(nodo: NodoEvolucion): [string, string][] {
    return nodo.evolves_to.flatMap((hijo) => [
      [nodo.species.name, hijo.species.name] as [string, string], ...this.evoluciones(hijo),
    ]);
  }

  private preguntaPistas(config: ConfigDificultad): Observable<Pregunta> {
    return this.muestra(config).pipe(
      switchMap((lista) => forkJoin(lista.map((p) => this.pokemonService.getDetalle(p.id)))),
      switchMap(([p, ...otros]) => {
        if (otros.some((o) => o.altura === p.altura && o.peso === p.peso)) return this.preguntaEstadistica(config);
        return of(this.opciones('pistas', () => this.idioma.t('trivia.preguntaPistas')
          .replace('{altura}', String(p.altura)).replace('{peso}', String(p.peso)),
        this.nombres.formatear(p.name), otros.map((o) => this.nombres.formatear(o.name))));
      }),
    );
  }

  private opciones(categoria: Categoria, enunciado: () => string, correcta: string,
    otras: string[], imagen?: string, etiqueta = (clave: string) => clave): Pregunta {
    const opciones = this.mezclar([...new Set([correcta, ...otras])]);
    return { categoria, enunciado, opciones: () => opciones.map(etiqueta), correcta: opciones.indexOf(correcta), silueta: false, imagen };
  }

  // ---------- Ayudantes ----------

  private artwork(id: number): string {
    return `${environment.spritesUrl}/other/official-artwork/${id}.png`;
  }

  private alAzar<T>(lista: T[]): T {
    return lista[Math.floor(Math.random() * lista.length)];
  }

  // Algoritmo de Fisher-Yates: desordena una copia de la lista
  private mezclar<T>(lista: T[]): T[] {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  private variosAlAzar<T>(lista: T[], cantidad: number): T[] {
    return this.mezclar(lista).slice(0, cantidad);
  }
}