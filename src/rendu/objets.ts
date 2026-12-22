/* Dessin des objets du niveau : décors de la banque, étoiles, ressorts, boosters, balises, arrivée,
   passants et pigeons. */
import { dessineArche } from './arche';
import { huitBits } from './huit-bits';
import { UNITE_PAR_PIXEL } from './pixels';
import { type Decor } from '../jeu/niveaux/types';
import { type Objets } from '../jeu/objets';
import { type Ressources } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';
import { type Cadre, ECHELLE_BANQUE, repereMonde, visibleX } from './vue';

const TAILLE_ETOILE = 20;

/** Dessine une image rognée, posée sur (x, y) par le milieu de sa base, à la largeur voulue. */
/** un gros pixel de MAT, en unités du monde (48 u de haut pour 41 pixels) : grille commune des sprites */
const UNITE_PAR_PIXEL_ART = 48 / 41;
const LARGEUR_PIGEON = 26;

function posee(
  ctx: CanvasRenderingContext2D,
  img: ImageRognee,
  x: number,
  y: number,
  largeur: number,
  sens = 1,
  coupe = 1,
) {
  const h = (img.hauteur / img.largeur) * largeur;
  const l = largeur * coupe;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sens, 1);
  ctx.drawImage(img.source, img.sx, img.sy, img.largeur * coupe, img.hauteur, -l / 2, -h, l, h);
  ctx.restore();
}

/** Plan d'un décor : au loin (parallaxe), façade derrière la piste, ou devant au plan du skateur. */
export type PlanDecor = 'lointain' | 'facade' | 'devant';

const planDe = (d: Decor): PlanDecor =>
  d.fond !== undefined ? 'facade' : d.profondeur < 1 ? 'lointain' : 'devant';

export function dessineDecors(c: Cadre, decors: readonly Decor[], res: Ressources, plan: PlanDecor): void {
  for (const d of decors) {
    if (planDe(d) !== plan) continue;
    const prop = res.props.get(d.prop);
    const img = prop?.images[Math.min(d.variante, prop.images.length - 1)];
    if (!prop || !img) continue;
    const xEcran = c.largeur / 2 + (d.x - c.cam.x) * c.zoom * d.profondeur;
    if (xEcran < -c.largeur * 2 || xEcran > c.largeur * 3) continue;
    repereMonde(c, d.profondeur);
    const largeur = d.largeur ?? prop.largeur * ECHELLE_BANQUE * d.echelle;
    posee(c.ctx, img, d.x, d.y, largeur, 1, d.coupe);
  }
  repereMonde(c);
}

function etoile(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  x: number,
  y: number,
  t: number,
  k = 1,
) {
  const l = TAILLE_ETOILE * k * Math.max(0.15, Math.abs(Math.cos(t * 3 + x * 0.01)));
  ctx.drawImage(img, x - l / 2, y - (TAILLE_ETOILE * k) / 2 + Math.sin(t * 4 + x) * 2, l, TAILLE_ETOILE * k);
}

function etoiles(c: Cadre, o: Objets, img: CanvasImageSource): void {
  const [x0, x1] = visibleX(c, 40);
  for (const e of o.etoiles) if (!e.prise && e.x > x0 && e.x < x1) etoile(c.ctx, img, e.x, e.y, c.temps);
  for (const e of o.perdues) {
    if (e.vie < 1 && Math.floor(e.vie * 12) % 2) continue;
    etoile(c.ctx, img, e.x, e.y, c.temps * 3, 0.8);
  }
}

function boosts(c: Cadre, o: Objets): void {
  const ctx = c.ctx;
  for (const b of o.boosts) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.scale(b.sens, 1);
    const clignote = Math.floor(c.temps * 8) % 3;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === clignote ? '#fff36a' : '#f0a020';
      ctx.beginPath();
      ctx.moveTo(-20 + i * 12, -4);
      ctx.lineTo(-12 + i * 12, -10);
      ctx.lineTo(-20 + i * 12, -16);
      ctx.lineTo(-16 + i * 12, -10);
      ctx.fill();
    }
    ctx.restore();
  }
}

function balises(c: Cadre, o: Objets, res: Ressources): void {
  const lampe = res.props.get('lampadaire')?.images[0];
  for (const b of o.balises) {
    if (lampe) posee(c.ctx, lampe, b.x, b.y, 15 * ECHELLE_BANQUE * 1.2);
    c.ctx.fillStyle = b.active ? '#6cff8a' : '#ff5a5a';
    c.ctx.globalAlpha = 0.35 + 0.15 * Math.sin(c.temps * 6);
    c.ctx.fillRect(b.x - 10, b.y - 84, 20, 20);
    c.ctx.globalAlpha = 1;
  }
}

function ressorts(c: Cadre, o: Objets, res: Ressources): void {
  const img = res.props.get('trampoline-metal')?.images[0];
  if (!img) return;
  for (const r of o.ressorts) {
    const ecrase = r.depuis < 0.15 ? 0.6 : 1;
    c.ctx.save();
    c.ctx.translate(r.x, r.y);
    c.ctx.rotate(r.angle);
    c.ctx.scale(1, ecrase);
    posee(c.ctx, img, 0, 0, 40);
    c.ctx.restore();
  }
}

function passants(c: Cadre, o: Objets, res: Ressources): void {
  for (const p of o.pnjs) {
    const fiche = res.pnjs.get(p.genre);
    const img = fiche?.images[0];
    if (!fiche || !img) continue;
    c.ctx.save();
    c.ctx.translate(p.x, p.y);
    c.ctx.rotate(p.ko > 0 ? -p.sens * 1.4 : p.angle);
    const hauteur = fiche.hauteur * ECHELLE_BANQUE;
    const art = huitBits(img, hauteur / UNITE_PAR_PIXEL_ART);
    posee(c.ctx, art, 0, 0, (art.largeur / art.hauteur) * hauteur, p.sens);
    c.ctx.restore();
  }
  const pigeon = res.pnjs.get('pigeon');
  for (const p of o.pigeons) {
    const img = pigeon?.images[p.variante % (pigeon?.images.length ?? 1)];
    if (!img) continue;
    const art = huitBits(img, ((img.hauteur / img.largeur) * LARGEUR_PIGEON) / UNITE_PAR_PIXEL_ART);
    posee(c.ctx, art, p.x, p.y, LARGEUR_PIGEON, p.envol ? Math.sign(p.vx) || 1 : -1);
  }
}

/** Couleur de l'arche dessinée en code, dans les lieux où celle du festival n'a rien à faire. */
const ARCHES: Partial<Record<string, string>> = {
  port: '#f6965e',
  ville: '#c8323c',
  'san-francisco': '#d8482e',
  'big-one': '#ffe14a',
};

export function dessineObjets(
  c: Cadre,
  o: Objets,
  res: Ressources,
  etoileDoree: CanvasImageSource | null,
  /** un run chronométré n'a pas de ligne d'arrivée */
  avecArrivee = true,
  /** un lieu qui a son arche (« <lieu>-arche », à sa taille d'illustration) la met à l'arrivée */
  lieu?: string,
): void {
  repereMonde(c);
  const archeDuLieu = lieu ? res.props.get(`${lieu}-arche`)?.images[0] : undefined;
  const enCode = lieu === undefined ? undefined : ARCHES[lieu];
  const arche = archeDuLieu ?? (enCode ? undefined : res.props.get('arche-fise')?.images[0]);
  const largeur = archeDuLieu ? archeDuLieu.largeur * UNITE_PAR_PIXEL : 100 * ECHELLE_BANQUE * 0.8;
  if (arche && avecArrivee) posee(c.ctx, arche, o.arrivee.x, o.arrivee.y, largeur);
  else if (enCode && avecArrivee) dessineArche(c.ctx, o.arrivee.x, o.arrivee.y, enCode);
  boosts(c, o);
  balises(c, o, res);
  ressorts(c, o, res);
  passants(c, o, res);
  if (etoileDoree) etoiles(c, o, etoileDoree);
}
