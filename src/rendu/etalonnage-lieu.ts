/* Filtre de lumière d'un lieu illustré en plein jour : ses images (fond, sol, modules, façades, public) sont
   recolorées une fois pour toutes au coucher de soleil, comme le port, pour qu'on reconnaisse le même jeu
   partout. Le ciel est remplacé par celui du port ; le reste est multiplié par un dégradé chaud en haut,
   violet en bas (les ombres), puis éclairci d'une lueur orangée. Le skateur n'est jamais filtré. */
import { type Ressources } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';

interface Etalonnage {
  /** ciel pris à un autre lieu */
  ciel: string;
  /** multiplication : couleur du haut de l'image, du bas */
  haut: string;
  bas: string;
  /** lueur ajoutée (écran) */
  lueur: string;
  /** spectateurs du lieu (dans les pnjs de la banque) */
  public: readonly string[];
}

const ETALONNAGES: Record<string, Etalonnage> = {
  ville: {
    ciel: 'port-ciel',
    haut: '#ffc0a0',
    bas: '#b088b0',
    lueur: '#ff7a3022',
    public: ['public-employe', 'public-livreuse', 'public-papi', 'public-skateuse'],
  },
};

const faits = new WeakMap<Ressources, Set<string>>();

/** L'image recolorée sur une toile à elle (la forme d'origine est gardée). */
function filtre(img: ImageRognee, e: Etalonnage): ImageRognee {
  const toile = document.createElement('canvas');
  toile.width = img.largeur;
  toile.height = img.hauteur;
  const ctx = toile.getContext('2d')!;
  const dessine = () =>
    ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, 0, 0, img.largeur, img.hauteur);
  dessine();
  const degrade = ctx.createLinearGradient(0, 0, 0, toile.height);
  degrade.addColorStop(0, e.haut);
  degrade.addColorStop(1, e.bas);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, toile.width, toile.height);
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = e.lueur;
  ctx.fillRect(0, 0, toile.width, toile.height);
  ctx.globalCompositeOperation = 'destination-in';
  dessine();
  return { source: toile, sx: 0, sy: 0, largeur: img.largeur, hauteur: img.hauteur };
}

/** Recolore les images du lieu dans les ressources, la première fois qu'on y joue (rien sinon). */
export function etalonneLieu(res: Ressources, lieu: string | undefined): void {
  const e = lieu ? ETALONNAGES[lieu] : undefined;
  if (!lieu || !e) return;
  let deja = faits.get(res);
  if (!deja) faits.set(res, (deja = new Set()));
  if (deja.has(lieu)) return;
  deja.add(lieu);
  for (const [id, prop] of res.props) {
    if (!id.startsWith(`${lieu}-`)) continue;
    const ciel = id === `${lieu}-ciel` ? res.props.get(e.ciel) : undefined;
    prop.images = ciel ? ciel.images : prop.images.map((img) => filtre(img, e));
  }
  for (const id of e.public) {
    const pnj = res.pnjs.get(id);
    if (pnj) pnj.images = pnj.images.map((img) => filtre(img, e));
  }
}
