/* La scène du contest, d'après les photos de la mini-rampe du FISE la nuit : une scène noire en hauteur, deux
   courbes gris clair dos à dos, très éclairées, vues un peu d'en haut (la surface a une profondeur, comme les
   sols illustrés), des plateaux noirs où attendent les riders et un cadreur, et devant, une grande structure
   métallique carrée avec sa rangée de projecteurs (pièces de la banque). La rampe, elle, reste dessinée en code. */
import { type Scene } from '../jeu/niveaux/types';
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type Ressources } from '../moteur/banque';
import { bloc, hasard } from './fond-outils';
import { type Humeur, plateauDuJury } from './plateau-jury';
import { type KitPortique, drapeau, portiqueAvant } from './portique';
import { type Cadre, repereMonde } from './vue';

const NOIR = '#0d0d16';
const NOIR_CLAIR = '#1a1a28';
const ACIER = '#8f98b0';
const ACIER_OMBRE = '#454c64';
/** gris de la surface, du haut des courbes (à l'ombre) au fond plat (en pleine lumière) */
const GRIS = ['#5e5e6a', '#777782', '#92929c', '#acacb4', '#c4c3c8'];
/** profondeur apparente de la rampe : le bord du fond est plus haut et rapproché du milieu de sa courbe */
const FUITE = { haut: 20, serre: 0.93 };
const COPING = '#eef0f8';
const EPAISSEUR_SCENE = 34;

/** Point du bord du fond, vu en perspective depuis le milieu `mx` de la courbe. */
const auFond = (p: Vec, mx: number): Vec => ({ x: mx + (p.x - mx) * FUITE.serre, y: p.y - FUITE.haut });

function trace(ctx: CanvasRenderingContext2D, pts: readonly Vec[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

/** Une courbe : son flanc noir, sa surface en bandes de gris selon la lumière, son bord avant clair. */
function courbe(c: Cadre, t: Trace, s: Scene): void {
  const ctx = c.ctx;
  const pts = t.points;
  const a = pts[0]!;
  const b = pts[pts.length - 1]!;
  const mx = (a.x + b.x) / 2;
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i]!;
    const q = pts[i + 1]!;
    const k = (p.y - s.coping) / (s.plancher - s.coping);
    ctx.fillStyle = GRIS[Math.min(GRIS.length - 1, Math.floor(k * GRIS.length))]!;
    trace(ctx, [p, q, auFond(q, mx), auFond(p, mx)]);
    ctx.fill();
  }
  // panneaux de la surface : des joints qui fuient vers le fond
  ctx.strokeStyle = 'rgba(20,20,40,0.22)';
  ctx.lineWidth = 1;
  for (let i = 12; i < pts.length - 6; i += 12) {
    trace(ctx, [pts[i]!, auFond(pts[i]!, mx)]);
    ctx.stroke();
  }
  trace(ctx, [...pts, { x: b.x, y: s.plancher + 3 }, { x: a.x, y: s.plancher + 3 }]);
  ctx.fillStyle = NOIR;
  ctx.fill();
  trace(ctx, pts);
  ctx.strokeStyle = '#3a3a4a';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#dcdce4';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Le coping : un tube d'acier au bord de la courbe, qui fuit vers le fond. */
function coping(c: Cadre, p: Vec, mx: number): void {
  const q = auFond(p, mx);
  const ctx = c.ctx;
  ctx.strokeStyle = ACIER;
  ctx.lineWidth = 3;
  trace(ctx, [p, q]);
  ctx.stroke();
  bloc(ctx, NOIR, p.x - 3, p.y - 3, 6, 6);
  bloc(ctx, COPING, p.x - 2, p.y - 2, 4, 4);
}

/** Un plateau noir : son dessus vu un peu d'en haut, son panneau au bout, son grand flanc. */
function plateau(c: Cadre, s: Scene, bordX: number, finX: number): void {
  const x0 = Math.min(bordX, finX);
  const l = Math.abs(finX - bordX);
  const y = s.coping;
  const cote = Math.sign(finX - bordX);
  bloc(c.ctx, '#23232f', x0 - (cote > 0 ? 0 : 14), y - FUITE.haut - 32, l + 14, 32);
  bloc(c.ctx, '#3a3a4c', x0 - (cote > 0 ? 0 : 14), y - FUITE.haut - 32, l + 14, 2);
  bloc(c.ctx, '#55555f', x0, y - FUITE.haut, l, FUITE.haut);
  bloc(c.ctx, '#6c6c76', x0, y - FUITE.haut, l, 2);
  bloc(c.ctx, NOIR, x0, y, l, s.plancher - y + 3);
  bloc(c.ctx, '#b8b8c2', x0, y - 1, l, 3);
  // panneau du bout, avec la petite courbe où l'on rebondit
  bloc(c.ctx, NOIR, finX - (cote > 0 ? 2 : 14), y - 54, 16, 56);
  bloc(c.ctx, '#3a3a4c', finX - (cote > 0 ? 2 : 14), y - 54, 16, 2);
}

function renvoi(c: Cadre, t: Trace): void {
  trace(c.ctx, t.points);
  c.ctx.strokeStyle = '#b8b8c2';
  c.ctx.lineWidth = 3;
  c.ctx.stroke();
}

/** Drapeaux unis derrière chaque plateau : jaune, noir, jaune. */
function drapeaux(c: Cadre, kit: KitPortique, x0: number, pas: number, y: number): void {
  for (let i = 0; i < 3; i++) drapeau(c.ctx, kit, x0 + i * pas, y - 14, i === 1);
}

/** Ceux qui attendent leur tour sur le plateau de droite (à gauche, c'est le jury), et celui qui les filme. */
const RIDERS = ['contest-rider-skate', 'contest-cadreur', 'contest-rider-bmx', 'contest-rider-trottinette'];
/** pixels de leurs images : axe du corps et ligne des pieds dans la case ; `unite` : unités du monde par pixel */
const CASE_RIDER = { axe: 38, pieds: 92, unite: 0.64 };
/** excitation du public à partir de laquelle ils encouragent, et rythme des encouragements */
const ENCOURAGE = { ferveur: 0.35, rythme: 1.3 };

function riders(c: Cadre, res: Ressources, bordX: number, y: number, ferveur: number): void {
  RIDERS.forEach((id, i) => {
    const encourage = ferveur > ENCOURAGE.ferveur && Math.sin(c.temps * ENCOURAGE.rythme + i * 2.4) > -0.5;
    const img = res.pnjs.get(id)?.images[encourage ? 1 : 0];
    if (!img) return;
    const u = CASE_RIDER.unite;
    const saut = Math.max(0, Math.sin(c.temps * 7 + i * 2)) * ferveur * 6;
    c.ctx.save();
    c.ctx.translate(bordX + 40 + i * 54, y - FUITE.haut + 6 - saut);
    c.ctx.scale(-1, 1);
    c.ctx.drawImage(
      img.source,
      img.sx,
      img.sy,
      img.largeur,
      img.hauteur,
      (img.sx - CASE_RIDER.axe) * u,
      (img.sy - CASE_RIDER.pieds) * u,
      img.largeur * u,
      img.hauteur * u,
    );
    c.ctx.restore();
  });
}

/** Devant de la scène : noir et uni, sans aucun texte. */
function devant(c: Cadre, s: Scene): void {
  bloc(c.ctx, '#08080f', s.x0 - 3000, s.place - 40, s.x1 - s.x0 + 6000, 700);
  const x0 = s.x0 - 120;
  const l = s.x1 - s.x0 + 240;
  bloc(c.ctx, '#2c2c3c', x0, s.plancher + 2, l, 6);
  bloc(c.ctx, NOIR, x0, s.plancher + 8, l, s.place - s.plancher);
  bloc(c.ctx, NOIR_CLAIR, x0, s.plancher + 12, l, EPAISSEUR_SCENE - 10);
}

/** Poutre en treillis entre deux points à la même hauteur, ou poteau en treillis. */
export function treillis(c: Cadre, x: number, y: number, l: number, h: number, u = 1): void {
  const couche = l > h;
  const e = couche ? h : l;
  const n = Math.max(1, Math.round((couche ? l : h) / (e * 1.3)));
  const ctx = c.ctx;
  ctx.strokeStyle = ACIER_OMBRE;
  ctx.lineWidth = 1.5 * u;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const d = (i / n) * (couche ? l : h);
    const bord = i % 2 ? e : 0;
    if (couche) ctx.lineTo(x + d, y + bord);
    else ctx.lineTo(x + bord, y + d);
  }
  ctx.stroke();
  bloc(ctx, ACIER, x, y, couche ? l : 2.5 * u, couche ? 2.5 * u : h);
  if (couche) bloc(ctx, ACIER, x, y + e - 2 * u, l, 2.5 * u);
  else bloc(ctx, ACIER, x + e - 2 * u, y, 2.5 * u, h);
}

/** Projecteurs blancs pendus sous une poutre, avec leur halo. */
export function lampes(c: Cadre, x: number, y: number, l: number, n: number, u = 1): void {
  for (let i = 0; i < n; i++) {
    const lx = x + ((i + 0.5) * l) / n;
    c.ctx.globalAlpha = 0.16 + 0.03 * Math.sin(c.temps * 3 + i * 5);
    bloc(c.ctx, '#cfe0ff', lx - 11 * u, y - 5 * u, 22 * u, 14 * u);
    bloc(c.ctx, '#cfe0ff', lx - 6 * u, y - 9 * u, 12 * u, 22 * u);
    c.ctx.globalAlpha = 1;
    bloc(c.ctx, '#ffffff', lx - 4 * u, y - u, 8 * u, 5 * u);
  }
}

/** Hauteur du portique avant au-dessus des plateaux (plus que les plus hauts sauts), écart de ses tours, échelle. */
const PORTIQUE = { haut: 270, ecart: 60, echelle: 0.7 };

function portique(c: Cadre, kit: KitPortique, s: Scene): void {
  portiqueAvant(c.ctx, kit, {
    gauche: s.x0 - PORTIQUE.ecart,
    droite: s.x1 + PORTIQUE.ecart,
    haut: s.coping - PORTIQUE.haut,
    bas: s.plancher + 6,
    e: PORTIQUE.echelle,
  });
}

/** Tout ce qui porte la piste, et la piste : dessiné avant le skateur. */
export function dessineScene(
  c: Cadre,
  traces: readonly Trace[],
  s: Scene,
  res: Ressources,
  humeur: Humeur,
): void {
  repereMonde(c);
  devant(c, s);
  const kit = res.props.get('contest-portique')?.images;
  if (kit) portique(c, kit, s);
  const rampes = s.rampes.map((id) => traces[id]!);
  const gauche = rampes[0]!.points[0]!.x;
  const droite = rampes[1]!.points.at(-1)!.x;
  if (kit) for (const x of [s.x0 + 8, droite + 60]) drapeaux(c, kit, x, 74, s.coping);
  // l'arête du spine, pleine entre les deux courbes
  const crete = rampes[0]!.points.at(-1)!;
  bloc(c.ctx, NOIR, crete.x, crete.y, rampes[1]!.points[0]!.x - crete.x, s.plancher - crete.y);
  plateau(c, s, gauche, s.x0);
  plateau(c, s, droite, s.x1);
  plateauDuJury(c, res, gauche, s.coping - FUITE.haut, humeur);
  riders(c, res, droite, s.coping, humeur.ferveur);
  for (const id of s.plateaux) renvoi(c, traces[id]!);
  for (const t of rampes) {
    const a = t.points[0]!;
    const b = t.points.at(-1)!;
    courbe(c, t, s);
    coping(c, a, (a.x + b.x) / 2);
    coping(c, b, (a.x + b.x) / 2);
  }
}

/** Graine d'un spectateur : sa place compte, pas l'ordre du dessin. */
export const graine = (i: number, rang: number): number => Math.floor(hasard(i * 7 + rang * 131) * 9973);
