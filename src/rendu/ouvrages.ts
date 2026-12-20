/* Ouvrages du port (lieu illustré), dessinés pour qu'on lise tout de suite ce qui se roule :
   - les passerelles ont un tablier de quai (même dessus violet à tirets jaunes que le quai), une poutre
     en treillis et des piliers : on voit une route, pas une barre de slide ;
   - les loopings sont une roue de skate géante : bandage en uréthane, rayons, roulement au centre,
     ampoules qui clignotent, pieds plantés dans le quai. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { PROFONDEUR_SOL } from './sol-illustre';
import { type Cadre } from './vue';

const ENCRE = '#1a1020';
const DESSUS = '#6e4560';
const DESSUS_FOND = '#4e2e48';
const TRANCHE = '#553450';
/** dessus du couronnement d'un mur, vu de trois quarts, et longueur sur laquelle la passerelle s'élargit */
const COURONNEMENT = 4;
const EVASEMENT = 160;
const LISERE = '#a8687a';
const TIRET = '#f2c14e';
const POUTRE = '#3d2650';
const ACIER = '#2a1a36';
const REFLET = '#e0656a';
/** tablier (dessus roulable), poutre, treillis, en unités du monde sous la surface */
const TABLIER = 8;
const POUTRE_BAS = 14;
const TREILLIS_BAS = 30;
const PAS_TREILLIS = 24;
const ECART_PILIERS = 170;
const HAUTEUR_PILIER = 300;

function chemin(ctx: CanvasRenderingContext2D, pts: readonly Vec[], dy = 0): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y + dy) : ctx.moveTo(p.x, p.y + dy)));
}

/** Bande entre deux décalages verticaux de la surface. */
function bande(
  ctx: CanvasRenderingContext2D,
  pts: readonly Vec[],
  haut: number,
  bas: number,
  couleur: string,
) {
  chemin(ctx, pts, haut);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i]!.x, pts[i]!.y + bas);
  ctx.closePath();
  ctx.fillStyle = couleur;
  ctx.fill();
}

/** Points le long de la surface, tous les `pas` (abscisse curviligne). */
function lePasDe(t: Trace, pas: number, f: (q: Vec, s: number) => void): void {
  for (let s = pas / 2; s < t.longueur; s += pas) {
    const k = (s / t.longueur) * (t.points.length - 1);
    const a = t.points[Math.floor(k)]!;
    const b = t.points[Math.min(t.points.length - 1, Math.ceil(k))]!;
    const r = k - Math.floor(k);
    f({ x: a.x + (b.x - a.x) * r, y: a.y + (b.y - a.y) * r }, s);
  }
}

function piliers(ctx: CanvasRenderingContext2D, t: Trace): void {
  lePasDe(t, ECART_PILIERS, (q) => {
    ctx.fillStyle = ACIER;
    ctx.fillRect(q.x - 4, q.y + TREILLIS_BAS, 8, HAUTEUR_PILIER);
    ctx.fillStyle = REFLET;
    ctx.fillRect(q.x + 2, q.y + TREILLIS_BAS, 1, HAUTEUR_PILIER);
  });
}

function treillis(ctx: CanvasRenderingContext2D, t: Trace): void {
  ctx.strokeStyle = ACIER;
  ctx.lineWidth = 3;
  chemin(ctx, t.points, TREILLIS_BAS);
  ctx.stroke();
  ctx.beginPath();
  let haut = true;
  lePasDe(t, PAS_TREILLIS, (q) => {
    ctx.lineTo(q.x, q.y + (haut ? POUTRE_BAS : TREILLIS_BAS));
    haut = !haut;
  });
  ctx.stroke();
}

/** Profondeur du dessus au point i : au départ d'un mur, celle de son couronnement, qui s'élargit. */
function profondeurA(t: Trace, s: number): number {
  if (!t.depuisMur) return PROFONDEUR_SOL;
  return Math.min(PROFONDEUR_SOL, COURONNEMENT + ((PROFONDEUR_SOL - COURONNEMENT) * s) / EVASEMENT);
}

/** Dessus du tablier vu de trois quarts (comme le quai) : on y pose les pieds des barres. */
function dessusTablier(ctx: CanvasRenderingContext2D, t: Trace): void {
  const pts = t.points;
  const arriere = pts.map((q, i) => ({ x: q.x, y: q.y - profondeurA(t, t.cumul[i]!) }));
  chemin(ctx, arriere);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  ctx.closePath();
  ctx.fillStyle = DESSUS;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = DESSUS_FOND;
  chemin(ctx, arriere, 1);
  ctx.stroke();
  ctx.fillStyle = TIRET;
  lePasDe(t, 18, (q, s) => {
    if (Math.floor(s / 18) % 2 === 0) ctx.fillRect(q.x - 4, q.y - profondeurA(t, s) / 2 - 1, 8, 2);
  });
}

/** Passerelle : piliers, treillis, poutre rivetée, tablier de quai à tirets jaunes. */
export function passerelle(c: Cadre, t: Trace): void {
  const ctx = c.ctx;
  const pts = t.points;
  piliers(ctx, t);
  treillis(ctx, t);
  bande(ctx, pts, TABLIER, POUTRE_BAS, POUTRE);
  ctx.fillStyle = '#8a5a78';
  lePasDe(t, 22, (q) => ctx.fillRect(q.x, q.y + TABLIER + 2, 2, 2));
  // tranche du tablier, puis son dessus vu de trois quarts (comme le quai) : on y pose les pieds des barres
  bande(ctx, pts, 0, TABLIER, TRANCHE);
  dessusTablier(ctx, t);
  ctx.lineWidth = 2;
  ctx.strokeStyle = ENCRE;
  chemin(ctx, pts, POUTRE_BAS);
  ctx.stroke();
  chemin(ctx, pts);
  ctx.stroke();
  ctx.strokeStyle = LISERE;
  chemin(ctx, pts, 1);
  ctx.stroke();
}

const BANDAGE = '#f0c890';
const BANDAGE_OMBRE = '#c98a5a';
const EPAISSEUR_ROUE = 26;
const RAYONS = 6;
const AMPOULES = 16;

function centreDe(pts: readonly Vec[]): { c: Vec; r: number } {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const c = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  return { c, r: (Math.max(...ys) - Math.min(...ys)) / 2 };
}

function anneau(ctx: CanvasRenderingContext2D, c: Vec, r: number, l: number, couleur: string): void {
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = couleur;
  ctx.lineWidth = l;
  ctx.stroke();
}

/** Moyeu, rayons et pieds de la roue (derrière la piste). */
function structure(ctx: CanvasRenderingContext2D, c: Vec, r: number): void {
  ctx.fillStyle = ACIER;
  for (const cote of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(c.x + cote * r * 0.2, c.y);
    ctx.lineTo(c.x + cote * r * 0.95, c.y + r + 40);
    ctx.lineTo(c.x + cote * r * 0.75, c.y + r + 40);
    ctx.closePath();
    ctx.fill();
  }
  ctx.lineWidth = 6;
  for (let i = 0; i < RAYONS; i++) {
    const a = (i * Math.PI * 2) / RAYONS + Math.PI / 6;
    ctx.strokeStyle = i % 2 ? POUTRE : ACIER;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = '#4a4458';
  ctx.fill();
  anneau(ctx, c, r * 0.2, 4, '#b8bccb');
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = ENCRE;
  ctx.fill();
}

/** Looping : roue de skate géante. Le skateur roule à l'intérieur du bandage. */
export function looping(c: Cadre, pts: readonly Vec[]): void {
  const ctx = c.ctx;
  const { c: m, r } = centreDe(pts);
  structure(ctx, m, r);
  const milieu = r + EPAISSEUR_ROUE / 2;
  anneau(ctx, m, milieu, EPAISSEUR_ROUE + 4, ENCRE);
  anneau(ctx, m, milieu, EPAISSEUR_ROUE, BANDAGE);
  anneau(ctx, m, milieu + EPAISSEUR_ROUE / 4, EPAISSEUR_ROUE / 2, BANDAGE_OMBRE);
  anneau(ctx, m, r + 1, 2, '#fff6dc');
  for (let i = 0; i < AMPOULES; i++) {
    const a = (i * Math.PI * 2) / AMPOULES;
    const allume = Math.floor(c.temps * 6 + i) % 3 === 0;
    ctx.fillStyle = allume ? '#fff2a0' : '#c4343c';
    const d = r + EPAISSEUR_ROUE * 0.55;
    ctx.fillRect(Math.round(m.x + Math.cos(a) * d) - 2, Math.round(m.y + Math.sin(a) * d) - 2, 4, 4);
  }
}

const CONTENEURS = [
  ['#c4343c', '#8a2030'],
  ['#2f8f9a', '#1d5a66'],
  ['#e08a2c', '#a85a1a'],
] as const;
const HAUTEUR_CAISSE = 30;
const CABLE = 900;
const ELINGUE = 26;

/** Conteneur suspendu au câble d'une grue (les ressorts de la tour sont posés dessus). */
export function caisse(c: Cadre, t: Trace): void {
  const ctx = c.ctx;
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  const milieu = (a.x + b.x) / 2;
  const crochet = a.y - ELINGUE;
  ctx.fillStyle = ENCRE;
  ctx.fillRect(milieu - 1, crochet - CABLE, 3, CABLE);
  ctx.strokeStyle = ENCRE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x + 4, a.y);
  ctx.lineTo(milieu, crochet);
  ctx.lineTo(b.x - 4, b.y);
  ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(milieu - 4, crochet - 4, 8, 6);
  const [clair, sombre] = CONTENEURS[t.id % CONTENEURS.length]!;
  ctx.fillStyle = ENCRE;
  ctx.fillRect(a.x - 2, a.y - 2, b.x - a.x + 4, HAUTEUR_CAISSE + 4);
  ctx.fillStyle = clair;
  ctx.fillRect(a.x, a.y, b.x - a.x, HAUTEUR_CAISSE);
  ctx.fillStyle = sombre;
  for (let x = a.x + 4; x < b.x - 2; x += 7) ctx.fillRect(x, a.y + 3, 2, HAUTEUR_CAISSE - 6);
  ctx.fillRect(a.x, a.y + HAUTEUR_CAISSE - 3, b.x - a.x, 3);
  ctx.fillStyle = '#fff6dc';
  ctx.fillRect(a.x, a.y, b.x - a.x, 2);
}
