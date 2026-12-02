export const LOGROS = [
  'team', 'full', 'quiz', 'shiny', 'win', 'tenWins', 'calc', 'training', 'formats',
] as const;

export type Logro = typeof LOGROS[number];
export type Logros = Partial<Record<Logro, number>>;

export interface ProgresoCombate {
  disputados: number;
  victorias: number;
  formatos: string[];
}
