/* Étalonnage des images en lumière neutre : la même pièce de la banque (barre, poteau…) prend la lumière
   de l'ambiance du niveau. La teinte multiplie les couleurs, puis la forme d'origine est rétablie. */
import { type Ambiance } from '../jeu/niveaux/types';
import { type ImageRognee } from '../moteur/images';

/** couleur multipliée par ambiance (null : lumière de jour, image telle quelle) */
const TEINTES: Record<Ambiance, string | null> = {
  jour: null,
  couchant: '#f4a88e',
  'big-one': '#b0a0e0',
  'san-francisco': '#ffe9da',
  hangar: '#a8c8d4',
  plage: '#fff4e4',
  fise: '#fff6e4',
  contest: '#c8bcf4',
};

const cache = new WeakMap<ImageRognee, Map<Ambiance, HTMLCanvasElement>>();

/** L'image découpée et teintée pour l'ambiance (calculée une seule fois). */
export function teinte(img: ImageRognee, ambiance: Ambiance): HTMLCanvasElement {
  let parAmbiance = cache.get(img);
  if (!parAmbiance) cache.set(img, (parAmbiance = new Map()));
  const deja = parAmbiance.get(ambiance);
  if (deja) return deja;
  const toile = document.createElement('canvas');
  toile.width = img.largeur;
  toile.height = img.hauteur;
  const ctx = toile.getContext('2d')!;
  const dessine = () =>
    ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, 0, 0, img.largeur, img.hauteur);
  dessine();
  const couleur = TEINTES[ambiance];
  if (couleur) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = couleur;
    ctx.fillRect(0, 0, toile.width, toile.height);
    // la multiplication a couvert le transparent : on ne garde que la forme de la pièce
    ctx.globalCompositeOperation = 'destination-in';
    dessine();
  }
  parAmbiance.set(ambiance, toile);
  return toile;
}
