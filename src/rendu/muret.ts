/* Les murets à slider du kit de street (« <lieu>-kit-street ») : une barre droite habillée en muret peint, son arête
   d'acier à la hauteur de la barre, posé sur un socle de béton qui descend jusqu'au sol. */
import { solSous } from '../jeu/geometrie/support';
import { type Trace } from '../jeu/geometrie/trace';
import { type Ressources } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';
import { UNITE_PAR_PIXEL } from './pixels';
import { type Cadre, visibleX } from './vue';

/** ordre des images dans la fiche du kit */
const IMAGES = { gauche: 4, milieu: 5, droite: 6, kicker: 7, socle: 9 } as const;
export type KitStreet = Record<keyof typeof IMAGES, ImageRognee>;

/** le muret descend un peu sous le bord de la piste */
const PIED = 2;
const HAUTEUR_DEFAUT = 40;

export function kitStreet(res: Ressources, lieu: string | undefined): KitStreet | undefined {
  const images = lieu ? res.props.get(`${lieu}-kit-street`)?.images : undefined;
  if (!images) return undefined;
  const kit: Partial<KitStreet> = {};
  for (const [nom, i] of Object.entries(IMAGES)) {
    if (!images[i]) return undefined;
    kit[nom as keyof KitStreet] = images[i];
  }
  return kit as KitStreet;
}

/** Une pièce répétée de x0 à x1 (la dernière coupée), à partir de la hauteur y. */
function repete(c: Cadre, img: ImageRognee, x0: number, x1: number, y: number, h: number): void {
  const l = img.largeur * UNITE_PAR_PIXEL;
  for (let x = x0; x < x1 - 0.1; x += l) {
    const part = Math.min(l, x1 - x);
    const sl = part / UNITE_PAR_PIXEL;
    c.ctx.drawImage(img.source, img.sx, img.sy, sl, h / UNITE_PAR_PIXEL, x, y, part + 0.4, h);
  }
}

export function muretDuKit(c: Cadre, t: Trace, kit: KitStreet, supports: readonly Trace[]): void {
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  const [v0, v1] = visibleX(c);
  if (b.x < v0 || a.x > v1) return;
  const bas = (solSous(supports, (a.x + b.x) / 2, a.y) ?? a.y + HAUTEUR_DEFAUT) + PIED;
  const h = Math.min(kit.milieu.hauteur * UNITE_PAR_PIXEL, bas - a.y);
  const hSocle = kit.socle.hauteur * UNITE_PAR_PIXEL;
  for (let y = a.y + h; y < bas; y += hSocle) repete(c, kit.socle, a.x, b.x, y, Math.min(hSocle, bas - y));
  if (a.y + h < bas) {
    c.ctx.fillStyle = '#4a3a4c';
    c.ctx.fillRect(a.x, a.y + h, b.x - a.x, 1.3);
  }
  const lg = kit.gauche.largeur * UNITE_PAR_PIXEL;
  const ld = kit.droite.largeur * UNITE_PAR_PIXEL;
  repete(c, kit.milieu, a.x + lg, b.x - ld, a.y, h);
  repete(c, kit.gauche, a.x, a.x + lg, a.y, h);
  repete(c, kit.droite, b.x - ld, b.x, a.y, h);
}
