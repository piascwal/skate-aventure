/* Effet « waouh » quand on enchaîne : à chaque figure ajoutée au combo, une onde part du skateur avec
   des éclats en étoile, d'autant plus grande que le combo est long. Tracé en pixels pleins. */
import { centre } from '../jeu/interactions';
import { type Partie } from '../jeu/partie';
import { type Cadre, repereMonde } from './vue';

const DUREE = 0.38;
const RAYON_BASE = 22;
const RAYON_PAR_FIGURE = 9;
const RAYON_MAX = 90;
const RAYONS = 12;
const COULEURS = ['#ffecb2', '#fcc66c', '#f69454', '#e0656a'];

const etat = { n: 0, depuis: -99 };

/** Le combo vient-il de grandir ? Retient l'instant (le dessin ne garde aucun autre état). */
function suit(p: Partie, temps: number): number {
  const n = p.comboAffiche?.elements.length ?? 0;
  if (n > etat.n && n >= 2) etat.depuis = temps;
  etat.n = n;
  return n;
}

export function dessineRafale(c: Cadre, p: Partie): void {
  const n = suit(p, c.temps);
  const age = c.temps - etat.depuis;
  // un move à deux a son propre effet, derrière les riders ; une figure à deux corps se voit en entier
  if (age < 0 || age > DUREE || p.duo?.move || p.duo?.tandem) return;
  repereMonde(c);
  const f = age / DUREE;
  const m = centre(p);
  const r = Math.min(RAYON_MAX, RAYON_BASE + RAYON_PAR_FIGURE * n) * (0.4 + f * 0.8);
  const ctx = c.ctx;
  ctx.globalAlpha = 1 - f;
  ctx.strokeStyle = COULEURS[n % COULEURS.length]!;
  ctx.lineWidth = Math.max(1, Math.round(4 * (1 - f)));
  ctx.beginPath();
  ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < RAYONS; i++) {
    const a = (i / RAYONS) * Math.PI * 2 + n;
    const d0 = r * 0.7;
    const d1 = r * (1.05 + (i % 2) * 0.25);
    ctx.fillStyle = COULEURS[i % COULEURS.length]!;
    const x = Math.round(m.x + Math.cos(a) * ((d0 + d1) / 2));
    const y = Math.round(m.y + Math.sin(a) * ((d0 + d1) / 2));
    ctx.fillRect(x - 1, y - 1, 3, 3);
  }
  ctx.globalAlpha = 1;
}
