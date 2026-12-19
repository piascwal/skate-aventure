/* Effets visuels (« motion design ») : particules (poussière, étincelles, confettis, éclats d'étoile),
   lignes de vitesse, éclair blanc, voile de couleur, vignette et grain de film. Purement décoratifs :
   ils ne changent rien au jeu. */
import { type Palette } from './palette';
import { Motifs, tuileGrain } from './textures';
import { type Cadre, repereEcran, repereMonde } from './vue';

export type Genre = 'poussiere' | 'etincelle' | 'confetti' | 'eclat' | 'neige';

interface Particule {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vie: number;
  duree: number;
  couleur: string;
  taille: number;
  gravite: number;
}

const COULEURS_CONFETTIS = ['#ff4a6a', '#ffd84a', '#3ae0ff', '#8aff5a', '#ff8a2a', '#ffffff'];
const MAX_PARTICULES = 500;

export class Effets {
  private particules: Particule[] = [];
  /** éclair blanc plein écran (0 à 1) */
  eclair = 0;

  emet(genre: Genre, x: number, y: number, n: number, sens = 0): void {
    for (let i = 0; i < n && this.particules.length < MAX_PARTICULES; i++)
      this.particules.push(cree(genre, x, y, sens));
  }

  maj(dt: number): void {
    for (const p of this.particules) {
      p.vie -= dt;
      p.vy += p.gravite * dt;
      p.vx *= 1 - Math.min(1, 1.5 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particules = this.particules.filter((p) => p.vie > 0);
    this.eclair = Math.max(0, this.eclair - dt * 4);
  }

  dessine(c: Cadre): void {
    repereMonde(c);
    for (const p of this.particules) {
      c.ctx.globalAlpha = Math.min(1, (p.vie / p.duree) * 2);
      c.ctx.fillStyle = p.couleur;
      c.ctx.fillRect(Math.round(p.x), Math.round(p.y), p.taille, p.taille);
    }
    c.ctx.globalAlpha = 1;
  }
}

interface Modele {
  etale: number;
  /** vitesse vers l'arrière du skateur */
  recul: number;
  vxAlea: number;
  vy: number;
  vyAlea: number;
  /** éclatement dans toutes les directions */
  radial: number;
  duree: number;
  couleurs: readonly string[];
  taille: number;
  gravite: number;
}

const m = (x: Partial<Modele> & Pick<Modele, 'duree' | 'couleurs' | 'taille' | 'gravite'>): Modele => ({
  etale: 0,
  recul: 0,
  vxAlea: 0,
  vy: 0,
  vyAlea: 0,
  radial: 0,
  ...x,
});

const MODELES: Record<Genre, Modele> = {
  poussiere: m({
    etale: 16,
    recul: 40,
    vxAlea: 120,
    vy: -20,
    vyAlea: -50,
    duree: 0.5,
    couleurs: ['#d8d0c0', '#b8b0a0'],
    taille: 3,
    gravite: 80,
  }),
  etincelle: m({
    recul: 140,
    vy: -60,
    vyAlea: -140,
    duree: 0.35,
    couleurs: ['#ffe46a', '#ffffff'],
    taille: 2,
    gravite: 700,
  }),
  confetti: m({
    vy: -200,
    vyAlea: -260,
    radial: 260,
    duree: 1.6,
    couleurs: COULEURS_CONFETTIS,
    taille: 3,
    gravite: 420,
  }),
  eclat: m({ radial: 140, duree: 0.4, couleurs: ['#fff6a8', '#ffffff'], taille: 2, gravite: 0 }),
  neige: m({
    etale: 20,
    recul: 60,
    vxAlea: 140,
    vy: -40,
    vyAlea: -90,
    duree: 0.7,
    couleurs: ['#ffffff'],
    taille: 3,
    gravite: 300,
  }),
};

function cree(genre: Genre, x: number, y: number, sens: number): Particule {
  const d = MODELES[genre];
  const a = Math.random() * Math.PI * 2;
  const v = Math.random();
  return {
    x: x + (Math.random() - 0.5) * d.etale,
    y: y - (d.etale ? 2 : 0),
    vx: -sens * d.recul * (1 + v) + (Math.random() - 0.5) * d.vxAlea + Math.cos(a) * d.radial * v,
    vy: d.vy + d.vyAlea * v + Math.sin(a) * d.radial * v,
    vie: d.duree * (0.6 + Math.random() * 0.6),
    duree: d.duree,
    couleur: d.couleurs[Math.floor(Math.random() * d.couleurs.length)]!,
    taille: d.taille,
    gravite: d.gravite,
  };
}

/** Lignes de vitesse sur les bords quand on va très vite (vitesse de 0 à 1). */
export function lignesVitesse(c: Cadre, vitesse: number, sens: number): void {
  if (vitesse < 0.62) return;
  repereEcran(c);
  const force = (vitesse - 0.62) / 0.38;
  c.ctx.fillStyle = '#ffffff';
  c.ctx.globalAlpha = 0.25 * force;
  for (let i = 0; i < 14; i++) {
    const y = ((i * 97 + Math.floor(c.temps * 30) * 53) % 1000) / 1000;
    const l = (60 + ((i * 37) % 80)) * force * c.zoom;
    const x =
      ((((c.temps * 1800 * c.zoom * -sens + i * 211) % (c.largeur + l)) + c.largeur + l) % (c.largeur + l)) -
      l;
    c.ctx.fillRect(Math.round(x), Math.round(y * c.hauteur), Math.round(l), Math.max(1, Math.round(c.zoom)));
  }
  c.ctx.globalAlpha = 1;
}

const grains = new WeakMap<CanvasRenderingContext2D, Motifs>();
const vignettes = new WeakMap<
  CanvasRenderingContext2D,
  { l: number; h: number; nuit: boolean; g: CanvasGradient }
>();

function vignette(c: Cadre, nuit: boolean): CanvasGradient {
  const ctx = c.ctx;
  const v = vignettes.get(ctx);
  if (v && v.l === c.largeur && v.h === c.hauteur && v.nuit === nuit) return v.g;
  const r = Math.hypot(c.largeur, c.hauteur) / 2;
  const g = ctx.createRadialGradient(c.largeur / 2, c.hauteur / 2, r * 0.55, c.largeur / 2, c.hauteur / 2, r);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, nuit ? 'rgba(0,0,10,0.55)' : 'rgba(10,0,20,0.35)');
  vignettes.set(ctx, { l: c.largeur, h: c.hauteur, nuit, g });
  return g;
}

/** Étalonnage de l'image : voile de couleur, vignette sombre sur les bords, grain de film qui bouge. */
export function etalonnage(c: Cadre, p: Palette, eclair = 0, avecGrain = true): void {
  repereEcran(c);
  const ctx = c.ctx;
  ctx.fillStyle = p.voile;
  ctx.fillRect(0, 0, c.largeur, c.hauteur);
  ctx.fillStyle = vignette(c, p.nuit);
  ctx.fillRect(0, 0, c.largeur, c.hauteur);
  let m = grains.get(ctx);
  if (!m) grains.set(ctx, (m = new Motifs(ctx)));
  const grain = avecGrain ? m.motif('grain', () => tuileGrain()) : null;
  if (grain) {
    const k = Math.max(1, Math.round(c.zoom));
    const dx = Math.floor(Math.random() * 128) * k;
    const dy = Math.floor(Math.random() * 128) * k;
    ctx.setTransform(k, 0, 0, k, -dx, -dy);
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, (c.largeur + dx) / k + 1, (c.hauteur + dy) / k + 1);
    ctx.globalAlpha = 1;
    repereEcran(c);
  }
  if (eclair > 0) {
    ctx.fillStyle = `rgba(255,255,255,${eclair * 0.6})`;
    ctx.fillRect(0, 0, c.largeur, c.hauteur);
  }
}
