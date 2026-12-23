/* Lieux qui n'ont pas encore leurs images : leurs feuilles de papier sont découpées dans les fonds dessinés en code
   du niveau. Le lointain est peint sur une grande toile ; les couches proches ont chacune leur feuille. */
import { type LieuPapier } from '../../jeu/histoire/papier/types';
import * as stade from '../fond-big-one';
import * as mairie from '../fond-contest';
import * as fise from '../fond-fise';
import * as sf from '../fond-san-francisco';
import { dessineCiel } from '../fond';
import { fouleDerriere } from '../foule';
import { PALETTES, type Palette } from '../palette';
import { UNITE_PAR_PIXEL } from '../pixels';
import { type Cadre } from '../vue';

type Peint = (c: Cadre, p: Palette) => void;

/** distance de la caméra à la scène pour laquelle les couches ont la même taille que dans le jeu */
const RECUL = 340;
/** toile du lointain : largeur et hauteur vues du jeu (unités), pixels par unité, profondeur */
const LOIN = { l: 1400, h: 760, densite: 1.45, z: -760, oeil: 40 };
const LARGEUR_MAX = 2048;
/** les pixels du code peuvent être un peu plus gros que ceux des images */
const FINESSE = 0.9;
/** instant du fond en mouvement que l'on fige sur le papier */
const INSTANT = 11;

export interface CoucheCode {
  cle: string;
  z: number;
  /** parallaxe de la couche dans le jeu */
  prof: number;
  /** taille de la feuille, en unités de la couche */
  l: number;
  h: number;
  /** ordonnée du bas de la feuille dans la couche */
  base: number;
  /** abscisse du monde au milieu de la feuille */
  x?: number;
  /** une seule feuille au milieu du lieu (elle ne se répète pas) */
  seule?: boolean;
  /** hauteur du bas de la feuille dans la scène (sous le plateau : on ne voit que le haut) */
  y?: number;
  peint: Peint;
}

export interface FondCode {
  loin: Peint;
  proches: readonly CoucheCode[];
}

const HAUT_DE_FOULE = 160;

/** Les rangées serrées du contest, sur leur fond de nuit. */
function fouleDuContest(c: Cadre): void {
  const z = c.zoom * mairie.PROF_FOULE;
  c.ctx.fillStyle = '#0a0a14';
  c.ctx.fillRect(0, c.hauteur - HAUT_DE_FOULE * z, c.largeur, c.hauteur);
  fouleDerriere(c, c.hauteur, 0, z);
}

const FONDS: Partial<Record<LieuPapier, FondCode>> = {
  'san-francisco': {
    loin: (c, p) => {
      sf.baie(c, p);
      sf.pont(c);
      sf.brouillard(c, 0.12, -620, 0.8, 1);
      sf.centre(c, p);
      sf.brouillard(c, 0.2, -250, 0.6, 40);
    },
    proches: [
      { cle: 'maisons', z: -300, prof: 0.36, l: 1700, h: 440, base: 20, peint: sf.maisons },
      { cle: 'tramway', z: -235, prof: 0.5, l: 1500, h: 130, base: 20, x: 300, peint: sf.tramway },
      { cle: 'trottoir', z: -180, prof: 0.6, l: 1200, h: 270, base: 40, peint: sf.trottoir },
    ],
  },
  'big-one': {
    loin: (c, p) => {
      stade.toit(c, p);
      stade.tribune(c, 0.18, 860, 330, '#ff5ab0');
      stade.tribune(c, 0.25, 420, 330, '#5ae0ff');
    },
    proches: [
      { cle: 'structures', z: -320, prof: 0.36, l: 2300, h: 540, base: 40, x: 3200, peint: stade.structures },
      { cle: 'barriere', z: -170, prof: 0.6, l: 1120, h: 92, base: 40, peint: stade.barriere },
    ],
  },
  fise: {
    loin: (c, p) => {
      fise.villeLointaine(c, p);
      fise.platanes(c);
    },
    proches: [
      { cle: 'structures', z: -320, prof: 0.35, l: 1400, h: 330, base: 40, peint: fise.structures },
      { cle: 'gradins', z: -180, prof: 0.6, l: 1200, h: 112, base: 40, peint: fise.gradins },
    ],
  },
  contest: {
    loin: mairie.immeubles,
    proches: [
      {
        cle: 'mairie',
        z: -470,
        prof: 0.26,
        l: 1200,
        h: 920,
        base: 120,
        x: mairie.MILIEU,
        seule: true,
        peint: mairie.mairie,
      },
      {
        cle: 'galeries',
        z: -330,
        prof: 0.4,
        l: 2600,
        h: 420,
        base: 100,
        x: mairie.MILIEU,
        peint: mairie.galeries,
      },
      {
        cle: 'foule',
        z: -190,
        prof: mairie.PROF_FOULE,
        l: 1200,
        h: 190,
        base: 40,
        x: mairie.MILIEU,
        y: -88,
        peint: fouleDuContest,
      },
      {
        cle: 'portique',
        z: -150,
        prof: 0.8,
        l: 1420,
        h: 300,
        base: 40,
        x: mairie.MILIEU,
        seule: true,
        peint: mairie.portiqueArriere,
      },
    ],
  },
};

export const fondCode = (lieu: LieuPapier): FondCode | undefined => FONDS[lieu];

function cadre(l: number, h: number, zoom: number, cam: { x: number; y: number }): Cadre {
  const toile = document.createElement('canvas');
  toile.width = Math.round(l);
  toile.height = Math.round(h);
  const ctx = toile.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return {
    ctx,
    largeur: toile.width,
    hauteur: toile.height,
    zoom,
    cam: { ...cam, regard: 0, secousse: 0 },
    vue: { largeur: toile.width / zoom, hauteur: toile.height / zoom } as Cadre['vue'],
    temps: INSTANT,
  };
}

/** Une feuille à poser : sa toile, sa taille dans la scène, et où elle se tient. */
export interface FeuilleCode {
  cle: string;
  peint: () => HTMLCanvasElement;
  l: number;
  h: number;
  y: number;
  z: number;
  seule: boolean;
}

/** Le lointain, avec son ciel (sauf si le ciel est une image de la banque). */
export function feuilleLointaine(lieu: LieuPapier, f: FondCode, ciel: boolean): FeuilleCode {
  const k = (RECUL - LOIN.z) / RECUL;
  return {
    cle: `${lieu}-loin-${ciel}`,
    peint: () => {
      const p = PALETTES[lieu as keyof typeof PALETTES];
      const d = LOIN.densite;
      const c = cadre(LOIN.l * d, LOIN.h * d, d, { x: 0, y: -LOIN.oeil });
      if (ciel) dessineCiel(c, p);
      f.loin(c, p);
      return c.ctx.canvas;
    },
    l: LOIN.l * k,
    h: LOIN.h * k,
    // l'horizon de la toile est à hauteur d'œil
    y: LOIN.oeil - (LOIN.h * k) / 2,
    z: ciel ? LOIN.z : LOIN.z + 40,
    seule: false,
  };
}

export function feuilleProche(lieu: LieuPapier, q: CoucheCode): FeuilleCode {
  const k = (q.prof * (RECUL - q.z)) / RECUL;
  const s = Math.min(LARGEUR_MAX / q.l, (k / UNITE_PAR_PIXEL) * FINESSE);
  return {
    cle: `${lieu}-${q.cle}`,
    peint: () => {
      const cam = { x: q.x ?? 0, y: q.base - q.h / 2 };
      const c = cadre(q.l * s, q.h * s, s / q.prof, cam);
      q.peint(c, PALETTES[lieu as keyof typeof PALETTES]);
      return c.ctx.canvas;
    },
    l: q.l * k,
    h: q.h * k,
    y: q.y ?? -1,
    z: q.z,
    seule: q.seule ?? false,
  };
}
