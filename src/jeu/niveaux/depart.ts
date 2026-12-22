/* Départ de chaque niveau : on part du haut d'un deck, comme dans un vrai skatepark. Le deck est fermé à
   gauche par un mur où l'on monte et retombe (jamais de vide derrière le départ), et l'on plonge dans le
   niveau par une descente reliée au début du sol. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';

/** hauteur du deck au-dessus du sol du départ */
const HAUTEUR_DECK = 150;
/** mur qui ferme le deck à gauche, au-dessus de lui */
const HAUTEUR_MUR = 220;
const RAYON_MUR = 60;
const LONGUEUR_DECK = 520;
/** descente du deck vers le sol : largeur et arrondis */
const DESCENTE = 300;
const RAYON_DESCENTE = 110;
/** on se pose sur le deck à cette distance du pied du mur (place pour l'intro à pied) */
const DEPART_SUR_DECK = 200;
const PLAT = 0.05;

/** Le sol part-il à plat de nulle part (ni mur, ni tracé qui y mène) ? */
function partDeNullePart(sol: Trace): boolean {
  const [a, b] = sol.points;
  if (!a || !b || sol.ferme) return false;
  const plat = Math.abs(Math.atan2(b.y - a.y, b.x - a.x)) < PLAT;
  return plat && !sol.liens.some((l) => l.s === 0 && l.sens === -1);
}

/** Ajoute le deck de départ devant `sol` s'il le faut ; rend le tracé et l'abscisse du départ. */
export function deckDeDepart(k: Constructeur, sol: Trace): { trace: number; s: number } | undefined {
  if (!partDeNullePart(sol)) return undefined;
  const p = sol.points[0]!;
  const haut = p.y - HAUTEUR_DECK;
  const x0 = p.x - DESCENTE - LONGUEUR_DECK - RAYON_MUR;
  const t = new Tortue(x0, haut - HAUTEUR_MUR, 90).droit(HAUTEUR_MUR - RAYON_MUR).courbeVers(RAYON_MUR, 0);
  t.droit(LONGUEUR_DECK).rejoint(p.x, p.y, RAYON_DESCENTE);
  const deck = k.ajoute(t, 'sol');
  deck.ferme = true;
  k.relie(deck, sol);
  const s = k.sA(deck, x0 + RAYON_MUR + DEPART_SUR_DECK);
  return { trace: deck.id, s };
}
