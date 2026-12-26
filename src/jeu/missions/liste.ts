/* La liste des missions d'un niveau, telle que les écrans l'affichent. */
import { type Niveau } from '../niveaux/types';
import { type Rang } from '../sequences';
import { FICHES } from './fiches';
import { type FicheMissions, type IdMission, type Mission } from './types';

export const ficheDe = (n: Pick<Niveau, 'nom'>): FicheMissions | null => FICHES[n.nom] ?? null;

export const minutes = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export const milliers = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');

export function missionsDe(
  n: Pick<Niveau, 'nom' | 'paliers' | 'contest'>,
  faites: ReadonlySet<IdMission> = new Set(),
): Mission[] {
  const f = ficheDe(n);
  if (!f) return [];
  const score = (i: 0 | 1 | 2) =>
    n.contest ? `Note du jury : ${n.paliers[i]}` : `Score : ${milliers(n.paliers[i])}`;
  return [
    { id: 'score1', texte: score(0) },
    { id: 'score2', texte: score(1) },
    { id: 'score3', texte: score(2) },
    { id: 'combo', texte: `Combo : ${milliers(f.combo)}` },
    ...(f.chrono === undefined ? [] : [{ id: 'chrono' as const, texte: `Moins de ${minutes(f.chrono)}` }]),
    { id: 'lettres', texte: 'Lettres SKATE' },
    { id: 'planche', texte: faites.has('planche') ? `Planche ${f.planche.modele.nom}` : 'Planche cachée' },
    { id: 'grab', texte: `${f.grab.nom} ${f.grab.direction} : ${f.grab.lieu}` },
    { id: 'passage', texte: f.passage.nom },
  ];
}

/** Points de stats cachés dans tous les niveaux : exactement `POINTS_A_REMPLIR` (vérifié par un test). */
export const POINTS_CACHES = Object.values(FICHES).reduce((n, f) => n + f.stats.length, 0);

/** Missions de tous les niveaux (un niveau sans arrivée n'a pas de chrono). */
export const TOTAL_MISSIONS = Object.values(FICHES).reduce((n, f) => n + (f.chrono === undefined ? 8 : 9), 0);

/** Paliers de score déjà atteints d'après le meilleur rang (parties d'avant les missions). */
export const paliersDuRang = (rang: Rang | undefined): IdMission[] =>
  (['score1', 'score2', 'score3'] as const).slice(0, rang ? { C: 0, B: 1, A: 2, S: 3 }[rang] : 0);
