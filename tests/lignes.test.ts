import { describe, expect, it } from 'vitest';
import { entreeVide } from '../src/jeu/entree';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { type Trace } from '../src/jeu/geometrie/trace';
import { NIVEAUX } from '../src/jeu/niveaux';
import { Constructeur } from '../src/jeu/niveaux/constructeur';
import { descend, finitSur, ligne, monte } from '../src/jeu/niveaux/lignes';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';

const DT = 1 / 120;
/** à cette distance d'un embranchement, le joueur choisit son côté */
const CHOIX = 250;
type Cote = -1 | 0 | 1;

/** Va à droite, saute aux trous, et tient le joystick vers `cote` avant chaque embranchement. */
function joue(p: Partie, cote: Cote, saute = true) {
  const vues = new Set<number>();
  let avant = false;
  let t = 0;
  for (; t < 200 && p.arrivee === null; t += DT) {
    const sol = p.skateur.corps.sol;
    const piste = sol ? p.niveau.traces[sol.trace]! : null;
    const s = sol?.s ?? 0;
    const lance = Math.abs(sol?.vitesse ?? 0) > 200;
    const embranchement = piste?.liens.some(
      (l) => l.sens === 1 && (l.aiguillage || l.choix) && l.s >= s - 5 && l.s - s < CHOIX,
    );
    const reste = (piste?.longueur ?? 0) - s;
    const tenu = saute && piste?.genre === 'plateforme' && !mene(piste) && reste > 40 && reste < 200;
    const saut = { tenu, appui: tenu && !avant, relache: !tenu && avant };
    majPartie(p, { ...entreeVide(), dirX: 1, dirY: embranchement && lance ? cote : 0, saut }, DT);
    avant = tenu;
    if (sol) vues.add(sol.trace);
  }
  return { vues, t };
}

/** la piste mène-t-elle à une autre sans sauter ? */
const mene = (t: Trace) => t.liens.some((l) => l.sens === 1 && l.s >= t.longueur - 1);

/** juste avant le premier booster d'un tremplin de voltige */
const ELAN = 330;

/** Part de la piste `trace` en s et tient la droite (et le haut jusqu'au tremplin) ; renvoie les pistes touchées. */
function depuis(p: Partie, trace: number, s: number, vitesse: number, tremplin: number): number[] {
  p.skateur.corps.sol = { trace, s, vitesse };
  const suite: number[] = [];
  for (let t = 0; t < 14 && p.arrivee === null; t += DT) {
    majPartie(p, { ...entreeVide(), dirX: 1, dirY: suite.includes(tremplin) ? 0 : -1 }, DT);
    const id = p.skateur.corps.sol?.trace;
    if (id !== undefined && suite[suite.length - 1] !== id) suite.push(id);
  }
  return suite;
}

function monde(): { p: Partie; haute: Trace[] } {
  const k = new Constructeur();
  const sol = k.ajoute(new Tortue(0, 0).droit(9000), 'sol');
  k.boost(sol, 600);
  const haute = ligne(k, 1500, -300, [
    { plat: 1200 },
    { trou: 200, chute: 40, nom: 'ESSAI' },
    { plat: 1500 },
  ]);
  monte(k, sol, 1000, haute[0]!, 1700);
  descend(k, haute[0]!, 2200, sol, 3000);
  finitSur(k, haute, sol, 5200);
  k.arrivee(sol, 6500);
  const niveau = {
    numero: 1,
    nom: 'ESSAI',
    ambiance: 'jour' as const,
    depart: sol,
    tempsReference: 60,
    paliers: [1, 2, 3] as [number, number, number],
  };
  return { p: creePartie(k.niveau(niveau)), haute };
}

describe('lignes', () => {
  it('sans rien tenir, on reste sur sa ligne ; vers le haut, on monte', () => {
    const bas = monde();
    expect([...joue(bas.p, 0).vues]).toEqual([0]);
    const haut = monde();
    const { vues } = joue(haut.p, -1);
    for (const t of haut.haute) expect(vues.has(t.id)).toBe(true);
  });

  it('en haut, joystick vers le bas : on redescend', () => {
    const { p, haute } = monde();
    const c = p.skateur.corps;
    c.sol = { trace: haute[0]!.id, s: 400, vitesse: 500 };
    const { vues } = joue(p, 1);
    expect(vues.has(haute[1]!.id)).toBe(false);
    expect(vues.has(0)).toBe(true);
  });

  it('dans les niveaux : trois lignes différentes, toutes finissent, et des Sky Lines sur chacune', () => {
    for (const creer of NIVEAUX) {
      const modele = creer();
      if (!modele.traces.some((t) => t.haute)) continue;
      const [droit, haut, bas] = ([0, -1, 1] as const).map((c) => joue(creePartie(creer()), c));
      for (const r of [droit!, haut!, bas!]) expect(r.t, modele.nom).toBeLessThan(200);
      expect(droit!.t, modele.nom).toBeGreaterThan(35);
      const hautes = (r: typeof droit) => modele.traces.filter((t) => t.haute && r!.vues.has(t.id)).length;
      expect(hautes(haut), modele.nom).toBeGreaterThan(hautes(droit) + 1);
      expect([...bas!.vues], modele.nom).not.toEqual([...droit!.vues]);
      // qui tient juste la droite, sans jamais sauter ni choisir, passe déjà par beaucoup de Sky Lines
      const simple = joue(creePartie(creer()), 0, false);
      expect(simple.t, modele.nom).toBeGreaterThan(35);
      const vues = modele.traces.filter((t) => t.genre === 'voute' && simple.vues.has(t.id));
      expect(vues.length, modele.nom).toBeGreaterThanOrEqual(8);
    }
  }, 60000);

  it.each(NIVEAUX.map((creer) => ({ creer, nom: creer().nom })))(
    '$nom : lancé ou presque arrêté, chaque tremplin mène à sa Sky Line, et on les atteint toutes',
    ({ creer }) => {
      const { traces } = creer();
      const vues = new Set<number>();
      for (const de of traces)
        for (const l of de.liens) {
          const tremplin = traces[l.vers]!;
          if (l.sens !== 1 || tremplin.genre !== 'module' || !tremplin.envol) continue;
          for (const vitesse of [150, 400, 800]) {
            const suite = depuis(creePartie(creer()), de.id, l.s - ELAN, vitesse, tremplin.id);
            const rang = suite.indexOf(tremplin.id);
            const x = Math.round(tremplin.points[0]!.x);
            expect(rang, `tremplin en x = ${x}, vitesse ${vitesse}`).toBeGreaterThanOrEqual(0);
            expect(traces[suite[rang + 1]!]?.genre, `après le tremplin en x = ${x}`).toBe('voute');
            for (const id of suite) vues.add(id);
          }
        }
      expect(traces.filter((t) => t.genre === 'voute' && !vues.has(t.id)).map((t) => t.id)).toEqual([]);
    },
    60000,
  );
});
