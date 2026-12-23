/* Leur vidéo, posée sur l'image des films : le viseur de la caméra quand ils la tournent, puis la page où elle joue,
   avec ses vues, l'objectif du million et ses commentaires. Aucun vrai réseau : l'interface est inventée. */
import { vuesA } from '../jeu/histoire/papier/etat';
import { type Ecran, type PlanPapier } from '../jeu/histoire/papier/types';
import { type Ressources } from '../moteur/banque';
import { type Calque } from './clip';
import { commentaires } from './commentaires';
import { EXTRAIT, imageExtrait, lecture } from './extrait';
import {
  BLANC,
  boite,
  type Boite,
  ENTREE,
  FOND,
  GRIS,
  LIGNE,
  MILLION,
  nombre,
  NUIT,
  OR,
  ROUGE,
  surgit,
} from './page-video';
import { ecrisTexte, largeurTexte } from './police';

/** hauteur des bandes de cinéma, à ne pas recouvrir */
const BANDES = { haut: 8, bas: 32 };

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

const PAGE = { demi: 226, marge: 8, video: 190, sousVideo: 66 };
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
  commentaires(c, res, e, t, [cx, y, cl, bas - PAGE.marge - y]);
  ctx.restore();
}

export function dessineVideo(c: Calque, res: Ressources, plan: PlanPapier, t: number): void {
  if (plan.viseur) viseur(c, plan.viseur, t);
  if (plan.ecran) page(c, res, plan.ecran, t);
}
