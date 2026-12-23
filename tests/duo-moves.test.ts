import { describe, expect, it } from 'vitest';
import { creeDuo } from '../src/jeu/duo';
import { MOVES, TEMPS_MOVE, ralentiDuMove, tireMove } from '../src/jeu/duo-moves';
import { JEUX, TEMPS_PLANCHES, plancheDuMove, tireJeu } from '../src/jeu/duo-planches';
import { entreeVide } from '../src/jeu/entree';
import { NIVEAUX } from '../src/jeu/niveaux';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';
import { MAT, autrePerso } from '../src/jeu/persos';
import { REACTION, REPLIQUES, creeReaction, majReaction } from '../src/jeu/reaction';
import { glypheDe } from '../src/rendu/police';

const DT = 1 / 120;

/** En l'air, bien haut, et Saut vient d'être appuyé : le move commence. */
function relais(): Partie {
  const p = creePartie(NIVEAUX[0]!());
  p.duo = creeDuo(MAT, autrePerso('mat'));
  for (let t = 0; t < 0.5; t += DT) majPartie(p, entreeVide(), DT);
  const c = p.skateur.corps;
  Object.assign(c, { sol: null, x: 1500, y: c.y - 260, vx: 200, vy: -520, angle: 0 });
  p.skateur.tricks.phase = 'air';
  p.skateur.tricks.hasard.tire = () => 0;
  majPartie(p, { ...entreeVide(), saut: { tenu: true, appui: true, relache: false } }, DT);
  return p;
}

describe('les moves à deux', () => {
  it('on les voit tous avant d’en revoir un, jamais deux fois de suite le même', () => {
    const sac: string[] = [];
    let dernier: string | null = null;
    for (let tour = 0; tour < 6; tour++) {
      const vus = new Set<string>();
      for (let i = 0; i < MOVES.length; i++) {
        const m = tireMove(sac, dernier, () => 0.999);
        expect(m.id).not.toBe(dernier);
        dernier = m.id;
        vus.add(m.id);
      }
      expect(vus.size).toBeGreaterThanOrEqual(MOVES.length - 1);
    }
  });

  it('chacun a un geste pour les deux riders', () => {
    for (const m of MOVES) expect(Object.keys(m.gestes).sort()).toEqual(['mar-1', 'mat']);
  });

  it('ils se touchent une seule fois, le move compte dans le combo, puis se termine', () => {
    const p = relais();
    const d = p.duo!;
    let contacts = 0;
    for (let t = 0; t < 0.6; t += DT) {
      p.sons.length = 0;
      majPartie(p, entreeVide(), DT);
      if (p.sons.includes('tag')) contacts++;
    }
    expect(contacts).toBe(1);
    expect(d.move).toBeNull();
    const el = p.skateur.tricks.combo.elements;
    expect(el.map((e) => e.nom)).toEqual([d.dernierMove!.nom]);
    expect(el[0]!.poids).toBe(2);
  });

  it('une figure tapée trop tôt attend que le geste ait été vu, puis part', () => {
    const p = relais();
    const appui = { ...entreeVide(), trick: { tenu: true, appui: true, relache: false } };
    const relache = { ...entreeVide(), trick: { tenu: false, appui: false, relache: true } };
    majPartie(p, appui, DT);
    majPartie(p, relache, DT);
    for (let t = 0; t < TEMPS_MOVE.contact; t += DT) majPartie(p, entreeVide(), DT);
    expect(p.skateur.tricks.figure).toBeNull();
    for (let t = 0; t < 0.12; t += DT) majPartie(p, entreeVide(), DT);
    expect(p.skateur.tricks.figure).not.toBeNull();
    expect(p.duo!.move).toBeNull();
  });

  it('le temps se fige au contact, puis repart à sa vitesse', () => {
    expect(ralentiDuMove(0)).toBeLessThan(0.1);
    expect(ralentiDuMove(0.75)).toBe(1);
  });
});

describe('les planches pendant un move', () => {
  const move = (id: string) => MOVES.find((m) => m.id === id)!;
  const jeu = (id: string) => JEUX.find((j) => j.id === id)!;

  it('elles partent des pieds et y reviennent, sauf l’échange qui les mène chez l’autre', () => {
    for (const j of JEUX)
      for (const second of [false, true]) {
        const m = move('high-five');
        expect(plancheDuMove(j, m, 0, second).ecart.x).toBeCloseTo(0);
        const fin = plancheDuMove(j, m, TEMPS_PLANCHES - 1e-6, second).ecart;
        expect(fin.x).toBeCloseTo(j.id === 'swap' ? m.ecart : 0, 2);
        expect(fin.y).toBeCloseTo(0, 2);
        const milieu = plancheDuMove(j, m, TEMPS_PLANCHES / 2, second).ecart;
        expect(Math.hypot(milieu.x, milieu.y)).toBeGreaterThan(10);
      }
  });

  it('côte à côte ou dos à dos, chacun envoie la sienne du bon côté', () => {
    const bout = (id: string, second: boolean) =>
      Math.sign(plancheDuMove(jeu('swap'), move(id), TEMPS_PLANCHES * 0.9, second).ecart.x);
    expect([bout('back-to-back', false), bout('back-to-back', true)]).toEqual([-1, -1]);
    expect([bout('poster-pose', false), bout('poster-pose', true)]).toEqual([-1, 1]);
  });

  it('l’un sur l’autre, pas d’échange ; le geste reste à l’écran tant qu’elles bougent', () => {
    for (const id of ['swap', 'toss', 'monde'])
      expect(tireJeu([id], null, move('human-elevator'), () => 0).id).toBe('kickflip');
    let jeuEcoule = 0;
    for (let t = 0; t < TEMPS_PLANCHES; t += DT) jeuEcoule += DT * ralentiDuMove(t);
    expect(jeuEcoule).toBeLessThan(TEMPS_MOVE.vu - TEMPS_MOVE.contact);
  });
});

describe('celui qui filme réagit', () => {
  const partie = () => creePartie(NIVEAUX[0]!());

  it('content sur un beau combo, fou sur un énorme, de marbre sur un petit', () => {
    for (const [points, genre] of [
      [100, undefined],
      [500, 'content'],
      [1400, 'content'],
      [3000, 'fou'],
    ] as const) {
      const p = partie();
      const e = creeReaction(() => 0);
      p.score += points;
      majReaction(e, p, DT);
      expect(e.courante?.genre).toBe(genre);
    }
  });

  it('une chute : surpris ou apeuré, puis il se moque ; une seule fois par chute', () => {
    const p = partie();
    const e = creeReaction(() => 0.6);
    p.skateur.chute = 1;
    majReaction(e, p, DT);
    expect(e.courante?.genre).toBe('peur');
    const suite = new Set<string | undefined>();
    for (let t = 0; t < REACTION.duree.peur + REACTION.duree.moque + 0.5; t += DT) {
      majReaction(e, p, DT);
      suite.add(e.courante?.genre);
    }
    expect([...suite]).toEqual(['peur', 'moque', undefined]);
  });

  it('ses répliques s’écrivent toutes avec la police du jeu', () => {
    const lettres = Object.values(REPLIQUES).flat().join('').replaceAll(' ', '');
    expect([...lettres].filter((c) => !glypheDe(c))).toEqual([]);
  });
});
