export interface ReferenciaApi {
  name: string;
  url: string;
}

export interface ListaApi {
  results: ReferenciaApi[];
  next: string | null;
}

export interface NombreApi {
  name: string;
  language: ReferenciaApi;
}

export interface RespuestaTipo {
  damage_relations: Record<
    `${'double' | 'half' | 'no'}_damage_${'from' | 'to'}`,
    ReferenciaApi[]
  >;
  pokemon: { pokemon: ReferenciaApi }[];
}

export interface RespuestaPokemon {
  id: number;
  name: string;
  height: number;
  weight: number;
  species: ReferenciaApi;
  types: { slot: number; type: ReferenciaApi }[];
  stats: { stat: ReferenciaApi; base_stat: number }[];
  moves: { move: ReferenciaApi }[];
  abilities: { ability: ReferenciaApi; is_hidden: boolean }[];
  sprites: {
    front_default: string | null;
    other?: { 'official-artwork'?: { front_default: string | null; front_shiny: string | null } };
  };
}

export interface RespuestaEspecie {
  generation: ReferenciaApi;
  gender_rate: number;
  flavor_text_entries: { flavor_text: string; language: ReferenciaApi }[];
  evolution_chain: { url: string } | null;
  varieties: { pokemon: ReferenciaApi; is_default: boolean }[];
}

export interface DetalleEvolucion {
  trigger?: ReferenciaApi;
  min_level?: number | null;
  min_happiness?: number | null;
  min_affection?: number | null;
  min_beauty?: number | null;
  item?: ReferenciaApi | null;
  held_item?: ReferenciaApi | null;
  location?: ReferenciaApi | null;
  known_move?: ReferenciaApi | null;
  known_move_type?: ReferenciaApi | null;
  party_species?: ReferenciaApi | null;
  party_type?: ReferenciaApi | null;
  trade_species?: ReferenciaApi | null;
  gender?: number | null;
  relative_physical_stats?: number | null;
  time_of_day?: string;
  needs_overworld_rain?: boolean;
  turn_upside_down?: boolean;
}

export interface NodoEvolucion {
  evolution_details?: DetalleEvolucion[];
  species: ReferenciaApi;
  evolves_to: NodoEvolucion[];
}

export function idDeReferencia(referencia: ReferenciaApi): number {
  return Number(referencia.url.split('/').filter(Boolean).pop());
}
