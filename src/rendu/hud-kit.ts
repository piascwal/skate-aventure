/* Interface dessinée pour le skate, avec le kit de la banque (« hud-skate ») : le score sur un bout de
   grip tape scotché, la figure en cours sur un autocollant corné, l'excitation du public dans une
   petite planche qui se remplit. Le jeu écrit les textes avec sa police pixel. Les images sont posées
   à leur taille (ou au double), jamais étirées : pas de pixels cassés. */
import { type Partie, tempsAffiche } from '../jeu/partie';
import { type Combo, base, libelle, multiplicateur } from '../jeu/tricks/combo';
import { nomEnCours } from '../jeu/tricks/figures';
import { type Prop } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';
import { enLignes } from './combo-ralenti';
import { chrono } from './hud';
import { dessineIconeJeton } from './jeton';
import { echelleInterface } from './pixels';
import { ecrisTexte, HAUTEUR_GLYPHE, LARGEUR_GLYPHE, largeurTexte } from './police';
import { type Cadre } from './vue';

const CREME = '#ffecb2';
const ENCRE = '#1a1020';
const ROUGE = '#c4343c';
const OR = '#ffd84a';
/** temps pendant lequel le compte des skate coins reste affiché (s) */
const DUREE_COMPTEUR = 2.5;
/** ordre des images dans la fiche du kit */
const GRIP = 0;
const AUTOCOLLANT = 1;
const JAUGE_VIDE = 2;
const JAUGE_PLEINE = 3;
/** la jauge (planche couchée) mesure cette fraction de sa taille dans la banque */
const REDUCTION_JAUGE = 2;
/** largeur des noms de figures par rapport à l'autocollant */
const PART_NOMS = 0.9;
/** largeur du score par rapport au grip */
const PART_SCORE = 0.78;
/** clignotements par seconde de la jauge en feu */
const CLIGNOTEMENTS = 6;

/** Pose une image du kit, à l'échelle entière `k` ; renvoie sa taille à l'écran. */
function pose(
  c: Cadre,
  img: ImageRognee | undefined,
  x: number,
  y: number,
  k: number,
): { l: number; h: number } {
  if (!img) return { l: 0, h: 0 };
  const l = img.largeur * k;
  const h = img.hauteur * k;
  c.ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, x, y, l, h);
  return { l, h };
}

/** Planche verticale de la banque couchée à l'horizontale ; `part` : portion visible (0 à 1). */
function couchee(c: Cadre, img: ImageRognee | undefined, x: number, y: number, part = 1): void {
  if (!img || part <= 0) return;
  const l = Math.round(img.hauteur / REDUCTION_JAUGE);
  const h = Math.round(img.largeur / REDUCTION_JAUGE);
  const ctx = c.ctx;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, Math.round(l * part), h);
  ctx.clip();
  ctx.translate(x, y + h);
  ctx.rotate(-Math.PI / 2);
  ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, 0, 0, h, l);
  ctx.restore();
}

/** Renvoie le bas du bloc score (le bouton Pause occupe le coin droit). */
function score(c: Cadre, kit: Prop, p: Partie, k: number): number {
  const m = 4 * k;
  const t = pose(c, kit.images[GRIP], m, m, 1);
  const texte = String(p.score).padStart(6, '0');
  const taille = Math.max(1, Math.floor((t.l * PART_SCORE) / (texte.length * LARGEUR_GLYPHE)));
  const y = Math.round(m + t.h / 2 - (taille * HAUTEUR_GLYPHE) / 2);
  ecrisTexte(c.ctx, texte, m + t.l / 2, y, taille, CREME, 'centre', ENCRE);
  const contest = p.contest;
  const debut = contest && contest.regles.runs > 1 ? `RUN ${contest.run + 1}/${contest.regles.runs}  ` : '';
  const infos = debut + chrono(tempsAffiche(p));
  ecrisTexte(c.ctx, infos, m + 3 * k, m + t.h + 3 * k, k, CREME, 'gauche', ENCRE);
  if (compteJetons(p.jetons, c.temps)) {
    const x = m + 3 * k + largeurTexte(infos, k) + 8 * k;
    const cote = 13 * k;
    dessineIconeJeton(c.ctx, x, m + t.h + 3 * k - (cote - HAUTEUR_GLYPHE * k) / 2, cote);
    ecrisTexte(c.ctx, String(p.jetons), x + cote + k, m + t.h + 3 * k, k, OR, 'gauche', ENCRE);
  }
  return m + t.h + 3 * k + HAUTEUR_GLYPHE * k;
}

/** Les skate coins ramassés ne s'affichent que quand leur nombre vient de changer. */
const compteur = { n: 0, depuis: -99 };

function compteJetons(n: number, temps: number): boolean {
  if (n !== compteur.n) Object.assign(compteur, { n, depuis: n ? temps : -99 });
  return temps - compteur.depuis < DUREE_COMPTEUR;
}

/** Dernière figure ajoutée : l'autocollant retombe en rebondissant, le multiplicateur grossit. */
const dernier = { n: 0, depuis: -99 };
const DUREE_CLAQUE = 0.3;

function claque(cb: Combo, temps: number): number {
  if (cb.elements.length !== dernier.n) {
    if (cb.elements.length > dernier.n) dernier.depuis = temps;
    dernier.n = cb.elements.length;
  }
  return temps - dernier.depuis;
}

function figure(c: Cadre, kit: Prop, p: Partie, k: number, sommet: number): void {
  const cb = p.comboAffiche;
  const img = kit.images[AUTOCOLLANT];
  if (!cb || !img) {
    dernier.n = 0;
    return;
  }
  const age = claque(cb, c.temps);
  const f = Math.min(1, age / DUREE_CLAQUE);
  // tombe d'en haut, dépasse un peu, puis se pose : déplacements entiers, l'image n'est jamais étirée
  const rebond = Math.round(Math.sin(f * Math.PI * 2.5) * (1 - f) * 10 * k);
  const x = Math.round(c.largeur / 2 - img.largeur / 2);
  const y = (sommet || 4) * k - rebond;
  pose(c, img, x, y, 1);
  const centre = c.largeur / 2;
  const place = img.largeur * PART_NOMS;
  // le combo s'il tient ; sinon la figure en cours, pose après pose, sur trois lignes au plus
  const nom = [3, 2, 1].map((n) => libelle(cb, n)).find((t) => largeurTexte(t, k) <= place);
  const lignes = nom ? [nom] : enLignes(nomEnCours(p.skateur.tricks, cb), k, place).slice(0, 3);
  const pas = (HAUTEUR_GLYPHE + 1) * k;
  const haut = y + img.hauteur * 0.28 - (lignes.length * pas) / 2;
  lignes.forEach((l, i) => ecrisTexte(c.ctx, l, centre, haut + i * pas, k, ENCRE, 'centre', null));
  const gros = multiplicateur(cb) >= 2 && f < 1 ? k : 0;
  const taille = k * 2 + gros;
  ecrisTexte(
    c.ctx,
    `${base(cb)} X${multiplicateur(cb)}`,
    centre,
    y + img.hauteur * 0.5,
    taille,
    ROUGE,
    'centre',
    null,
  );
}

/** Sous le score, à gauche : le coin droit est pris par le bouton Pause. */
function public_(c: Cadre, kit: Prop, p: Partie, k: number, y: number): void {
  const vide = kit.images[JAUGE_VIDE];
  // vide, elle n'apprend rien : elle n'apparaît qu'en se remplissant
  if (!vide || (p.ferveur <= 0 && p.skateur.tricks.enFeu <= 0)) return;
  const x = 4 * k;
  couchee(c, vide, x, y);
  couchee(c, kit.images[JAUGE_PLEINE], x, y, p.ferveur);
  // public en feu (figures spéciales) : la planche clignote
  if (p.skateur.tricks.enFeu <= 0 || Math.floor(c.temps * CLIGNOTEMENTS) % 2) return;
  c.ctx.globalCompositeOperation = 'lighter';
  couchee(c, kit.images[JAUGE_PLEINE], x, y);
  c.ctx.globalCompositeOperation = 'source-over';
}

/** Vrai si le kit de la banque est là (sinon, l'interface simple prend le relais). `haut` : place prise en haut de
    l'écran par la barre de course (pixels d'interface), l'autocollant se pose dessous. */
export function dessineHudKit(c: Cadre, p: Partie, kit: Prop | undefined, haut = 0): boolean {
  if (!kit || kit.images.length <= JAUGE_PLEINE) return false;
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  const k = echelleInterface(c.largeur, c.hauteur);
  const bas = score(c, kit, p, k);
  figure(c, kit, p, k, haut);
  public_(c, kit, p, k, bas + 3 * k);
  return true;
}
