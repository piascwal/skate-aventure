import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { type Trace } from '../src/jeu/geometrie/trace';
import { creeDuo, relaisPossible } from '../src/jeu/duo';
import { Constructeur } from '../src/jeu/niveaux/constructeur';
import { fusee, jumelles, marche, serpent } from '../src/jeu/niveaux/enchainements';
import { type Piste, tremplinDeVol, voute } from '../src/jeu/niveaux/voltige';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';
import { MAT, autrePerso } from '../src/jeu/persos';

const DT = 1 / 120;
/** le temps d'un trick posé tranquillement */
const TEMPS_DE_TRICK = 0.8;

type Monte = (k: Constructeur, sol: Trace) => Piste;

function monde(monte: Monte, longueur = 9000): Partie {
  const k = new Constructeur();
  const sol = k.ajoute(new Tortue(0, 0).droit(longueur), 'sol');
  monte(k, sol);
  k.arrivee(sol, longueur - 1000);
  return creePartie(
    k.niveau({
      numero: 1,
      nom: 'ESSAI',
      ambiance: 'jour',
      depart: sol,
      tempsReference: 60,
      paliers: [1, 2, 3],
    }),
  );
}

type Joueur = (p: Partie, enVol: number) => Partial<EntreeJeu>;

/** Joue en tenant la droite ; renvoie les pistes touchées, la durée de chaque vol libre et les chutes. */
function joue(p: Partie, joueur: Joueur = () => ({})) {
  const suite: number[] = [];
  const vols: number[] = [];
  let [chutes, enVol, libre] = [0, 0, false];
  for (let t = 0; t < 40 && p.arrivee === null; t += DT) {
    majPartie(p, { ...entreeVide(), dirX: 1, ...joueur(p, enVol) }, DT);
    const { sol } = p.skateur.corps;
    const avant = p.niveau.traces[suite[suite.length - 1] ?? 0]!;
    if (!sol && enVol === 0) libre = avant.envol?.libre === true;
    if (sol && libre) vols.push(enVol);
    if (sol) libre = false;
    enVol = sol ? 0 : enVol + DT;
    if (sol && suite[suite.length - 1] !== sol.trace) suite.push(sol.trace);
    if (p.skateur.signaux.includes('chute')) chutes++;
  }
  return { suite, vols, chutes, fini: p.arrivee !== null };
}

const vertical = (k: Constructeur, sol: Trace) => tremplinDeVol(k, sol, 1500, 150, 90, 'toujours');
const couche = (k: Constructeur, sol: Trace) => tremplinDeVol(k, sol, 1500, 200, 46, 'toujours');
const FORMES: [string, Monte][] = [
  ['marches', (k, s) => marche(k, marche(k, marche(k, couche(k, s), 1.2), 1), 1.35)],
  ['marche avec barre', (k, s) => marche(k, marche(k, couche(k, s), 1.2, 360), 1.2)],
  ['serpent', (k, s) => marche(k, serpent(k, couche(k, s), 1.2, 3, 60), 1.2)],
  ['jumelles', (k, s) => marche(k, jumelles(k, vertical(k, s), 0.34, 170), 1.3)],
  ['fusée', (k, s) => marche(k, fusee(k, vertical(k, s), 0.34, 180), 1.5)],
  [
    'voûte',
    (k, s) => marche(k, voute(k, tremplinDeVol(k, s, 1500, 190, 56, 'toujours'), 0.34, 380, 5), 0.72),
  ],
];

describe('enchaînements : un trick entre deux modules', () => {
  it.each(FORMES)('%s : prise sans rien choisir, même joystick vers le bas', (nom, monte) => {
    const p = monde(monte);
    const toutes = p.niveau.traces.filter((t) => t.genre !== 'rail').map((t) => t.id);
    for (const dirY of [0, 1] as const) {
      const r = joue(monde(monte), (p) => ({ dirY: p.skateur.corps.x > 900 ? dirY : 0 }));
      expect(r.suite.filter((id) => toutes.includes(id))).toEqual([...toutes, 0]);
      expect(r.chutes).toBe(0);
      // en quittant une voûte, on finit d'abord de se retourner : ce vol-là est plus court
      if (nom !== 'voûte') for (const v of r.vols) expect(v).toBeGreaterThan(TEMPS_DE_TRICK);
      expect(r.vols.length).toBeGreaterThan(0);
    }
  });

  it.each(FORMES)('%s : dans chaque vide, un relais au plus tard ou un flip, et l’on se pose', (_, monte) => {
    for (const bouton of ['saut', 'trick'] as const) {
      const p = monde(monte);
      if (bouton === 'saut') p.duo = creeDuo(MAT, autrePerso('mat'));
      const toutes = p.niveau.traces.filter((t) => t.genre !== 'rail').map((t) => t.id);
      let faits = 0;
      let appuye = false;
      let encore = true;
      const r = joue(p, (q, enVol) => {
        const c = q.skateur.corps;
        if (c.sol) encore = true;
        const vide = !c.sol && !c.guide && !c.salto && !c.rentree;
        // le relais ne se demande que pendant la montée : au dernier moment, il rallonge le plus le vol
        const presse = bouton === 'saut' ? c.vy > -40 && relaisPossible(q) : enVol > 0.05;
        const appui = vide && encore && presse;
        if (appui) [faits, encore] = [faits + 1, false];
        const e = { [bouton]: { tenu: appui, appui, relache: appuye } };
        appuye = appui;
        return e;
      });
      expect(r.suite.filter((id) => toutes.includes(id))).toEqual([...toutes, 0]);
      expect(r.chutes).toBe(0);
      expect(faits).toBeGreaterThan(0);
      if (bouton === 'saut') expect(p.duo!.numero).toBe(faits);
    }
  });

  it.each(FORMES)('%s : sans élan, ou en sautant n’importe quand, on n’est jamais bloqué', (_, monte) => {
    const lent = monde(monte);
    lent.skateur.corps.sol!.s = 1490;
    expect(joue(lent).fini).toBe(true);
    const sauteur = joue(monde(monte), (p) => {
      const tenu = p.temps < 15 && Math.floor(p.temps * 2.5) % 2 === 0;
      const avant = Math.floor((p.temps - DT) * 2.5) % 2 === 0;
      // puis il lâche tout un instant, et repart
      const dirX = p.temps > 15 && p.temps < 18 ? 0 : 1;
      return { dirX, saut: { tenu, appui: tenu && !avant, relache: !tenu && avant } };
    });
    expect(sauteur.fini).toBe(true);
  });
});
