/* Couleurs des surfaces dessinées en code (dessus du sol illustré, passerelles, loopings) selon le lieu :
   violet du quai au coucher de soleil, pierre grise du trottoir en plein jour. La scène choisit le lieu
   avant de dessiner le terrain. */

export interface Materiau {
  /** dessus vu de trois quarts, son bord arrière, son liseré avant */
  dessus: string;
  dessusFond: string;
  lisere: string;
  /** tirets peints sur le dessus */
  tiret: string;
  /** tranche du tablier, poutre, acier des treillis et piliers, reflet des piliers, rivets */
  tranche: string;
  poutre: string;
  acier: string;
  reflet: string;
  rivet: string;
  /** sous l'illustration du sol */
  sous: string;
}

const PORT: Materiau = {
  dessus: '#6e4560',
  dessusFond: '#4e2e48',
  lisere: '#a8687a',
  tiret: '#d9a33c',
  tranche: '#553450',
  poutre: '#3d2650',
  acier: '#2a1a36',
  reflet: '#e0656a',
  rivet: '#8a5a78',
  sous: '#1c1024',
};

const VILLE: Materiau = {
  dessus: '#aaa8a1',
  dessusFond: '#7c7a74',
  lisere: '#d8d5cc',
  tiret: '#8e8b84',
  tranche: '#8a8780',
  poutre: '#4f5965',
  acier: '#2f3640',
  reflet: '#a9c3d6',
  rivet: '#7d8b99',
  sous: '#2a2019',
};

const MATERIAUX: Record<string, Materiau> = { port: PORT, ville: VILLE };

let actuel = PORT;

export function choisitMateriau(lieu: string | undefined): void {
  actuel = (lieu && MATERIAUX[lieu]) || PORT;
}

export const materiau = (): Materiau => actuel;
