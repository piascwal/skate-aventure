/* Le portique à projecteurs du contest, monté comme dans le fond du niveau, avec les pièces de la banque. */
import { MILIEU, portiqueArriere } from '../fond-contest';
import { type KitPortique } from '../portique';
import { type Cadre } from '../vue';

/** distance de la caméra à la scène pour laquelle il a la même taille que dans le jeu */
const RECUL = 340;
const PROF = 0.8;
const [L, H, BASE, Z] = [1420, 300, 40, -150];
const LARGEUR = 2048;

/** La feuille à poser : sa toile, sa taille et sa profondeur dans la scène. */
export function portique(kit?: KitPortique): {
  peint: () => HTMLCanvasElement;
  l: number;
  h: number;
  z: number;
} {
  const k = (PROF * (RECUL - Z)) / RECUL;
  const peint = () => {
    const s = LARGEUR / L;
    const toile = document.createElement('canvas');
    toile.width = LARGEUR;
    toile.height = Math.round(H * s);
    const zoom = s / PROF;
    const cadre: Cadre = {
      ctx: toile.getContext('2d')!,
      largeur: toile.width,
      hauteur: toile.height,
      zoom,
      cam: { x: MILIEU, y: BASE - H / 2, regard: 0, secousse: 0 },
      vue: { largeur: toile.width / zoom, hauteur: toile.height / zoom } as Cadre['vue'],
      temps: 0,
    };
    portiqueArriere(cadre, kit);
    return toile;
  };
  return { peint, l: L * k, h: H * k, z: Z };
}
