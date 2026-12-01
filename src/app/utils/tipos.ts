export const ESTILO_TIPO: Record<string, [string, string]> = {
  normal: ['#696760', '○'], fire: ['#af381e', '♨'], water: ['#2055b2', '≈'],
  electric: ['#806100', 'ϟ'], grass: ['#356c22', '❋'], ice: ['#316b77', '❄'],
  fighting: ['#9c302d', '✊'], poison: ['#862696', '☠'], ground: ['#795028', '▱'],
  flying: ['#62549f', '⌁'], psychic: ['#a02a63', '✺'], bug: ['#586518', '✣'],
  rock: ['#735e2d', '◆'], ghost: ['#554174', '◉'], dragon: ['#4f35ac', '♜'],
  dark: ['#55463f', '☾'], steel: ['#536177', '⬡'], fairy: ['#963971', '✦'],
};

export function quitarImagenRota(evento: Event): void {
  const imagen = evento.target as HTMLImageElement;
  if (!imagen.src.endsWith('/assets/pokemon-sin-imagen.svg')) {
    imagen.src = 'assets/pokemon-sin-imagen.svg';
  } else {
    imagen.hidden = true;
  }
}
