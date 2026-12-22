/* Couleurs des surfaces dessinées en code (dessus du sol illustré, passerelles, loopings) selon le lieu :
   violet du quai au coucher de soleil, pierre du trottoir au coucher de soleil. La scène choisit le lieu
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
  dessus: '#b39a92',
  dessusFond: '#86706e',
  lisere: '#e6c8b4',
  tiret: '#9a8078',
  tranche: '#8e7672',
  poutre: '#4f3e58',
  acier: '#2f2438',
  reflet: '#e0a080',
  rivet: '#8a6a76',
  sous: '#2a1a22',
};

const HANGAR: Materiau = {
  dessus: '#3a4d5a',
  dessusFond: '#24363f',
  lisere: '#ffe98a',
  tiret: '#2fa390',
  tranche: '#2c4048',
  poutre: '#1a2a34',
  acier: '#0f1a22',
  reflet: '#f0d890',
  rivet: '#5a7a86',
  sous: '#0c131b',
};

/** promenade de la plage : béton sable clair, liseré crème, peinture turquoise (lus sur « plage-sol ») */
const PLAGE: Materiau = {
  dessus: '#e8d6b4',
  dessusFond: '#cdb894',
  lisere: '#fef2c0',
  tiret: '#36978d',
  tranche: '#dac0a7',
  poutre: '#7a5a4a',
  acier: '#3a2a34',
  reflet: '#fff4d0',
  rivet: '#af9276',
  sous: '#160a1d',
};

const MATERIAUX: Record<string, Materiau> = { port: PORT, ville: VILLE, hangar: HANGAR, plage: PLAGE };

let actuel = PORT;

export function choisitMateriau(lieu: string | undefined): void {
  actuel = (lieu && MATERIAUX[lieu]) || PORT;
}

export const materiau = (): Materiau => actuel;
