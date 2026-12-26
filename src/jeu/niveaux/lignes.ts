/* Les lignes : des chemins en hauteur, roulables d'un bout à l'autre, reliés entre eux et au sol. Sur une même
   carte, on peut rester en bas, passer en haut, monter peu à peu ou redescendre : chacun trace sa ligne.
   - `ligne` écrit une piste en hauteur, morceau par morceau (plats, barres, bosses, pentes, trous) ;
   - `monte` : une rampe qui part d'une piste et rejoint une piste plus haute (prise toute seule, sauf joystick
     vers le bas) ;
   - `descend` : une rampe qui plonge vers une piste plus basse (prise seulement joystick vers le bas) ;
   - la voltige (voltige.ts) lance aussi d'une ligne à l'autre.
   Un trou se franchit avec de l'élan ou un saut ; le rater n'arrête rien, on continue sur la ligne du dessous. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Acces, type Constructeur } from './constructeur';
import { type Piste, boucleVolante, tremplinDeVol, voute } from './voltige';

/** Un morceau de ligne. `trou` : largeur du vide, la suite étant `chute` plus bas (positif = plus bas). */
export type Morceau =
  | { plat: number }
  | { barre: number }
  | { bosse: number; haut: number }
  | { pente: number; chute: number }
  | { trou: number; chute: number; nom?: string }
  | { boost: true };

/** plat laissé de chaque côté d'une barre : le temps de sauter dessus et de se remettre */
const ELAN_BARRE = 220;
const SORTIE_BARRE = 160;
const HAUTEUR_BARRE = 46;
const RAYON = 130;
const POINTS_TROU = 500;

/** Pose les barres, boosters et skate coins d'une piste une fois tracée. */
type Garniture = (t: Trace) => void;

function barre(k: Constructeur, t: Tortue, longueur: number): void {
  const { x, y } = t.droit(ELAN_BARRE).position;
  if (k.lieu === 'plage') k.gardeCorps(x, y, longueur);
  else k.rail(x, y - HAUTEUR_BARRE, longueur);
  k.jetonsLigne(x + 20, y - HAUTEUR_BARRE - 44, Math.floor(longueur / 44), 44);
  t.droit(longueur + SORTIE_BARRE);
}

/** Ajoute un morceau roulable à la piste en cours. */
function trace(k: Constructeur, t: Tortue, m: Exclude<Morceau, { trou: number }>, apres: Garniture[]): void {
  const { x, y } = t.position;
  if ('plat' in m) t.droit(m.plat);
  else if ('barre' in m) barre(k, t, m.barre);
  else if ('bosse' in m) t.bosse(m.bosse, m.haut);
  else if ('pente' in m) {
    t.rejoint(x + m.pente, y + m.chute, RAYON);
    apres.push((piste) => k.jetonsSol(piste, x + 40, 5, (m.pente - 80) / 5));
  } else {
    t.droit(40);
    apres.push((piste) => k.boost(piste, x + 20));
  }
}

/** Une ligne en hauteur depuis (x, y) ; renvoie ses pistes dans l'ordre (une par tronçon entre deux trous). */
export function ligne(k: Constructeur, x: number, y: number, morceaux: readonly Morceau[]): Trace[] {
  const pistes: Trace[] = [];
  let t = new Tortue(x, y);
  let apres: Garniture[] = [];
  let trou: { x: number; nom: string } | null = null;
  const finit = () => {
    const piste = k.ajoute(t, 'plateforme');
    piste.haute = true;
    for (const f of apres) f(piste);
    if (trou)
      k.gaps.push({ nom: trou.nom, x0: trou.x, x1: piste.points[0]!.x, vers: piste.id, points: POINTS_TROU });
    pistes.push(piste);
  };
  for (const m of morceaux) {
    if (!('trou' in m)) {
      trace(k, t, m, apres);
      continue;
    }
    finit();
    const p = t.position;
    k.jetonsArc(p.x - 10, p.y - 30, 5, m.trou + 40, 60);
    trou = { x: p.x, nom: m.nom ?? 'LE TROU' };
    t = new Tortue(p.x + m.trou, p.y + m.chute);
    apres = [];
  }
  finit();
  return pistes;
}

/** La piste de la ligne qui passe en x. */
export function pisteEnX(pistes: readonly Trace[], x: number): Trace {
  const p = pistes.find((t) => t.points[0]!.x <= x && t.points[t.points.length - 1]!.x >= x);
  if (!p) throw new Error(`aucune piste en x = ${x}`);
  return p;
}

/** Rampe de la piste `de` en x jusqu'à la piste `vers` en xVers, avec ses skate coins. */
function rampe(k: Constructeur, de: Trace, x: number, vers: Trace, xVers: number): Trace {
  const t = new Tortue(x, k.yA(de, x)).rejoint(xVers, k.yA(vers, xVers), Math.min(RAYON, (xVers - x) / 5));
  const r = k.ajoute(t, 'plateforme');
  r.haute = true;
  k.relie(r, vers, r.longueur, k.sA(vers, xVers));
  k.jetonsSur(r, r.longueur * 0.2, r.longueur * 0.85, 7);
  return r;
}

/** Montée : prise seulement joystick vers le haut (sinon, on reste sur la ligne basse). */
export function monte(k: Constructeur, de: Trace, x: number, vers: Trace, xVers: number): Trace {
  const r = rampe(k, de, x, vers, xVers);
  k.embranche(de, r, x, 'haut');
  return r;
}

/** Descente : prise seulement joystick vers le bas (sinon, on reste sur la ligne haute). */
export function descend(k: Constructeur, de: Trace, x: number, vers: Trace, xVers: number): Trace {
  const r = rampe(k, de, x, vers, xVers);
  k.embranche(de, r, x, 'bas');
  return r;
}

/** Bout de la ligne raccordé à une autre piste : on y arrive sans rien faire. */
export function finitSur(k: Constructeur, pistes: readonly Trace[], vers: Trace, xVers: number): Trace {
  const de = pistes[pistes.length - 1]!;
  const x = de.points[de.points.length - 1]!.x;
  const r = rampe(k, de, x, vers, xVers);
  k.relie(de, r);
  return r;
}

/** Le sol, ou une plateforme du niveau (pas une ligne haute), en x. */
export function pisteDuNiveau(k: Constructeur, x: number, genre: 'sol' | 'plateforme'): Trace {
  return pisteEnX(
    k.traces.filter((t) => t.genre === genre && !t.haute),
    x,
  );
}

/** Saut tête en bas depuis une ligne : la suivante commence 800 plus loin et 200 plus haut. */
export function sautEnVoute(k: Constructeur, de: Trace, x: number): Piste {
  return voute(k, tremplinDeVol(k, de, x, 190, 56), 0.34, 360, 5);
}

/** Looping suspendu au-dessus d'une ligne : la suivante commence 210 plus loin et 205 plus haut
    (plus près, un saut droit vers le haut depuis le tremplin retomberait dessus). */
export function sautEnBoucle(k: Constructeur, de: Trace, x: number, choix?: Acces): Piste {
  return boucleVolante(k, tremplinDeVol(k, de, x, 150, 90, choix), 0.34, 170);
}
