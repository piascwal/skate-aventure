/* Les missions de chaque niveau, par nom de niveau. Les lettres se prennent dans une seule partie, en changeant
   de ligne ; la planche est tout en haut, il faut un saut chargé ; les points de stats sont répartis entre les
   lignes. `tests/missions.test.ts` vérifie que chaque objet peut être ramassé. */
import { COLLECTION } from '../collection';
import { type Planche } from '../planches';
import { type FicheMissions, type Place } from './types';

const sur = (etage: 'sol' | 'passerelle' | 'haute' | 'module') => (x: number, h: number) => ({
  x,
  sur: etage,
  h,
});
const sol = sur('sol');
const passerelle = sur('passerelle');
const haute = sur('haute');
const module = sur('module');
const skyLine = (x: number): Place => ({ skyLine: x });

/** hauteurs au-dessus de la piste : pris en roulant, en sautant, ou seulement d'un saut bien chargé */
const ROULE = 34;
const SAUT = 130;
const HAUT = 195;

const planche = (id: string, nom: string, dominante: string, motif: string, bouts: string): Planche => ({
  id,
  nom,
  dominante,
  motif,
  bouts,
  grip: '#26262e',
  roues: '#f2f2f2',
  trucks: '#9aa0aa',
});

const STALEFISH = { id: 'stalefish', nom: 'STALEFISH', direction: '↑' } as const;
const TAIL_GRAB = { id: 'tailgrab', nom: 'TAIL GRAB', direction: '↓' } as const;
const METHOD = { id: 'method', nom: 'METHOD', direction: '←' } as const;

const gap = (nom: string) => ({ id: `gap-${nom}`, nom });

export const FICHES: Readonly<Record<string, FicheMissions>> = {
  MARSEILLE: {
    combo: 40000,
    chrono: 111,
    grab: { ...STALEFISH, lieu: 'L’ESCALIER DU CHANTIER' },
    passage: gap('SKY LOOP'),
    lettres: [
      passerelle(2300, SAUT),
      haute(6000, ROULE),
      haute(17500, ROULE),
      skyLine(34300),
      passerelle(48420, 90),
    ],
    planche: {
      modele: planche('ancre', 'ANCHOR', '#c8323c', '#ffecb2', '#26264a'),
      place: haute(44150, HAUT),
    },
    stats: [sol(12900, ROULE), haute(28750, ROULE), haute(43000, ROULE)],
  },
  'HANGAR 13': {
    combo: 60000,
    grab: { ...METHOD, lieu: 'LE BOWL', zone: [2380, 3180] },
    passage: { id: 'wallride', nom: 'WALL RIDE' },
    lettres: [sol(-350, SAUT), module(900, SAUT), passerelle(1500, SAUT), sol(2700, ROULE), sol(4800, SAUT)],
    planche: {
      modele: planche('neon', 'NEON', '#e83fb0', '#3ae0ff', '#26264a'),
      place: { x: 4415, y: -500 },
    },
    stats: [{ x: 5, y: -430 }],
  },
  BARCELONE: {
    combo: 40000,
    chrono: 82,
    grab: { ...TAIL_GRAB, lieu: 'LE GRAND ESCALIER' },
    passage: gap('LE SAUT DE L’IMMEUBLE'),
    lettres: [
      passerelle(2750, SAUT),
      haute(7000, ROULE),
      sol(14800, ROULE),
      passerelle(20000, SAUT),
      haute(28600, SAUT),
    ],
    planche: {
      modele: planche('metro', 'METRO', '#ffd23c', '#1a1020', '#c8323c'),
      place: haute(26200, HAUT),
    },
    stats: [sol(2450, SAUT), skyLine(9950), sol(31800, ROULE)],
  },
  'VENICE BEACH': {
    combo: 40000,
    chrono: 54,
    grab: { ...METHOD, lieu: 'LE GRAND TROU DE LA JETÉE' },
    passage: gap('LE GRAND BASSIN'),
    lettres: [
      sol(3800, ROULE),
      skyLine(10400),
      passerelle(12800, ROULE),
      haute(15600, SAUT),
      haute(26600, SAUT),
    ],
    planche: { modele: planche('vague', 'WAVE', '#1fb7c4', '#ffffff', '#ff8a5a'), place: haute(12450, HAUT) },
    stats: [passerelle(4700, SAUT), sol(17600, ROULE), haute(20750, ROULE)],
  },
  'THE BIG ONE': {
    combo: 50000,
    chrono: 53,
    grab: { ...STALEFISH, lieu: 'AU-DESSUS DU BOWL' },
    passage: gap('LE GRAND VIDE'),
    lettres: [
      haute(4100, SAUT),
      skyLine(8500),
      passerelle(10550, ROULE),
      haute(17100, SAUT),
      sol(19700, ROULE),
    ],
    planche: {
      modele: planche('eclair', 'BOLT', '#7a3cf0', '#ffe03c', '#26264a'),
      place: haute(11600, HAUT),
    },
    stats: [haute(7100, SAUT), haute(13500, ROULE), sol(18200, ROULE)],
  },
  'SAN FRANCISCO': {
    combo: 50000,
    chrono: 45,
    grab: { ...METHOD, lieu: 'LE CARREFOUR' },
    passage: gap('AU-DESSUS DE LA BAIE'),
    lettres: [
      sol(1700, SAUT),
      haute(4100, ROULE),
      passerelle(7500, SAUT),
      skyLine(10500),
      haute(16500, SAUT),
    ],
    planche: {
      modele: planche('pont', 'GOLDEN', '#d8482e', '#ffe6c4', '#5a1e24'),
      place: haute(11250, HAUT),
    },
    stats: [haute(6600, SAUT), haute(14200, ROULE), sol(19950, ROULE)],
  },
  'FISE DE MONTPELLIER': {
    combo: 60000,
    chrono: 50,
    grab: { ...TAIL_GRAB, lieu: 'LE MÉGA GAP' },
    passage: gap('LA DERNIÈRE MARCHE'),
    lettres: [
      sol(4000, SAUT),
      haute(6500, SAUT),
      skyLine(10500),
      passerelle(13200, SAUT),
      haute(17000, ROULE),
    ],
    planche: {
      modele: planche('soleil', 'HEATWAVE', '#ff6a1f', '#ffe03c', '#c8323c'),
      place: haute(10150, HAUT),
    },
    stats: [sol(5800, ROULE), haute(11600, ROULE), sol(16700, ROULE)],
  },
  'LE CONTEST': {
    combo: 15000,
    grab: { ...STALEFISH, lieu: 'SPINE TRANSFER' },
    passage: { id: 'handplant', nom: 'HANDPLANT' },
    lettres: [
      { x: 4, y: -200 },
      module(260, ROULE),
      { x: 531, y: -190 },
      module(800, ROULE),
      { x: 1060, y: -200 },
    ],
    planche: {
      modele: COLLECTION.find((p) => p.id === 'festival')!,
      place: { x: 531, y: -260 },
    },
    stats: [{ x: 1060, y: -290 }],
  },
};
