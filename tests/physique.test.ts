import { describe, expect, it } from 'vitest';
import { Grille } from '../src/jeu/geometrie/grille';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { type Trace } from '../src/jeu/geometrie/trace';
import { avanceAir } from '../src/jeu/physique/air';
import { type Commande, type Corps, type Terrain, corpsAuRepos } from '../src/jeu/physique/corps';
import { avanceSol } from '../src/jeu/physique/sol';
import { Constructeur } from '../src/jeu/niveaux/constructeur';

const DT = 1 / 120;
const rien: Commande = { dir: 0, accroupi: false, pousseAutorisee: true };

const terrainDe = (traces: Trace[]): Terrain => ({ traces, grille: new Grille(traces) });

function simule(c: Corps, terrain: Terrain, secondes: number, cmd = rien, suivi?: (c: Corps) => void): void {
  for (let i = 0; i < secondes / DT; i++) {
    if (c.sol) avanceSol(c, terrain, cmd, DT);
    else avanceAir(c, terrain, cmd, DT);
    suivi?.(c);
  }
}

const auSol = (trace: number, s: number, vitesse: number): Corps => ({
  ...corpsAuRepos(0, 0),
  sol: { trace, s, vitesse },
});

describe('physique au sol', () => {
  it('une descente accélère, une montée ralentit', () => {
    const descente = new Tortue(0, 0, 20).droit(2000).fin(0, 'sol');
    const c = auSol(0, 10, 0);
    simule(c, terrainDe([descente]), 1);
    expect(c.sol!.vitesse).toBeGreaterThan(100);
  });

  it('pousser accélère jusqu’à la vitesse de poussée', () => {
    const plat = new Tortue(0, 0).droit(20000).fin(0, 'sol');
    const c = auSol(0, 10, 0);
    simule(c, terrainDe([plat]), 4, { ...rien, dir: 1 });
    expect(c.sol!.vitesse).toBeGreaterThan(400);
    expect(c.sol!.vitesse).toBeLessThan(440);
  });

  it('une boucle se passe en entier avec de l’élan', () => {
    const t = new Tortue(0, 0).droit(200).boucle(110).droit(600).fin(0, 'sol');
    const c = auSol(0, 10, 760);
    let plusHaut = 0;
    simule(c, terrainDe([t]), 2, rien, (x) => (plusHaut = Math.min(plusHaut, x.y)));
    expect(plusHaut).toBeLessThan(-200);
    expect(c.sol).not.toBeNull();
    expect(c.x).toBeGreaterThan(400);
  });

  it('sans élan, on ne passe pas la boucle et on repart en arrière', () => {
    const t = new Tortue(0, 0).droit(200).boucle(110).droit(600).fin(0, 'sol');
    for (const v of [420, 500]) {
      const c = auSol(0, 10, v);
      let repartEnArriere = false;
      simule(c, terrainDe([t]), 3, rien, (x) => {
        if (x.sol && x.sol.vitesse < 0) repartEnArriere = true;
      });
      expect(repartEnArriere).toBe(true);
    }
  });
});

describe('rampes', () => {
  it('en remontant lentement un mur de rampe, on redescend sans tomber sur le côté', () => {
    const t = new Tortue(0, 0).droit(300).courbeVers(120, -90).droit(200).fin(0, 'sol');
    const c = auSol(0, 10, 470);
    let quitte = false;
    simule(c, terrainDe([t]), 3, rien, (x) => (quitte ||= x.sol === null));
    expect(quitte).toBe(false);
    expect(c.sol!.vitesse).toBeLessThan(0);
  });
});

describe('modules', () => {
  it('un tremplin fait décoller, puis on se réceptionne sur le sol', () => {
    const k = new Constructeur();
    const sol = k.ajoute(new Tortue(0, 0).droit(3000), 'sol');
    k.tremplin(sol, 300, 90, 35);
    const c = auSol(0, 10, 500);
    let enLAir = false;
    simule(c, terrainDe(k.traces), 3, rien, (x) => (enLAir ||= x.sol === null));
    expect(enLAir).toBe(true);
    expect(c.sol?.trace).toBe(0);
  });

  it('en sortant d’une rampe à la verticale, on retombe dedans et on repart en arrière', () => {
    const t = new Tortue(0, 0).droit(300).courbeVers(120, -90).droit(20).fin(0, 'sol');
    const c = auSol(0, 10, 650);
    let rentre = false;
    simule(c, terrainDe([t]), 4, rien, (x) => {
      if (x.sol && x.sol.vitesse < 0 && x.sol.s > 300) rentre = true;
    });
    expect(rentre).toBe(true);
  });
});
