import { describe, expect, it } from 'vitest';
import { creeDuo, duoPossible, relaisPossible } from '../src/jeu/duo';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { NIVEAUX } from '../src/jeu/niveaux';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';
import { MAT, autrePerso } from '../src/jeu/persos';
import { type ImageRalenti, signature } from '../src/jeu/ralenti';
import { creeSuiveur, majSuiveur } from '../src/jeu/suiveur';
import { TANDEMS, tireTandem } from '../src/jeu/tandem';
import { FLIPS } from '../src/jeu/tricks/catalogue';

const DT = 1 / 120;
const MAR1 = autrePerso('mat');

function enDuo(): Partie {
  const p = creePartie(NIVEAUX[0]!());
  p.duo = creeDuo(MAT, MAR1);
  return p;
}

const appuie = (b: 'saut' | 'trick'): EntreeJeu => ({
  ...entreeVide(),
  [b]: { tenu: true, appui: true, relache: false },
});
const lache = (b: 'saut' | 'trick'): EntreeJeu => ({
  ...entreeVide(),
  [b]: { tenu: false, appui: false, relache: true },
});

function attend(p: Partie, s: number, e = entreeVide()): void {
  for (let t = 0; t < s; t += DT) majPartie(p, e, DT);
}

/** En l'air, bien haut au-dessus du quai plat, sans figure. */
function lance(p: Partie, vy = -520): void {
  attend(p, 0.5);
  const c = p.skateur.corps;
  Object.assign(c, { sol: null, x: 1500, y: c.y - 260, vx: 200, vy, angle: 0 });
  p.skateur.tricks.phase = 'air';
  p.skateur.sautVoulu = true;
  p.skateur.tricks.hasard.tire = () => 0;
}

const tape = (p: Partie, b: 'saut' | 'trick') => {
  majPartie(p, appuie(b), DT);
  majPartie(p, lache(b), DT);
};
const noms = (p: Partie) => p.skateur.tricks.combo.elements.map((e) => e.nom);

describe('le duo', () => {
  it('Saut en l’air passe le relais : l’autre rider, ses figures à lui, et le combo continue', () => {
    const p = enDuo();
    lance(p);
    tape(p, 'trick');
    attend(p, 0.6);
    const avant = noms(p);
    expect(avant).toHaveLength(1);
    tape(p, 'saut');
    expect(noms(p)).toEqual([...avant, p.duo!.dernierMove!.nom]);
    expect(p.duo!.actif.id).toBe('mar-1');
    expect(p.skateur.tricks.style).toBe(MAR1.style);
    expect(p.duo!.ensemble).toBe(true);
  });

  it('la figure d’après se fait à deux : la sienne et la dernière de l’autre, mieux payées', () => {
    const p = enDuo();
    lance(p);
    const t = p.skateur.tricks;
    t.suivante = { grab: false, cap: 'haut' };
    attend(p, 0.4);
    const id = p.duo!.derniere!.id;
    tape(p, 'saut');
    tape(p, 'trick');
    attend(p, 0.24);
    const e = t.combo.elements.at(-1)!;
    expect(p.duo!.figure!.def.id).toBe(id);
    expect(e.nom).toMatch(/ X |^TWIN /);
    expect(e.poids).toBeGreaterThanOrEqual(2);
  });

  it('un grab les accroche l’un à l’autre : une figure à deux corps, tenue avec le bouton', () => {
    const p = enDuo();
    lance(p, -700);
    tape(p, 'saut');
    p.skateur.tricks.suivante = { grab: true, cap: 'arriere' };
    attend(p, 0.3, { ...entreeVide(), trick: { tenu: true, appui: false, relache: false } });
    expect(noms(p).at(-1)).toBe(p.duo!.tandem!.def.nom);
    expect(p.duo!.figure).toBeNull();
    attend(p, 0.6);
    expect(p.duo!.tandem).toBeNull();
  });

  it('les figures à deux corps sortent toutes avant de revenir', () => {
    const sac: string[] = [];
    let dernier: string | null = null;
    const vues = TANDEMS.map(() => (dernier = tireTandem(sac, dernier, Math.random).id));
    expect(new Set(vues).size).toBe(TANDEMS.length);
  });

  it('sans figure avant le relais, ils font la même : TWIN', () => {
    const p = enDuo();
    lance(p);
    tape(p, 'saut');
    p.skateur.tricks.suivante = { grab: false, cap: 'arriere' };
    attend(p, 0.3);
    expect(noms(p).at(-1)).toMatch(/^TWIN /);
  });

  it('demandé pendant un flip, le relais attend la fin du flip, et la figure tapée est pour l’autre', () => {
    const p = enDuo();
    lance(p, -700);
    tape(p, 'trick');
    expect(p.skateur.tricks.figure).not.toBeNull();
    tape(p, 'saut');
    expect(p.duo!.numero).toBe(0);
    tape(p, 'trick');
    attend(p, 0.6);
    expect(p.duo!.numero).toBe(1);
    expect(noms(p)).toHaveLength(3);
    expect(noms(p)[1]).toBe(p.duo!.dernierMove!.nom);
    expect(noms(p)[0]).toBe(FLIPS.neutre.nom);
    expect(noms(p)[2]).toContain('KICKFLIP');
  });

  it('une longue figure ne retient pas le relais', () => {
    const p = enDuo();
    lance(p, -700);
    tape(p, 'trick');
    attend(p, 0.4);
    tape(p, 'trick');
    expect(p.skateur.tricks.figure!.def.etapes!.length).toBeGreaterThan(1);
    tape(p, 'saut');
    attend(p, 0.35);
    expect(p.duo!.numero).toBe(1);
  });

  it('le relais se demande pendant la montée, pas en redescendant ; au sommet, une petite marge', () => {
    const p = enDuo();
    const essaie = (vy: number) => (lance(p, vy), relaisPossible(p));
    expect([-500, -20, 60].map(essaie)).toEqual([true, true, true]);
    expect([100, 300].map(essaie)).toEqual([false, false]);
    tape(p, 'saut');
    expect(p.duo!.numero).toBe(0);
  });

  it.each([0.05, 0.25, 0.45])(
    'un ollie simple suffit : relais après %s s, puis une figure à deux',
    (delai) => {
      const p = enDuo();
      attend(p, 1);
      tape(p, 'saut');
      expect(p.skateur.corps.sol).toBeNull();
      attend(p, delai);
      tape(p, 'saut');
      expect(p.duo!.numero).toBe(1);
      p.skateur.tricks.suivante = { grab: true, cap: 'neutre' };
      attend(p, 0.3);
      expect(p.duo!.tandem).not.toBeNull();
      let vol = 0;
      while (!p.skateur.corps.sol && vol < 3) {
        majPartie(p, entreeVide(), DT);
        vol += DT;
      }
      expect(vol).toBeGreaterThan(0.35);
      expect(p.skateur.chute).toBeLessThanOrEqual(0);
    },
  );

  it('un seul relais par saut, jamais au sol ni au ras du sol', () => {
    const p = enDuo();
    attend(p, 0.5);
    expect(relaisPossible(p)).toBe(false);
    lance(p);
    tape(p, 'saut');
    tape(p, 'saut');
    expect(p.duo!.numero).toBe(1);
    // un même saut, rejoué jusqu'à un dixième de seconde avant la réception
    const vol = enDuo();
    lance(vol);
    let duree = 0;
    while (!vol.skateur.corps.sol) {
      majPartie(vol, entreeVide(), DT);
      duree += DT;
    }
    const q = enDuo();
    lance(q);
    attend(q, duree - 0.1);
    expect(q.skateur.corps.sol).toBeNull();
    tape(q, 'saut');
    expect(q.duo!.numero).toBe(0);
  });

  it('le rebond laisse le temps d’un flip, sans s’envoler', () => {
    const p = enDuo();
    lance(p, 0);
    const y = p.skateur.corps.y;
    let haut = y;
    tape(p, 'saut');
    for (let t = 0; t < 0.5; t += DT) {
      majPartie(p, entreeVide(), DT);
      haut = Math.min(haut, p.skateur.corps.y);
    }
    expect(p.skateur.corps.sol).toBeNull();
    expect(y - haut).toBeGreaterThan(35);
    expect(y - haut).toBeLessThan(60);
  });

  it('une chute casse le combo, ils se séparent', () => {
    const p = enDuo();
    lance(p);
    tape(p, 'saut');
    attend(p, 0.1);
    for (let t = 0; t < 3 && p.skateur.chute <= 0; t += DT)
      majPartie(p, { ...entreeVide(), trick: { tenu: true, appui: t === 0, relache: false } }, DT);
    expect(p.skateur.chute).toBeGreaterThan(0);
    expect(p.duo!.ensemble).toBe(false);
    expect(noms(p)).toEqual([]);
  });

  it('Marseille se finit en passant le relais à chaque saut, l’autre toujours là', () => {
    const p = enDuo();
    const s = creeSuiveur(p.skateur, p.terrain, false, () => 0.3);
    s.duo = true;
    const ecarts: number[] = [];
    let i = 0;
    for (; i < 240 / DT && p.arrivee === null; i++) {
      const c = p.skateur.corps;
      const e = { ...entreeVide(), dirX: 1 as const };
      const phase = i % 200;
      if (c.sol && phase < 50) e.saut = { tenu: true, appui: phase === 0, relache: false };
      if (c.sol && phase === 50) e.saut = { tenu: false, appui: false, relache: true };
      if (!c.sol && relaisPossible(p) && p.skateur.depuisDecollage > 0.2)
        e.saut = { tenu: true, appui: true, relache: false };
      majPartie(p, e, DT);
      majSuiveur(s, p.skateur, p.terrain, DT);
      ecarts.push(Math.hypot(c.x - s.x, c.y - s.y));
    }
    expect(p.arrivee).not.toBeNull();
    expect(p.duo!.numero).toBeGreaterThan(20);
    ecarts.sort((a, b) => a - b);
    expect(ecarts[ecarts.length >> 1]).toBeLessThan(130);
  });
});

describe('le viseur du replay', () => {
  it('dit qui filme, et les deux noms quand ils sont dans le plan', () => {
    const i = { perso: 'mat', anim: 'p8_sk_roule' } as ImageRalenti;
    const riders = [MAT, MAR1] as const;
    expect(signature(i, riders)).toBe(`FILMÉ PAR ${MAR1.nom}`);
    expect(signature({ ...i, perso: 'mar-1' }, riders)).toBe(`FILMÉ PAR ${MAT.nom}`);
    const deux = `${MAT.nom} + ${MAR1.nom}`;
    expect(signature({ ...i, ami: i }, riders)).toBe(deux);
    expect(signature({ ...i, anim: TANDEMS[0]!.anim }, riders)).toBe(deux);
  });
});

describe('sans duo', () => {
  it('Saut en l’air ne change rien', () => {
    const p = creePartie(NIVEAUX[1]!());
    expect(relaisPossible(p)).toBe(false);
  });

  it('les deux riders roulent ensemble dans tous les niveaux, sauf au contest', () => {
    const niveaux = NIVEAUX.map((n) => n());
    expect(niveaux.filter((n) => !duoPossible(n)).map((n) => n.contest !== undefined)).toEqual([true]);
  });

  it.each(NIVEAUX.map((n) => [n().nom, n] as const).filter(([, n]) => duoPossible(n())))(
    '%s : on y passe le relais et on y fait des figures à deux',
    (_, cree) => {
      const p = creePartie(cree());
      p.duo = creeDuo(MAT, MAR1);
      let graine = 7;
      const tire = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
      p.skateur.tricks.hasard.tire = tire;
      let tandems = 0;
      let auSol = 0;
      let avant: unknown = null;
      for (let i = 0; i < 90 / DT && p.arrivee === null; i++) {
        const e = { ...entreeVide(), dirX: 1 as const };
        const k = i % 150;
        if (!p.duo.ensemble && !p.skateur.corps.sol && k % 40 === 0)
          e.saut = { tenu: true, appui: true, relache: false };
        else if (p.skateur.corps.sol && k > 100)
          e.saut = { tenu: k < 149, appui: k === 101, relache: k === 149 };
        if (p.duo.ensemble && tire() < 0.1) p.skateur.tricks.suivante = { grab: true, cap: 'neutre' };
        majPartie(p, e, DT);
        if (p.duo.tandem && p.duo.tandem !== avant) tandems++;
        avant = p.duo.tandem;
        // retombés (ou repartis de la balise) : l'autre reprend sa place dès l'image suivante
        auSol = p.skateur.corps.sol ? auSol + 1 : 0;
        if (auSol > 1) expect(p.duo.ensemble).toBe(false);
        expect(Number.isFinite(p.skateur.corps.x + p.skateur.corps.y)).toBe(true);
      }
      expect(p.duo.numero).toBeGreaterThan(3);
      expect(tandems).toBeGreaterThan(1);
    },
  );
});
