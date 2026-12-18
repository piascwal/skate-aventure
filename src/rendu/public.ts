/* Le public : des rangées de spectateurs derrière une barrière, aux endroits prévus par le niveau.
   Les passants de la banque sont réduits en gros pixels (look 8 bits) et voilés selon l'ambiance ;
   ils s'agitent, et sautent de joie quand le skateur réussit un combo (ferveur). */
import { type Public } from '../jeu/niveaux/types';
import { type Ressources } from '../moteur/banque';
import { pixelise } from '../moteur/images';
import { hasard } from './fond-outils';
import { type Palette } from './palette';
import { nuance } from './textures';
import { type Cadre, repereMonde, visibleX } from './vue';

/** passants de la banque qui peuvent venir regarder */
const SPECTATEURS = [
  'rocker',
  'fetard',
  'supporter',
  'presse',
  'habitue',
  'influenceur',
  'breaker',
  'etudiant',
  'skateur',
  'roller',
];
const HAUTEUR_PIXELS = 24;
const HAUTEUR = 34;

const caches = new WeakMap<Ressources, Map<string, HTMLCanvasElement[]>>();

function silhouettes(res: Ressources, p: Palette): HTMLCanvasElement[] {
  let parAmbiance = caches.get(res);
  if (!parAmbiance) caches.set(res, (parAmbiance = new Map()));
  const cle = p.proche;
  const deja = parAmbiance.get(cle);
  if (deja) return deja;
  const voile = { couleur: p.proche, force: p.nuit ? 0.45 : 0.25 };
  const liste = SPECTATEURS.flatMap((id) => res.pnjs.get(id)?.images ?? []).map((img) =>
    pixelise(img, HAUTEUR_PIXELS, voile),
  );
  parAmbiance.set(cle, liste);
  return liste;
}

function barriere(c: Cadre, zone: Public, p: Palette): void {
  const ctx = c.ctx;
  zone.ys.forEach((y, i) => {
    const x = zone.x0 + i * zone.pas - zone.pas / 2;
    ctx.fillStyle = '#c8ccd8';
    ctx.fillRect(x, y - 22, zone.pas + 1, 3);
    ctx.fillRect(x, y - 8, zone.pas + 1, 2);
    if (i % 3 === 0) {
      ctx.fillStyle = nuance(p.trait, 0.2);
      ctx.fillRect(x, y - 22, 3, 22);
    }
    const bandeau = Math.floor(i / 10);
    if (i % 10 === 9) return;
    ctx.fillStyle = p.tags[Math.floor(hasard(bandeau + zone.x0) * p.tags.length)]!;
    ctx.fillRect(x, y - 19, zone.pas + 1, 11);
  });
}

function spectateur(
  c: Cadre,
  img: HTMLCanvasElement,
  x: number,
  y: number,
  saut: number,
  sens: number,
): void {
  const h = HAUTEUR;
  const l = (img.width / img.height) * h;
  c.ctx.save();
  c.ctx.translate(x, y - saut);
  c.ctx.scale(sens, 1);
  c.ctx.drawImage(img, -l / 2, -h, l, h);
  c.ctx.restore();
}

function rangee(
  c: Cadre,
  zone: Public,
  gens: HTMLCanvasElement[],
  p: Palette,
  ferveur: number,
  rang: number,
) {
  zone.ys.forEach((y0, i) => {
    const x = zone.x0 + i * zone.pas + rang * 7;
    const n = Math.floor(hasard(x * 0.37 + rang) * 1000);
    const img = gens[n % gens.length]!;
    const envie = ferveur * (0.6 + hasard(n + 3) * 0.6);
    const saut = Math.max(0, Math.sin(c.temps * (7 + hasard(n) * 3) + hasard(n) * 6.28)) * (1 + envie * 9);
    const y = y0 - 4 - rang * 10;
    spectateur(c, img, x, y, saut, hasard(n + 5) < 0.5 ? 1 : -1);
    if (p.nuit && hasard(n + Math.floor(c.temps * 2)) < 0.02) {
      c.ctx.fillStyle = '#ffffff';
      c.ctx.fillRect(x - 1, y - HAUTEUR + 4, 3, 3);
    }
  });
}

/** Le public des zones visibles, au plan de la piste (derrière elle). */
export function dessinePublic(
  c: Cadre,
  publics: readonly Public[],
  res: Ressources,
  p: Palette,
  ferveur: number,
): void {
  const gens = silhouettes(res, p);
  if (!gens.length || !publics.length) return;
  repereMonde(c);
  const [x0, x1] = visibleX(c, 60);
  for (const zone of publics) {
    if (zone.x0 + zone.ys.length * zone.pas < x0 || zone.x0 > x1) continue;
    for (let rang = 1; rang >= 0; rang--) rangee(c, zone, gens, p, ferveur, rang);
    barriere(c, zone, p);
  }
}
