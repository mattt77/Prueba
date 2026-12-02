import { Dex, TeamValidator, toID } from '@pkmn/sim';
import type { PokemonSet } from '@pkmn/sim';
import { ROLES_GENERACION } from './battle-protocol';
import type { GeneracionEquipo, ModoGeneracion, RolGeneracion } from './battle-protocol';

type Candidato = { set: PokemonSet; identidad: string; roles: RolGeneracion[]; potencia: number; defensa: number };

const PLANES: Partial<Record<ModoGeneracion, RolGeneracion[]>> = {
  balanced: ['physical', 'special', 'wall', 'support'],
  offense: ['physical', 'special', 'physical', 'special', 'physical'],
  defense: ['wall', 'support', 'wall', 'support', 'wall'],
  roles: ['physical', 'special', 'wall', 'support', 'wall', 'support'],
};

const CLIMAS = {
  rain: { activar: ['drizzle', 'raindance'], apoyar: ['swiftswim', 'raindish', 'hydration', 'dryskin', 'thunder', 'hurricane'] },
  sun: { activar: ['drought', 'orichalcumpulse', 'sunnyday'], apoyar: ['chlorophyll', 'solarpower', 'harvest', 'protosynthesis', 'solarbeam', 'solarblade'] },
  sand: { activar: ['sandstream', 'sandstorm'], apoyar: ['sandrush', 'sandforce', 'sandveil'] },
  snow: { activar: ['snowwarning', 'snowscape', 'hail', 'chillyreception'], apoyar: ['slushrush', 'icebody', 'snowcloak', 'blizzard', 'auroraveil'] },
};

export function componerEquipo(opciones: GeneracionEquipo, generador: { getTeam(): PokemonSet[] }): PokemonSet[] {
  const gen = Number(opciones.formato[3]);
  const dex = Dex.forGen(gen);
  const especie = opciones.especie.trim() ? dex.species.get(opciones.especie) : null;
  if (!especie && opciones.modo === 'species') throw new Error('battle.randomSpecies');
  if (especie && !especie.exists) throw new Error('battle.randomSpecies');
  if (opciones.modo === 'mono' && !dex.types.get(opciones.monotipo).exists) throw new Error('battle.randomCriteria');
  if (opciones.modo === 'generation' && (!Number.isInteger(opciones.origen) || opciones.origen < 1 || opciones.origen > gen)) {
    throw new Error('battle.randomCriteria');
  }
  if (opciones.modo === 'roles' && opciones.roles &&
    (opciones.roles.length !== 6 || !opciones.roles.every((rol) => ROLES_GENERACION.includes(rol)))) {
    throw new Error('battle.randomCriteria');
  }
  const clima = opciones.modo === 'weather' ? CLIMAS[opciones.clima] : undefined;
  const validador = opciones.modo === 'format' ? new TeamValidator(opciones.formato) : undefined;
  const candidatos: Candidato[] = [];
  const vistos = new Set<string>();
  const evaluar = (entrada: PokemonSet): Candidato | undefined => {
    const info = dex.species.get(entrada.species);
    if (opciones.modo === 'mono' && !info.types.some((tipo) => toID(tipo) === toID(opciones.monotipo))) return;
    if (opciones.modo === 'generation' && info.gen !== opciones.origen) return;
    const set: PokemonSet = { ...entrada, moves: [...entrada.moves], evs: { ...entrada.evs }, ivs: { ...entrada.ivs }, shiny: false };
    const clave = JSON.stringify([info.id, set.ability, set.item, [...set.moves].sort()]);
    if (vistos.has(clave)) return;
    vistos.add(clave);
    if (validador) {
      set.level = validador.ruleTable.maxLevel ?? 100;
      if (validador.validateSet(set, {})) return;
    }
    const movimientos = set.moves.map((m) => dex.moves.get(m));
    const roles: RolGeneracion[] = [];
    const stats = info.baseStats;
    if (stats.atk >= 85 && movimientos.filter((m) => m.category === 'Physical').length >= 2) roles.push('physical');
    if (stats.spa >= 85 && movimientos.filter((m) => m.category === 'Special').length >= 2) roles.push('special');
    if (stats.hp + Math.max(stats.def, stats.spd) >= 170) roles.push('wall');
    if (movimientos.filter((m) => m.category === 'Status').length >= 2) roles.push('support');
    return { set, roles, identidad: toID(info.baseSpecies),
      potencia: Math.max(stats.atk, stats.spa) + stats.spe / 2, defensa: stats.hp + (stats.def + stats.spd) / 2 };
  };

  if (especie && opciones.modo !== 'random' && 'randomSet' in generador && typeof generador.randomSet === 'function') {
    // Las tres implementaciones de @pkmn/randoms exponen randomSet, aunque la interfaz pública no lo tipa.
    try {
      const set = (generador as { randomSet: (especie: string) => PokemonSet }).randomSet(especie.name);
      if (toID(set.species) === especie.id) {
        const candidato = evaluar(set);
        if (candidato) candidatos.push(candidato);
      }
    } catch { /* Una especie sin set en esta generación puede aparecer de otra forma en el muestreo. */ }
  }

  const coincide = (c: Candidato, recursos: string[]) =>
    [c.set.ability, ...c.set.moves].some((m) => recursos.includes(toID(m)));
  const escoger = (inicio: number) => {
    const equipo: Candidato[] = [];
    const pool = [...candidatos.slice(inicio), ...candidatos.slice(0, inicio)];
    const tomar = (criterio: (c: Candidato) => boolean) => {
      const nuevo = pool.find((c) => criterio(c) && !equipo.some((e) => e.identidad === c.identidad ||
        (validador && c.set.item && toID(e.set.item) === toID(c.set.item) && validador.ruleTable.has('itemclause'))));
      if (!nuevo) return false;
      equipo.push(nuevo);
      return true;
    };
    if (especie && !tomar((c) => toID(c.set.species) === especie.id)) return;
    if (clima) {
      if (!equipo.some((c) => coincide(c, clima.activar))) {
        if (!tomar((c) => coincide(c, clima.activar))) return;
      }
      const activador = equipo.find((c) => coincide(c, clima.activar));
      if (!equipo.some((c) => c !== activador && coincide(c, clima.apoyar)) && !tomar((c) => coincide(c, clima.apoyar))) return;
    }
    const plan = [...((opciones.modo === 'roles' && opciones.roles) || PLANES[opciones.modo] || [])];
    for (const miembro of equipo) {
      const i = plan.findIndex((rol) => miembro.roles.includes(rol));
      if (i >= 0) plan.splice(i, 1);
    }
    if (opciones.modo === 'offense') pool.sort((a, b) => b.potencia - a.potencia);
    if (opciones.modo === 'defense') pool.sort((a, b) => b.defensa - a.defensa);
    for (const rol of plan) {
      if (!tomar((c) => c.roles.includes(rol))) return;
    }
    while (equipo.length < 6) {
      if (!tomar(() => true)) return;
    }
    const sets = equipo.map((c) => structuredClone(c.set));
    if (!validador?.validateTeam(sets)) return sets;
    return undefined;
  };

  for (let muestra = 0; muestra < 120; muestra++) {
    const equipo = generador.getTeam();
    if (opciones.modo === 'random') {
      if (!especie || equipo.some((m) => toID(m.species) === especie.id)) return equipo.map((set) => ({ ...set, shiny: false }));
      continue;
    }
    for (const set of equipo) {
      const candidato = evaluar(set);
      if (candidato) candidatos.push(candidato);
    }
    if (muestra % 5 !== 4 || candidatos.length < 6) continue;
    for (let intento = 0; intento < Math.min(candidatos.length, 5); intento++) {
      const resultado = escoger((intento + muestra) % candidatos.length);
      if (resultado) return resultado;
    }
  }
  throw new Error(opciones.modo === 'random' ? 'battle.randomNotFound' : 'battle.randomNoTeam');
}
