/* Départ de chaque niveau : on part du haut d'un deck, comme dans un vrai skatepark. Le deck est fermé à
   gauche par un mur où l'on monte et retombe (jamais de vide derrière le départ), et l'on plonge dans le
   niveau par une descente reliée au début du sol. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { aSonMur, facadeDeMur } from './murs';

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
/** bloc plein derrière le mur : la caméra en montre un bout, jamais le vide */
const BLOC = 400;
/** le public regarde le départ depuis le deck */
const PUBLIC = { debut: 120, fin: 480 };

/** Le sol part-il à plat de nulle part (ni mur, ni tracé qui y mène) ? */
function partDeNullePart(sol: Trace): boolean {
  const [a, b] = sol.points;
  if (!a || !b || sol.ferme) return false;
  const plat = Math.abs(Math.atan2(b.y - a.y, b.x - a.x)) < PLAT;
  return plat && !sol.liens.some((l) => l.s === 0 && l.sens === -1);
}

/** Ajoute le deck de départ devant `sol` s'il le faut ; rend le tracé et l'abscisse du départ. Dans un lieu
    illustré, le public regarde depuis le deck et le mur du lieu habille le bloc. */
export function deckDeDepart(
  k: Constructeur,
  sol: Trace,
  illustre: boolean,
): { trace: number; s: number } | undefined {
  if (!partDeNullePart(sol)) return undefined;
  const p = sol.points[0]!;
  const haut = p.y - HAUTEUR_DECK;
  const x0 = p.x - DESCENTE - LONGUEUR_DECK - RAYON_MUR;
  const t = new Tortue(x0, haut - HAUTEUR_MUR, 90).droit(HAUTEUR_MUR - RAYON_MUR).courbeVers(RAYON_MUR, 0);
  t.droit(LONGUEUR_DECK).rejoint(p.x, p.y, RAYON_DESCENTE);
  const deck = k.ajoute(t, 'sol');
  deck.ferme = true;
  deck.mur = true;
  k.relie(deck, sol);
  // le haut du mur, plein jusqu'en bas : hors d'atteinte (le mur ne fait jamais sortir par le haut)
  const bloc = k.ajoute(new Tortue(x0 - BLOC, haut - HAUTEUR_MUR).droit(BLOC), 'sol');
  const s = k.sA(deck, x0 + RAYON_MUR + DEPART_SUR_DECK);
  if (!illustre) return { trace: deck.id, s };
  if (aSonMur(k)) {
    // le mur illustré du lieu (port, ville) habille le bloc, de son dessus jusque sous le sol
    facadeDeMur(k, x0 - BLOC, haut - HAUTEUR_MUR, BLOC, p.y + HAUTEUR_DECK);
    k.illustres.push(bloc.id);
  }
  k.public(deck, x0 + PUBLIC.debut, x0 + PUBLIC.fin);
  return { trace: deck.id, s };
}

/** Le départ du niveau : du haut du deck s'il en faut un, sinon en `departS` sur le premier tracé. */
export function departDu(
  k: Constructeur,
  infos: { depart: Trace; deck?: boolean; departS?: number; lieu?: string },
  departS: number,
): { trace: number; s: number } {
  const deck = infos.deck === true && deckDeDepart(k, infos.depart, infos.lieu !== undefined);
  return deck || { trace: infos.depart.id, s: infos.departS ?? departS };
}
