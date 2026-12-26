/* Le public : des rangées de spectateurs derrière une barrière, aux endroits prévus par le niveau.
   Les passants de la banque sont réduits en gros pixels (look 8 bits) et voilés selon l'ambiance ;
   ils s'agitent, et sautent de joie quand le skateur réussit un combo (ferveur). */
import { type Public } from '../jeu/niveaux/types';
import { type Ressources } from '../moteur/banque';
import { type ImageRognee, pixelise } from '../moteur/images';
import { hasard } from './fond-outils';
import { type Palette } from './palette';
import { barrieresIllustrees } from './barrieres';
import { UNITE_PAR_PIXEL } from './pixels';
import { nuance } from './textures';
import { PROFONDEUR_SOL } from './sol-illustre';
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

function barriere(c: Cadre, zone: Public, p: Palette, sobre = false): void {
  const ctx = c.ctx;
  zone.ys.forEach((y1, i) => {
    const y = sobre ? y1 - PROFONDEUR_SOL : y1;
    const x = zone.x0 + i * zone.pas - zone.pas / 2;
    ctx.fillStyle = sobre ? p.trait : '#c8ccd8';
    ctx.fillRect(x, y - 22, zone.pas + 1, 3);
    ctx.fillRect(x, y - 8, zone.pas + 1, 2);
    if (sobre) {
      ctx.fillStyle = '#e0656a';
      ctx.fillRect(x, y - 23, zone.pas + 1, 1);
      for (let b = 0; b < zone.pas; b += 4) ctx.fillRect(x + b, y - 19, 1, 11);
    }
    if (i % 3 === 0) {
      ctx.fillStyle = nuance(p.trait, 0.2);
      ctx.fillRect(x, y - 22, 3, 22);
    }
    if (sobre) return;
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

/** Spectateurs illustrés du lieu (banque : « public-* », variantes regarde et crie). */
export const PUBLIC_ILLUSTRE: Record<string, readonly string[]> = {
  port: ['public-ado', 'public-filmeuse', 'public-pecheur', 'public-tatoue'],
  ville: ['public-employe', 'public-livreuse', 'public-papi', 'public-skateuse'],
  hangar: ['public-dj', 'public-enfant', 'public-gardien', 'public-rideuse'],
  'san-francisco': ['public-employe', 'public-livreuse', 'public-touriste', 'public-skateuse'],
  'big-one': ['public-ado', 'public-filmeuse', 'public-dj', 'public-enfant'],
  plage: ['public-surfeuse', 'public-sauveteur', 'public-glacier', 'public-touriste'],
  fise: ['public-fise-bob', 'public-fise-casque', 'public-fise-papa', 'public-fise-photographe'],
};

/** riders du public (skate, rollers, trottinettes, BMX), venus voir le skateur dans tous les lieux */
export const RIDERS = [
  'public-rider-skate-bleu',
  'public-rider-skate-dreads',
  'public-rider-skate-casquette',
  'public-rider-skate-bonnet',
  'public-rider-roller-patineuse',
  'public-rider-roller-chemise',
  'public-rider-roller-casque',
  'public-rider-roller-sac',
  'public-rider-trottinette-turquoise',
  'public-rider-trottinette-rouge',
  'public-rider-bmx-turquoise',
  'public-rider-bmx-orange',
];
/** part des places du public prises par les riders ; au FISE, presque tout le monde roule */
const PART_RIDERS = 0.3;
const PART_RIDERS_FISE = 0.5;

type Spectateur = { regarde: ImageRognee; crie: ImageRognee };
/** les gens du lieu, les riders, et la part des places que prennent les riders */
type Gens = { lieu: Spectateur[]; riders: Spectateur[]; part: number };
/** un spectateur illustré tous les ECART_ILLUSTRE emplacements (ils sont plus larges que les silhouettes) */
const ECART_ILLUSTRE = 4;

function spectateurs(res: Ressources, ids: readonly string[]): Spectateur[] {
  return ids.flatMap((id) => {
    const [regarde, crie] = res.pnjs.get(id)?.images ?? [];
    return regarde && crie ? [{ regarde, crie }] : [];
  });
}

const illustres = (res: Ressources, lieu: string): Gens => ({
  lieu: spectateurs(res, PUBLIC_ILLUSTRE[lieu] ?? PUBLIC_ILLUSTRE.port!),
  riders: spectateurs(res, RIDERS),
  part: lieu === 'fise' ? PART_RIDERS_FISE : PART_RIDERS,
});

/** Les gens du lieu, et de temps en temps un rider. */
function choisit(gens: Gens, n: number): Spectateur {
  const riders = gens.riders.length > 0 && hasard(n + 7) < gens.part;
  const liste = riders ? gens.riders : gens.lieu;
  return liste[n % liste.length]!;
}

/** Des spectateurs illustrés, au pixel près ; ils crient et sautent quand le public s'enflamme. */
function rangeeIllustree(c: Cadre, zone: Public, gens: Gens, ferveur: number, rang: number): void {
  zone.ys.forEach((y0, i) => {
    if ((i + rang * 2) % ECART_ILLUSTRE) return;
    const x = zone.x0 + i * zone.pas + rang * 9;
    const n = Math.floor(hasard(x * 0.37 + rang) * 1000);
    const g = choisit(gens, n);
    const envie = ferveur * (0.5 + hasard(n + 3) * 0.8);
    const crie = envie > 0.35 || Math.sin(c.temps * 0.7 + n) > 0.93;
    const img = crie ? g.crie : g.regarde;
    const saut = crie ? Math.max(0, Math.sin(c.temps * (8 + hasard(n) * 3) + n)) * (2 + envie * 8) : 0;
    const l = img.largeur * UNITE_PAR_PIXEL;
    const h = img.hauteur * UNITE_PAR_PIXEL;
    const y = y0 - PROFONDEUR_SOL - rang * 8 - saut;
    c.ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, x - l / 2, y - h, l, h);
  });
}

/** Le public des zones visibles, au plan de la piste (derrière elle). */
export function dessinePublic(
  c: Cadre,
  publics: readonly Public[],
  res: Ressources,
  p: Palette,
  ferveur: number,
  lieu = 'port',
): void {
  const vrais = illustres(res, lieu);
  const gens = vrais.lieu.length ? [] : silhouettes(res, p);
  if ((!gens.length && !vrais.lieu.length) || !publics.length) return;
  repereMonde(c);
  const [x0, x1] = visibleX(c, 60);
  for (const zone of publics) {
    if (zone.x0 + zone.ys.length * zone.pas < x0 || zone.x0 > x1) continue;
    for (let rang = 1; rang >= 0; rang--)
      if (vrais.lieu.length) rangeeIllustree(c, zone, vrais, ferveur, rang);
      else rangee(c, zone, gens, p, ferveur, rang);
    if (!barrieresIllustrees(c, zone, res, lieu, PROFONDEUR_SOL)) barriere(c, zone, p, vrais.lieu.length > 0);
  }
}

/** Un spectateur pour le replay en 3D : ses pieds, son rang (0 : devant), ses deux images et sa taille. */
export interface PlacePublic {
  x: number;
  y: number;
  rang: number;
  regarde: ImageRognee;
  crie: ImageRognee;
  /** taille d'un pixel de l'image, en unités */
  unite: number;
  graine: number;
}

const enImage = (c: HTMLCanvasElement): ImageRognee => ({
  source: c,
  sx: 0,
  sy: 0,
  largeur: c.width,
  hauteur: c.height,
});

/** Les spectateurs entre x0 et x1, aux mêmes places et avec les mêmes têtes que dans le jeu. */
export function placesDuPublic(
  publics: readonly Public[],
  res: Ressources,
  p: Palette,
  lieu: string | undefined,
  [x0, x1]: readonly [number, number],
): PlacePublic[] {
  const lieux = illustres(res, lieu ?? 'port');
  const gens = lieux.lieu.length ? [] : silhouettes(res, p);
  if (!gens.length && !lieux.lieu.length) return [];
  return publics.flatMap((zone) =>
    [0, 1].flatMap((rang) =>
      zone.ys.flatMap((y, i): PlacePublic[] => {
        const x = zone.x0 + i * zone.pas + rang * (lieux.lieu.length ? 9 : 7);
        if (x < x0 || x > x1) return [];
        const graine = Math.floor(hasard(x * 0.37 + rang) * 1000);
        if (!lieux.lieu.length) {
          if (i % 2) return [];
          const img = enImage(gens[graine % gens.length]!);
          return [{ x, y, rang, regarde: img, crie: img, unite: HAUTEUR / img.hauteur, graine }];
        }
        if ((i + rang * 2) % ECART_ILLUSTRE) return [];
        return [{ x, y, rang, ...choisit(lieux, graine), unite: UNITE_PAR_PIXEL, graine }];
      }),
    ),
  );
}
