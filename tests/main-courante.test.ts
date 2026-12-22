import { describe, expect, it } from 'vitest';
import { entreeVide } from '../src/jeu/entree';
import { niveau2 } from '../src/jeu/niveaux/niveau2';
import { creePartie, majPartie } from '../src/jeu/partie';

const DT = 1 / 120;

/** Saute à `avance` unités avant le haut de la main courante, à la vitesse `v` : se pose-t-on dessus ? */
function prend(main: number, v: number, avance: number): boolean {
  const n = niveau2();
  const sol = n.traces[0]!;
  const m = n.traces[main]!;
  const p = creePartie(n);
  const c = p.skateur.corps;
  const i = sol.points.findIndex((q) => q.x >= m.points[0]!.x - avance - 300);
  c.sol = { trace: sol.id, s: sol.cumul[i]!, vitesse: v };
  let saute = false;
  for (let t = 0; t < 3; t += DT) {
    const ici = !saute && c.sol !== null && c.x >= m.points[0]!.x - avance;
    if (ici) saute = true;
    majPartie(p, { ...entreeVide(), dirX: 1, saut: { tenu: ici, appui: ici, relache: false } }, DT);
    if (c.sol?.trace === m.id) return true;
  }
  return false;
}

describe('mains courantes du parvis', () => {
  const mains = niveau2()
    .traces.filter((t) => t.genre === 'rail' && t.points[t.points.length - 1]!.y - t.points[0]!.y > 40)
    .map((t) => t.id);

  it('le parvis a ses trois mains courantes', () => expect(mains).toHaveLength(3));

  it('un saut pris de loin est attiré sur la main courante au lieu de la survoler', () => {
    for (const m of mains)
      for (const v of [350, 500, 700])
        for (const avance of [200, 240]) expect(prend(m, v, avance), `${m} ${v} ${avance}`).toBe(true);
  });
});
