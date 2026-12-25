/* Ralenti du meilleur combo : pendant la partie, on garde la dernière seconde (l'élan) et tout le combo
   en cours, image par image (position, pose, caméra : quelques nombres par image). Quand un combo est
   encaissé et bat le record de la partie, il devient le meilleur, avec une seconde de plus pour la
   réception. Rien n'est dessiné pendant la partie : le coût est négligeable. */

import { type EcartPlanche } from './duo-planches';
import { type Perso } from './persos/types';
import { type Planche } from './planches';
import { A_DEUX_CORPS } from './tandem';

/** Un rider sur une image : où il est, et sa pose. */
export interface EtatRalenti {
  /** personnage (celui de la partie si absent) */
  perso?: string;
  /** la planche sur laquelle il roule (celle du personnage si absente) */
  modele?: Planche;
  x: number;
  y: number;
  angle: number;
  sens: 1 | -1;
  anim: string;
  image: number;
  horsPlanche: boolean;
  /** planche dessinée en code (numéro du mouvement, 0 = aucune) et où en est son mouvement */
  planche: number;
  progres: number;
  /** la planche s'éloigne des pieds (move à deux) */
  ecart?: EcartPlanche;
}

export interface ImageRalenti extends EtatRalenti {
  /** en duo : l'autre rider, quand il vole à côté */
  ami?: EtatRalenti;
  camX: number;
  camY: number;
  /** hauteur du sol suivie par le fond */
  sol: number;
  /** durée de cette image (s) */
  dt: number;
  /** piste où l'on roule, et où l'on en est dessus (absente en l'air) */
  piste?: { trace: number; s: number };
  /** figure qui commence à cette image (son nom) */
  figure?: string;
  /** ce que cette figure ajoute au multiplicateur (1 si absent) */
  poids?: number;
}

/** Ce qu'écrit le viseur : celui qui ne roule pas filme l'autre ; à deux dans le plan, leurs deux noms. */
export function signature(i: ImageRalenti, riders: readonly [Perso, Perso]): string {
  if (i.ami || i.anim.startsWith(A_DEUX_CORPS)) return riders.map((r) => r.nom).join(' + ');
  const filmeur = riders.find((r) => r.id !== (i.perso ?? riders[0].id)) ?? riders[1];
  return `FILMÉ PAR ${filmeur.nom}`;
}

/** élan gardé avant le combo, et réception gardée après (s) */
export const AVANT = 1;
export const APRES = 1;
/** au-delà, on oublie le début (un combo de plusieurs minutes ne remplit pas la mémoire) */
export const DUREE_MAX = 60;

/** L'image sans sa figure (pour l'élan et la réception, qui n'appartiennent pas au combo). */
function sansFigure(i: ImageRalenti): ImageRalenti {
  const copie = { ...i };
  delete copie.figure;
  delete copie.poids;
  return copie;
}

const duree = (images: readonly ImageRalenti[]) => images.reduce((t, i) => t + i.dt, 0);

/** Retire le début tant que la liste dure plus que `max`. */
function coupe(images: ImageRalenti[], max: number): void {
  let t = duree(images);
  while (images.length > 1 && t - images[0]!.dt > max) t -= images.shift()!.dt;
}

export class Enregistreur {
  private avant: ImageRalenti[] = [];
  private courant: ImageRalenti[] | null = null;
  /** meilleur combo de la partie, et temps de réception qu'il reste à y ajouter */
  meilleur: ImageRalenti[] | null = null;
  private reception = 0;

  /** Une image de la partie : `combo` = un combo est en cours ; `record` = il vient d'être encaissé et
      bat le meilleur de la partie. */
  enregistre(i: ImageRalenti, combo: boolean, record: boolean): void {
    if (this.reception > 0 && this.meilleur) {
      // la réception montre la fin du combo, pas les figures du combo suivant
      this.meilleur.push(sansFigure(i));
      this.reception -= i.dt;
    }
    if (combo) {
      // l'élan gardé avant le combo ne montre pas les figures du combo précédent
      this.courant ??= this.avant.map(sansFigure);
      this.courant.push(i);
      coupe(this.courant, DUREE_MAX);
    } else if (this.courant) {
      if (record) {
        this.meilleur = this.courant;
        this.meilleur.push(i);
        this.reception = APRES;
      }
      this.courant = null;
    }
    this.avant.push(i);
    coupe(this.avant, AVANT);
  }
}
