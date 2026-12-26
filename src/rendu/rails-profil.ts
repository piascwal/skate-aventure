/* Barres de slide strictement de profil (`kit-rail-profil` de la banque), en complément des barres un peu
   décalées de `kit-rail` : celles-ci restent sur les routes vues en profondeur ; les barres posées sur un
   module, une mezzanine ou très haut sont de profil, sur des poteaux à fourche ou sur une tour en treillis
   pour les plus hautes. Pièces en lumière neutre, teintées selon l'ambiance du niveau. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Ambiance } from '../jeu/niveaux/types';
import { type Ressources } from '../moteur/banque';
import { UNITE_PAR_PIXEL } from './pixels';
import { type Appuis, type Poteau, motifDe } from './rails';
import { teinte } from './teinte';

export interface KitRailProfil {
  barre: HTMLCanvasElement;
  rayee: HTMLCanvasElement;
  fut: HTMLCanvasElement;
  pied: HTMLCanvasElement;
  fourche: HTMLCanvasElement;
  tour: HTMLCanvasElement;
  tourPied: HTMLCanvasElement;
}

/** ordre des images dans la fiche de la banque */
const IMAGES = { barre: 0, rayee: 1, fut: 5, pied: 7, fourche: 9, tour: 12, tourPied: 13 } as const;
/** haut de la pièce sous le haut du tube, en pixels de l'image (d'après la fiche) */
const SOUS_LE_TUBE = { fourche: 4, tour: 14 };
/** au-delà de cette hauteur de poteau, une tour en treillis */
const TOUR_DES = 160;
const RAYEE_TOUTES = 3;

const px = (n: number): number => n * UNITE_PAR_PIXEL;

/** pièces des barres basses d'un lieu (« <lieu>-kit-street »), à la place de celles du kit commun */
const STREET = { barre: 0, fut: 1, pied: 2, fourche: 3 } as const;

export function kitRailProfil(res: Ressources, ambiance: Ambiance, lieu?: string): KitRailProfil | undefined {
  const images = res.props.get('kit-rail-profil')?.images;
  if (!images) return undefined;
  const kit: Partial<KitRailProfil> = {};
  for (const [nom, i] of Object.entries(IMAGES)) {
    const img = images[i];
    if (!img) return undefined;
    kit[nom as keyof KitRailProfil] = teinte(img, ambiance);
  }
  const street = lieu ? res.props.get(`${lieu}-kit-street`)?.images : undefined;
  for (const [nom, i] of Object.entries(STREET))
    if (street?.[i]) kit[nom as keyof KitRailProfil] = teinte(street[i], ambiance);
  return kit as KitRailProfil;
}

/** De profil si rien ne la pose sur une route en profondeur ou un mur, ou si elle est très haute. */
function deProfil(poteaux: readonly Poteau[], appuis: Appuis): boolean {
  if (poteaux.length === 0 || poteaux.some((q) => q.dansLeMur)) return false;
  if (appuis.rampe) return true;
  return poteaux.some((q) => !q.surRoute || q.longueur > TOUR_DES);
}

/** Pièce répétée en hauteur de `haut` à `bas`, centrée en x (la dernière coupée). */
function empile(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, haut: number, bas: number) {
  const l = px(img.width);
  const h = px(img.height);
  for (let y = haut; y < bas; y += h) {
    const part = Math.min(h, bas - y);
    ctx.drawImage(img, 0, 0, img.width, part / UNITE_PAR_PIXEL, x - l / 2, y, l, part);
  }
}

function pose(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, haut: number) {
  ctx.drawImage(img, x - px(img.width) / 2, haut, px(img.width), px(img.height));
}

/** Un poteau : tour en treillis s'il est très haut, sinon fût à fourche sur une platine. */
function poteau(ctx: CanvasRenderingContext2D, kit: KitRailProfil, q: Poteau, hautDuTube: number) {
  const bas = q.pied ?? q.y + q.longueur;
  if (bas - hautDuTube > TOUR_DES) {
    const hPied = px(kit.tourPied.height);
    empile(ctx, kit.tour, q.x, hautDuTube + px(SOUS_LE_TUBE.tour), bas - hPied);
    pose(ctx, kit.tourPied, q.x, bas - hPied);
    return;
  }
  const hPied = px(kit.pied.height);
  const hautFourche = hautDuTube + px(SOUS_LE_TUBE.fourche);
  empile(ctx, kit.fut, q.x, hautFourche + px(kit.fourche.height) - 1, bas - hPied + 1);
  pose(ctx, kit.pied, q.x, bas - hPied);
  pose(ctx, kit.fourche, q.x, hautFourche);
}

function tube(ctx: CanvasRenderingContext2D, t: Trace, img: HTMLCanvasElement) {
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  const motif = motifDe(ctx, img);
  if (!motif) return;
  const h = px(img.height);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  motif.setTransform(new DOMMatrix([UNITE_PAR_PIXEL, 0, 0, UNITE_PAR_PIXEL, 0, -h / 2]));
  ctx.fillStyle = motif;
  ctx.fillRect(0, -h / 2, Math.hypot(b.x - a.x, b.y - a.y), h);
  ctx.restore();
}

/** Dessine la barre de profil si elle doit l'être ; renvoie faux sinon (barre décalée du kit habituel). */
export function railDeProfil(
  ctx: CanvasRenderingContext2D,
  t: Trace,
  kit: KitRailProfil,
  poteaux: readonly Poteau[],
  appuis: Appuis,
): boolean {
  if (!deProfil(poteaux, appuis)) return false;
  const img = t.id % RAYEE_TOUTES === 0 ? kit.rayee : kit.barre;
  for (const q of poteaux) poteau(ctx, kit, q, q.y - px(img.height) / 2);
  tube(ctx, t, img);
  return true;
}
