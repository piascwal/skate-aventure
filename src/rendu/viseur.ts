/* Le viseur de leur caméra, posé sur l'image quand l'un des deux filme l'autre : quatre coins, REC et le temps qui
   défile. Le même dans les films de l'histoire et sur le replay du meilleur combo. */
import { type Calque } from './clip';
import { BLANC, boite, NUIT, OR, ROUGE } from './page-video';
import { ecrisTexte, largeurTexte } from './police';
import { pixelTexte } from './hud';
import { type Cadre, repereEcran } from './vue';

const BRAS = 18;
/** marge du viseur au bord de l'écran, sur le replay (gros pixels) */
const MARGE = 5;

interface Prise {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function coins(c: Calque, { x0, y0, x1, y1 }: Prise): void {
  const { k } = c;
  for (const [x, y, sx, sy] of [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1],
  ] as const) {
    boite(c, BLANC, [sx > 0 ? x : x - BRAS, y, BRAS, 2 * k]);
    boite(c, BLANC, [x, sy > 0 ? y : y - BRAS, 2 * k, BRAS]);
  }
}

/** Minutes, secondes et images (30 par seconde) : « 00:07:12 ». */
export function tempsFilme(t: number): string {
  const deux = (n: number) => String(Math.floor(n)).padStart(2, '0');
  return `${deux(t / 60)}:${deux(t % 60)}:${deux((t % 1) * 30)}`;
}

/** `clignote` : horloge du point rouge (celle de l'écran, même au ralenti). */
function enregistre(c: Calque, p: Prise, t: number, clignote: number): void {
  const { ctx, k } = c;
  if (clignote % 1 < 0.6) boite(c, ROUGE, [p.x0 + 8, p.y0 + 8, 7, 7]);
  ecrisTexte(ctx, 'REC', p.x0 + 19, p.y0 + 8, k, BLANC, 'gauche', NUIT);
  ecrisTexte(ctx, tempsFilme(t), p.x1 - 8, p.y0 + 8, k, BLANC, 'droite', NUIT);
}

/** Dans les films : la vidéo `numero` en train de se tourner. */
export function viseurDuFilm(c: Calque, p: Prise, numero: number, t: number): void {
  coins(c, p);
  enregistre(c, p, t, t);
  const x = p.x0 + 30 + largeurTexte('REC', c.k);
  ecrisTexte(c.ctx, `VIDÉO ${numero}`, x, p.y0 + 8, c.k, OR, 'gauche', NUIT);
}

/** Sur le replay : c'est l'autre rider qui filme. `haut` : place prise en haut par le combo écrit en entier (pixels),
    l'enregistrement est alors fini ; `t` : temps filmé, qui ralentit avec l'image. */
export function viseurDuReplay(cadre: Cadre, filmeur: string, t: number, haut: number): void {
  repereEcran(cadre);
  const { ctx } = cadre;
  const k = pixelTexte(cadre);
  const [l, h] = [cadre.largeur / k, cadre.hauteur / k];
  const prise = { x0: MARGE, y0: haut / k + MARGE, x1: l - MARGE, y1: h - MARGE };
  const c: Calque = { ctx, l, h, k: 1, z: k };
  ctx.save();
  ctx.scale(k, k);
  coins(c, prise);
  if (!haut) enregistre(c, prise, t, cadre.temps);
  ecrisTexte(ctx, `FILMÉ PAR ${filmeur}`, prise.x0 + 8, prise.y1 - 15, 1, OR, 'gauche', NUIT);
  ctx.restore();
}
