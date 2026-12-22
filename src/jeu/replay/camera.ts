/* La caméra du replay en 3D. Elle part du cadrage du jeu, puis passe d'une prise à l'autre à chaque figure et
   tourne autour du skateur pendant les grands sauts. Elle le vise toujours ; sur une paroi ou la tête en bas,
   elle se remet presque de face : la piste, qui a une largeur en 3D, ne passe jamais devant lui. */
import { type ImageRalenti } from '../ralenti';
import { lisse } from './lissage';
import { type Saut } from './rythme';

export interface VueReplay {
  x: number;
  /** vers le haut */
  y: number;
  dist: number;
  /** degrés */
  tour: number;
  haut: number;
  roulis: number;
}

type Angle = Pick<VueReplay, 'tour' | 'haut' | 'dist'>;

/** le cadrage du jeu : de face, 330 unités de haut avec un champ de 30° */
const FACE: Angle = { tour: 0, haut: 0, dist: 616 };
const ELAN: Angle = { tour: -36, haut: 9, dist: 430 };
/** une prise par figure, dans cet ordre, en boucle ; tour positif : la caméra est devant le skateur */
const PRISES: readonly Angle[] = [
  { tour: 34, haut: 7, dist: 350 },
  { tour: -30, haut: 17, dist: 400 },
  { tour: 14, haut: 4, dist: 315 },
  { tour: -42, haut: 10, dist: 365 },
  { tour: 40, haut: 20, dist: 405 },
];
const BARRE: Angle = { tour: 42, haut: 9, dist: 330 };
const FIN: Angle = { tour: 0, haut: 13, dist: 560 };
/** demi-tour autour du skateur au sommet d'un grand saut */
const ORBITE = { tour: 50, haut: 6, dist: 340 };
/** on ne change pas de prise plus souvent (s de replay) */
const ECART_PRISES = 0.5;
const REPRISE_FACE = 0.12;
/** à quelle vitesse la caméra rejoint sa prise (par seconde d'écran) */
const DOUCEUR = 2.6;
/** angle maximal de côté : sur le plat, puis sur une paroi */
const COTE_PLAT = 52;
const COTE_PAROI = 16;
const HAUT_PLAFOND = 3;
const MILIEU_CORPS = 26;
/** il est un peu sous le milieu de l'écran : les noms des figures sont au-dessus de lui */
const SOUS_LES_NOMS = 0.085;
const LISSAGE = 0.06;
const DEGRE = Math.PI / 180;

/** À quel point le skateur est sur une paroi ou un plafond (0 : à plat, 1 : vertical et au-delà). */
export function raideur(angle: number): number {
  const a = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
  return Math.max(0, Math.min(1, (a / DEGRE - 25) / 45));
}

interface Prise {
  debut: number;
  angle: Angle;
}

function prises(images: readonly ImageRalenti[], surBarre: (trace: number) => boolean): Prise[] {
  const liste: Prise[] = [];
  let t = 0;
  let derniere = -Infinity;
  let n = 0;
  let fin = 0;
  images.forEach((im, i) => {
    if (im.figure) fin = i;
    if (!liste.length && t >= REPRISE_FACE) liste.push({ debut: i, angle: ELAN });
    if (im.figure && t - derniere >= ECART_PRISES) {
      const barre = im.piste !== undefined && surBarre(im.piste.trace);
      const p = barre ? BARRE : PRISES[n++ % PRISES.length]!;
      liste.push({ debut: i, angle: { ...p, tour: p.tour * im.sens } });
      derniere = t;
    }
    t += im.dt;
  });
  // la dernière figure se regarde encore un instant, puis on recule
  liste.push({ debut: Math.round(fin + (images.length - fin) * 0.6), angle: FIN });
  return liste;
}

export class CameraReplay {
  private readonly xs: number[];
  private readonly ys: number[];
  private readonly raides: number[];
  private readonly prises: Prise[];
  private angle: Angle = FACE;
  private pause = 0;

  constructor(
    private readonly images: readonly ImageRalenti[],
    private readonly grands: readonly Saut[],
    surBarre: (trace: number) => boolean,
  ) {
    const corps = images.map((i) => ({ x: Math.sin(i.angle), y: Math.cos(i.angle) }));
    this.xs = lisse(
      images.map((i, k) => i.x + corps[k]!.x * MILIEU_CORPS),
      images,
      LISSAGE,
    );
    this.ys = lisse(
      images.map((i, k) => -i.y + corps[k]!.y * MILIEU_CORPS),
      images,
      LISSAGE,
    );
    this.raides = lisse(
      images.map((i) => raideur(i.angle)),
      images,
      0.25,
    );
    this.prises = prises(images, surBarre);
  }

  private voulu(i: number): Angle {
    if (this.pause > 0) return { ...FIN, tour: Math.sin(this.pause * 0.9) * 24 };
    const saut = this.grands.find((s) => i >= s.debut && i <= s.fin);
    if (saut) {
      const u = (i - saut.debut) / Math.max(1, saut.fin - saut.debut);
      return { ...ORBITE, tour: ORBITE.tour * (2 * u - 1) * this.images[saut.debut]!.sens };
    }
    return this.prises.filter((p) => i >= p.debut).at(-1)?.angle ?? FACE;
  }

  /** Retour au début : on repart du cadrage du jeu. */
  recommence(): void {
    this.angle = FACE;
    this.pause = 0;
  }

  /** `i` : image du replay ; `dt` : temps d'écran ; `enPause` : fin du replay, le combo est affiché. */
  maj(i: number, dt: number, enPause: boolean): VueReplay {
    this.pause = enPause ? this.pause + dt : 0;
    const v = this.voulu(i);
    const k = 1 - Math.exp(-DOUCEUR * dt);
    const vers = (de: number, a: number) => de + (a - de) * k;
    this.angle = {
      tour: vers(this.angle.tour, v.tour),
      haut: vers(this.angle.haut, v.haut),
      dist: vers(this.angle.dist, v.dist),
    };
    const raide = this.raides[i]!;
    const cote = COTE_PLAT + (COTE_PAROI - COTE_PLAT) * raide;
    const tour = Math.max(-cote, Math.min(cote, this.angle.tour));
    const haut = Math.min(this.angle.haut, 90 + (HAUT_PLAFOND - 90) * raide);
    const { dist } = this.angle;
    return { x: this.xs[i]!, y: this.ys[i]! + dist * SOUS_LES_NOMS, dist, tour, haut, roulis: tour * 0.06 };
  }
}
