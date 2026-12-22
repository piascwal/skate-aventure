import { describe, expect, it } from 'vitest';
import { entreeVide } from '../src/jeu/entree';
import { Grille } from '../src/jeu/geometrie/grille';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { tempsEnLAir } from '../src/jeu/physique/prevision';
import { creeSkateur, majSkateur, ollie } from '../src/jeu/skateur';

const DT = 1 / 120;
const sol = new Tortue(0, 0).droit(20000).fin(0, 'sol');
const terrain = { traces: [sol], grille: new Grille([sol]) };
const air = { dir: 0, accroupi: false, pousseAutorisee: true, rails: true } as const;

/** Sauts à pleine charge en tapant Trick sans arrêt jusqu'au moment donné, puis réception. */
function sauts(tirage: () => number, finTape: number, dirX: -1 | 0 | 1) {
  const sk = creeSkateur(terrain, 0, 9000);
  sk.corps.sol!.vitesse = 300;
  sk.tricks.hasard.tire = tirage;
  sk.charge = 1;
  ollie(sk, terrain);
  let poses = 0;
  for (let t = 0; t < 3 && !sk.corps.sol; t += DT) {
    const appui = t < finTape && !sk.tricks.figure;
    // tapé : appuyé à une image, relâché à la suivante
    const pair = Math.round(t / DT) % 2 === 0;
    const trick = { tenu: appui && pair, appui: appui && pair, relache: !pair };
    majSkateur(sk, terrain, { ...entreeVide(), trick, dirX }, DT);
    poses = Math.max(poses, sk.tricks.figure?.def.etapes?.length ?? 0);
  }
  return { chute: sk.chute > 0, poses };
}

describe('temps restant en l’air', () => {
  it('prévoit la durée réelle du saut', () => {
    const sk = creeSkateur(terrain, 0, 1000);
    ollie(sk, terrain);
    const prevu = tempsEnLAir(sk.corps, terrain, air);
    let reel = 0;
    for (; !sk.corps.sol; reel += DT) majSkateur(sk, terrain, entreeVide(), DT);
    expect(Math.abs(prevu - reel)).toBeLessThan(0.05);
  });

  it('une longue figure lancée dans un saut a toujours le temps de finir', () => {
    let longues = 0;
    for (const dirX of [-1, 0, 1] as const)
      for (let n = 0; n < 40; n++) {
        let i = 0;
        const r = sauts(
          () => Math.abs(Math.sin((n + 1) * 12.9898 + ++i * 78.233) * 43758.5453) % 1,
          0.6,
          dirX,
        );
        if (r.poses > 1) longues++;
        if (r.poses > 1) expect(r.chute).toBe(false);
      }
    expect(longues).toBeGreaterThan(5);
  });
});
