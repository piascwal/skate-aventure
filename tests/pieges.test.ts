import { describe, expect, it } from 'vitest';
import { entreeVide } from '../src/jeu/entree';
import { NIVEAUX } from '../src/jeu/niveaux';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';

const DT = 1 / 120;
/** on ne regarde que les lanceurs à cette distance d'un choix, avec ces vitesses (et un saut au bord ou non) */
const PORTEE = 1600;
const ESSAIS = [
  [600, false],
  [900, false],
  [1100, false],
  [1000, true],
] as const;
/** il faut encore rouler au moins cela avant l'embranchement, pour avoir le temps de choisir */
const POUR_CHOISIR = 25;

/** Lance le skateur du bout du tracé et renvoie où il se repose (null s'il tombe sur autre chose). */
function retombe(p: Partie, trace: number, vitesse: number, saute: boolean) {
  const t = p.niveau.traces[trace]!;
  const c = p.skateur.corps;
  c.sol = { trace, s: Math.max(1, t.longueur - (saute ? 150 : 40)), vitesse };
  let parti = false;
  for (let i = 0; i < 480; i++) {
    const tenu = saute && i < 14;
    const saut = { tenu, appui: tenu && i === 0, relache: saute && i === 14 };
    majPartie(p, { ...entreeVide(), dirX: 1, saut }, DT);
    if (!c.sol) parti = true;
    else if (parti && c.sol.trace !== trace) return { x: c.x, trace: c.sol.trace };
  }
  return null;
}

describe('Sky Lines et lignes hautes : on a toujours le choix', () => {
  it.each(NIVEAUX.map((creer) => ({ creer, nom: creer().nom })))(
    '$nom : aucun tremplin ni aucune barre ne fait passer par-dessus un embranchement',
    ({ creer }) => {
      const { traces } = creer();
      const choix = traces.flatMap((t) =>
        t.liens
          .filter((l) => l.sens === 1 && (l.choix || (l.aiguillage && traces[l.vers]!.envol)))
          .map((l) => ({ de: t.id, vers: l.vers, x: t.points[t.cumul.findIndex((s) => s >= l.s)]!.x })),
      );
      const pieges: string[] = [];
      for (const t of traces) {
        const fin = t.points[t.points.length - 1]!.x;
        const mene = t.liens.some((l) => l.sens === 1 && l.s >= t.longueur - 1);
        // qui quitte une ligne haute a déjà eu son choix
        if (!['module', 'rail'].includes(t.genre) || t.envol || mene) continue;
        const proches = choix.filter((e) => e.x > fin && e.x < fin + PORTEE);
        if (!proches.length) continue;
        for (const [vitesse, saute] of ESSAIS) {
          // sauter au bout d'une barre, c'est le joueur qui l'a voulu
          if (saute && t.genre === 'rail') continue;
          const r = retombe(creePartie(creer()), t.id, vitesse, saute);
          for (const e of proches)
            if (r && r.trace === e.de && r.x > e.x - POUR_CHOISIR)
              pieges.push(
                `${t.genre} ${t.id} (x ${Math.round(fin)}) par-dessus ${e.vers} (x ${Math.round(e.x)})`,
              );
        }
      }
      expect(pieges).toEqual([]);
    },
    30000,
  );
});
