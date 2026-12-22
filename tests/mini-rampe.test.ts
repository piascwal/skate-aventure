/* La double mini-rampe du contest, jouée comme au téléphone : en haut des côtés on sort sur le plateau, on s'y
   pose et on en repart ; bas donne de l'élan au fond de la rampe. */
import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { niveauContest } from '../src/jeu/niveaux/contest-fise';
import { NIVEAUX } from '../src/jeu/niveaux';
import { niveauHangar } from '../src/jeu/niveaux/hangar';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';

const DT = 1 / 120;
const COTES = [
  { nom: 'droite', rampe: 1, plateau: 3, sens: 1 },
  { nom: 'gauche', rampe: 0, plateau: 2, sens: -1 },
] as const;

function lance(trace: number, part: number, vitesse: number): Partie {
  const p = creePartie(niveauContest(8));
  p.skateur.corps.sol = { trace, s: p.niveau.traces[trace]!.longueur * part, vitesse };
  return p;
}
const joue = (p: Partie, duree: number, e: (t: number) => Partial<EntreeJeu>) => {
  for (let t = 0; t < duree; t += DT) majPartie(p, { ...entreeVide(), ...e(t) }, DT);
};
const trace = (p: Partie) => p.skateur.corps.sol?.trace;

describe.each(COTES)('côté $nom', ({ rampe, plateau, sens }) => {
  it.each([0, 420, 640, 900])('à %i de vitesse, tenir la flèche mène sur le plat, et l’on y reste', (v) => {
    const p = lance(rampe, 0.5, sens * v);
    joue(p, 6, () => ({ dirX: sens }));
    expect(trace(p)).toBe(plateau);
    expect(p.skateur.corps.y).toBeCloseTo(-140, 0);
    expect(p.skateur.corps.sol!.vitesse).toBeCloseTo(0, 0);
    expect(p.skateur.corps.sens).toBe(-sens);
    // puis on replonge quand on veut
    joue(p, 2, () => ({ dirX: -sens as 1 | -1 }));
    expect(trace(p)).not.toBe(plateau);
  });

  it('flèche tenue seulement au-dessus du bord : on se pose sur le plat, sans filer vers le mur', () => {
    const p = lance(rampe, 0.5, sens * 700);
    let sorti = false;
    for (let t = 0; t < 4 && trace(p) !== plateau; t += DT) {
      const enHaut = p.skateur.corps.rentree !== null;
      sorti ||= enHaut;
      majPartie(p, { ...entreeVide(), dirX: enHaut ? sens : 0 }, DT);
    }
    expect(sorti).toBe(true);
    expect(trace(p)).toBe(plateau);
    expect(Math.abs(p.skateur.corps.sol!.vitesse)).toBeLessThan(260);
  });

  it('sans la flèche, on retombe dans la même rampe', () => {
    const p = lance(rampe, 0.5, sens * 600);
    joue(p, 2, () => ({}));
    expect(trace(p)).toBe(rampe);
  });
});

describe('élan dans la rampe', () => {
  it.each([1, -1] as const)('arrêté au fond, bas puis lâcher : on part vers %i', (sens) => {
    const p = lance(0, 0.5, 0);
    p.skateur.corps.sens = sens;
    joue(p, 0.6, () => ({ dirY: 1 }));
    joue(p, DT * 2, () => ({}));
    expect(p.skateur.corps.sol!.vitesse * sens).toBeGreaterThan(450);
  });

  it('en roulant, le bas n’arrête pas, et le lâcher accélère', () => {
    const p = lance(0, 0.4, 200);
    joue(p, 0.4, () => ({ dirY: 1 }));
    expect(p.skateur.corps.sol!.vitesse).toBeGreaterThan(170);
    joue(p, DT * 2, () => ({}));
    expect(p.skateur.corps.sol!.vitesse).toBeGreaterThan(420);
  });

  it('un bas à peine touché ne lance pas', () => {
    const p = lance(0, 0.5, 100);
    joue(p, 0.05, () => ({ dirY: 1 }));
    joue(p, DT * 2, () => ({}));
    expect(p.skateur.corps.sol!.vitesse).toBeLessThan(120);
  });
});

describe('mêmes gestes au hangar', () => {
  const MUR = 11;
  const hangar = (s: number, vitesse: number) => {
    const p = creePartie(niveauHangar());
    p.skateur.corps.sol = { trace: MUR, s, vitesse };
    return p;
  };

  it('la flèche tenue mène du mur au plat du deck', () => {
    const p = hangar(5, 600);
    let y = 0;
    for (let t = 0; t < 4 && trace(p) !== 19; t += DT) {
      majPartie(p, { ...entreeVide(), dirX: 1 }, DT);
      y = p.skateur.corps.y;
    }
    expect(trace(p)).toBe(19);
    expect(y).toBeCloseTo(-260, 0);
  });

  it('bas tenu presque à l’arrêt sur la paroi : on redescend, on ne reste pas collé au mur', () => {
    const p = hangar(260, 60);
    joue(p, 1, () => ({ dirY: 1 }));
    expect(p.skateur.corps.y).toBeGreaterThan(-60);
  });
});

describe('passage de la bosse', () => {
  const SENS = [
    { nom: 'vers la droite', de: 0, vers: 1, sens: 1 },
    { nom: 'vers la gauche', de: 1, vers: 0, sens: -1 },
  ] as const;
  const trick = { appui: true, tenu: true, relache: false };

  it.each(SENS.flatMap((s) => [480, 640, 900].flatMap((v) => [false, true].map((f) => ({ ...s, v, f })))))(
    '$nom à $v, figure : $f, on pivote sans à-coup et l’on se pose dans la pente d’en face',
    ({ de, vers, sens, v, f }) => {
      const p = lance(de, 0.5, sens * v);
      const c = p.skateur.corps;
      let angle = 0;
      let saut = 0;
      let figure = false;
      let vol = false;
      for (let t = 0; t < 4 && !(vol && c.sol); t += DT) {
        const e: EntreeJeu = { ...entreeVide(), dirX: vol ? sens : 0 };
        if (f && vol && !figure && c.guide) e.trick = trick;
        if (e.trick.appui) figure = true;
        const avant = c.angle;
        majPartie(p, e, DT);
        if (vol) saut = Math.max(saut, Math.abs(c.angle - avant));
        if (vol && !c.sol) angle = c.angle;
        vol ||= !c.sol;
      }
      expect(c.sol?.trace).toBe(vers);
      expect(figure).toBe(f);
      // nez vers le bas de la rampe d'arrivée, dans le sens où l'on avance
      expect(angle * sens).toBeGreaterThan(0.6);
      expect(c.sens).toBe(sens);
      expect(saut).toBeLessThan(0.2);
    },
  );

  it('en sortant sur le plateau, on arrive debout', () => {
    const p = lance(1, 0.5, 600);
    let angle = 9;
    joue(p, 4, () => {
      if (!p.skateur.corps.sol) angle = p.skateur.corps.angle;
      return { dirX: 1 };
    });
    expect(trace(p)).toBe(3);
    expect(Math.abs(angle)).toBeLessThan(0.15);
  });
});

describe('le joystick vers le bas ne fait jamais sauter', () => {
  it.each(NIVEAUX.map((cree, i) => [i + 1, cree] as const))('niveau %i', (_, cree) => {
    const p = creePartie(cree());
    let ollies = 0;
    let elans = 0;
    for (let t = 0; t < 25; t += DT) {
      const bas = t % 1.3 < 0.7;
      majPartie(p, { ...entreeVide(), dirX: bas ? 0 : 1, dirY: bas ? 1 : 0 }, DT);
      ollies += p.skateur.signaux.filter((s) => s === 'ollie').length;
      elans += p.skateur.signaux.filter((s) => s === 'elan').length;
    }
    expect(elans).toBeGreaterThan(0);
    expect(ollies).toBe(0);
  });
});
