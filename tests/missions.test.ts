import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { FICHES } from '../src/jeu/missions/fiches';
import { POINTS_CACHES, TOTAL_MISSIONS, missionsDe, paliersDuRang } from '../src/jeu/missions/liste';
import { type Objet, creeSuivi } from '../src/jeu/missions/suivi';
import { type Acquis, acquisVide } from '../src/jeu/missions/types';
import { NIVEAUX } from '../src/jeu/niveaux';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';
import { POINTS_A_REMPLIR, STATS_DEPART, STAT_MAX, placeStats, talentsDe } from '../src/jeu/progression';
import {
  chargeSauvegarde,
  noteMissions,
  noteResultat,
  articlesDe,
  debloqueTout,
  progressionDe,
  reinitialise,
} from '../src/ui/sauvegarde';
import { surSaPlanche } from '../src/jeu/boutique';
import { MAT, PERSOS } from '../src/jeu/persos';
import { niveauAJouer } from '../src/jeu/suite';
import { GRABS } from '../src/jeu/tricks/catalogue';

const DT = 1 / 120;

function partie(numero: number, acquis: Acquis = acquisVide()): Partie {
  const n = NIVEAUX[numero - 1]!();
  const p = creePartie(n);
  p.missions = creeSuivi(n, acquis);
  return p;
}

/** Lancé sur la piste qui passe sous l'objet, on saute à `avance` de lui après avoir chargé : le ramasse-t-on ? */
function attrape(numero: number, o: Objet, vitesse: number, avance: number, charge: number): boolean {
  const p = partie(numero);
  const but = p.missions!.objets.find((q) => q.genre === o.genre && q.numero === o.numero)!;
  const dessous = p.niveau.traces
    .filter((t) => t.genre !== 'rail' && t.genre !== 'voute')
    .flatMap((t) => {
      const i = t.points.findIndex((q, j) => j > 0 && t.points[j - 1]!.x <= o.x && q.x >= o.x);
      return i > 0 && t.points[i]!.y > o.y ? [{ t, y: t.points[i]!.y, s: t.cumul[i]! }] : [];
    })
    .sort((a, b) => a.y - b.y)[0];
  if (!dessous) return false;
  const c = p.skateur.corps;
  c.sol = { trace: dessous.t.id, s: Math.max(30, dessous.s - 700), vitesse };
  let avant = false;
  for (let t = 0; t < 3.5 && !but.pris; t += DT) {
    const reste = o.x - c.x;
    const tenu = avance > 0 && c.sol !== null && reste > avance && reste < avance + charge;
    const saut = { tenu, appui: tenu && !avant, relache: !tenu && avant };
    // en bas, joystick vers le bas : on ne prend pas les montées
    const dirY = dessous.t.genre === 'sol' ? 1 : 0;
    majPartie(p, { ...entreeVide(), dirX: 1, dirY, saut }, DT);
    avant = tenu;
  }
  return but.pris;
}

const ESSAIS = [450, 650, 850].flatMap((v) =>
  [0, 80, 160, 240, 320, 420, 520].flatMap((a) => [120, 330].map((c) => [v, a, c] as const)),
);

describe('missions : les objets à trouver', () => {
  NIVEAUX.forEach((creer, i) => {
    const n = creer();
    if (n.chrono !== undefined) return;
    it(`${n.nom} : chaque lettre, planche et point de stats se ramasse depuis la piste du dessous`, () => {
      const manques = partie(i + 1).missions!.objets.filter((o) => {
        const surSkyLine = n.traces.some(
          (t) => t.genre === 'voute' && t.points.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < 40),
        );
        return !surSkyLine && !ESSAIS.some((e) => attrape(i + 1, o, ...e));
      });
      expect(manques.map((o) => `${o.genre} ${o.numero} en x = ${o.x}`)).toEqual([]);
    });
  });

  /** Joueur au hasard (graine fixe) des arènes : il pousse dans son sens, charge ses sauts, fait demi-tour. */
  function auHasard(numero: number, graine: number): string[] {
    let g = graine;
    const r = () => (g = (g * 16807) % 2147483647) / 2147483647;
    const p = partie(numero);
    let saut = 0;
    let avant = false;
    while (p.arrivee === null) {
      const c = p.skateur.corps;
      if (saut <= 0 && c.sol && r() < 0.02) saut = 0.1 + r() * 0.5;
      const tenu = saut > 0;
      const e: EntreeJeu = {
        ...entreeVide(),
        dirX: r() < 0.004 ? (-c.sens as 1 | -1) : c.sens,
        dirY: c.sol && Math.sin(c.angle) * c.sens > 0.3 ? 1 : 0,
        saut: { tenu, appui: tenu && !avant, relache: !tenu && avant },
      };
      avant = tenu;
      saut -= DT;
      majPartie(p, e, DT);
    }
    return p.missions!.objets.filter((o) => o.pris).map((o) => `${o.genre} ${o.numero}`);
  }

  it.each([2, 8])('niveau %i (arène) : tout se ramasse', (numero) => {
    const pris = new Set<string>();
    const tous = partie(numero).missions!.objets.map((o) => `${o.genre} ${o.numero}`);
    for (let graine = 1; graine <= 40 && pris.size < tous.length; graine++)
      for (const o of auHasard(numero, graine * 7919)) pris.add(o);
    expect(tous.filter((o) => !pris.has(o))).toEqual([]);
  });

  it('ce qui est déjà trouvé ne revient pas', () => {
    const { objets } = partie(1, { missions: ['lettres', 'planche'], stats: [0, 2] }).missions!;
    expect(objets.map((o) => `${o.genre} ${o.numero}`)).toEqual(['stat 1']);
  });
});

describe('missions : réussir', () => {
  it('chaque niveau a sa fiche, avec un vrai grab et un passage qui existe', () => {
    for (const creer of NIVEAUX) {
      const n = creer();
      const f = FICHES[n.nom]!;
      expect(f, n.nom).toBeDefined();
      expect(Object.values(GRABS).map((g) => g.id)).toContain(f.grab.id);
      const passages = [
        ...n.gaps.map((g) => g.nom),
        ...n.traces.flatMap((t) => (t.figure ? [t.figure.nom] : [])),
        'WALL RIDE',
        'HANDPLANT',
      ];
      expect(passages, n.nom).toContain(f.passage.nom);
      expect(missionsDe(n).some((m) => m.id === 'chrono')).toBe(n.chrono === undefined);
    }
  });

  it('les cinq lettres dans la même partie réussissent la mission, une seule fois', () => {
    const p = partie(1);
    const s = p.missions!;
    for (const o of s.objets.filter((q) => q.genre === 'lettre')) {
      const c = p.skateur.corps;
      o.x = c.x;
      o.y = c.y - 24;
      expect(s.nouvelles).toEqual([]);
      majPartie(p, entreeVide(), DT);
    }
    expect(s.nouvelles).toEqual(['lettres']);
    expect(s.aEnregistrer).toBe(true);
    majPartie(p, entreeVide(), DT);
    expect(s.nouvelles).toEqual(['lettres']);
  });

  it('paliers pendant la partie, chrono et total à l’arrivée', () => {
    const p = partie(1);
    p.score = p.niveau.paliers[0];
    majPartie(p, entreeVide(), DT);
    expect(p.missions!.nouvelles).toEqual(['score1']);
    p.temps = 90;
    p.arrivee = 0;
    majPartie(p, entreeVide(), DT);
    expect(p.missions!.nouvelles).toContain('chrono');
  });

  it('le grab demandé doit être posé sans tomber', () => {
    for (const chute of [true, false]) {
      const p = partie(1);
      const s = p.missions!;
      s.grabTenu = true;
      if (chute) p.skateur.chute = 1;
      majPartie(p, entreeVide(), DT);
      expect(s.nouvelles).toEqual(chute ? [] : ['grab']);
    }
  });
});

describe('missions : progression', () => {
  it('les points de stats des niveaux suffisent pile à tout remplir', () => {
    const joues = NIVEAUX.map((creer) => FICHES[creer().nom]!.stats.length);
    expect(Math.min(...joues), 'chaque niveau cache au moins un point').toBeGreaterThan(0);
    expect(joues.reduce((a, b) => a + b)).toBe(POINTS_CACHES);
    expect(POINTS_CACHES, 'ajuster STAT_MAX ou les points des fiches').toBe(POINTS_A_REMPLIR);
    expect(placeStats(STATS_DEPART, POINTS_CACHES)).toBe(0);
    // des stats pleines restent jouables, même si STAT_MAX augmente
    const plein = talentsDe({ vitesse: STAT_MAX, pop: STAT_MAX, equilibre: STAT_MAX, style: STAT_MAX });
    expect(plein.derive).toBeGreaterThan(0.2);
    expect(plein.dureeFlip).toBeGreaterThan(0.5);
  });

  it('réinitialiser efface l’histoire et l’arcade de tous, et garde les records', () => {
    const s = chargeSauvegarde();
    Object.assign(s.histoire, { records: { 1: 70000 }, rangs: { 1: 'A' } });
    Object.assign(progressionDe(s, 'mat'), {
      records: { 1: 60000 },
      rangs: { 1: 'A' },
      stats: { vitesse: 6, pop: 6, equilibre: 6, style: 6 },
      libres: 2,
      acquis: { 1: { missions: ['score1', 'planche'], stats: [0, 2] } },
      planche: 'ancre',
    });
    reinitialise(s);
    expect(s.histoire).toEqual({ records: { 1: 70000 }, rangs: {} });
    const vide = { rangs: {}, stats: STATS_DEPART, libres: 0, acquis: {}, planche: '' };
    expect(progressionDe(s, 'mat')).toEqual({ ...vide, records: { 1: 60000 } });
    expect(progressionDe(s, 'mar-1')).toEqual({ ...vide, records: {} });
    expect(niveauAJouer(s.histoire.rangs, NIVEAUX.length)).toBe(1);
  });

  it('chaque personnage a ses missions et ses planches', () => {
    const s = chargeSauvegarde();
    const suivi = partie(3).missions!;
    suivi.faites.add('planche');
    noteMissions(progressionDe(s, 'mar-1'), 3, suivi);
    debloqueTout(s);
    for (const perso of PERSOS) {
      const mur = articlesDe(s, perso.id);
      expect(mur[0]).toMatchObject({ planche: perso.planche, aToi: true, lieu: null });
      expect(new Set(mur.map((a) => a.planche.id)).size).toBe(mur.length);
      const metro = FICHES.BARCELONE!.planche.modele;
      expect(mur.find((a) => a.planche.id === metro.id)).toMatchObject({ aToi: true, nouvelle: true });
      expect(surSaPlanche(perso, metro.id, mur).planche).toBe(metro);
      expect(surSaPlanche(perso, 'neon', mur).planche).toBe(perso.planche);
      expect(mur.find((a) => a.planche.id === 'neon')).toMatchObject({ aToi: false, lieu: 'HANGAR 13' });
    }
  });

  it('le total des missions est celui des listes', () => {
    expect(NIVEAUX.reduce((n, creer) => n + missionsDe(creer()).length, 0)).toBe(TOTAL_MISSIONS);
  });

  it('arènes : pas de panneau dans le décor, le grab est annoncé au départ', () => {
    NIVEAUX.forEach((creer, i) => {
      const s = partie(i + 1).missions!;
      const arene = creer().chrono !== undefined;
      expect(s.panneau === null, s.fiche.grab.lieu).toBe(arene);
      expect(s.annonces.map((a) => a.titre)).toEqual(arene ? ['GRAB À PLACER'] : []);
    });
    expect(partie(8, { missions: ['grab'], stats: [] }).missions!.annonces).toEqual([]);
  });

  it('un point trouvé compte une fois ; le rang n’en donne pas, et ne redescend jamais', () => {
    const p = progressionDe(chargeSauvegarde(), MAT.id);
    noteResultat(p, 1, 60000, 'A');
    expect(noteResultat(p, 1, 30000, 'B')).toBe(false);
    expect(p.rangs[1]).toBe('A');
    expect(p.libres).toBe(0);
    const s = partie(1).missions!;
    s.statsTrouvees = [1];
    noteMissions(p, 1, s);
    noteMissions(p, 1, s);
    expect(p.libres).toBe(1);
    expect(p.acquis[1]!.stats).toEqual([1]);
  });

  it('un ressort monte jusqu’au mur du dessus, même avec des barres au pied (criée du port, ville)', () => {
    for (const [numero, x, y] of [
      [1, 45700, -300],
      [3, 15700, -440],
    ] as const) {
      const p = partie(numero);
      const t = p.niveau.traces[0]!;
      const i = t.points.findIndex((q) => q.x >= x);
      p.skateur.corps.sol = { trace: 0, s: t.cumul[i]!, vitesse: 500 };
      let haut = 0;
      for (let k = 0; k < 10; k += DT) {
        majPartie(p, { ...entreeVide(), dirX: 1 }, DT);
        const c = p.skateur.corps;
        if (c.sol && c.x < x + 3000) haut = Math.min(haut, c.y);
      }
      expect(haut).toBeLessThanOrEqual(y + 1);
    }
  });

  it('un rang obtenu avant les missions donne ses paliers', () => {
    expect(paliersDuRang(undefined)).toEqual([]);
    expect(paliersDuRang('C')).toEqual([]);
    expect(paliersDuRang('A')).toEqual(['score1', 'score2']);
  });
});
