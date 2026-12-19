/* Fond en vraies illustrations de la banque (props « <lieu>-ciel », « -lointain », « -milieu »,
   « -premier-plan ») : chaque couche est posée au pixel près et défile à sa vitesse de parallaxe.
   Les couches s'accrochent à la hauteur du sol autour du skateur (lissée), pas à la caméra seule. */
import { type Ressources } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';
import { type Cadre } from './vue';

/** vitesse de défilement de chaque couche (1 = comme la piste) */
const PARALLAXE = { lointain: 0.18, milieu: 0.45, premier: 1.35 } as const;
/** de combien de pixels le bas d'une couche passe sous la ligne du sol */
const ENFONCE = { lointain: -44, milieu: 3, premier: 150 } as const;
/** les couches lointaines bougent moins en hauteur que la piste */
const VERTICAL = { lointain: 0.7, milieu: 1, premier: 1.2 } as const;
/** le premier plan ne revient qu'une fois sur quatre largeurs : il ne doit pas cacher la piste */
const ESPACE_PREMIER_PLAN = 4;

const image = (res: Ressources, id: string): ImageRognee | undefined => res.props.get(id)?.images[0];

/** Hauteur à l'écran (pixels du tampon) de la ligne du sol, pour une couche de vitesse `k`. */
function ligneSol(c: Cadre, k: number): number {
  const sol = c.sol ?? c.cam.y;
  return Math.round(c.hauteur / 2 + (sol - c.cam.y) * c.zoom * k);
}

/** Une couche répétée à l'horizontale, au pixel près. */
/** sous la couche du milieu, quand la piste descend plus bas que les docks */
const SOUS_DOCKS = '#2a1a36';

function couche(c: Cadre, img: ImageRognee, k: number, basEcran: number, espace = 1): void {
  const l = img.largeur;
  const periode = l * espace;
  const decalage = (((-c.cam.x * c.zoom * k) % periode) + periode) % periode;
  const y = basEcran - img.hauteur;
  for (let x = Math.round(decalage) - periode; x < c.largeur; x += periode)
    c.ctx.drawImage(img.source, img.sx, img.sy, l, img.hauteur, x, y, l, img.hauteur);
}

function ciel(c: Cadre, img: ImageRognee, horizon: number): void {
  const k = Math.max(1, c.largeur / img.largeur);
  const h = img.hauteur * k;
  const y = Math.min(0, horizon - h);
  c.ctx.drawImage(img.source, img.sx, img.sy, img.largeur, 1, 0, 0, c.largeur, Math.max(1, y + 1));
  c.ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, 0, y, img.largeur * k, h);
  const bas = Math.floor(y + h);
  if (bas < c.hauteur)
    c.ctx.drawImage(
      img.source,
      img.sx,
      img.sy + img.hauteur - 1,
      img.largeur,
      1,
      0,
      bas,
      c.largeur,
      c.hauteur - bas,
    );
}

/** Dessine ciel, lointain et milieu ; faux si le lieu n'a pas d'illustrations dans la banque. */
export function dessineFondImages(c: Cadre, res: Ressources, lieu: string): boolean {
  const fond = image(res, `${lieu}-ciel`);
  if (!fond) return false;
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  const horizon = ligneSol(c, VERTICAL.lointain) + ENFONCE.lointain;
  ciel(c, fond, horizon + 6);
  const loin = image(res, `${lieu}-lointain`);
  if (loin) couche(c, loin, PARALLAXE.lointain, horizon);
  const milieu = image(res, `${lieu}-milieu`);
  const basMilieu = Math.round(ligneSol(c, VERTICAL.milieu) + ENFONCE.milieu);
  if (milieu) couche(c, milieu, PARALLAXE.milieu, basMilieu);
  // sous les docks, l'eau du port dans l'ombre (visible quand la piste plonge)
  c.ctx.fillStyle = SOUS_DOCKS;
  if (milieu && basMilieu < c.hauteur) c.ctx.fillRect(0, basMilieu, c.largeur, c.hauteur - basMilieu);
  return true;
}

/** Premier plan, devant le skateur. */
export function dessinePremierPlan(c: Cadre, res: Ressources, lieu: string): void {
  const img = image(res, `${lieu}-premier-plan`);
  if (!img) return;
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  const bas = Math.max(c.hauteur + 8, ligneSol(c, VERTICAL.premier) + ENFONCE.premier);
  couche(c, img, PARALLAXE.premier, bas, ESPACE_PREMIER_PLAN);
}
