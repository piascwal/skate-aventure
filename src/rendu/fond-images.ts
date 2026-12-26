/* Fond en vraies illustrations de la banque (props « <lieu>-ciel », « -lointain », « -milieu »,
   « -premier-plan ») : chaque couche est posée au pixel près et défile à sa vitesse de parallaxe.
   Les couches s'accrochent à la hauteur du sol autour du skateur (lissée), pas à la caméra seule. */
import { type Ressources } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';
import { berge } from './fond-fise';
import { type CouchesIllustrees } from './fond-outils';
import { type Cadre } from './vue';

/** vitesse de défilement de chaque couche (1 = comme la piste) */
const PARALLAXE = { lointain: 0.18, charpente: 0.3, milieu: 0.45, premier: 1.35 } as const;
/** de combien de pixels le bas d'une couche passe sous la ligne du sol */
const ENFONCE = { lointain: -44, milieu: 3, premier: 150 } as const;
/** les couches lointaines bougent moins en hauteur que la piste */
const VERTICAL = { lointain: 0.7, milieu: 1, premier: 1.2 } as const;
/** le premier plan ne revient qu'une fois sur quatre largeurs : il ne doit pas cacher la piste */
const ESPACE_PREMIER_PLAN = 4;
/** premiers plans bas, remontés pour dépasser au bord de l'écran, toujours sous la ligne de roulage */
const PREMIER_PLAN_BAS: Record<string, { enfonce: number; visible: number }> = {
  fise: { enfonce: 80, visible: 40 },
  'san-francisco': { enfonce: 112, visible: 40 },
  'big-one': { enfonce: 80, visible: 40 },
};

const image = (res: Ressources, id: string): ImageRognee | undefined => res.props.get(id)?.images[0];

/** Hauteur à l'écran (pixels du tampon) de la ligne du sol, pour une couche de vitesse `k`. */
function ligneSol(c: Cadre, k: number): number {
  const sol = c.sol ?? c.cam.y;
  return Math.round(c.hauteur / 2 + (sol - c.cam.y) * c.zoom * k);
}

/** sous la couche du milieu, quand la piste descend plus bas que les docks : l'eau du port */
const EAU = '#2a1a36';
const VAGUES = ['#3d2650', '#5a3550', '#f69454'];
const ECART_VAGUES = 5;

/** L'eau du port dans l'ombre, avec des reflets du couchant qui ondulent (pixels pleins). */
function eau(c: Cadre, haut: number): void {
  const ctx = c.ctx;
  ctx.fillStyle = EAU;
  ctx.fillRect(0, haut, c.largeur, c.hauteur - haut);
  const decalage = -c.cam.x * c.zoom * PARALLAXE.milieu;
  for (let y = haut + 2, rang = 0; y < c.hauteur; y += ECART_VAGUES, rang++) {
    ctx.fillStyle = VAGUES[rang % 3 === 2 && rang < 6 ? 2 : rang % 2]!;
    const pas = 23 + (rang % 4) * 7;
    const longueur = 6 + (rang % 3) * 4;
    const ondule = Math.round(Math.sin(c.temps * 1.3 + rang) * 3);
    const debut = (((decalage + rang * 11 + ondule) % pas) + pas) % pas;
    for (let x = debut - pas; x < c.largeur; x += pas) ctx.fillRect(Math.round(x), y, longueur, 1);
  }
}

const PENOMBRE = '#0c131b';

function penombre(c: Cadre, haut: number): void {
  c.ctx.fillStyle = PENOMBRE;
  c.ctx.fillRect(0, haut, c.largeur, c.hauteur - haut);
}

const SABLE = '#f2e1c0';

function sable(c: Cadre, haut: number): void {
  c.ctx.fillStyle = SABLE;
  c.ctx.fillRect(0, haut, c.largeur, c.hauteur - haut);
}

/** lieux dont le lointain finit sur de l'eau, à prolonger vers le bas */
const PROLONGE_LOINTAIN = new Set(['plage', 'fise']);

/** La dernière ligne du lointain étirée de son bas jusqu'à `bas` (l'eau continue derrière le milieu). */
function prolonge(c: Cadre, img: ImageRognee, horizon: number, bas: number): void {
  if (bas <= horizon) return;
  c.ctx.drawImage(
    img.source,
    img.sx,
    img.sy + img.hauteur - 1,
    img.largeur,
    1,
    0,
    horizon - 1,
    c.largeur,
    bas - horizon + 1,
  );
}

const ASPHALTE = '#56585f';
const MARQUAGE = '#e8e4d8';

/** La chaussée devant les façades : asphalte et marquage blanc qui défile avec la couche du milieu. */
function chaussee(c: Cadre, haut: number): void {
  const ctx = c.ctx;
  ctx.fillStyle = ASPHALTE;
  ctx.fillRect(0, haut, c.largeur, c.hauteur - haut);
  const y = haut + 14;
  if (y >= c.hauteur) return;
  const pas = 48;
  const debut = (((-c.cam.x * c.zoom * PARALLAXE.milieu) % pas) + pas) % pas;
  ctx.fillStyle = MARQUAGE;
  for (let x = Math.round(debut) - pas; x < c.largeur; x += pas) ctx.fillRect(x, y, 24, 2);
}

/** sous la couche du milieu (visible quand la piste plonge), selon le lieu ; sinon la pénombre */
const SOUS_LE_MILIEU: Record<string, (c: Cadre, haut: number) => void> = {
  port: (c, h) => eau(c, h),
  ville: (c, h) => chaussee(c, h),
  plage: (c, h) => sable(c, h),
  fise: (c, h) => berge(c, h),
};

/** Une couche répétée à l'horizontale, au pixel près. */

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

/** Le ciel illustré seul (« <id>-ciel »), pour un niveau dont les autres couches sont encore dessinées en code. */
function cielIllustre(c: Cadre, res: Ressources, id: string): boolean {
  const fond = image(res, `${id}-ciel`);
  if (!fond) return false;
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  ciel(c, fond, ligneSol(c, VERTICAL.lointain) + ENFONCE.lointain + 6);
  return true;
}

/** Le lointain illustré seul (« <id>-lointain »), son eau prolongée jusqu'en bas ; faux s'il n'existe pas. */
function lointainIllustre(c: Cadre, res: Ressources, id: string): boolean {
  const img = image(res, `${id}-lointain`);
  if (!img) return false;
  const horizon = ligneSol(c, VERTICAL.lointain) + ENFONCE.lointain;
  prolonge(c, img, horizon, c.hauteur);
  couche(c, img, PARALLAXE.lointain, horizon);
  return true;
}

/** part de la largeur de l'image, de chaque côté du bâtiment central, qui se répète (arbres et pavillons) */
const COTE_REPETE = 0.1875;

/** Une image posée une fois, centrée en `x` ; à sa droite et à sa gauche, seuls ses deux bords continuent. */
function unique(c: Cadre, img: ImageRognee | undefined, x: number, bas: number): boolean {
  if (!img) return false;
  const l = img.largeur;
  const y = Math.round(bas) - img.hauteur;
  const cote = Math.round(l * COTE_REPETE);
  const g = Math.round(x - l / 2);
  const bande = (sx: number, large: number, dx: number) =>
    c.ctx.drawImage(img.source, img.sx + sx, img.sy, large, img.hauteur, dx, y, large, img.hauteur);
  for (let d = g + l; d < c.largeur; d += 2 * cote) {
    bande(0, cote, d);
    bande(l - cote, cote, d + cote);
  }
  for (let d = g - 2 * cote; d + 2 * cote > 0; d -= 2 * cote) {
    bande(0, cote, d);
    bande(l - cote, cote, d + cote);
  }
  bande(0, l, g);
  return true;
}

/** Les couches de la banque d'un niveau dont le reste du fond est dessiné en code. */
export const couchesIllustrees = (c: Cadre, res: Ressources, id: string): CouchesIllustrees => ({
  ciel: () => cielIllustre(c, res, id),
  lointain: () => lointainIllustre(c, res, id),
  unique: (nom, x, bas) => unique(c, image(res, `${id}-${nom}`), x, bas),
  pieces: (nom) => res.props.get(`${id}-${nom}`)?.images,
  bande: (nom, profondeur, bas) => {
    const img = image(res, `${id}-${nom}`);
    if (img) couche(c, img, profondeur, Math.round(bas));
    return img !== undefined;
  },
  milieu: (sous) => {
    const img = image(res, `${id}-milieu`);
    if (!img) return false;
    const bas = Math.round(ligneSol(c, VERTICAL.milieu) + ENFONCE.milieu);
    couche(c, img, PARALLAXE.milieu, bas);
    if (bas < c.hauteur) sous(bas);
    return true;
  },
});

/** Dessine ciel, lointain et milieu ; faux si le lieu n'a pas d'illustrations dans la banque. */
export function dessineFondImages(c: Cadre, res: Ressources, lieu: string): boolean {
  const fond = image(res, `${lieu}-ciel`);
  if (!fond) return false;
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  const horizon = ligneSol(c, VERTICAL.lointain) + ENFONCE.lointain;
  ciel(c, fond, horizon + 6);
  const loin = image(res, `${lieu}-lointain`);
  const basMilieu = Math.round(ligneSol(c, VERTICAL.milieu) + ENFONCE.milieu);
  // la mer du lointain continue jusque sous le front de mer (elle s'arrête au bas de l'image)
  if (loin && PROLONGE_LOINTAIN.has(lieu)) prolonge(c, loin, horizon, basMilieu);
  if (loin) couche(c, loin, PARALLAXE.lointain, horizon);
  // charpente d'un lieu couvert : accrochée en haut de l'écran, quelle que soit la hauteur de la caméra
  const charpente = image(res, `${lieu}-charpente`);
  if (charpente) couche(c, charpente, PARALLAXE.charpente, charpente.hauteur);
  const milieu = image(res, `${lieu}-milieu`);
  if (milieu) couche(c, milieu, PARALLAXE.milieu, basMilieu);
  // sous la couche du milieu (visible quand la piste plonge) : l'eau du port, la chaussée en ville, sinon
  // la pénombre du lieu
  if (milieu && basMilieu < c.hauteur) (SOUS_LE_MILIEU[lieu] ?? penombre)(c, basMilieu);
  return true;
}

/** Premier plan, devant le skateur. */
export function dessinePremierPlan(c: Cadre, res: Ressources, lieu: string): void {
  const img = image(res, `${lieu}-premier-plan`);
  if (!img) return;
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  const reglage = PREMIER_PLAN_BAS[lieu];
  const plancher = c.hauteur + (reglage ? img.hauteur - reglage.visible : 8);
  const bas = Math.max(plancher, ligneSol(c, VERTICAL.premier) + (reglage?.enfonce ?? ENFONCE.premier));
  couche(c, img, PARALLAXE.premier, bas, ESPACE_PREMIER_PLAN);
}
