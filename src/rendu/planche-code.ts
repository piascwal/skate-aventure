/* Dessin de la planche en code sous une pose sans planche (figures composées) : la grille de pixels de
   `planche-pixels.ts` est mise en cache par étape du flip, puis posée sous les pieds du personnage, qu'on
   trouve en lisant l'image une fois (pied le plus bas, et milieu des pieds). */
import { type EcartPlanche } from '../jeu/duo-planches';
import { type Mouvement, PLANCHE_DE_BASE, type Planche } from '../jeu/planches';
import { type Anim } from '../moteur/banque';
import { type Couleurs } from './pinceau';
import { DEBOUT, plancheDebout } from './planche-deck';
import { COTE, PIXELS, pixelsPlanche, rotationDe } from './planche-pixels';
import { type Placement, caseDe, echelleDe } from './sprite';

/** étapes d'un flip (une grille en cache par étape) */
const ETAPES = 32;
/** la planche s'écarte des pieds pendant le flip (unités), puis revient */
const ECART_FLIP = 6;
/** du dessous des semelles au centre de la grille de la planche (unités) */
const SOUS_SEMELLE = 2;
/** rangées du bas de l'image où l'on cherche les pieds (pixels de la planche d'animation) ; un personnage qui
    tient une crosse prend tout son corps, sinon elle attire la planche */
const BANDE_PIEDS = 14;

/** poses qui tiennent la planche à bout de bras : elle est au-dessus des mains, pas sous les pieds */
const PLANCHE_EN_HAUT = new Set(['p8_suspendu']);
/** des mains au centre de la planche tenue en l'air (unités) */
const SUR_LES_MAINS = 3;

/** une planche à trouver est plus grosse que sous les pieds */
const GROSSIE = 1.5;

const grilles = new Map<string, HTMLCanvasElement>();
/** par image de la banque : deux personnages ont des animations du même nom */
const pieds = new WeakMap<HTMLImageElement, Map<string, Pieds>>();

interface Pieds {
  x: number;
  bas: number;
  haut: number;
}

/** Des couleurs, un pixel chacune. */
function toileDe(couleurs: Couleurs, largeur: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = couleurs.length / largeur;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  couleurs.forEach((c, k) => {
    if (!c) return;
    ctx.fillStyle = c;
    ctx.fillRect(k % largeur, Math.floor(k / largeur), 1, 1);
  });
  return canvas;
}

function grilleCanvas(p: Planche, m: Mouvement, etape: number): HTMLCanvasElement {
  const cle = `${p.id}-${m}-${etape}`;
  const deja = grilles.get(cle);
  if (deja) return deja;
  const canvas = toileDe(pixelsPlanche(p, rotationDe(m, etape / ETAPES)), PIXELS);
  grilles.set(cle, canvas);
  return canvas;
}

/** Planche seule qui tourne sur elle-même (objet à trouver), centrée en (x, y) ; `tour` : 0 à 1. */
export function dessinePlancheSeule(
  ctx: CanvasRenderingContext2D,
  p: Planche,
  x: number,
  y: number,
  tour: number,
): void {
  const etape = Math.floor(tour * ETAPES) % ETAPES;
  const l = COTE * GROSSIE;
  ctx.drawImage(grilleCanvas(p, 'treflip', etape), Math.round(x - l / 2), Math.round(y - l / 2), l, l);
}

/** Planche entière vue de dessous (choix de la planche) : debout en grand, ou couchée dans sa case ; `cachee` :
    seulement son ombre. */
export function plancheAuMur(p: Planche, sens: 'debout' | 'couchee', cachee = false): HTMLCanvasElement {
  let canvas = toileDe(plancheDebout(p), DEBOUT.l);
  if (sens === 'couchee') {
    const debout = canvas;
    canvas = document.createElement('canvas');
    canvas.width = DEBOUT.h;
    canvas.height = DEBOUT.l;
    const ctx = canvas.getContext('2d');
    ctx?.rotate(-Math.PI / 2);
    ctx?.drawImage(debout, -DEBOUT.l, 0);
  }
  canvas.className = `vignette-planche ${sens}${cachee ? ' cachee' : ''}`;
  return canvas;
}

/** des roues au centre de la grille (unités) */
const SOUS_LE_CENTRE = 4;
/** quand il en descend, sa planche l'attend devant lui */
const DEVANT = 26;

/** Planche posée au sol, quand le skateur en est descendu. */
export function dessinePlancheAuSol(
  ctx: CanvasRenderingContext2D,
  p: Planche,
  x: number,
  y: number,
  sens: 1 | -1,
): void {
  const g = grilleCanvas(p, 'kickflip', 0);
  ctx.drawImage(g, x + sens * DEVANT - COTE / 2, y - SOUS_LE_CENTRE - COTE / 2, COTE, COTE);
}

/** Pied le plus bas et milieu des pieds d'une image (en pixels de la case), lus une fois. */
function piedsDe(a: Anim, image: number): Pieds {
  let lus = pieds.get(a.image);
  if (!lus) pieds.set(a.image, (lus = new Map()));
  const cle = `${a.row}-${caseDe(a, image)}`;
  const r = lus.get(cle) ?? litPieds(a, caseDe(a, image));
  lus.set(cle, r);
  return r;
}

function litPieds(a: Anim, colonne: number): Pieds {
  const c = document.createElement('canvas');
  c.width = a.largeur;
  c.height = a.hauteur;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(
    a.image,
    colonne * a.largeur,
    a.row * a.hauteur,
    a.largeur,
    a.hauteur,
    0,
    0,
    a.largeur,
    a.hauteur,
  );
  const d = ctx.getImageData(0, 0, a.largeur, a.hauteur).data;
  const opaque = (i: number, j: number) => d[(j * a.largeur + i) * 4 + 3]! > 128;
  const colonnes = Array.from({ length: a.largeur }, (_, i) => i);
  const vide = (j: number) => !colonnes.some((i) => opaque(i, j));
  let bas = a.sol;
  while (bas > 0 && vide(bas - 1)) bas--;
  let haut = 0;
  while (haut < bas && vide(haut)) haut++;
  let somme = 0;
  let n = 0;
  for (let j = a.crosse ? 0 : Math.max(0, bas - BANDE_PIEDS); j < bas; j++)
    for (let i = 0; i < a.largeur; i++)
      if (opaque(i, j)) {
        somme += i;
        n++;
      }
  return { x: n ? somme / n : a.largeur / 2, bas, haut };
}

/** `loin` : elle s'éloigne des pieds (move à deux). Le dessin de la planche sous l'image `image` de `a`, à `progres` (0 à 1) de son mouvement, et où est son centre
    par rapport aux pieds du personnage (unités, y vers le bas). */
export function planchePour(
  a: Anim,
  image: number,
  m: Mouvement,
  progres: number,
  planche: Planche = PLANCHE_DE_BASE,
  loin?: EcartPlanche,
): { grille: HTMLCanvasElement; cle: string; x: number; y: number } {
  const k = echelleDe(a);
  const pi = piedsDe(a, image);
  const etape = Math.round(progres * ETAPES) % ETAPES;
  const ecart = loin?.y ?? ECART_FLIP * Math.sin(Math.PI * progres);
  const y = PLANCHE_EN_HAUT.has(a.name)
    ? -(a.sol - pi.haut) * k - SUR_LES_MAINS - ecart
    : -(a.sol - pi.bas) * k + SOUS_SEMELLE + ecart;
  const x = (pi.x - a.largeur / 2) * k + (loin?.x ?? 0);
  return { grille: grilleCanvas(planche, m, etape), cle: `${planche.id}-${m}-${etape}`, x, y };
}

/** Dessine la planche sous les pieds de l'image `image` de `a`. */
export function dessinePlancheCode(
  ctx: CanvasRenderingContext2D,
  a: Anim,
  image: number,
  p: Placement,
  m: Mouvement,
  progres: number,
  planche: Planche = PLANCHE_DE_BASE,
  loin?: EcartPlanche,
): void {
  const { grille, x, y } = planchePour(a, image, m, progres, planche, loin);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.scale(p.sens, 1);
  if (p.alpha !== undefined) ctx.globalAlpha = p.alpha;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(grille, Math.round(x - COTE / 2), Math.round(y - COTE / 2), COTE, COTE);
  ctx.restore();
}
