/* À plusieurs, pendant la partie. En chrono, une barre de course en haut : la tête de chacun avance vers le drapeau.
   À droite sous le bouton Pause, le classement en direct : le premier en grand (ses points, en tricks), les
   autres dessous. Quand quelqu'un passe devant, sa ligne clignote et une flèche monte, un court instant. */
import { type Ressources } from '../moteur/banque';
import { echelleInterface } from './pixels';
import { ecrisTexte, HAUTEUR_GLYPHE, largeurTexte } from './police';
import { COTE_TETE, dessineTete } from './tete-perso';
import { type Cadre, repereEcran } from './vue';

export interface Concurrent {
  nom: string;
  /** identifiant du personnage */
  perso: string;
  moi: boolean;
  /** en tricks */
  points?: number;
  /** en chrono : part du niveau parcourue (0 à 1) */
  avancee?: number;
  /** il vient de passer devant quelqu'un : depuis combien de temps (s), et si c'était moi */
  passe?: { depuis: number; moi: boolean };
}

const ENCRE = '#1a1020';
const VIOLET = '#3a2f55';
const CREME = '#ffecb2';
const OR = '#ffd84a';
const CYAN = '#9ff0ff';
const VERT = '#6cff8a';
const ROUGE = '#ff6a4a';

/* Mesures en pixels d'interface. La barre va du bloc score au bouton Pause ; en paysage, elle laisse aussi sa
   place à la jauge, à gauche de Pause. */
const GAUCHE_BARRE = 110;
const DROITE_BARRE = 186;
const DROITE_BARRE_DEBOUT = 76;
const Y_PISTE = 14;
const H_PISTE = 5;
/** ma tête un peu plus bas, celles des autres un peu plus haut : côte à côte, on voit les deux */
const DECALAGE = 3;
/** l'autocollant du combo se pose à cette hauteur quand la barre est là */
export const BAS_BARRE = 29;
/** le classement, sous le bouton Pause (écran debout : sous la jauge) */
const HAUT = 62;
const HAUT_DEBOUT = 90;
const MARGE = 5;
const H_PREMIER = 26;
const H_AUTRE = 14;

/* Le dépassement : clignote, puis la flèche finit de monter en s'effaçant. */
const DUREE_FLASH = 0.45;
const DUREE_FLECHE = 1.1;
const ECLATS = 9;
const MONTEE = 12;

const couleurDe = (j: Concurrent): string => (j.moi ? OR : CYAN);

export const avecBarre = (joueurs: readonly Concurrent[] | undefined): boolean =>
  joueurs?.[0]?.avancee !== undefined;

const enFlash = (j: Concurrent): boolean =>
  !!j.passe && j.passe.depuis < DUREE_FLASH && Math.floor(j.passe.depuis * ECLATS * 2) % 2 === 0;

/** Drapeau à damier au bout de la piste. */
function drapeau(c: Cadre, x: number, k: number): void {
  const { ctx } = c;
  ctx.fillStyle = ENCRE;
  ctx.fillRect(x - k, 2 * k, 3 * k, 22 * k);
  ctx.fillRect(x + k, 2 * k, 14 * k, 11 * k);
  ctx.fillStyle = CREME;
  ctx.fillRect(x, 3 * k, k, 20 * k);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      if ((i + j) % 2 === 0) ctx.fillRect(x + (2 + i * 3) * k, (3 + j * 3) * k, 3 * k, 3 * k);
}

function barre(c: Cadre, joueurs: readonly Concurrent[], res: Ressources, k: number): void {
  const { ctx } = c;
  const debout = c.hauteur > c.largeur;
  const x0 = GAUCHE_BARRE * k;
  const x1 = c.largeur - (debout ? DROITE_BARRE_DEBOUT : DROITE_BARRE) * k;
  const y = Y_PISTE * k;
  ctx.fillStyle = ENCRE;
  ctx.fillRect(x0 - k, y - k, x1 - x0 + 2 * k, (H_PISTE + 2) * k);
  ctx.fillStyle = VIOLET;
  ctx.fillRect(x0, y, x1 - x0, H_PISTE * k);
  // tirets de la route
  ctx.fillStyle = CREME;
  for (let x = x0 + 4 * k; x < x1 - 6 * k; x += 12 * k) ctx.fillRect(x, y + 2 * k, 6 * k, k);
  const moi = joueurs.find((j) => j.moi);
  const place = (j: Concurrent) => Math.round(x0 + (x1 - x0) * (j.avancee ?? 0));
  if (moi) {
    ctx.fillStyle = OR;
    ctx.fillRect(x0, y + k, place(moi) - x0, (H_PISTE - 2) * k);
  }
  drapeau(c, x1, k);
  // le premier par-dessus les suivants, et moi par-dessus tout le monde
  const dessous = [...joueurs].reverse().sort((a, b) => Number(a.moi) - Number(b.moi));
  for (const j of dessous) {
    const yTete = y + (H_PISTE / 2 + (j.moi ? DECALAGE : -DECALAGE)) * k;
    dessineTete(ctx, res, j.perso, place(j), yTete, k, enFlash(j) ? '#ffffff' : couleurDe(j));
  }
}

/** La flèche du dépassement, à gauche de la ligne : verte si c'est moi qui passe, rouge si c'est moi qu'on passe. */
function fleche(c: Cadre, j: Concurrent, x: number, bas: number, k: number): void {
  if (!j.passe || j.passe.depuis > DUREE_FLECHE) return;
  const f = j.passe.depuis / DUREE_FLECHE;
  const y = bas - 3 * HAUTEUR_GLYPHE * k - Math.round(MONTEE * (1 - (1 - f) ** 2)) * k;
  c.ctx.globalAlpha = Math.min(1, (1 - f) * 3);
  ecrisTexte(c.ctx, '↑', x, y, 3 * k, j.moi ? VERT : j.passe.moi ? ROUGE : CREME, 'droite', ENCRE);
  c.ctx.globalAlpha = 1;
}

/** Fond d'une ligne, collé à droite ; il devient clair quand la ligne clignote. */
function plaque(c: Cadre, j: Concurrent, y: number, l: number, h: number, k: number): number {
  const x = c.largeur - MARGE * k - l;
  c.ctx.globalAlpha = enFlash(j) ? 1 : 0.78;
  c.ctx.fillStyle = enFlash(j) ? '#ffffff' : ENCRE;
  c.ctx.fillRect(x, y, l, h);
  c.ctx.globalAlpha = 1;
  c.ctx.fillStyle = couleurDe(j);
  c.ctx.fillRect(x, y, k, h);
  return x;
}

function premier(c: Cadre, j: Concurrent, res: Ressources, y: number, k: number): void {
  const gros = j.points === undefined ? j.nom : String(j.points);
  const petit = j.points === undefined ? 'EN TÊTE' : j.nom;
  const taille = j.points === undefined ? Math.round(1.5 * k) : 2 * k;
  const texte = Math.max(largeurTexte(gros, taille), largeurTexte(petit, k));
  const l = texte + (COTE_TETE + 12) * k;
  const x = plaque(c, j, y, l, H_PREMIER * k, k);
  const encre = enFlash(j);
  dessineTete(c.ctx, res, j.perso, x + (4 + COTE_TETE / 2) * k, y + (H_PREMIER / 2) * k, k, couleurDe(j));
  const droite = c.largeur - (MARGE + 4) * k;
  ecrisTexte(c.ctx, petit, droite, y + 2 * k, k, encre ? ENCRE : CREME, 'droite', null);
  const yGros = y + 17 * k - (taille * HAUTEUR_GLYPHE) / 2;
  ecrisTexte(c.ctx, gros, droite, yGros, taille, encre ? ENCRE : couleurDe(j), 'droite', null);
  fleche(c, j, x - 3 * k, y + H_PREMIER * k, k);
}

function suivant(c: Cadre, j: Concurrent, rang: number, y: number, k: number): void {
  const nom = `${rang}. ${j.nom}`;
  const points = j.points === undefined ? '' : String(j.points);
  const taille = Math.round(1.5 * k);
  const droite = c.largeur - (MARGE + 4) * k;
  const lPoints = points ? largeurTexte(points, taille) + 5 * k : 0;
  const x = plaque(c, j, y, largeurTexte(nom, k) + lPoints + 9 * k, H_AUTRE * k, k);
  const couleur = enFlash(j) ? ENCRE : couleurDe(j);
  ecrisTexte(c.ctx, nom, droite - lPoints, y + 4 * k, k, couleur, 'droite', null);
  if (points) ecrisTexte(c.ctx, points, droite, y + 2 * k, taille, couleur, 'droite', null);
  fleche(c, j, x - 3 * k, y + H_AUTRE * k, k);
}

export function dessineCourse(c: Cadre, joueurs: readonly Concurrent[], res: Ressources): void {
  repereEcran(c);
  const k = echelleInterface(c.largeur, c.hauteur);
  if (avecBarre(joueurs)) barre(c, joueurs, res, k);
  const haut = (c.hauteur > c.largeur ? HAUT_DEBOUT : HAUT) * k;
  joueurs.forEach((j, i) => {
    if (i === 0) premier(c, j, res, haut, k);
    else suivant(c, j, i + 1, haut + (H_PREMIER + 2 + (i - 1) * (H_AUTRE + 1)) * k, k);
  });
}
