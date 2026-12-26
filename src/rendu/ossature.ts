/* Une piste en bois portée par un échafaudage (la méga-rampe du FISE), avec les pièces de « <lieu>-kit-rampe » : le
   plancher vu de trois quarts, la tranche pliée le long de la pente, l'échafaudage ajouré, et le sol du lieu à son pied. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type ImageRognee } from '../moteur/images';
import { type KitRampe, SOUS_OSSATURE, bande, motifFixe, toile } from './kit-rampe';
import { UNITE_PAR_PIXEL } from './pixels';
import { PROFONDEUR_SOL, solIllustre } from './sol-illustre';
import { type Cadre } from './vue';

function plancher(c: Cadre, pts: readonly Vec[], img: ImageRognee): void {
  const motif = c.ctx.createPattern(toile(img), 'repeat-x');
  if (!motif) return;
  const z = UNITE_PAR_PIXEL;
  const k = PROFONDEUR_SOL / img.hauteur;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    if (b.x <= a.x) continue;
    const pente = (b.y - a.y) / (b.x - a.x);
    const haut = (x: number) => a.y + pente * (x - a.x);
    c.ctx.beginPath();
    c.ctx.moveTo(a.x - 0.5, haut(a.x - 0.5) - PROFONDEUR_SOL);
    c.ctx.lineTo(b.x + 0.5, haut(b.x + 0.5) - PROFONDEUR_SOL);
    c.ctx.lineTo(b.x + 0.5, haut(b.x + 0.5) + 1);
    c.ctx.lineTo(a.x - 0.5, haut(a.x - 0.5) + 1);
    c.ctx.closePath();
    motif.setTransform(new DOMMatrix([z, pente * z, 0, k, 0, a.y - PROFONDEUR_SOL - pente * a.x]));
    c.ctx.fillStyle = motif;
    c.ctx.fill();
  }
}

/** `pts` : la partie visible de la piste `t`. */
export function pisteSurOssature(
  c: Cadre,
  t: Trace,
  pts: readonly Vec[],
  kit: KitRampe,
  sol: ImageRognee,
): void {
  const { ctx } = c;
  const a = pts[0]!;
  const b = pts[pts.length - 1]!;
  const bas = (t.ossature ?? 0) + SOUS_OSSATURE;
  const motif = motifFixe(c, kit.flanc);
  if (motif) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.lineTo(b.x, bas);
    ctx.lineTo(a.x, bas);
    ctx.closePath();
    ctx.fillStyle = motif;
    ctx.fill();
  }
  if (bas < c.cam.y + c.vue.hauteur)
    solIllustre(
      c,
      [
        { x: a.x, y: bas },
        { x: b.x, y: bas },
      ],
      sol,
    );
  if (kit.dessus) plancher(c, pts, kit.dessus);
  bande(c, pts, kit);
}
