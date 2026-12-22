/* Leur vidéo, posée sur l'image des films : le viseur de la caméra quand ils tournent un clip, et le téléphone où les
   vues grimpent et où les commentaires tombent. Aucun vrai réseau : l'interface est inventée. */
import { vuesA } from '../jeu/histoire/papier/etat';
import { type PlanPapier, type Telephone } from '../jeu/histoire/papier/types';
import { decoupe } from '../jeu/histoire/recits';
import { type Calque } from './clip';
import { ecrisTexte, largeurTexte } from './police';
import { TAILLE_STICKER, dessineMotif } from './stickers';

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

function viseur(c: Calque, clip: number, t: number): void {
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
  ecrisTexte(ctx, `CLIP ${clip}`, x0 + 30 + largeurTexte('REC', k), y0 + 8, k, OR, 'gauche', NUIT);
}

const MILLION = 1e6;
/** 21400 → « 21 400 », 9800000 → « 9,8 M » */
const nombre = (n: number): string =>
  n >= MILLION
    ? `${(Math.floor(n / (MILLION / 10)) / 10).toFixed(1).replace('.0', '').replace('.', ',')} M`
    : String(n).replace(/\B(?=(\d{3})+$)/g, ' ');

const TEL = { l: 88, h: 126, droite: 14, vignette: 48 };
const ENTREE = 0.3;
/** petit rebond d'entrée : 0 hors champ, 1 en place */
const surgit = (u: number): number => (u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2);

function vignette(c: Calque, tel: Telephone, [x, y, l, h]: Boite): void {
  const { ctx } = c;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, l, h);
  ctx.clip();
  const e = l / TAILLE_STICKER;
  ctx.translate(x, y + h / 2 - (TAILLE_STICKER * e) / 2);
  ctx.scale(e, e);
  dessineMotif(ctx, tel.lieu);
  ctx.restore();
  const [cx, cy] = [x + l / 2, y + h / 2];
  boite(c, 'rgba(26,26,36,0.75)', [cx - 11, cy - 9, 22, 18]);
  for (let i = 0; i < 5; i++) boite(c, BLANC, [cx - 4 + i * 2, cy - 5 + i, 2, 10 - 2 * i]);
}

function telephone(c: Calque, tel: Telephone, t: number): void {
  const d = t - tel.debut;
  if (d <= 0) return;
  const { ctx, l, h, k } = c;
  const x = Math.min(l, 190) - TEL.droite - TEL.l;
  const milieu = (BANDES.haut - BANDES.bas) / 2;
  const y = milieu - TEL.h / 2 + (1 - surgit(Math.min(1, d / ENTREE))) * (h + TEL.h);
  carte(c, '#2a2438', NUIT, [x, y, TEL.l, TEL.h]);
  vignette(c, tel, [x + 6, y + 8, TEL.l - 12, TEL.vignette]);
  const cx = x + TEL.l / 2;
  ecrisTexte(ctx, `CLIP ${tel.clip}`, cx, y + 62, k, OR, 'centre', null);
  ecrisTexte(ctx, tel.titre, cx, y + 73, k, BLANC, 'centre', null);
  const vues = nombre(vuesA(tel, t));
  const monte = t < tel.jusque;
  // le compteur grossit d'un coup quand il s'arrête
  const gros = Math.max(1, Math.round((t - tel.jusque < 0.15 && !monte ? 3 : 2.2) / k)) * k;
  // un très grand nombre s'écrit plus petit, pour tenir
  const place = [gros, 2 * k, k].find((q) => largeurTexte(vues, q) <= TEL.l - 4) ?? k;
  ecrisTexte(ctx, vues, cx, y + 88, place, monte ? BLANC : OR, 'centre', NUIT);
  ecrisTexte(ctx, 'VUES', cx, y + 109, k, BLANC, 'centre', null);
}

const BULLE = { l: 164, marge: 7, ligne: 11 };

/** Les commentaires, l'un sous l'autre, à gauche du téléphone. */
function commentaires(c: Calque, tel: Telephone, t: number): void {
  const { ctx, l, h, k } = c;
  const x = -Math.min(l, 190) + 12;
  let y = -h + BANDES.haut + 8;
  for (const m of tel.commentaires) {
    const lignes = decoupe(m.texte, Math.floor((BULLE.l - 2 * BULLE.marge) / (6 * k)));
    const haut = (lignes.length + 1) * BULLE.ligne + 2 * BULLE.marge - 3;
    const d = t - m.t;
    if (d > 0) {
      const dx = (1 - surgit(Math.min(1, d / ENTREE))) * -(l + BULLE.l);
      carte(c, BLANC, NUIT, [x + dx, y, BULLE.l, haut]);
      const gauche = x + dx + BULLE.marge;
      ecrisTexte(ctx, m.de, gauche, y + BULLE.marge, k, '#c2402f', 'gauche', null);
      lignes.forEach((texte, i) =>
        ecrisTexte(ctx, texte, gauche, y + BULLE.marge + (i + 1) * BULLE.ligne, k, NUIT, 'gauche', null),
      );
    }
    y += haut + 6;
  }
}

export function dessineVideo(c: Calque, plan: PlanPapier, t: number): void {
  if (plan.viseur) viseur(c, plan.viseur, t);
  if (!plan.telephone) return;
  telephone(c, plan.telephone, t);
  commentaires(c, plan.telephone, t);
}
