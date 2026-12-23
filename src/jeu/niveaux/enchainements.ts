/* Les enchaînements : des modules suspendus séparés par des vides. Dans chaque vide, un vol à tricks : le départ
   est le même pour tous (vitesse et pente fixées), puis le joueur est libre, le temps d'un flip, d'un grab ou d'un
   relais. On se pose sur le module suivant, dont un booster relance vers le vol d'après.
   - marche (SKY STEP) : un plat puis une lèvre qui relance ; avec une barre, trick, slide, trick ;
   - serpent (SKY SNAKE) : une piste en vagues ;
   - jumelles (SKY TWIN) : deux loopings suspendus à la suite sur la même piste ;
   - fusée (SKY ROCKET) : un looping suspendu qui recrache vers le haut, pour le plus grand vol.
   Chaque plat commence avant le point de chute et finit bien après : un relais, qui rallonge le vol, passe aussi.
   Le rater n'arrête rien : le sol continue dessous. */
import { Tortue } from '../geometrie/tortue';
import { type Constructeur } from './constructeur';
import { type Piste, RACCORD, VITESSE, pisteEn, vers, vole } from './voltige';

/** vitesse des vols à tricks, et pente (degrés) de la lèvre qui y lance */
const VITESSE_TRICK = 820;
const LEVRE = 46;
const RAYON_LEVRE = 220;
/** on part de la lèvre même un peu ralenti : le booster est juste avant */
const MINI = 300;
/** plat avant le point de chute, puis après (un relais rallonge le vol d'environ 230) */
const AVANT = 190;
const APRES = 340;
/** après un vol la tête en bas, temps du rétablissement */
const RETABLISSEMENT = 0.45;
const ENTREE_BARRE = 60;
const HAUTEUR_BARRE = 46;

const DEGRE = Math.PI / 180;
const ARC_LEVRE = RAYON_LEVRE * LEVRE * DEGRE;

/** Vol à tricks depuis `de` : départ réglé, étoiles sur la trajectoire ; renvoie le point de chute. */
function volLibre(k: Constructeur, de: Piste, duree: number) {
  // d'une voûte, on finit le demi-tour ; d'une lèvre, on est déjà sur ses roues
  const renverse = de.cote === -1;
  de.trace.envol = {
    cote: de.cote,
    vitesse: VITESSE_TRICK,
    mini: MINI,
    guide: false,
    libre: true,
    tour: renverse ? (-180 - de.cap) * DEGRE : 0,
    duree: renverse ? RETABLISSEMENT : 0.02,
  };
  for (let i = 1; i < 6; i++) {
    const e = vole(de, VITESSE_TRICK, (duree * i) / 6);
    k.etoile(e.x, e.y - 40);
  }
  return vole(de, VITESSE_TRICK, duree);
}

/** Termine une piste par la lèvre qui relance, avec son booster juste avant. */
function relance(k: Constructeur, t: Tortue, nom: string, points: number, sortie = LEVRE): Piste {
  t.courbeVers(RAYON_LEVRE, -sortie);
  const trace = k.ajoute(t, 'voute');
  trace.figure = { nom, points };
  // par l'abscisse du tracé : au pied d'un looping, x passe plusieurs fois au même endroit
  const pied = trace.longueur - RAYON_LEVRE * sortie * DEGRE - 40;
  k.objets.push({ genre: 'boost', trace: trace.id, s: pied, sens: 1 });
  return { trace, cote: 1, bout: t.position, cap: -sortie };
}

/** SKY STEP : on s'y pose après `duree` de vol (1,2 s : même hauteur ; plus court : plus haut ; plus long : plus
    bas). `barre` : longueur d'une barre à slider posée dessus. */
export function marche(k: Constructeur, de: Piste, duree: number, barre = 0): Piste {
  const a = volLibre(k, de, duree);
  const t = new Tortue(a.x - AVANT, a.y).droit(AVANT + APRES + (barre ? barre + ENTREE_BARRE : 0));
  const p = relance(k, t, 'SKY STEP', 400);
  if (barre) {
    k.railSur(p.trace, a.x + ENTREE_BARRE, HAUTEUR_BARRE, barre);
    k.etoilesLigne(a.x + ENTREE_BARRE + 20, a.y - HAUTEUR_BARRE - 44, Math.floor(barre / 44), 44);
  }
  return p;
}

/** SKY SNAKE : une piste en vagues, de creux en bosse, qui descend de `chute` en tout. */
export function serpent(k: Constructeur, de: Piste, duree: number, vagues: number, chute = 0): Piste {
  const a = volLibre(k, de, duree);
  const t = new Tortue(a.x - AVANT, a.y).droit(AVANT + APRES);
  const debut = t.position.x;
  for (let i = 0; i < vagues; i++) {
    const { x, y } = t.position;
    t.rejoint(x + 190, y - 70, 110).rejoint(x + 400, y + chute / vagues, 110);
  }
  const p = relance(k, t.droit(80), 'SKY SNAKE', 300 + 200 * vagues);
  k.boost(p.trace, debut - 60);
  k.etoilesSol(p.trace, debut, vagues * 8, 50);
  return p;
}

/** Début d'un looping suspendu, pris par un tremplin vertical (comme la boucle volante). */
function entreEnBoucle(k: Constructeur, de: Piste, duree: number, rayon: number): Tortue {
  const a = vers(k, de, VITESSE, duree, () => -RACCORD);
  const cap = a.cap - RACCORD;
  return pisteEn(a, cap).courbe(rayon, 360 + cap);
}

/** SKY TWIN : deux loopings suspendus à la suite, puis la lèvre. `de` : un tremplin vertical. */
export function jumelles(k: Constructeur, de: Piste, duree: number, rayon: number): Piste {
  const t = entreEnBoucle(k, de, duree, rayon).droit(2 * rayon + 60);
  const p = relance(k, t.courbe(rayon, 360).droit(200), 'SKY TWIN', 1400);
  const lien = p.trace.longueur - ARC_LEVRE - 200 - 2 * Math.PI * rayon - 60;
  k.objets.push({ genre: 'boost', trace: p.trace.id, s: lien, sens: 1 });
  k.etoilesSur(p.trace, 20, p.trace.longueur - 200, 24);
  return p;
}

/** SKY ROCKET : un looping suspendu qui recrache vers le haut. `de` : un tremplin vertical. */
export function fusee(k: Constructeur, de: Piste, duree: number, rayon: number): Piste {
  const p = relance(k, entreEnBoucle(k, de, duree, rayon).droit(160), 'SKY ROCKET', 1100, 56);
  k.etoilesSur(p.trace, 20, p.trace.longueur - 200, 14);
  return p;
}
