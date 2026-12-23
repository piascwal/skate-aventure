import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { NIVEAUX } from '../src/jeu/niveaux';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';
import { autrePerso } from '../src/jeu/persos';
import { type Suiveur, creeSuiveur, majSuiveur } from '../src/jeu/suiveur';
import { gesteDe } from '../src/rendu/filmeur';

const DT = 1 / 120;
/** demi-largeur visible, au moins : au-delà, on ne voit pas l'autre rider */
const VUE = 330;

/** Hasard fixe : le même déroulé à chaque lancement. */
function hasard(graine: number): () => number {
  let n = graine;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}

interface Bilan {
  saut: number;
  figeEnLAir: number;
  ecarts: number[];
  gestes: Set<string>;
}

/** Joueur automatique : tient la droite, saute s'il est bloqué, et de temps en temps quand il va vite. */
function joueur(p: Partie): (t: number) => EntreeJeu {
  let lent = 0;
  let charge = 0;
  let attente = 3;
  return () => {
    const v = Math.abs(p.skateur.corps.sol?.vitesse ?? 0);
    lent = p.skateur.corps.sol && v < 60 ? lent + DT : 0;
    attente -= DT;
    const e = { ...entreeVide(), dirX: 1 as const };
    if (charge > 0) {
      charge -= DT;
      e.saut = { tenu: charge > 0, appui: false, relache: charge <= 0 };
    } else if (lent > 1.5 || (attente <= 0 && v > 300)) {
      charge = 0.45;
      attente = 3.7;
      e.saut = { tenu: true, appui: true, relache: false };
    }
    return e;
  };
}

/** Une partie jouée toute seule, l'autre rider derrière. */
function roule(p: Partie, secondes: number): Bilan {
  const s = creeSuiveur(p.skateur, p.terrain, false, hasard(7));
  const b: Bilan = { saut: 0, figeEnLAir: 0, ecarts: [], gestes: new Set() };
  const joue = joueur(p);
  let fige = 0;
  for (let t = 0; t < secondes && p.arrivee === null; t += DT) {
    const avant = { x: s.x, y: s.y };
    const depuis = { x: p.skateur.corps.x, y: p.skateur.corps.y };
    majPartie(p, joue(t), DT);
    const c = p.skateur.corps;
    // reparti d'une balise : l'autre rider y est replacé avec lui
    const deplace = Math.hypot(c.x - depuis.x, c.y - depuis.y) > 100;
    majSuiveur(s, p.skateur, p.terrain, DT);
    const pas = Math.hypot(s.x - avant.x, s.y - avant.y);
    const ecart = Math.abs(s.x - c.x);
    if (!deplace && ecart < VUE) b.saut = Math.max(b.saut, pas);
    fige = enLAir(s) && pas < 0.05 && p.skateur.handplant === 0 ? fige + DT : 0;
    b.figeEnLAir = Math.max(b.figeEnLAir, fige);
    b.ecarts.push(ecart);
    b.gestes.add(s.geste);
  }
  return b;
}

const enLAir = (s: Suiveur): boolean => s.geste === 'saut' || s.geste === 'flip';

describe('l’autre rider suit et filme', () => {
  NIVEAUX.map((creer) => creer())
    .filter((n) => !n.scene)
    .forEach((n) => {
      it(`${n.nom} : il suit tout du long, sans se téléporter à l’écran ni rester figé en l’air`, () => {
        const b = roule(creePartie(n), 70);
        expect(b.saut).toBeLessThan(30);
        expect(b.figeEnLAir).toBeLessThan(0.4);
        const tri = [...b.ecarts].sort((x, y) => x - y);
        expect(tri[tri.length >> 1]).toBeLessThan(200);
        expect(tri.at(-1)).toBeLessThan(1500);
      });
    });

  it('il traîne parfois, puis revient, et ne fait que des flips', () => {
    const b = roule(creePartie(NIVEAUX[0]!()), 90);
    expect(Math.max(...b.ecarts)).toBeGreaterThan(150);
    expect(b.ecarts.filter((e) => e < 130).length / b.ecarts.length).toBeGreaterThan(0.4);
    expect([...b.gestes].sort()).toEqual(expect.arrayContaining(['flip', 'pousse', 'roule', 'saut']));
  });

  it('quand le joueur s’arrête, il s’arrête derrière lui, au sol', () => {
    const p = creePartie(NIVEAUX[0]!());
    const s = creeSuiveur(p.skateur, p.terrain, false, hasard(3));
    for (let t = 0; t < 12; t += DT) {
      const v = p.skateur.corps.sol?.vitesse ?? 0;
      majPartie(p, { ...entreeVide(), dirX: t < 2 ? 1 : v > 30 ? -1 : 0 }, DT);
      majSuiveur(s, p.skateur, p.terrain, DT);
    }
    const ecart = Math.abs(p.skateur.corps.x - s.x);
    expect(s.geste).toBe('attend');
    expect(ecart).toBeGreaterThan(25);
    expect(ecart).toBeLessThan(280);
  });

  it('au contest, il reste posté et se tourne vers le joueur', () => {
    const p = creePartie(NIVEAUX.at(-1)!());
    const s = creeSuiveur(p.skateur, p.terrain, true);
    const x = s.x;
    p.skateur.corps.x = x + 300;
    majSuiveur(s, p.skateur, p.terrain, DT);
    expect([s.x, s.sens, s.geste]).toEqual([x, 1, 'attend']);
    p.skateur.corps.x = x - 300;
    majSuiveur(s, p.skateur, p.terrain, DT);
    expect(s.sens).toBe(-1);
  });

  it('avec la planche « il filme », ses images servent ; sinon, celles de son skate', () => {
    expect(gesteDe({ geste: 'roule', flip: null, tempsFlip: 0 }, () => true, 'mat').anim).toBe(
      'p8_sk_filme_roule',
    );
    expect(gesteDe({ geste: 'roule', flip: null, tempsFlip: 0 }, () => false, 'mat').anim).toBe(
      'p8_consoler',
    );
    const flip = gesteDe({ geste: 'flip', flip: 'heelflip', tempsFlip: 0.2 }, () => false, 'mar-1');
    expect(flip.anim).toBe('p8_coup');
    expect(flip.planche).toMatchObject({ mouvement: 'heelflip' });
  });

  it('MAT et MAR-1 se filment l’un l’autre', () => {
    expect([autrePerso('mat').id, autrePerso('mar-1').id]).toEqual(['mar-1', 'mat']);
  });
});
