/* Le skateur roulé en boule : un anneau de traits qui tourne autour de lui, façon toupie. */
import { type Partie } from '../jeu/partie';
import { centre } from '../jeu/interactions';
import { type Cadre, repereMonde } from './vue';

const RAYON = 27;
const TRAITS = 7;
const TOURS_PAR_SECONDE = 3.2;
const COULEURS = ['#ffecb2', '#fcc66c', '#f69454'];

export function dessineBoule(c: Cadre, p: Partie): void {
  // pendant un move à deux, rien ne passe devant les riders
  if (p.duo?.move || !p.skateur.boule || (p.skateur.elan !== null && !p.skateur.pompe)) return;
  repereMonde(c);
  const m = centre(p);
  const sens = p.skateur.corps.sens;
  const ctx = c.ctx;
  for (let i = 0; i < TRAITS; i++) {
    const a = sens * c.temps * TOURS_PAR_SECONDE * Math.PI * 2 + (i * Math.PI * 2) / TRAITS;
    ctx.strokeStyle = COULEURS[i % COULEURS.length]!;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(m.x, m.y, RAYON, a, a + 0.45);
    ctx.stroke();
  }
}
