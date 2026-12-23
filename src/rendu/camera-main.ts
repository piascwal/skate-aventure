/* La petite caméra de celui qui filme, dessinée en code dans sa main (la banque n'a pas encore la planche
   `p8_skate_filme`, où elle est dessinée avec lui) : où est sa main sur chaque image, et quels gestes il fait. */
import { type Geste as GesteMove } from '../jeu/duo-moves';
import { PLANCHE_DE_BASE, type Planche } from '../jeu/planches';
import { type GenreReaction } from '../jeu/reaction';
import { type GesteSuiveur } from '../jeu/suiveur';
import { type Anim } from '../moteur/banque';
import { type Placement, echelleDe } from './sprite';

/** Sa planche quand il filme : aux couleurs de celle de ses autres images (il pousse, il saute), pour ne pas changer
    de planche sans arrêt. */
export const PLANCHES_FILMEUR: Readonly<Record<string, Planche>> = {
  mat: { ...PLANCHE_DE_BASE, id: 'filme-mat', dominante: '#4c4c56', bouts: '#4c4c56' },
  'mar-1': { ...PLANCHE_DE_BASE, id: 'filme-mar-1', dominante: '#e0662c', bouts: '#e0662c', grip: '#2a3458' },
};

type Main = readonly [number, number];

const g = (anim: string, images: readonly number[], sansPlanche = false): GesteMove => ({
  anim,
  images,
  ...(sansPlanche ? { sansPlanche } : {}),
});

/** Il roule, pousse, saute… le bras tendu, la caméra au bout. */
export const GESTES_CAMERA: Readonly<Record<string, Readonly<Record<GesteSuiveur, GesteMove>>>> = {
  mat: {
    roule: g('p8_consoler', [0, 1], true),
    pousse: g('p8_sk_pousse', [0, 1, 2, 3]),
    bas: g('p8_consoler', [1], true),
    saut: g('p8_consoler', [0], true),
    flip: g('p8_consoler', [1], true),
    attend: g('p8_consoler', [0, 1], true),
  },
  'mar-1': {
    roule: g('p8_sk_manual', [1]),
    pousse: g('p8_sk_pousse', [0, 1, 2, 3]),
    bas: g('p8_sk_manual', [1]),
    saut: g('p8_sk_ollie', [2, 3]),
    flip: g('p8_coup', [1], true),
    attend: g('p8_sk_manual', [1]),
  },
};

/** Ses réactions, en attendant la planche `p8_skate_filme_vie`. */
export const GESTES_REACTION: Readonly<Record<string, Readonly<Record<GenreReaction, GesteMove>>>> = {
  mat: {
    content: g('p8_joie', [1, 2], true),
    respect: g('p8_joie', [1], true),
    fou: g('p8_victoire', [1, 0], true),
    surpris: g('p8_surprise', [0, 1], true),
    peur: g('p8_peur', [0, 1], true),
    moque: g('p8_rire', [0, 1], true),
  },
  'mar-1': {
    content: g('p8_lancer', [0], true),
    respect: g('p8_lancer', [0], true),
    fou: g('p8_victoire', [1], true),
    surpris: g('p8_glisse_tombe', [0], true),
    peur: g('p8_glisse_tombe', [1], true),
    moque: g('p8_victoire', [1], true),
  },
};

/** Main qui tient la caméra, en pixels de la case (256 × 256), image par image. */
const MAINS: Readonly<Record<string, Readonly<Record<string, readonly Main[]>>>> = {
  mat: {
    p8_consoler: [
      [197, 155],
      [197, 155],
    ],
    p8_sk_pousse: [
      [172, 178],
      [182, 157],
      [180, 150],
      [162, 172],
    ],
    p8_joie: [
      [164, 192],
      [175, 124],
      [175, 124],
    ],
    p8_victoire: [
      [184, 98],
      [180, 72],
    ],
    p8_surprise: [
      [188, 152],
      [188, 152],
    ],
    p8_peur: [
      [172, 142],
      [172, 142],
    ],
    p8_rire: [
      [164, 172],
      [164, 172],
    ],
  },
  'mar-1': {
    p8_sk_manual: [
      [192, 118],
      [192, 142],
    ],
    p8_sk_pousse: [
      [152, 172],
      [172, 153],
      [160, 170],
      [148, 170],
    ],
    p8_sk_ollie: [
      [188, 140],
      [188, 140],
      [188, 110],
      [188, 140],
    ],
    p8_coup: [
      [180, 150],
      [207, 138],
      [180, 150],
    ],
    p8_lancer: [
      [201, 148],
      [201, 148],
      [201, 148],
    ],
    p8_victoire: [
      [184, 94],
      [184, 94],
    ],
    p8_glisse_tombe: [
      [178, 112],
      [172, 110],
      [172, 150],
    ],
  },
};

/** La caméra en pixels : boîtier noir, reflet, gros objectif clair vers l'avant, poignée au-dessus, voyant. */
const DESSIN: readonly string[] = [
  '..kkkkk....',
  '..k...k....',
  '.kkkkkkkkk.',
  'kkrggggkwwk',
  'kkkkkkkkwbk',
  'kkgggggkwwk',
  '.kkkkkkkkk.',
];
const COULEURS: Readonly<Record<string, string>> = {
  k: '#101016',
  g: '#565668',
  w: '#e4eaf2',
  b: '#58b8ff',
  r: '#ff3030',
};
/** la main tient le boîtier par ici (pixels du dessin) */
const PRISE = { x: 3, y: 5 };
/** le voyant clignote (fois par seconde) */
const CLIGNOTE = 2.5;

/** La caméra seule, posée en (x, y) : `sens` = côté qu'elle filme. */
export function dessineCamera(
  ctx: CanvasRenderingContext2D,
  p: Placement,
  main: { x: number; y: number },
  temps: number,
): void {
  const allume = Math.floor(temps * CLIGNOTE * 2) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.scale(p.sens, 1);
  ctx.translate(Math.round(main.x - PRISE.x), Math.round(main.y - PRISE.y));
  DESSIN.forEach((ligne, j) => {
    [...ligne].forEach((c, i) => {
      if (c === '.') return;
      ctx.fillStyle = COULEURS[c === 'r' && !allume ? 'k' : c]!;
      ctx.fillRect(i, j, 1, 1);
    });
  });
  ctx.restore();
}

/** La caméra dans la main du rider, sur cette image ; rien si l'image vient de la planche où elle est déjà dessinée. */
export function dessineCameraEnMain(
  ctx: CanvasRenderingContext2D,
  a: Anim,
  image: number,
  perso: string,
  p: Placement,
  temps: number,
): void {
  const main = MAINS[perso]?.[a.name]?.[image];
  if (!main) return;
  const k = echelleDe(a);
  dessineCamera(ctx, p, { x: (main[0] - a.largeur / 2) * k, y: (main[1] - a.sol) * k }, temps);
}
