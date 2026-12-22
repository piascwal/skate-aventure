/* Filtre de lumière d'un lieu illustré en plein jour : ses images (fond, sol, modules, façades, public) sont
   recolorées une fois pour toutes au coucher de soleil, comme le port, pour qu'on reconnaisse le même jeu
   partout. Le ciel est remplacé par celui du port ; le reste est multiplié par un dégradé chaud en haut,
   violet en bas (les ombres), puis éclairci d'une lueur orangée. Le skateur n'est jamais filtré. */
import { type Ressources } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';

interface Etalonnage {
  /** ciel pris à un autre lieu (sinon, le ciel du lieu est filtré comme le reste) */
  ciel?: string;
  /** multiplication : couleur du haut de l'image, du bas */
  haut: string;
  bas: string;
  /** lueur ajoutée (écran) */
  lueur: string;
  /** voile posé sur toute l'image du jeu (remplace celui de l'ambiance) */
  voile: string;
  /** spectateurs du lieu (dans les pnjs de la banque) */
  public: readonly string[];
}

const PUBLIC_VILLE = ['public-employe', 'public-livreuse', 'public-papi', 'public-skateuse'];

/** Lumières possibles du centre-ville, à comparer (paramètre « ?lumiere=… » de l'adresse). */
const LUMIERES_VILLE: Record<string, Omit<Etalonnage, 'public'>> = {
  couchant: { ciel: 'port-ciel', haut: '#ffc0a0', bas: '#b088b0', lueur: '#ff7a3022', voile: '#ff60301a' },
  jour: { haut: '#ffe8c4', bas: '#b898c4', lueur: '#ffa05020', voile: '#ffa06014' },
  matin: { haut: '#e8f4ff', bas: '#a8b0d8', lueur: '#80e0ff14', voile: '#60c0ff10' },
  'heure-bleue': { haut: '#8c9ce0', bas: '#5a4a8c', lueur: '#3050c020', voile: '#2030ff18' },
};

const LUMIERE_VILLE = 'couchant';

function lumiereVoulue(): string {
  const demande = new URLSearchParams(location.search).get('lumiere');
  return demande && demande in LUMIERES_VILLE ? demande : LUMIERE_VILLE;
}

let etalonnages: Record<string, Etalonnage> | null = null;

/** Filtres des lieux (la lumière demandée dans l'adresse est lue une seule fois). */
function etalonnageDe(lieu: string | undefined): Etalonnage | undefined {
  etalonnages ??= { ville: { ...LUMIERES_VILLE[lumiereVoulue()]!, public: PUBLIC_VILLE } };
  return lieu ? etalonnages[lieu] : undefined;
}

/** Voile du lieu sur toute l'image, s'il en a un. */
export const voileDuLieu = (lieu: string | undefined): string | undefined => etalonnageDe(lieu)?.voile;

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
  const e = etalonnageDe(lieu);
  if (!lieu || !e) return;
  let deja = faits.get(res);
  if (!deja) faits.set(res, (deja = new Set()));
  if (deja.has(lieu)) return;
  deja.add(lieu);
  for (const [id, prop] of res.props) {
    if (!id.startsWith(`${lieu}-`)) continue;
    const ciel = id === `${lieu}-ciel` && e.ciel ? res.props.get(e.ciel) : undefined;
    prop.images = ciel ? ciel.images : prop.images.map((img) => filtre(img, e));
  }
  for (const id of e.public) {
    const pnj = res.pnjs.get(id);
    if (pnj) pnj.images = pnj.images.map((img) => filtre(img, e));
  }
}
