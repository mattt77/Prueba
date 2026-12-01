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

export interface NodoEvolucion {
  species: ReferenciaApi;
  evolves_to: NodoEvolucion[];
}

export function idDeReferencia(referencia: ReferenciaApi): number {
  return Number(referencia.url.split('/').filter(Boolean).pop());
}
