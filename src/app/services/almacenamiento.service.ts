import { LOGROS, Logros, ProgresoCombate } from '../models/logros.model';
import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { Idioma } from '../i18n/textos';
import { CLAVES_STATS, Equipo, MAX_MIEMBROS, MiembroEquipo } from '../models/equipo.model';
import { DIFICULTADES, Dificultad, PREGUNTAS_POR_RONDA } from '../models/trivia.model';
import { validarValores } from '../utils/competitivo';

export interface Partida {
  id: string;
  dificultad: Dificultad;
  aciertos: number;
  fecha: number;
}

export interface Perfil {
  nombre: string;
  favorito: string;
  avatar: 'star' | 'bolt' | 'leaf';
  creado: number;
}

export interface ConsultaReciente {
  clase: 'pokemon' | 'move' | 'ability' | 'item' | 'format';
  clave: string;
  nombre: string;
  fecha: number;
}

export interface Experiencia {
  sonidos: boolean;
  musica: boolean;
  vibracion: boolean;
  volumen: number;
  movimientoReducido: boolean;
  textoGrande: boolean;
  acento: 'default' | 'blue' | 'green';
}

export interface Estado {
  version: 1;
  perfil?: Perfil;
  logros?: Logros;
  combate?: ProgresoCombate;
  consultas?: ConsultaReciente[];
  guardarConsultas?: boolean;
  experiencia?: Experiencia;
  revision: number;
  equipos: Equipo[];
  idioma: Idioma | null;
  tema: 'claro' | 'oscuro' | 'sistema';
  fichas: number;
  partidas: Partida[];
}

const CLAVE = 'pokedex-ultimate-v1';
const DIARIO = `${CLAVE}-pendiente`;
const DEFAULT: Estado = {
  version: 1, revision: 0, equipos: [], idioma: null, tema: 'sistema', fichas: 0, partidas: [],
};

function objeto(valor: unknown): valor is Record<string, unknown> {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}

function cantidad(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 0;
}

function esMiembro(valor: unknown): valor is MiembroEquipo {
  if (!objeto(valor) || !objeto(valor['evs']) || !objeto(valor['ivs'])) return false;
  const m = valor;
  return cantidad(m['pokemonId']) && m['pokemonId'] > 0 &&
    ['name', 'imagen', 'naturaleza'].every((clave) => typeof m[clave] === 'string') &&
    ['apodo', 'objeto', 'habilidad', 'tera'].every((clave) => m[clave] === undefined || typeof m[clave] === 'string') &&
    (m['genero'] === undefined || m['genero'] === 'M' || m['genero'] === 'F') &&
    (m['amistad'] === undefined || (cantidad(m['amistad']) && m['amistad'] <= 255)) &&
    (m['dynamaxNivel'] === undefined || (cantidad(m['dynamaxNivel']) && m['dynamaxNivel'] <= 10)) &&
    (m['gigantamax'] === undefined || typeof m['gigantamax'] === 'boolean') &&
    typeof m['shiny'] === 'boolean' && Array.isArray(m['tipos']) && m['tipos'].every((t) => typeof t === 'string') &&
    Array.isArray(m['ataques']) && m['ataques'].length <= 4 && m['ataques'].every((a) => typeof a === 'string') &&
    CLAVES_STATS.every((c) => Object.hasOwn(m['evs'] as object, c) && Object.hasOwn(m['ivs'] as object, c)) &&
    validarValores(valor as unknown as MiembroEquipo);
}

export function esEquipo(valor: unknown): valor is Equipo {
  return objeto(valor) && typeof valor['id'] === 'string' && typeof valor['nombre'] === 'string' &&
    (valor['formatoCompetitivo'] === undefined || (typeof valor['formatoCompetitivo'] === 'string' && /^[a-z0-9]{1,40}$/.test(valor['formatoCompetitivo']))) &&
    (valor['notas'] === undefined || (typeof valor['notas'] === 'string' && valor['notas'].length <= 1000)) &&
    (valor['etiquetas'] === undefined || (Array.isArray(valor['etiquetas']) && valor['etiquetas'].length <= 8 &&
      valor['etiquetas'].every((e) => typeof e === 'string' && e.length <= 24))) &&
    (valor['plantilla'] === undefined || typeof valor['plantilla'] === 'boolean') &&
    (valor['historial'] === undefined || (Array.isArray(valor['historial']) && valor['historial'].length <= 15 &&
      valor['historial'].every((h) => objeto(h) && cantidad(h['fecha']) && typeof h['nombre'] === 'string' &&
        Array.isArray(h['integrantes']) && h['integrantes'].length <= 6 &&
        h['integrantes'].every((m) => typeof m === 'string')))) &&
    cantidad(valor['actualizado']) && Array.isArray(valor['miembros']) &&
    valor['miembros'].length <= MAX_MIEMBROS && valor['miembros'].every(esMiembro);
}

function esPerfil(valor: unknown): valor is Perfil {
  return objeto(valor) && typeof valor['nombre'] === 'string' && valor['nombre'].length <= 32 &&
    typeof valor['favorito'] === 'string' && valor['favorito'].length <= 50 &&
    (valor['avatar'] === 'star' || valor['avatar'] === 'bolt' || valor['avatar'] === 'leaf') &&
    cantidad(valor['creado']);
}

function esConsulta(valor: unknown): valor is ConsultaReciente {
  return objeto(valor) && ['pokemon', 'move', 'ability', 'item', 'format'].includes(String(valor['clase'])) &&
    typeof valor['clave'] === 'string' && /^[a-z0-9-]{1,80}$/.test(valor['clave']) &&
    typeof valor['nombre'] === 'string' && valor['nombre'].length <= 100 && cantidad(valor['fecha']);
}

function esExperiencia(valor: unknown): valor is Experiencia {
  return objeto(valor) && ['sonidos', 'musica', 'vibracion', 'movimientoReducido', 'textoGrande']
    .every((clave) => typeof valor[clave] === 'boolean') &&
    typeof valor['volumen'] === 'number' && valor['volumen'] >= 0 && valor['volumen'] <= 1 &&
    ['default', 'blue', 'green'].includes(String(valor['acento']));
}

function leerLogros(valor: unknown): Logros | undefined {
  if (!objeto(valor)) return undefined;
  return Object.fromEntries(LOGROS.flatMap((id) => cantidad(valor[id]) ? [[id, valor[id]]] : []));
}

function esProgreso(valor: unknown): valor is ProgresoCombate {
  return objeto(valor) && cantidad(valor['disputados']) && cantidad(valor['victorias']) &&
    valor['victorias'] <= valor['disputados'] && Array.isArray(valor['formatos']) && valor['formatos'].length <= 25 &&
    valor['formatos'].every((f) => typeof f === 'string' && /^[a-z0-9]{1,40}$/.test(f));
}

function verificarLogros(estado: Estado) {
  const logros = estado.logros ?? {};
  const ahora = Date.now();
  if (estado.equipos.length) logros.team ??= ahora;
  if (estado.equipos.some((e) => e.miembros.length === 6)) logros.full ??= ahora;
  if (estado.fichas > 0 || estado.equipos.some((e) => e.miembros.some((m) => m.shiny))) logros.shiny ??= ahora;
  if (estado.partidas.some((p) => p.aciertos === PREGUNTAS_POR_RONDA)) {
    logros.quiz ??= ahora;
    logros.shiny ??= ahora;
  }
  if (Object.keys(logros).length) estado.logros = logros;
}

function esPartida(valor: unknown): valor is Partida {
  return objeto(valor) && typeof valor['id'] === 'string' && typeof valor['dificultad'] === 'string' &&
    Object.hasOwn(DIFICULTADES, valor['dificultad']) && cantidad(valor['aciertos']) &&
    valor['aciertos'] <= PREGUNTAS_POR_RONDA && cantidad(valor['fecha']);
}

function json(texto: string | null): unknown {
  if (texto === null) return null;
  try { return JSON.parse(texto); } catch { return null; }
}

function recuperar(valor: unknown): Partial<Estado> | null {
  if (!objeto(valor) || valor['version'] !== 1) return null;
  const equipos = valor['equipos'];
  const idioma = valor['idioma'];
  const tema = valor['tema'];
  const fichas = valor['fichas'];
  const partidas = valor['partidas'];
  return {
    perfil: esPerfil(valor['perfil']) ? valor['perfil'] : undefined,
    logros: leerLogros(valor['logros']),
    combate: esProgreso(valor['combate']) ? valor['combate'] : undefined,
    consultas: Array.isArray(valor['consultas']) ? valor['consultas'].filter(esConsulta).slice(0, 40) : undefined,
    guardarConsultas: valor['guardarConsultas'] === false ? false : undefined,
    experiencia: esExperiencia(valor['experiencia']) ? valor['experiencia'] : undefined,
    revision: cantidad(valor['revision']) ? valor['revision'] : 0,
    equipos: Array.isArray(equipos) ? equipos.filter(esEquipo) : [],
    idioma: idioma === 'es' || idioma === 'en' ? idioma : null,
    tema: tema === 'claro' || tema === 'oscuro' ? tema : 'sistema',
    fichas: cantidad(fichas) ? fichas : 0,
    partidas: Array.isArray(partidas) ? partidas.filter(esPartida) : [],
  };
}

@Injectable({ providedIn: 'root' })
export class AlmacenamientoService {
  private estado = structuredClone(DEFAULT);
  private inicio?: Promise<void>;
  private escritura = Promise.resolve();
  private soloLectura = false;
  error = false;

  cargar(): Promise<void> {
    return this.inicio ??= this.inicializar();
  }

  consultar(): Estado {
    const copia = structuredClone(this.estado);
    verificarLogros(copia);
    return copia;
  }

  actualizar(fn: (estado: Estado) => void): void {
    if (this.soloLectura) throw new Error('storage.unavailable');
    const siguiente = this.consultar();
    fn(siguiente);
    verificarLogros(siguiente);
    siguiente.revision++;
    const texto = JSON.stringify(siguiente);
    try { localStorage.setItem(DIARIO, texto); } catch { /* Preferences puede seguir disponible. */ }
    this.estado = siguiente;
    void this.persistir(texto);
  }

  validarRespaldo(valor: unknown): Estado {
    const datos = recuperar(valor);
    if (!datos || !objeto(valor) || (valor['perfil'] !== undefined && !esPerfil(valor['perfil'])) || !Array.isArray(valor['equipos']) ||
      !Array.isArray(valor['partidas']) || !cantidad(valor['fichas']) ||
      valor['equipos'].length !== datos.equipos?.length ||
      valor['partidas'].length !== datos.partidas?.length ||
      new Set(datos.equipos?.map((e) => e.id)).size !== valor['equipos'].length ||
      new Set(datos.partidas?.map((partida) => partida.id)).size !== valor['partidas'].length ||
      !['claro', 'oscuro', 'sistema'].includes(String(valor['tema'])) ||
      (valor['idioma'] !== null && valor['idioma'] !== 'es' && valor['idioma'] !== 'en')) {
      throw new Error('v2.backupError');
    }
    return { ...structuredClone(DEFAULT), ...datos };
  }

  private async inicializar() {
    const pendiente = recuperar(json(this.leerLocal(DIARIO)));
    let original: string | null;
    try {
      ({ value: original } = await Preferences.get({ key: CLAVE }));
    } catch {
      this.error = true;
      this.soloLectura = true;
      this.estado = { ...structuredClone(DEFAULT), ...(pendiente ?? this.legado()) };
      return;
    }
    const guardado = recuperar(json(original));
    if (original !== null && !guardado) {
      try {
        const copia = `${CLAVE}-recuperacion`;
        if ((await Preferences.get({ key: copia })).value === null) {
          await Preferences.set({ key: copia, value: original });
        }
      } catch {
        this.error = true;
        this.soloLectura = true;
        return;
      }
      // Una versión posterior se conserva para que la aplicación que la escribió pueda abrirla.
      const data = json(original);
      if (objeto(data) && typeof data['version'] === 'number' && data['version'] > 1) {
        this.error = true;
        this.soloLectura = true;
        return;
      }
    }
    const usarPendiente = pendiente && (pendiente.revision ?? 0) > (guardado?.revision ?? -1);
    if (guardado && original) {
      const datos = json(original);
      if (objeto(datos) && ['equipos', 'partidas'].some((campo) => {
        const dato = datos[campo];
        const saneado = guardado[campo as 'equipos' | 'partidas'];
        return !Array.isArray(dato) || dato.length !== saneado?.length;
      })) {
        try {
          const copia = `${CLAVE}-recuperacion-r${guardado.revision}`;
          if ((await Preferences.get({ key: copia })).value === null) {
            await Preferences.set({ key: copia, value: original });
          }
        } catch {
          this.error = true;
          this.soloLectura = true;
        }
      }
    }
    this.estado = { ...structuredClone(DEFAULT), ...(usarPendiente ? pendiente : guardado ?? this.legado()) };
    if (usarPendiente || !guardado) await this.persistir(JSON.stringify(this.estado));
  }

  private legado(): Partial<Estado> {
    const equipos = json(this.leerLocal('pokedex-equipos'));
    const idioma = this.leerLocal('pokedex-idioma');
    const fichas = Number(this.leerLocal('pokedex-fichas-shiny'));
    return {
      equipos: Array.isArray(equipos) ? equipos.filter(esEquipo) : [],
      idioma: idioma === 'es' || idioma === 'en' ? idioma : null,
      fichas: cantidad(fichas) ? fichas : 0,
    };
  }

  private leerLocal(clave: string): string | null {
    try { return localStorage.getItem(clave); } catch { return null; }
  }

  private persistir(texto: string): Promise<void> {
    this.escritura = this.escritura.then(async () => {
      try {
        await Preferences.set({ key: CLAVE, value: texto });
        try {
          if (this.leerLocal(DIARIO) === texto) localStorage.removeItem(DIARIO);
        } catch { /* Una copia pendiente equivalente se ignora al iniciar. */ }
        this.error = false;
      } catch {
        this.error = true;
      }
    });
    return this.escritura;
  }
}
