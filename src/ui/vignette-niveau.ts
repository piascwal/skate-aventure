/* La vignette d'un niveau : une vue large du lieu, dessinée par le jeu lui-même puis réduite. Gardée d'un écran à
   l'autre, et dessinée une par une pour que le menu s'ouvre tout de suite. */
import { type Niveau } from '../jeu/niveaux/types';
import { creePartie } from '../jeu/partie';
import { poseDe } from '../jeu/animation';
import { vuePour } from '../jeu/camera';
import { Lecteur } from '../rendu/lecteur';
import { PIXELS_ECRAN } from '../rendu/pixels';
import { type Visuels, dessineJeu } from '../rendu/scene';

/** taille de la vue dessinée, puis de la vignette (pixels) */
const VUE = { largeur: Math.round(PIXELS_ECRAN * 1.5), hauteur: PIXELS_ECRAN };
const VIGNETTE = { largeur: 288, hauteur: 160 };
/** endroit montré : distance au départ (unités), et hauteur du cadrage dans la vue (0 = haut, 1 = bas) */
const VUES: Readonly<Record<string, { x: number; y: number }>> = {
  MARSEILLE: { x: 900, y: 0.4 },
  'HANGAR 13': { x: 500, y: 0.45 },
  BARCELONE: { x: 900, y: 0.6 },
  'VENICE BEACH': { x: 900, y: 0.55 },
  'THE BIG ONE': { x: 6000, y: 0.25 },
  'SAN FRANCISCO': { x: 900, y: 0.55 },
  'FISE DE MONTPELLIER': { x: 600, y: 0.6 },
  'LE CONTEST': { x: 600, y: 0.6 },
};
const PAR_DEFAUT = { x: 900, y: 0.5 };

const faites = new Map<number, HTMLCanvasElement>();
let file: Promise<void> = Promise.resolve();

const imageSuivante = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => r()));

function dessine(v: Visuels, n: Niveau, vers: HTMLCanvasElement): void {
  const grand = document.createElement('canvas');
  grand.width = VUE.largeur;
  grand.height = VUE.hauteur;
  const ctx = grand.getContext('2d', { alpha: false });
  const petit = vers.getContext('2d');
  if (!ctx || !petit) return;
  ctx.imageSmoothingEnabled = false;
  const p = creePartie(n);
  const { x, y } = p.skateur.corps;
  const vue = VUES[n.nom] ?? PAR_DEFAUT;
  dessineJeu(
    {
      ctx,
      ...VUE,
      ...vuePour(VUE.largeur, VUE.hauteur),
      cam: { x: x + vue.x, y: y - 80, regard: 0, secousse: 0 },
      temps: 0,
      sol: n.scene?.plancher ?? y,
    },
    p,
    poseDe(p.skateur, n.ambiance),
    new Lecteur(),
    v,
    { fantomes: [], hud: false, effets: null, ferveur: 0 },
  );
  const h = (VUE.largeur * VIGNETTE.hauteur) / VIGNETTE.largeur;
  petit.imageSmoothingQuality = 'high';
  petit.drawImage(
    grand,
    0,
    (VUE.hauteur - h) * vue.y,
    VUE.largeur,
    h,
    0,
    0,
    VIGNETTE.largeur,
    VIGNETTE.hauteur,
  );
}

export function vignetteNiveau(v: Visuels, n: Niveau): HTMLCanvasElement {
  const deja = faites.get(n.numero);
  if (deja) return deja;
  const canvas = document.createElement('canvas');
  canvas.className = 'vignette-niveau';
  canvas.width = VIGNETTE.largeur;
  canvas.height = VIGNETTE.hauteur;
  faites.set(n.numero, canvas);
  file = file.then(imageSuivante).then(() => dessine(v, n, canvas));
  return canvas;
}
