import type { PokemonDetalle } from '../models/pokemon.model';
import type { TiposService } from '../services/tipos.service';

export function defensa(tipos: string[][], servicio: Pick<TiposService, 'resumenEquipo'>, peso: number) {
  const tabla = servicio.resumenEquipo(tipos);
  const sinRespuesta = tabla.filter((t) => t.debiles > 0 && t.resistentes + t.inmunes === 0);
  const respaldo = tabla.filter((t) => t.resistentes + t.inmunes > 0);
  const compartidas = sinRespuesta.reduce((suma, t) => suma + Math.max(0, t.debiles - 1), 0);
  return {
    tabla, sinRespuesta, respaldo,
    puntuacion: respaldo.length * peso - sinRespuesta.length * (6 - peso) - compartidas * 2,
  };
}

export function recomendar(tipos: string[][], candidatos: PokemonDetalle[], bloqueos: boolean[],
  servicio: Pick<TiposService, 'resumenEquipo'>, peso: number, usos = new Map<string | number, number>()) {
  const inicial = defensa(tipos, servicio, peso);
  return candidatos.flatMap((pokemon) => {
    const posiciones = tipos.length < 6 ? [tipos.length] : tipos.flatMap((_, i) => bloqueos[i] ? [] : [i]);
    return posiciones.map((posicion) => {
      const nuevo = tipos.slice();
      nuevo[posicion] = pokemon.tipos;
      const final = defensa(nuevo, servicio, peso);
      return {
        pokemon, posicion, final, mejora: final.puntuacion - inicial.puntuacion,
        uso: usos.get(pokemon.name) ?? usos.get(pokemon.id),
        cubre: inicial.sinRespuesta.filter((t) => !final.sinRespuesta.some((nuevo) => nuevo.tipo === t.tipo)),
        pierde: final.sinRespuesta.filter((t) => !inicial.sinRespuesta.some((previo) => previo.tipo === t.tipo)),
      };
    }).sort((a, b) => b.mejora - a.mejora).slice(0, 1);
  }).filter((opcion) => opcion.mejora > 0).sort((a, b) => {
    const puntos = (opcion: typeof a) => opcion.mejora + (opcion.uso ?? 0) * 10;
    return puntos(b) - puntos(a);
  }).slice(0, 5);
}

const funciones: Record<string, Set<string>> = {
  hazards: new Set(['stealth-rock', 'spikes', 'toxic-spikes', 'sticky-web', 'stone-axe', 'ceaseless-edge']),
  clean: new Set(['rapid-spin', 'mortal-spin', 'defog', 'tidy-up', 'court-change']),
  pivot: new Set(['u-turn', 'volt-switch', 'flip-turn', 'parting-shot', 'teleport', 'chilly-reception', 'baton-pass']),
  heal: new Set(['recover', 'roost', 'soft-boiled', 'slack-off', 'synthesis', 'moonlight', 'morning-sun', 'shore-up',
    'strength-sap', 'wish', 'rest', 'milk-drink', 'heal-order', 'life-dew', 'jungle-healing']),
  speedControl: new Set(['tailwind', 'trick-room', 'thunder-wave', 'icy-wind', 'electroweb', 'string-shot', 'bulldoze']),
  setup: new Set(['swords-dance', 'dragon-dance', 'nasty-plot', 'quiver-dance', 'calm-mind', 'bulk-up', 'shell-smash']),
  weather: new Set(['rain-dance', 'sunny-day', 'sandstorm', 'snowscape']),
  terrain: new Set(['electric-terrain', 'grassy-terrain', 'psychic-terrain', 'misty-terrain']),
};

export interface DatosMovimiento {
  power: number | null;
  priority: number;
  damage_class: { name: string };
  type: { name: string };
  meta?: { healing: number; drain: number };
}

export function utilidad(movimientos: string[], datos: Map<string, DatosMovimiento>) {
  const roles = new Set<string>();
  const ofensivos = new Set<string>();
  for (const m of movimientos) {
    for (const [rol, lista] of Object.entries(funciones)) {
      if (lista.has(m)) roles.add(rol);
    }
    const entrada = datos.get(m);
    if (!entrada) continue;
    if (entrada.meta && (entrada.meta.healing > 0 || entrada.meta.drain > 0)) roles.add('heal');
    if (entrada.damage_class.name !== 'status') {
      ofensivos.add(entrada.type.name);
      if (entrada.priority > 0) roles.add('priority');
      if ((entrada.power ?? 0) >= 100) roles.add('power');
      roles.add(entrada.damage_class.name);
    }
  }
  return { roles: [...roles], tipos: [...ofensivos] };
}
