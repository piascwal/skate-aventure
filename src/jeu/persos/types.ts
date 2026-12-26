/* Ce qui distingue un personnage jouable d'un autre : ses figures, sa planche, et ses images de rechange. */
import { type Planche } from '../planches';
import { type DefTrick } from '../tricks/catalogue';
import { type PoseCorps } from '../tricks/poses';

/** Les figures propres à un personnage (les flips, grabs et slides de base sont à tout le monde). */
export interface Style {
  poses: readonly PoseCorps[];
  speciaux: readonly DefTrick[];
}

/** Animation que la banque n'a pas pour ce personnage : une autre de ses animations la remplace. */
export interface Repli {
  anim: string;
  /** image de cette animation à montrer pour chaque image demandée */
  images: readonly number[];
  /** montrée la tête en bas */
  renverse: boolean;
}

export interface Perso {
  /** identifiant dans la banque */
  id: string;
  nom: string;
  /** qui il est dans l'histoire */
  role: string;
  style: Style;
  planche: Planche;
  replis: Readonly<Record<string, Repli>>;
  /** échelle d'affichage d'une planche d'animation, ou d'une animation (qui l'emporte) */
  echelles: Readonly<Record<string, number>>;
  /** ses flips et ses grabs sont sur la grille de pixels, comme le reste : réduits sans lissage */
  net?: boolean;
  /** il tient une crosse : la planche en code se place sous son corps, pas sous ce qui touche le sol */
  crosse?: boolean;
}
