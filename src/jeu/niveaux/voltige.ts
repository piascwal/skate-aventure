/* Voltige façon jeu de vitesse : un booster lance sur un tremplin, on s'envole, et l'on se pose sur une
   piste suspendue où l'on roule la tête en bas. Chaque vol est calculé d'avance (même pas que le jeu) : la
   piste suivante est posée exactement là où l'on arrive. Pas assez vite, on sort du tremplin comme d'une
   rampe ordinaire et l'on retombe sur le sol, qui continue dessous. Joystick vers le bas : on reste en bas.
   - voûte : on roule au plafond vers l'avant ; - creux : rampe en l'air entre deux voûtes ;
   - boucle volante : un looping suspendu, pris par un tremplin vertical, qui recrache vers l'avant. */
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Vec } from '../geometrie/vecteur';
import { PHYSIQUE } from '../reglages';
import { type Acces, type Constructeur } from './constructeur';

const PAS = 1 / 120;
const DEGRE = Math.PI / 180;
/** vitesse des vols guidés, et vitesse à avoir au bord du tremplin pour y avoir droit */
export const VITESSE = 1000;
const MINI = 480;
/** vitesse en quittant une voûte ou une boucle : la même pour tous, le vol qui suit laisse placer un trick */
const VITESSE_SORTIE = 800;
/** un palier commence un peu avant le point de chute (on peut freiner en l'air) */
const RECUL_PALIER = 160;
/** la piste est un peu plus couchée que la trajectoire : on s'y pose en douceur, presque sans perdre de vitesse */
export const RACCORD = 12;
/** bout de piste avant le point de réception */
const EVASEMENT = 50;
/** durée du rétablissement quand on quitte la dernière piste (vol libre) */
const RETABLISSEMENT = 0.5;
const ELAN = 280;
const ELAN_COURT = 24;

/** Une piste et son bout, dans le sens où on la parcourt (`cap` en degrés, 0 = droite, -90 = haut). */
export interface Piste {
  trace: Trace;
  cote: 1 | -1;
  bout: Vec;
  cap: number;
}

interface Arrivee extends Vec {
  /** cap de la trajectoire à l'arrivée */
  cap: number;
}

/** Où l'on est, et vers où l'on va, après `duree` de vol. */
export function vole(depart: Piste, vitesse: number, duree: number): Arrivee {
  const vx = Math.cos(depart.cap * DEGRE) * vitesse;
  let vy = Math.sin(depart.cap * DEGRE) * vitesse;
  const p = { ...depart.bout };
  for (let t = 0; t < duree; t += PAS) {
    vy += PHYSIQUE.gravite * PAS;
    p.x += vx * PAS;
    p.y += vy * PAS;
  }
  return { ...p, cap: Math.atan2(vy, vx) / DEGRE };
}

/** Règle l'envol au bout de `de` et renvoie le point d'arrivée ; `tour` : rotation du corps en degrés. */
export function vers(
  k: Constructeur,
  de: Piste,
  vitesse: number,
  duree: number,
  tour: (a: Arrivee) => number,
) {
  const a = vole(de, vitesse, duree);
  de.trace.envol = { cote: de.cote, vitesse, mini: MINI, guide: true, tour: tour(a) * DEGRE, duree };
  for (const f of [0.3, 0.6]) {
    const e = vole(de, vitesse, duree * f);
    k.etoile(e.x, e.y - 20);
  }
  return a;
}

/** Vol libre au bout de la dernière piste : on se rétablit, le joueur reprend la main. */
export function lache(p: Piste, tour: number): void {
  p.trace.envol = {
    cote: p.cote,
    vitesse: VITESSE_SORTIE,
    mini: 0,
    guide: false,
    tour: tour * DEGRE,
    duree: RETABLISSEMENT,
  };
}

/** Début de la piste sur laquelle on se pose en `a`, au cap `cap`. */
export function pisteEn(a: Vec, cap: number): Tortue {
  const [cx, cy] = [Math.cos(cap * DEGRE), Math.sin(cap * DEGRE)];
  return new Tortue(a.x - cx * EVASEMENT, a.y - cy * EVASEMENT, cap).droit(EVASEMENT);
}

/** Tremplin posé sur le sol en x, avec le booster qui y lance : monte jusqu'à `degres`. `choix` : 'haut', on ne
    le prend que joystick vers le haut ; 'toujours', il est sur le chemin, on le prend sans rien choisir. */
export function tremplinDeVol(
  k: Constructeur,
  sol: Trace,
  x: number,
  rayon: number,
  degres: number,
  choix?: Acces,
): Piste {
  // deux boosters : on a l'élan même si l'on retombe d'un saut entre les deux, et le second, tout au pied,
  // relance qui arrive trop lentement et redescend de la rampe
  k.boost(sol, x - ELAN);
  k.boost(sol, x - ELAN_COURT);
  k.etoilesSol(sol, x - ELAN + 40, 5);
  const t = new Tortue(x, k.yA(sol, x)).courbe(rayon, degres);
  if (degres >= 90) t.droit(30);
  const trace = k.ajoute(t, 'module');
  k.embranche(sol, trace, x, choix);
  return { trace, cote: 1, bout: t.position, cap: -degres };
}

/** Voûte : on s'y pose la tête en bas en venant de `de`, on suit le plafond jusqu'au cap `sortie`. */
export function voute(k: Constructeur, de: Piste, duree: number, rayon: number, sortie: number): Piste {
  // demi-tour en arrière pendant le vol : les roues passent du sol au plafond
  const a = vers(k, de, VITESSE, duree, (q) => q.cap + RACCORD - de.cap - 180);
  const t = pisteEn(a, a.cap + RACCORD).courbeVers(rayon, sortie);
  const bout = t.position;
  // on y roule à l'envers du tracé : la surface est dessous
  const trace = k.ajoutePoints(t.fin(0, 'voute').points.reverse(), 'voute');
  trace.figure = { nom: 'SKY ARCH', points: 600 };
  k.etoilesSur(trace, trace.longueur - EVASEMENT, 20, 7);
  const p: Piste = { trace, cote: -1, bout, cap: sortie };
  lache(p, -180 - sortie);
  return p;
}

/** Creux : une rampe en l'air où l'on retombe sur ses roues, et qui relance vers la voûte suivante. */
export function creux(k: Constructeur, de: Piste, duree: number, rayon: number, sortie: number): Piste {
  const a = vers(k, de, VITESSE_SORTIE, duree, (q) => q.cap - RACCORD - de.cap - 180);
  const t = pisteEn(a, a.cap - RACCORD).courbeVers(rayon, -sortie);
  const trace = k.ajoute(t, 'voute');
  trace.figure = { nom: 'SKY BOWL', points: 400 };
  k.etoilesSur(trace, 30, trace.longueur - 10, 5);
  return { trace, cote: 1, bout: t.position, cap: -sortie };
}

/** Boucle volante : lancé à la verticale, on se pose dans un looping suspendu, tête en bas en haut, et l'on
    en ressort à l'horizontale vers l'avant, au-dessus du tremplin. */
export function boucleVolante(k: Constructeur, de: Piste, duree: number, rayon: number): Piste {
  const a = vers(k, de, VITESSE, duree, () => -RACCORD);
  const cap = a.cap - RACCORD;
  const t = pisteEn(a, cap).courbe(rayon, 360 + cap);
  const trace = k.ajoute(t, 'voute');
  trace.figure = { nom: 'SKY LOOP', points: 900 };
  k.etoilesSur(trace, 20, trace.longueur - 20, 14);
  const p: Piste = { trace, cote: 1, bout: t.position, cap: 0 };
  lache(p, 0);
  return p;
}

/** Plateforme posée là où l'on retombe après la dernière piste, sans toucher à rien : la ligne du haut. */
export function palier(k: Constructeur, de: Piste, duree: number, longueur: number): Trace {
  const a = vole(de, VITESSE_SORTIE, duree);
  const t = k.plateforme(a.x - RECUL_PALIER, a.y, longueur);
  k.etoilesLigne(a.x + 60, a.y - 30, 5, 40);
  return t;
}
