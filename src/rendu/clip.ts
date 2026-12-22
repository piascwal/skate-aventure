/* Dessin d'un film entre les niveaux (motion design) : fonds animés en gros pixels (lignes de vitesse,
   rayons, trame de BD), cases de BD qui glissent, personnages de la banque, mots qui claquent, volets. */
import {
  type CaseBd,
  type EtatActeur,
  type EtatMot,
  type Fond,
  type ImageClip,
  facile,
} from '../jeu/histoire/clip';
import { type Prise, PRISE_FIXE } from '../jeu/histoire/clip';
import { HAUTEUR_SKATEUR } from '../jeu/reglages';
import { type Anim, type Ressources } from '../moteur/banque';
import { PIXELS_SKATEUR } from './pixels';
import { ecrisTexte, largeurTexte } from './police';
import { dessineImageAnim } from './sprite';

/** surface de scène toujours visible */
const SCENE = { largeur: 320, hauteur: 180 };
const LIGNES_VITESSE = 26;
const RAYONS = 14;
const PAS_TRAME = 12;
const ENTREE_CASE = 0.28;
/** bords des bandes de cinéma, en unités de scène */
const BANDE_HAUT = 80;
const BANDE_BAS = 60;
/** bandes fines des films en 3D : épaisseur, juste de quoi écrire deux lignes en bas */
const BANDE_FINE = { haut: 8, bas: 32 };

export interface Toile {
  ctx: CanvasRenderingContext2D;
  largeur: number;
  hauteur: number;
}

/** unités de scène par pixel de MAT (à l'échelle 1) */
const UNITE_MAT = HAUTEUR_SKATEUR / PIXELS_SKATEUR;
/** le fond suit la caméra moins que les acteurs : il paraît plus loin (relief) */
const PROFONDEUR_FOND = 0.35;
const MARGE_FOND = 40;

/** Pixels du tampon par pixel de MAT : le plus grand entier qui fait tenir 320 × 180. */
function pixelsParMat(t: Toile): number {
  const z = Math.min(t.largeur / SCENE.largeur, t.hauteur / SCENE.hauteur);
  return Math.max(1, Math.floor(z * UNITE_MAT));
}

/** Repère d'une couche vue par la caméra : zoom en paliers entiers (pixels nets), origine au pixel près.
    `profondeur` < 1 : la couche suit moins la caméra (elle est plus loin). */
function repere(t: Toile, n: number, cam: Prise, profondeur: number, decalage = 0): number {
  const zoom = 1 + (cam.zoom - 1) * profondeur;
  const z = Math.max(1, Math.round(n * zoom)) / UNITE_MAT;
  const ox = Math.round(t.largeur / 2 + (decalage - cam.x * profondeur) * z);
  const oy = Math.round(t.hauteur / 2 - cam.y * profondeur * z);
  t.ctx.setTransform(z, 0, 0, z, ox, oy);
  return z;
}

/** Demi-largeur et demi-hauteur visibles, en unités de scène. */
function bords(t: Toile, z: number): { l: number; h: number } {
  return { l: t.largeur / z / 2, h: t.hauteur / z / 2 };
}

function lignesVitesse(ctx: CanvasRenderingContext2D, f: Fond, temps: number, l: number, h: number): void {
  ctx.fillStyle = f.couleurs[1];
  for (let i = 0; i < LIGNES_VITESSE; i++) {
    const y = -h + ((i * 53) % 100) * (h / 50);
    const long = 40 + ((i * 37) % 90);
    const vitesse = 500 + ((i * 71) % 400);
    const x = l - ((temps * vitesse + i * 97) % (2 * l + long));
    ctx.fillRect(Math.round(x), Math.round(y), long, 2 + (i % 3));
  }
}

function rayons(ctx: CanvasRenderingContext2D, f: Fond, temps: number, l: number, h: number): void {
  const r = Math.hypot(l, h) + 20;
  ctx.fillStyle = f.couleurs[1];
  for (let i = 0; i < RAYONS; i++) {
    const a = temps * 0.6 + (i * Math.PI * 2) / RAYONS;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(Math.cos(a) * r, 10 + Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + Math.PI / RAYONS) * r, 10 + Math.sin(a + Math.PI / RAYONS) * r);
    ctx.fill();
  }
}

function trame(ctx: CanvasRenderingContext2D, f: Fond, temps: number, l: number, h: number): void {
  ctx.fillStyle = f.couleurs[1];
  const glisse = (temps * 20) % PAS_TRAME;
  for (let y = -h - PAS_TRAME; y < h + PAS_TRAME; y += PAS_TRAME) {
    for (let x = -l - PAS_TRAME; x < l + PAS_TRAME; x += PAS_TRAME) {
      // les points grossissent en diagonale, façon trame d'imprimerie
      const u = (x + y + 2 * l) / (4 * l);
      const d = Math.max(1, Math.round(1 + u * 5));
      ctx.fillRect(Math.round(x + glisse), Math.round(y + glisse), d, d);
    }
  }
}

function dessineFond(ctx: CanvasRenderingContext2D, f: Fond, temps: number, l: number, h: number): void {
  ctx.fillStyle = f.couleurs[0];
  ctx.fillRect(-l - 10, -h - 10, 2 * l + 20, 2 * h + 20);
  if (f.genre === 'vitesse') lignesVitesse(ctx, f, temps, l, h);
  else if (f.genre === 'rayons') rayons(ctx, f, temps, l, h);
  else if (f.genre === 'trame') trame(ctx, f, temps, l, h);
}

/** Décalage d'une case qui entre en glissant depuis le bas. */
const entreeCase = (c: CaseBd, t: number): number =>
  (1 - facile('rebond', (t - c.debut) / ENTREE_CASE)) * 240;

function chemin(ctx: CanvasRenderingContext2D, c: CaseBd, dy: number): void {
  ctx.beginPath();
  c.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy)));
  ctx.closePath();
}

function animDe(res: Ressources, qui: string, nom: string): Anim | undefined {
  const anims = qui === 'joueur' ? res.anims : res.amis.get(qui);
  return anims?.get(nom);
}

/** Acteur posé au pixel près, à une taille où chaque pixel de MAT fait un nombre entier de pixels. */
function dessineActeur(
  ctx: CanvasRenderingContext2D,
  a: EtatActeur,
  res: Ressources,
  dy: number,
  z: number,
): void {
  const anim = animDe(res, a.qui, a.anim);
  if (!anim) return;
  const n = Math.floor(a.temps * anim.fps);
  const image = a.boucle || anim.loop ? n % anim.frames : Math.min(anim.frames - 1, n);
  const px = Math.round(z * UNITE_MAT);
  const e = Math.max(1, Math.round(a.echelle * px)) / px;
  ctx.save();
  ctx.translate(Math.round(a.x * z) / z, Math.round((a.y + dy) * z) / z);
  ctx.scale(e, e);
  dessineImageAnim(ctx, anim, image, { x: 0, y: 0, angle: (a.angle * Math.PI) / 180, sens: a.sens });
  ctx.restore();
}

function dessineCases(ctx: CanvasRenderingContext2D, img: ImageClip, res: Ressources, z: number): void {
  const cases = img.plan.cases ?? [];
  cases.forEach((c, i) => {
    if (img.t < c.debut) return;
    const dy = entreeCase(c, img.t);
    ctx.save();
    chemin(ctx, c, dy);
    ctx.clip();
    dessineFond(ctx, c.fond, img.t, SCENE.largeur, SCENE.hauteur);
    for (const a of img.acteurs) if (a.cadre === i) dessineActeur(ctx, a, res, dy, z);
    ctx.restore();
    chemin(ctx, c, dy);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1a1a24';
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff2d6';
    ctx.stroke();
  });
}

function dessineMot(ctx: CanvasRenderingContext2D, m: EtatMot, z: number, bas: number): void {
  const k = Math.max(1, Math.round(m.taille * m.echelle * z)) / z;
  const texte = m.texte.slice(0, m.lettres);
  ctx.globalAlpha = Math.max(0, Math.min(1, m.alpha));
  const l = largeurTexte(m.texte, k);
  ecrisTexte(
    ctx,
    texte,
    m.x - l / 2,
    (m.enBas ? bas : 0) + m.y - (7 * k) / 2,
    k,
    m.couleur,
    'gauche',
    m.ombre,
  );
  ctx.globalAlpha = 1;
}

/** Bandes noires de cinéma : la légende s'écrit dans celle du bas. */
function bandeau(ctx: CanvasRenderingContext2D, l: number, h: number, fin: boolean): void {
  const haut = fin ? h - BANDE_FINE.haut : BANDE_HAUT;
  const bas = fin ? h - BANDE_FINE.bas : BANDE_BAS;
  ctx.fillStyle = '#000';
  ctx.fillRect(-l - 10, -h - 10, 2 * l + 20, h - haut + 10);
  ctx.fillRect(-l - 10, bas, 2 * l + 20, h - bas + 10);
}

function volet(t: Toile, v: number): void {
  if (v <= 0) return;
  const ctx = t.ctx;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  // une bande en biais qui balaie l'écran de gauche à droite
  const biais = t.hauteur * 0.4;
  const x = v * (t.largeur + biais);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(x, 0);
  ctx.lineTo(x - biais, t.hauteur);
  ctx.lineTo(0, t.hauteur);
  ctx.fill();
}

/** Une image du film. */
export function dessineClip(t: Toile, img: ImageClip, res: Ressources): void {
  const ctx = t.ctx;
  ctx.imageSmoothingEnabled = false;
  const n = pixelsParMat(t);
  const cam = img.camera;
  // le fond, loin : il suit à peine la caméra
  let z = repere(t, n, cam, PROFONDEUR_FOND, img.secousse);
  const loin = bords(t, z);
  const marge = MARGE_FOND + Math.max(Math.abs(cam.x), Math.abs(cam.y));
  dessineFond(ctx, img.plan.fond, img.t, loin.l + marge, loin.h + marge);
  // les cases et les acteurs, au premier plan
  z = repere(t, n, cam, 1, img.secousse);
  dessineCases(ctx, img, res, z);
  for (const a of img.acteurs) if (a.cadre === undefined) dessineActeur(ctx, a, res, 0, z);
  dessineHabillage(t, {
    mots: img.mots,
    bandeau: img.plan.bandeau ? 'large' : null,
    flash: img.flash,
    volet: img.volet,
  });
}

export interface Habillage {
  mots: readonly EtatMot[];
  bandeau: 'large' | 'fin' | null;
  flash: number;
  volet: number;
  /** dessin posé entre l'image et les mots (viseur, téléphone) */
  dessus?: (c: Calque) => void;
}

/** Repère posé sur l'image : origine au centre, `l` et `h` ses demi-côtés visibles, `k` un pixel net. */
export interface Calque {
  ctx: CanvasRenderingContext2D;
  l: number;
  h: number;
  k: number;
  /** pixels par unité */
  z: number;
}

/** Ce qui se pose sur l'image du film sans bouger avec la caméra : bandes de cinéma, mots, éclair, volet. */
export function dessineHabillage(t: Toile, x: Habillage): void {
  const ctx = t.ctx;
  const z = repere(t, pixelsParMat(t), PRISE_FIXE, 1);
  const { l, h } = bords(t, z);
  if (x.bandeau) bandeau(ctx, l, h, x.bandeau === 'fin');
  x.dessus?.({ ctx, l, h, k: Math.max(1, Math.round(z)) / z, z });
  for (const m of x.mots) dessineMot(ctx, m, z, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (x.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${(x.flash * 0.8).toFixed(3)})`;
    ctx.fillRect(0, 0, t.largeur, t.hauteur);
  }
  volet(t, x.volet);
}
