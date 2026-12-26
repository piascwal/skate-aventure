/* Les planches de skate, dessinées en code (pas d'image dans la banque) : chacune a une couleur dominante,
   celle de son dessous et de sa tranche, qu'on reconnaît même pendant un flip. Le reste de la collection : `collection.ts` et les fiches des niveaux. */

export interface Planche {
  id: string;
  nom: string;
  /** couleur dominante : dessous et tranche */
  dominante: string;
  /** motif du dessous (emblème au centre) */
  motif: string;
  /** bandes aux deux bouts du dessous */
  bouts: string;
  grip: string;
  roues: string;
  trucks: string;
}

/** Les planches de départ, une par personnage. */
export const PLANCHES: readonly Planche[] = [
  {
    id: 'aigle',
    nom: 'EAGLE',
    dominante: '#f08a24',
    motif: '#6b2410',
    bouts: '#ffe08a',
    grip: '#26262e',
    roues: '#f2f2f2',
    trucks: '#9aa0aa',
  },
  {
    id: 'puck',
    nom: 'PUCK',
    dominante: '#2f49b8',
    motif: '#f4f4f4',
    bouts: '#f0642c',
    grip: '#26262e',
    roues: '#f2f2f2',
    trucks: '#9aa0aa',
  },
];

/** Celle du vainqueur du contest. */
export const TROPHEE: Planche = {
  id: 'trophee',
  nom: 'GOLD',
  dominante: '#f0b428',
  motif: '#7a4a10',
  bouts: '#fff2b0',
  grip: '#26262e',
  roues: '#f2f2f2',
  trucks: '#9aa0aa',
};

export const PLANCHE_DE_BASE: Planche = PLANCHES[0]!;

/** Mouvements de la planche dessinés en code : les flips du catalogue, puis leurs variantes. */
export const MOUVEMENTS = [
  'kickflip',
  'heelflip',
  'shoveit',
  'treflip',
  'impossible',
  'hardflip',
  'varial',
  'varial-heelflip',
  'laser',
  'shoveit-360',
  'shoveit-540',
  'flip-720',
  'double-kickflip',
  'double-heelflip',
  'double-impossible',
] as const;
export type Mouvement = (typeof MOUVEMENTS)[number];

/** Mouvement en nombre (0 = pas de planche dessinée en code), pour le ralenti et le réseau. */
export const numeroMouvement = (m: Mouvement | undefined): number => (m ? MOUVEMENTS.indexOf(m) + 1 : 0);
export const mouvementDe = (n: number): Mouvement | null => MOUVEMENTS[n - 1] ?? null;
