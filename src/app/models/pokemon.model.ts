export interface PokemonItem {
  id: number;
  name: string;
  imagen: string;
}

export interface StatBase {
  clave: string;
  valor: number;
}

export interface PokemonDetalle {
  id: number;
  name: string;
  imagen: string;
  tipos: string[];
  altura: number;
  peso: number;
  stats: StatBase[];
  ataques: string[]; // claves en inglés de los ataques que puede aprender
  especie: string;
  shiny: string | null;
  habilidades: { clave: string; oculta: boolean }[];
}