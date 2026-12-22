/* Pièces illustrées de la plage (kit béton et modules de la banque) : bancs à slider, tour du sauveteur dont
   on slide la main courante, tremplin à la vague et présentoir de surfs (l'arche d'arrivée « plage-arche » est posée par le rendu). Les tailles sont
   celles des images (un pixel d'illustration = la moitié d'un pixel de MAT), sauf la tour, deux fois plus grande. */
import { type Trace } from '../geometrie/trace';
import { HAUTEUR_SKATEUR } from '../reglages';
import { type Constructeur } from './constructeur';
import { type Gabarit, moduleSur } from './modules-illustres';

/** taille, en unités du monde, d'un pixel des illustrations (MAT fait 41 pixels de haut, deux fois plus gros) */
const PIXEL = HAUTEUR_SKATEUR / 41 / 2;
/** hauteur des bancs du kit béton (image de 42 pixels, arête en haut) */
const HAUTEUR_BANC = 42 * PIXEL;
/** tour du sauveteur : image de 206 × 162 pixels, main courante à la 55e ligne, de 2 % à 80 % de la largeur */
const TOUR = { largeur: 206, hauteur: 162, mainCourante: 55, debut: 0.02, fin: 0.8, agrandie: 2 };

/** Tremplin à la vague peinte : une courbe qui se redresse, puis le plateau de sa caisse en bois. */
const TREMPLIN: Gabarit = {
  prop: 'plage-tremplin',
  rapport: 87 / 235,
  profil: [
    [0, 1],
    [0.1, 0.92],
    [0.18, 0.86],
    [0.27, 0.76],
    [0.35, 0.63],
    [0.44, 0.45],
    [0.52, 0.19],
    [0.6, 0.02],
    [1, 0.02],
  ],
  genre: 'module',
};

/** Banc du kit béton de `longueur`, à partir de x : son arête est une barre au ras du sol. */
export function banc(k: Constructeur, sol: Trace, x: number, longueur: number): Trace {
  const r = k.railSur(sol, x, HAUTEUR_BANC, longueur);
  r.habillage = 'banc';
  return r;
}

/** Tour du sauveteur posée en x (bord gauche) ; rend la barre de sa main courante. */
export function tourDuSauveteur(k: Constructeur, sol: Trace, x: number): Trace {
  const echelle = PIXEL * TOUR.agrandie;
  const largeur = TOUR.largeur * echelle;
  k.decor('plage-tour-sauveteur', sol, x + largeur / 2, { largeur });
  const hauteur = (TOUR.hauteur - TOUR.mainCourante) * echelle;
  const y = k.yA(sol, x) - hauteur;
  const r = k.rail(x + TOUR.debut * largeur, y, (TOUR.fin - TOUR.debut) * largeur, 0, hauteur);
  r.habillage = 'image';
  return r;
}

export function tremplinPlage(k: Constructeur, sol: Trace, x: number): Trace {
  return moduleSur(k, sol, TREMPLIN, x, 235 * PIXEL);
}

export function surfs(k: Constructeur, sol: Trace, x: number): void {
  k.decor('plage-surfs', sol, x, { largeur: 231 * PIXEL, profondeur: 0.8 });
}
