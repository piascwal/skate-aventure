/* Pistes de voltige suspendues (niveaux/voltige.ts) : la bande du kit de loopings se plie le long de la
   piste, doublée d'une poutre à l'extérieur ; des mâts en treillis, derrière, la portent depuis le sol. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { solSous } from './kit-rampe';
import { type KitLooping, bandePliee, mat } from './loopings';
import { type Cadre, visibleX } from './vue';

/** part de la largeur de la piste où se dressent les mâts */
const MATS = [0.2, 0.8] as const;
/** sans la banque : simple bande dessinée en code */
const ENCRE = '#1a1020';
const BANDE = '#e4e6ee';
const EPAISSEUR = 12;
/** le haut du mât se cherche sur sa demi-largeur : il touche toujours la bande */
const DEMI_MAT = 16;

interface Appui extends Vec {
  bas: number;
}
interface Mesure {
  x0: number;
  x1: number;
  appuis: Appui[];
}

const mesures = new WeakMap<Trace, Mesure>();

/** Largeur de la piste et place des mâts : calculées une seule fois par tracé. */
function mesure(t: Trace, supports: readonly Trace[]): Mesure {
  const deja = mesures.get(t);
  if (deja) return deja;
  const xs = t.points.map((p) => p.x);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const appuis = MATS.flatMap((k) => {
    const x = x0 + (x1 - x0) * k;
    const y = Math.min(...t.points.filter((p) => Math.abs(p.x - x) < DEMI_MAT).map((p) => p.y));
    const bas = solSous(supports, x, y);
    return bas === undefined || !Number.isFinite(y) ? [] : [{ x, y, bas }];
  });
  const m = { x0, x1, appuis };
  mesures.set(t, m);
  return m;
}

function enCode(ctx: CanvasRenderingContext2D, t: Trace): void {
  ctx.lineJoin = 'round';
  for (const [couleur, l] of [
    [ENCRE, EPAISSEUR + 4],
    [BANDE, EPAISSEUR],
  ] as const) {
    ctx.beginPath();
    t.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.strokeStyle = couleur;
    ctx.lineWidth = l;
    ctx.stroke();
  }
}

/** Les mâts, à dessiner avant le sol (qui cache leur pied). */
export function matsDeVoute(c: Cadre, t: Trace, supports: readonly Trace[], kit?: KitLooping): void {
  const m = mesure(t, supports);
  const [x0, x1] = visibleX(c);
  if (m.x1 < x0 || m.x0 > x1) return;
  for (const a of m.appuis) {
    if (kit) mat(c.ctx, kit, a.x, a.y, a.bas);
    else {
      c.ctx.fillStyle = ENCRE;
      c.ctx.fillRect(a.x - 4, a.y, 8, a.bas - a.y);
    }
  }
}

export function pisteDeVoute(c: Cadre, t: Trace, supports: readonly Trace[], kit?: KitLooping): void {
  const m = mesure(t, supports);
  const [x0, x1] = visibleX(c);
  if (m.x1 < x0 || m.x0 > x1) return;
  if (kit) bandePliee(c.ctx, kit.chevrons, t);
  else enCode(c.ctx, t);
}
