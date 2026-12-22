/* Couleurs de chaque ambiance : ciel en bandes, lointains, sol, modules, tags, lumières. */
import { type Ambiance } from '../jeu/niveaux/types';

export interface Palette {
  ciel: string[];
  /** couche la plus lointaine (collines, skyline) */
  loin: string;
  /** couche du milieu (immeubles, grues) */
  proche: string;
  /** mur ou palissade juste derrière la piste */
  mur: string;
  fenetre: string;
  sol: string;
  bord: string;
  trait: string;
  module: string;
  astre: string;
  nuages: string | null;
  eau: string | null;
  /** ciel étoilé et projecteurs */
  nuit: boolean;
  /** rue vue de côté : trottoir et rails du tramway sur la chaussée */
  rue?: { trottoir: string; rails: string };
  /** sol en bois sur un échafaudage de cette couleur (méga-rampe) */
  echafaudage?: string;
  /** couleurs des tags sur les murs */
  tags: string[];
  /** voile de couleur posé sur l'image (étalonnage) */
  voile: string;
}

export const PALETTES: Record<Ambiance, Palette> = {
  jour: {
    ciel: ['#3c7dd9', '#4e92e6', '#63a7f0', '#7dbcf6', '#9dd1fa', '#c3e6fd'],
    loin: '#9cc2e0',
    proche: '#5f86b0',
    mur: '#b8a48a',
    fenetre: '#cfe6f8',
    sol: '#8f8f9c',
    bord: '#e8e8f0',
    trait: '#25252f',
    module: '#c88d4f',
    astre: '#fff3a8',
    nuages: '#ffffff',
    eau: '#2f6fb8',
    nuit: false,
    tags: ['#ff4a6a', '#2fd4c8', '#ffd84a', '#7a5cff'],
    voile: '#ffd0a010',
  },
  couchant: {
    ciel: ['#3b2a5e', '#6a3a78', '#a64a7a', '#e0656a', '#f6965e', '#ffc46e'],
    loin: '#7a4a7e',
    proche: '#4a2e5a',
    mur: '#8a4a48',
    fenetre: '#ffd76a',
    sol: '#77656f',
    bord: '#e8c8a8',
    trait: '#1e1428',
    module: '#b0603a',
    astre: '#ffb35e',
    nuages: '#ff9e8a',
    eau: null,
    nuit: false,
    tags: ['#3ae0ff', '#ffe14a', '#ff5ad0', '#8aff5a'],
    voile: '#ff60301a',
  },
  'big-one': {
    ciel: ['#0e0620', '#180a34', '#260f4c', '#3a1768', '#542484', '#75379c'],
    loin: '#1c0f3a',
    proche: '#150b2c',
    mur: '#2a1a4e',
    fenetre: '#fff6c8',
    sol: '#c08c58',
    bord: '#ffe9b8',
    trait: '#0a0518',
    module: '#a8683e',
    astre: '#e8dcff',
    nuages: null,
    eau: null,
    nuit: true,
    echafaudage: '#241a44',
    tags: ['#ffe14a', '#c86aff', '#5ae0ff', '#ff5ab0'],
    voile: '#7020ff10',
  },
  'san-francisco': {
    // matin de brume : bleu-vert en haut, pêche à l'horizon
    ciel: ['#86bcbe', '#b4d4c6', '#e6dcbe', '#f8ccaa', '#f8bc9c', '#f6b09a'],
    loin: '#a8b8b4',
    proche: '#7a8c94',
    mur: '#b8705c',
    fenetre: '#fff0c4',
    sol: '#686a78',
    bord: '#efe4d2',
    trait: '#2c2a3c',
    module: '#b87848',
    astre: '#fff4dc',
    nuages: '#fff0e2',
    eau: null,
    nuit: false,
    rue: { trottoir: '#cfc2b0', rails: '#c4c8d0' },
    tags: ['#d8482e', '#2f9c94', '#f2b84a', '#e87a9a'],
    voile: '#ffb0800e',
  },
  hangar: {
    ciel: ['#0c1a22', '#12242e', '#1a303a', '#223c46', '#2c4a54', '#365862'],
    loin: '#1e343e',
    proche: '#0f1c24',
    mur: '#24404a',
    fenetre: '#f0e0a0',
    sol: '#4e6670',
    bord: '#e8d890',
    trait: '#0c131b',
    module: '#c8964e',
    astre: '#f0e0a0',
    nuages: null,
    eau: null,
    nuit: false,
    tags: ['#3ae0e0', '#ff5aa0', '#ffe14a'],
    voile: '#40a0c00c',
  },
  plage: {
    ciel: ['#1f7fd0', '#2e92dc', '#46a6e6', '#62baee', '#86ccf2', '#b8e4f6'],
    loin: '#8ab8d4',
    proche: '#3a6a86',
    mur: '#e8cc9a',
    fenetre: '#fff4c0',
    sol: '#b4a89c',
    bord: '#fff4e0',
    trait: '#24283c',
    module: '#d0844a',
    astre: '#fffbe0',
    nuages: '#ffffff',
    eau: '#1c86c0',
    nuit: false,
    tags: ['#ff5a8a', '#2fd4c8', '#ffd84a', '#ff8a2a'],
    voile: '#ffe0a00c',
  },
  fise: {
    // pleine après-midi d'été, chaleur de plomb : ciel délavé jusqu'au blanc, soleil blanc, brume de chaleur
    ciel: ['#1e86d8', '#3a9ee2', '#68b8ea', '#9ed0ee', '#d4ecf0', '#fff8dc'],
    loin: '#a8b4c4',
    proche: '#5a5068',
    mur: '#9a8a7a',
    fenetre: '#fff8e0',
    sol: '#d0c2aa',
    bord: '#ffffff',
    trait: '#2a2234',
    module: '#d88a48',
    astre: '#ffffff',
    nuages: '#ffffff',
    eau: null,
    nuit: false,
    tags: ['#ff3a6a', '#3ae0ff', '#ffe14a', '#8aff5a'],
    voile: '#fff0c01c',
  },
  contest: {
    ciel: ['#060a1e', '#0a1130', '#101c48', '#1a2e64', '#2c4a82', '#5a719a'],
    loin: '#161c3c',
    proche: '#0c0f22',
    mur: '#1a1a2e',
    fenetre: '#ffc878',
    sol: '#565a72',
    bord: '#f4e8ff',
    trait: '#07070f',
    module: '#b4b2b8',
    astre: '#fff4d8',
    nuages: null,
    eau: null,
    nuit: true,
    tags: ['#ff3a6a', '#3ae0ff', '#ffe14a', '#8aff5a'],
    voile: '#2030a008',
  },
};
