import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { Constructeur } from '../src/jeu/niveaux/constructeur';
import { NIVEAUX } from '../src/jeu/niveaux';
import { boucleVolante, creux, tremplinDeVol, voute } from '../src/jeu/niveaux/voltige';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';

const DT = 1 / 120;

function monde(construit: (k: Constructeur, sol: ReturnType<Constructeur['ajoute']>) => void): Partie {
  const k = new Constructeur();
  const sol = k.ajoute(new Tortue(0, 0).droit(9000), 'sol');
  construit(k, sol);
  k.arrivee(sol, 8000);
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

/** Joue en tenant la droite ; renvoie les tracés touchés dans l'ordre et le nombre de chutes. */
function joue(p: Partie, entree: Partial<EntreeJeu> = {}, chaque?: (p: Partie) => void) {
  const suite: number[] = [];
  const figures = new Set<string>();
  let chutes = 0;
  let combo = 0;
  for (let t = 0; t < 25 && p.arrivee === null; t += DT) {
    majPartie(p, { ...entreeVide(), dirX: 1, ...entree }, DT);
    chaque?.(p);
    combo = Math.max(combo, p.comboAffiche?.elements.length ?? 0);
    const id = p.skateur.corps.sol?.trace;
    if (id !== undefined && suite[suite.length - 1] !== id) suite.push(id);
    for (const m of p.messages) figures.add(m.texte);
    if (p.skateur.signaux.includes('chute')) chutes++;
  }
  return { suite, figures: [...figures], chutes, combo };
}

const voutes = (k: Constructeur, sol: Parameters<typeof tremplinDeVol>[1]) => {
  const v1 = voute(k, tremplinDeVol(k, sol, 2000, 190, 58), 0.34, 380, 32);
  voute(k, creux(k, v1, 0.32, 300, 54), 0.34, 380, 20);
};

describe('voltige', () => {
  it('voûte, creux, voûte : on roule deux fois la tête en bas, puis on retombe sur le sol', () => {
    let renverse = 0;
    const r = joue(monde(voutes), {}, (p) => {
      const c = p.skateur.corps;
      if (c.sol && p.niveau.traces[c.sol.trace]!.genre === 'voute' && Math.cos(c.angle) < -0.9)
        renverse += DT;
    });
    expect(r.suite).toEqual([0, 1, 2, 3, 4, 0]);
    expect(r.figures).toContain('UPSIDE DOWN');
    expect(renverse).toBeGreaterThan(0.3);
    expect(r.chutes).toBe(0);
    // les deux voûtes tiennent dans le même combo
    expect(r.combo).toBe(2);
  });

  it('dans les niveaux : en tenant la droite, on passe par toutes les pistes suspendues, et ça dure', () => {
    for (const creer of NIVEAUX) {
      const p = creePartie(creer());
      const pistes = p.niveau.traces.filter((t) => t.genre === 'voute').map((t) => t.id);
      if (!pistes.length) continue;
      const vues = new Set<number>();
      let t = 0;
      for (; t < 150 && p.arrivee === null; t += DT) {
        majPartie(p, { ...entreeVide(), dirX: 1 }, DT);
        if (p.skateur.corps.sol) vues.add(p.skateur.corps.sol.trace);
      }
      expect(
        pistes.filter((id) => !vues.has(id)),
        `${p.niveau.nom} : pistes jamais atteintes`,
      ).toEqual([]);
      expect(t, p.niveau.nom).toBeGreaterThan(35);
    }
  });

  it('boucle volante : on ressort vers l’avant, au-dessus du tremplin', () => {
    const r = joue(monde((k, sol) => boucleVolante(k, tremplinDeVol(k, sol, 2000, 150, 90), 0.34, 170)));
    expect(r.suite).toEqual([0, 1, 2, 0]);
    expect(r.figures).toContain('SKY LOOP');
  });

  it('joystick vers le bas : on reste en bas', () => {
    expect(joue(monde(voutes), { dirY: 1 }).suite).toEqual([0]);
  });

  it('trop lent, on sort du tremplin comme d’une rampe et l’on retombe sur le sol', () => {
    const p = monde(voutes);
    p.objets.boosts.length = 0;
    expect(joue(p).suite).toEqual([0, 1, 0]);
  });

  it('saut lâché sur le tremplin : on part quand même du bord, jusqu’à la voûte', () => {
    const p = monde(voutes);
    const r = joue(p, {}, () => undefined);
    const q = monde(voutes);
    let n = 0;
    const s = joueAvecSaut(q, () => (n = q.skateur.corps.x));
    expect(s).toEqual(r.suite);
    expect(n).toBeGreaterThan(7000);
  });
});

function joueAvecSaut(p: Partie, fin: () => void): number[] {
  const suite: number[] = [];
  let avant = false;
  for (let t = 0; t < 25 && p.arrivee === null; t += DT) {
    const x = p.skateur.corps.x;
    const tenu = x > 1900 && x < 2080;
    majPartie(
      p,
      { ...entreeVide(), dirX: 1, saut: { tenu, appui: tenu && !avant, relache: !tenu && avant } },
      DT,
    );
    avant = tenu;
    const id = p.skateur.corps.sol?.trace;
    if (id !== undefined && suite[suite.length - 1] !== id) suite.push(id);
  }
  fin();
  return suite;
}
