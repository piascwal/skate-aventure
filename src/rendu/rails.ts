/* Barres de slide dessinées avec le kit de la banque (`kit-rail`) : le tube se répète le long de la barre,
   quelle que soit sa pente, un collier ferme chaque bout, et des poteaux à platine boulonnée descendent
   jusqu'au support (le sol, une passerelle, le dessus d'un mur). Pièces en lumière neutre, teintées
   selon l'ambiance du niveau. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type Ambiance } from '../jeu/niveaux/types';
import { type Ressources } from '../moteur/banque';
import { UNITE_PAR_PIXEL } from './pixels';
import { PROFONDEUR_SOL } from './sol-illustre';
import { type KitRailProfil, kitRailProfil, railDeProfil } from './rails-profil';
import { teinte } from './teinte';
import { type Cadre, visibleX } from './vue';

export interface KitRail {
  barre: HTMLCanvasElement;
  rayee: HTMLCanvasElement;
  poteau: HTMLCanvasElement;
  collier: HTMLCanvasElement;
  /** barres strictement de profil, pour celles qui ne reposent pas sur une route vue en profondeur */
  profil?: KitRailProfil | undefined;
}

/** Ce qui peut porter une barre : sol, passerelles, dessus des murs, modules. */
const PORTEURS = new Set(['sol', 'plateforme', 'module', 'caisse']);
/** la platine se pose au milieu du dessus vu de trois quarts (quai, passerelle), pas sur son bord avant */
const RECUL_PLATINE = PROFONDEUR_SOL / 2;

export interface Poteau {
  x: number;
  y: number;
  longueur: number;
  /** posé sur un mur illustré : dessiné avant la façade, qui cache son pied */
  dansLeMur: boolean;
  /** posé sur une route vue en profondeur (dessus de trois quarts) */
  surRoute: boolean;
  /** hauteur exacte de la surface qui le porte (undefined : le vide) */
  pied: number | undefined;
}

/** où chercher les supports des poteaux */
export interface Appuis {
  supports: readonly Trace[];
  illustres: readonly number[];
  /** modules et plateformes dessinés de profil (kit de rampes) : pas de dessus vu de trois quarts */
  rampe?: unknown;
}

/** les pieds posés sur un mur s'enfoncent derrière ses pierres */
const ENFONCE_MUR = 24;

const poteauxCalcules = new WeakMap<Trace, Poteau[]>();

/** ordre des images dans la fiche de la banque */
const IMAGES = { barre: 0, rayee: 1, poteau: 2, collier: 5 };
const ECART_POTEAUX = 110;
const PREMIER_POTEAU = 10;
/** en dessous, pas de poteau : la barre touche presque son support */
const POTEAU_MIN = 12;
/** poteau d'une barre sans support connu */
const POTEAU_DEFAUT = 60;
/** une barre sur trois est peinte en rouge et blanc */
const RAYEE_TOUTES = 3;
/** dans l'image du poteau : bas du berceau (haut fixe) et haut de la platine (bas fixe), de 0 à 1 */
const HAUT_FIXE = 0.45;
const BAS_FIXE = 0.8;

/** Les pièces du kit, teintées pour l'ambiance ; undefined si la banque ne l'a pas. */
export function kitRail(res: Ressources, ambiance: Ambiance, lieu?: string): KitRail | undefined {
  const images = res.props.get('kit-rail')?.images;
  const piece = (i: number) => images?.[i];
  const [barre, rayee, poteau, collier] = [
    piece(IMAGES.barre),
    piece(IMAGES.rayee),
    piece(IMAGES.poteau),
    piece(IMAGES.collier),
  ];
  if (!barre || !rayee || !poteau || !collier) return undefined;
  return {
    barre: teinte(barre, ambiance),
    rayee: teinte(rayee, ambiance),
    poteau: teinte(poteau, ambiance),
    collier: teinte(collier, ambiance),
    profil: kitRailProfil(res, ambiance, lieu),
  };
}

const px = (n: number): number => n * UNITE_PAR_PIXEL;

/** Poteau de `longueur` sous le point q : berceau en haut, platine en bas, fût étiré entre les deux. */
function poteau(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  q: Vec,
  haut: number,
  longueur: number,
) {
  const l = px(img.width);
  const h = img.height;
  const hHaut = Math.round(h * HAUT_FIXE);
  const hBas = h - Math.round(h * BAS_FIXE);
  const x = q.x - l / 2;
  const fut = Math.max(0, longueur - px(hHaut) - px(hBas));
  ctx.drawImage(img, 0, h - hBas, img.width, hBas, x, haut + longueur - px(hBas), l, px(hBas));
  if (fut > 0) ctx.drawImage(img, 0, hHaut, img.width, h - hHaut - hBas, x, haut + px(hHaut), l, fut);
  ctx.drawImage(img, 0, 0, img.width, hHaut, x, haut, l, px(hHaut));
}

interface Surface {
  y: number;
  id: number;
  genre: string;
}

/** La première surface porteuse sous le point (x, y), aussi bas soit-elle, ou null s'il n'y a que le vide. */
function surfaceSous(supports: readonly Trace[], x: number, y: number): Surface | null {
  let meilleur: Surface | null = null;
  for (const t of supports) {
    if (!PORTEURS.has(t.genre)) continue;
    const pts = t.points;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      if ((a.x - x) * (b.x - x) > 0 || a.x === b.x) continue;
      const ys = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
      if (ys > y && (meilleur === null || ys < meilleur.y)) meilleur = { y: ys, id: t.id, genre: t.genre };
    }
  }
  return meilleur;
}

/** Un poteau tous les ECART_POTEAUX, et toujours un près de chaque bout : la barre ne dépasse jamais dans le vide. */
function abscissesDesPoteaux(longueur: number): number[] {
  const res: number[] = [];
  for (let s = PREMIER_POTEAU; s < longueur - PREMIER_POTEAU; s += ECART_POTEAUX) res.push(s);
  const dernier = longueur - PREMIER_POTEAU;
  if (dernier - (res[res.length - 1] ?? -Infinity) > ECART_POTEAUX / 2) res.push(dernier);
  return res;
}

/** La platine recule sur le dessus vu de trois quarts, sauf sur une pièce dessinée de profil. */
const recul = (sol: Surface, appuis: Appuis): number =>
  appuis.rampe && (sol.genre === 'module' || sol.genre === 'plateforme') ? 0 : RECUL_PLATINE;

/** Les poteaux d'une barre descendent jusqu'à ce qui la porte vraiment (calculé une fois). */
export function poteauxDe(t: Trace, appuis: Appuis): Poteau[] {
  const deja = poteauxCalcules.get(t);
  if (deja) return deja;
  const a = t.points[0]!;
  const res: Poteau[] = [];
  for (const s of abscissesDesPoteaux(t.longueur)) {
    const q = t.points[Math.min(t.points.length - 1, Math.round((s / t.longueur) * (t.points.length - 1)))]!;
    const sol = surfaceSous(appuis.supports, q.x, q.y);
    const dansLeMur = sol !== null && appuis.illustres.includes(sol.id);
    const longueur =
      sol === null
        ? (t.appui ?? POTEAU_DEFAUT) - (q.y - a.y)
        : sol.y - q.y + (dansLeMur ? ENFONCE_MUR : -recul(sol, appuis));
    const surRoute = sol !== null && sol.genre === 'sol' && !appuis.rampe;
    if (longueur >= POTEAU_MIN) res.push({ x: q.x, y: q.y, longueur, dansLeMur, surRoute, pied: sol?.y });
  }
  poteauxCalcules.set(t, res);
  return res;
}

function poteaux(
  ctx: CanvasRenderingContext2D,
  liste: readonly Poteau[],
  kit: KitRail,
  epaisseur: number,
  dansLeMur: boolean,
) {
  for (const q of liste)
    if (q.dansLeMur === dansLeMur)
      poteau(ctx, kit.poteau, q, q.y - epaisseur / 2, q.longueur + epaisseur / 2);
}

const epaisseurDe = (t: Trace, kit: KitRail): number =>
  px((t.id % RAYEE_TOUTES === 0 ? kit.rayee : kit.barre).height);

/** Poteaux posés sur les murs : dessinés avant les façades, qui cachent leur pied dans les pierres. */
export function poteauxDansLesMurs(c: Cadre, traces: readonly Trace[], kit: KitRail, appuis: Appuis): void {
  const [x0, x1] = visibleX(c);
  for (const t of traces) {
    if (t.genre !== 'rail' || t.points[t.points.length - 1]!.x < x0 || t.points[0]!.x > x1) continue;
    poteaux(c.ctx, poteauxDe(t, appuis), kit, epaisseurDe(t, kit), true);
  }
}

const motifs = new WeakMap<HTMLCanvasElement, CanvasPattern | null>();

export function motifDe(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement): CanvasPattern | null {
  if (!motifs.has(img)) motifs.set(img, ctx.createPattern(img, 'repeat-x'));
  return motifs.get(img) ?? null;
}

/** Le tube, répété le long de la barre, et un collier à chaque bout. */
function tube(ctx: CanvasRenderingContext2D, t: Trace, img: HTMLCanvasElement, collier: HTMLCanvasElement) {
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  const longueur = Math.hypot(b.x - a.x, b.y - a.y);
  const motif = motifDe(ctx, img);
  if (!motif) return;
  const h = px(img.height);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  motif.setTransform(new DOMMatrix([UNITE_PAR_PIXEL, 0, 0, UNITE_PAR_PIXEL, 0, -h / 2]));
  ctx.fillStyle = motif;
  ctx.fillRect(0, -h / 2, longueur, h);
  const lc = px(collier.width);
  const hc = px(collier.height);
  ctx.drawImage(collier, -lc / 2, -hc / 2, lc, hc);
  ctx.drawImage(collier, longueur - lc / 2, -hc / 2, lc, hc);
  ctx.restore();
}

/** Une barre du kit : poteaux d'abord (jusqu'aux `supports`), puis le tube par-dessus. */
export function railDuKit(ctx: CanvasRenderingContext2D, t: Trace, kit: KitRail, appuis: Appuis): void {
  if (kit.profil && railDeProfil(ctx, t, kit.profil, poteauxDe(t, appuis), appuis)) return;
  const img = t.id % RAYEE_TOUTES === 0 ? kit.rayee : kit.barre;
  poteaux(ctx, poteauxDe(t, appuis), kit, px(img.height), false);
  tube(ctx, t, img, kit.collier);
}
