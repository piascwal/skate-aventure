/* Leur vidéo, posée sur l'image des films : le viseur de la caméra quand ils la tournent, puis la page où elle joue,
   avec ses vues, l'objectif du million et ses commentaires. Aucun vrai réseau : l'interface est inventée. */
import { vuesA } from '../jeu/histoire/papier/etat';
import { type Commentaire, type Ecran, type PlanPapier } from '../jeu/histoire/papier/types';
import { decoupe } from '../jeu/histoire/recits';
import { type Ressources } from '../moteur/banque';
import { type Calque } from './clip';
import { EXTRAIT, imageExtrait, lecture } from './extrait';
import { ecrisTexte, largeurTexte } from './police';

const BLANC = '#fff2d6';
const NUIT = '#1a1a24';
const ROUGE = '#ff4a3c';
const OR = '#ffd84a';
/** hauteur des bandes de cinéma, à ne pas recouvrir */
const BANDES = { haut: 8, bas: 32 };

type Boite = readonly [x: number, y: number, l: number, h: number];

function boite(c: Calque, couleur: string, [x, y, l, h]: Boite): void {
  c.ctx.fillStyle = couleur;
  c.ctx.fillRect(x, y, l, h);
}

/** Boîte aux coins coupés, avec son contour. */
function carte(c: Calque, fond: string, bord: string, [x, y, l, h]: Boite): void {
  const { k } = c;
  boite(c, bord, [x + 2 * k, y, l - 4 * k, h]);
  boite(c, bord, [x, y + 2 * k, l, h - 4 * k]);
  boite(c, fond, [x + 2 * k, y + 2 * k, l - 4 * k, h - 4 * k]);
}

function viseur(c: Calque, numero: number, t: number): void {
  const { ctx, l, h, k } = c;
  const [x0, y0, x1, y1] = [-l + 14, -h + BANDES.haut + 8, l - 14, h - BANDES.bas - 8];
  const bras = 18;
  for (const [x, y, sx, sy] of [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1],
  ] as const) {
    boite(c, BLANC, [sx > 0 ? x : x - bras, y, bras, 2 * k]);
    boite(c, BLANC, [x, sy > 0 ? y : y - bras, 2 * k, bras]);
  }
  if (t % 1 < 0.6) boite(c, ROUGE, [x0 + 8, y0 + 8, 7, 7]);
  ecrisTexte(ctx, 'REC', x0 + 19, y0 + 8, k, BLANC, 'gauche', NUIT);
  const s = Math.floor(t);
  const images = String(Math.floor((t % 1) * 30)).padStart(2, '0');
  ecrisTexte(ctx, `00:0${s}:${images}`, x1 - 8, y0 + 8, k, BLANC, 'droite', NUIT);
  ecrisTexte(ctx, `VIDÉO ${numero}`, x0 + 30 + largeurTexte('REC', k), y0 + 8, k, OR, 'gauche', NUIT);
}

const MILLION = 1e6;
/** 21400 → « 21 400 », 9800000 → « 9,8 M » */
const nombre = (n: number): string =>
  n >= MILLION
    ? `${(Math.floor(n / (MILLION / 10)) / 10).toFixed(1).replace('.0', '').replace('.', ',')} M`
    : String(n).replace(/\B(?=(\d{3})+$)/g, ' ');

const GRIS = '#a89fc0';
const FOND = '#221d30';
const LIGNE = '#3a3350';
const ENTREE = 0.3;
/** petit rebond d'entrée : 0 hors champ, 1 en place */
const surgit = (u: number): number => (u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2);

const PAGE = { demi: 226, marge: 8, video: 190, sousVideo: 66 };
/** les commentaires s'écrivent un peu plus gros que le reste : ce sont eux qu'on lit */
const LISIBLE = 1.25;
const INTERLIGNE = 11;
const OBJECTIF = MILLION;

/** Le lecteur : l'extrait qui joue, le bouton et la barre de lecture. */
function lecteur(c: Calque, res: Ressources, e: Ecran, t: number, [x, y, l, h]: Boite): void {
  const { ctx, k } = c;
  boite(c, '#000', [x - k, y - k, l + 2 * k, h + 2 * k]);
  ctx.drawImage(imageExtrait(res, e, t), 0, 0, EXTRAIT.l, EXTRAIT.h, x, y, l, h);
  boite(c, 'rgba(10,8,20,0.7)', [x, y + h - 9, l, 9]);
  for (const d of [0, 4]) boite(c, BLANC, [x + 4 + d, y + h - 7, 2, 5]);
  const [bx, bl] = [x + 15, l - 21];
  boite(c, GRIS, [bx, y + h - 5, bl, 2]);
  boite(c, ROUGE, [bx, y + h - 5, bl * lecture(t), 2]);
  boite(c, BLANC, [bx + bl * lecture(t) - 1, y + h - 7, 3, 5]);
}

/** Les vues, et la barre qui se remplit jusqu'au million demandé par le FISE. */
function compteur(c: Calque, e: Ecran, t: number, x: number, y: number, l: number): void {
  const { ctx, k } = c;
  const vues = vuesA(e, t);
  const texte = nombre(vues);
  const arrete = t >= e.jusque;
  const couleur = arrete ? OR : BLANC;
  ecrisTexte(ctx, texte, x, y, 2 * k, couleur, 'gauche', null);
  ecrisTexte(
    ctx,
    vues > 1 ? 'VUES' : 'VUE',
    x + largeurTexte(texte, 2 * k) + 6 * k,
    y + 7 * k,
    k,
    GRIS,
    'gauche',
    null,
  );
  const part = Math.min(1, vues / OBJECTIF);
  boite(c, LIGNE, [x, y + 19, l, 5]);
  boite(c, part >= 1 ? OR : ROUGE, [x, y + 19, Math.max(part ? 2 : 0, l * part), 5]);
  const but = part >= 1 ? 'OBJECTIF ATTEINT !' : 'OBJECTIF : 1 MILLION';
  const clignote = part < 1 || t % 0.4 < 0.28;
  if (clignote) ecrisTexte(ctx, but, x, y + 27, k, part >= 1 ? OR : GRIS, 'gauche', null);
}

const TEINTES = ['#4a9ad8', '#d86a8a', '#5ab07a', '#c88a3a'];
/** les habitués : leur photo vient du public de la banque, ou d'un dessin */
const PHOTOS: Record<string, string> = { KIRO: 'public-rider-skate-casquette' };
const PHOTO = 18;

function mamie(c: Calque, x: number, y: number): void {
  boite(c, '#7a5a9a', [x, y, PHOTO, PHOTO]);
  for (const [couleur, a, b, l, h] of [
    ['#e8e4f0', 6, 1, 6, 4],
    ['#e8e4f0', 4, 4, 10, 9],
    ['#f0c8a8', 5, 7, 8, 7],
    ['#1a1a24', 5, 9, 3, 2],
    ['#1a1a24', 10, 9, 3, 2],
    ['#c2402f', 7, 12, 4, 1],
    ['#d86a8a', 3, 14, 12, 4],
  ] as const)
    boite(c, couleur, [x + a, y + b, l, h]);
}

/** Photo de profil : une tête du public, sinon l'initiale sur un fond de couleur. */
function photo(c: Calque, res: Ressources, de: string, x: number, y: number): void {
  if (de === 'MAMIE') return mamie(c, x, y);
  const img = res.pnjs.get(PHOTOS[de] ?? '')?.images[0];
  const officiel = de === 'LE FISE';
  boite(c, officiel ? OR : TEINTES[de.length % TEINTES.length]!, [x, y, PHOTO, PHOTO]);
  if (img) {
    const cote = Math.min(img.largeur, img.hauteur * 0.42);
    const gauche = img.sx + (img.largeur - cote) / 2;
    c.ctx.drawImage(img.source, gauche, img.sy, cote, cote, x, y, PHOTO, PHOTO);
    return;
  }
  const lettre = officiel ? 'F' : de[0]!;
  ecrisTexte(c.ctx, lettre, x + PHOTO / 2, y + 3, 2 * c.k, officiel ? NUIT : BLANC, 'centre', null);
}

const COEUR = ['.#.#.', '#####', '#####', '.###.', '..#..'];

function coeur(c: Calque, x: number, y: number): void {
  COEUR.forEach((l, j) => [...l].forEach((p, i) => p === '#' && boite(c, ROUGE, [x + i, y + j, 1, 1])));
}

/** Un commentaire : photo, nom, texte, et ses cœurs. Rend la hauteur qu'il prend. */
function commentaire(
  c: Calque,
  res: Ressources,
  m: Commentaire,
  t: number,
  [x, y, l]: readonly number[],
): number {
  const { ctx, k } = c;
  const taille = Math.max(k, Math.round(LISIBLE * c.z) / c.z);
  const gauche = x! + PHOTO + 6;
  const lignes = decoupe(m.texte, Math.floor((l! - PHOTO - 6) / (6 * taille)));
  const haut = Math.max(PHOTO, 11 + lignes.length * INTERLIGNE) + 9;
  const d = t - m.t;
  if (d <= 0) return haut;
  const dy = (1 - surgit(Math.min(1, d / ENTREE))) * 40;
  // il s'allume en arrivant, comme une notification
  if (d < 0.5) boite(c, `rgba(255,216,74,${0.35 * (1 - d / 0.5)})`, [x! - 3, y! - 3 + dy, l! + 6, haut - 3]);
  photo(c, res, m.de, x!, y! + dy);
  ecrisTexte(ctx, m.de, gauche, y! + dy, k, m.de === 'KIRO' ? '#7ad0ff' : OR, 'gauche', null);
  const apres = gauche + largeurTexte(m.de, k) + 8;
  coeur(c, apres, y! + dy + 1);
  ecrisTexte(ctx, String(3 + ((m.texte.length * 7) % 90)), apres + 8, y! + dy, k, GRIS, 'gauche', null);
  lignes.forEach((texte, i) =>
    ecrisTexte(ctx, texte, gauche, y! + dy + 11 + i * INTERLIGNE, taille, BLANC, 'gauche', null),
  );
  boite(c, LIGNE, [x!, y! + haut - 5 + dy, l!, k]);
  return haut;
}

/** La page de leur vidéo : à gauche elle joue, à droite on la commente. */
function page(c: Calque, res: Ressources, e: Ecran, t: number): void {
  const d = t - e.debut;
  if (d <= 0) return;
  const { ctx, l, h, k } = c;
  const demi = Math.min(l - 4, PAGE.demi);
  const libre = { haut: -h + BANDES.haut + 3, bas: h - 6 };
  const autour = 2 * PAGE.marge + PAGE.sousVideo;
  const place = libre.bas - libre.haut - autour;
  const video = Math.min(PAGE.video, demi, (place * EXTRAIT.l) / EXTRAIT.h);
  const hv = (video * EXTRAIT.h) / EXTRAIT.l;
  const haut = Math.round((libre.haut + libre.bas - hv - autour) / 2);
  const bas = haut + hv + autour;
  const dy = (1 - surgit(Math.min(1, d / ENTREE))) * 2 * h;
  ctx.save();
  ctx.translate(0, Math.round(dy));
  carte(c, FOND, NUIT, [-demi, haut, 2 * demi, bas - haut]);
  const [x, y] = [-demi + PAGE.marge, haut + PAGE.marge];
  lecteur(c, res, e, d, [x, y, video, hv]);
  const entier = `VIDÉO ${e.numero} : ${e.titre}`;
  const titre = largeurTexte(entier, k) <= video ? entier : `${e.numero}. ${e.titre}`;
  ecrisTexte(ctx, titre, x, y + hv + 6, k, BLANC, 'gauche', null);
  ecrisTexte(ctx, 'MAT ET MAR-1', x, y + hv + 16, k, GRIS, 'gauche', null);
  compteur(c, e, t, x, y + hv + 28, video);
  const cx = x + video + 10;
  const cl = demi - PAGE.marge - cx;
  boite(c, LIGNE, [cx - 5, y, k, bas - haut - 2 * PAGE.marge]);
  const recus = e.commentaires.filter((m) => t > m.t).length;
  ecrisTexte(ctx, `COMMENTAIRES (${recus})`, cx, y, k, GRIS, 'gauche', null);
  let cy = y + 14;
  for (const m of e.commentaires) cy += commentaire(c, res, m, t, [cx, cy, cl]);
  ctx.restore();
}

export function dessineVideo(c: Calque, res: Ressources, plan: PlanPapier, t: number): void {
  if (plan.viseur) viseur(c, plan.viseur, t);
  if (plan.ecran) page(c, res, plan.ecran, t);
}
