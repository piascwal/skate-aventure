/* Les skate coins à l'écran. Le compteur reste petit et discret ; il grossit un moment quand on en gagne. Ceux du
   combo en cours se voient à côté de son score : ils volent jusqu'au compteur s'il est posé, et tombent s'il est raté. */
import { type Partie } from '../jeu/partie';
import { dessineIconeJeton } from './jeton';
import { ecrisTexte, HAUTEUR_GLYPHE, LARGEUR_GLYPHE } from './police';
import { type Cadre } from './vue';

const ENCRE = '#1a1020';
const CREME = '#ffecb2';
const OR = '#ffd84a';
/** hauteur des icônes, en pixels d'interface : au repos, en jeu, au sommet d'un rebond */
const ICONE = { petite: 9, grosse: 18, rebond: 22 };
/** durées (s) : compteur en grand, rebond d'un nouveau skate coin, vol vers le compteur, mise perdue qui tombe */
const DUREE = { grand: 1.8, rebond: 0.12, vol: 0.45, perdue: 0.9 };
const VOLS_MAX = 7;
/** départ d'un vol après le précédent (s) */
const ECART_VOLS = 0.05;

const CONTOUR = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

interface Point {
  x: number;
  y: number;
}

const suivi = {
  partie: null as Partie | null,
  jetons: 0,
  mise: 0,
  gagneA: -99,
  miseA: -99,
  /** mise encaissée ou perdue : combien, quand, et d'où elle part */
  vol: { n: 0, a: -99 },
  perdue: { n: 0, a: -99 },
  place: { x: 0, y: 0 } as Point,
};

/** Compare avec l'image d'avant : ce qui vient d'être ramassé, encaissé ou perdu. */
function observe(p: Partie, t: number): void {
  if (suivi.partie !== p) {
    const loin = { n: 0, a: -99 };
    Object.assign(suivi, { partie: p, jetons: p.jetons, mise: p.mise.length, gagneA: -99, miseA: -99 });
    Object.assign(suivi, { vol: loin, perdue: loin });
    return;
  }
  const encaissee = p.jetons >= suivi.jetons + suivi.mise;
  if (p.mise.length < suivi.mise) {
    const fin = { n: suivi.mise, a: t };
    if (encaissee) suivi.vol = fin;
    else suivi.perdue = fin;
  }
  if (p.mise.length > suivi.mise) suivi.miseA = t;
  if (p.jetons > suivi.jetons) suivi.gagneA = t;
  suivi.jetons = p.jetons;
  suivi.mise = p.mise.length;
}

/** Une icône et son nombre, centrés en hauteur sur `y` ; `cote` : place de l'icône, `icone` : sa taille du moment. */
function nombre(c: Cadre, texte: string, p: Point, cote: number, icone: number, k: number, couleur: string) {
  const d = Math.round((cote - icone) / 2);
  dessineIconeJeton(c.ctx, Math.round(p.x + d), Math.round(p.y - icone / 2), icone);
  const y = Math.round(p.y - (HAUTEUR_GLYPHE * k) / 2);
  // en grand, un contour le détache aussi d'un ciel clair
  if (cote > ICONE.petite * k) {
    for (const [dx, dy] of CONTOUR) {
      ecrisTexte(c.ctx, texte, p.x + cote + k + (dx * k) / 2, y + (dy * k) / 2, k, ENCRE, 'gauche', null);
    }
  }
  ecrisTexte(c.ctx, texte, p.x + cote + k, y, k, couleur, 'gauche', ENCRE);
}

const grosse = (depuis: number): number => (depuis < DUREE.rebond ? ICONE.rebond : ICONE.grosse);

/** Le compteur : `x` à gauche, `y` au milieu de la ligne du chrono. */
function compteur(c: Cadre, p: Partie, x: number, y: number, k: number): void {
  const depuis = c.temps - suivi.gagneA;
  if (depuis < DUREE.grand) {
    nombre(c, String(p.jetons), { x, y }, ICONE.grosse * k, grosse(depuis) * k, k * 2, OR);
  } else if (p.jetons) {
    nombre(c, String(p.jetons), { x, y }, ICONE.petite * k, ICONE.petite * k, k, CREME);
  }
}

/** Les skate coins gagnés vont un par un du combo au compteur, en accélérant. */
function vols(c: Cadre, arrivee: Point, k: number): void {
  const { n, a } = suivi.vol;
  const cote = 13 * k;
  for (let i = 0; i < Math.min(n, VOLS_MAX); i++) {
    const f = (c.temps - a - i * ECART_VOLS) / DUREE.vol;
    if (f < 0 || f >= 1) continue;
    const x = suivi.place.x + (arrivee.x - suivi.place.x) * f * f;
    const y = suivi.place.y + (arrivee.y - suivi.place.y) * f * f + Math.sin(f * Math.PI) * 14 * k;
    dessineIconeJeton(c.ctx, Math.round(x), Math.round(y - cote / 2), cote);
  }
}

/** Le compteur et ce qui y arrive. À appeler à chaque image, avant `dessineMise`. */
export function dessineCompteur(c: Cadre, p: Partie, x: number, y: number, k: number): void {
  observe(p, c.temps);
  compteur(c, p, x, y, k);
  vols(c, { x, y }, k);
}

/** largeur du bouton Pause et de sa marge, en pixels d'interface */
const PAUSE = 46;
/** place gardée pour la mise : son icône et trois signes */
const LARGEUR_MISE = ICONE.grosse + 1 + 3 * LARGEUR_GLYPHE * 2;

/** Où poser la mise : à droite de l'autocollant du combo ; dessous si le bouton Pause prend la place (écran debout). */
export function placeMise(c: Cadre, colle: { x: number; y: number; l: number; h: number }, k: number): Point {
  const x = colle.x + colle.l + 3 * k;
  if (x + LARGEUR_MISE * k <= c.largeur - PAUSE * k)
    return { x, y: colle.y + colle.h * 0.5 + HAUTEUR_GLYPHE * k };
  const milieu = colle.x + colle.l / 2;
  return { x: Math.round(milieu - (LARGEUR_MISE * k) / 2), y: colle.y + colle.h + 12 * k };
}

/** Les skate coins en jeu, en `place` à côté du score du combo ; perdus, ils tombent. */
export function dessineMise(c: Cadre, p: Partie, place: Point | null, k: number): void {
  if (place) suivi.place = place;
  if (p.mise.length && place) {
    const icone = grosse(c.temps - suivi.miseA) * k;
    nombre(c, `+${p.mise.length}`, place, ICONE.grosse * k, icone, k * 2, OR);
  }
  const age = c.temps - suivi.perdue.a;
  if (age >= DUREE.perdue || p.mise.length) return;
  const y = suivi.place.y + Math.round(age * age * 60) * k;
  c.ctx.globalAlpha = Math.min(1, (DUREE.perdue - age) * 3);
  nombre(c, `-${suivi.perdue.n}`, { x: suivi.place.x, y }, ICONE.grosse * k, ICONE.grosse * k, k * 2, CREME);
  c.ctx.globalAlpha = 1;
}
