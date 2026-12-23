/* Un move à deux, ou une figure à deux corps, se sent à l'écran, même sans vibration (iPhone) : derrière les riders, le décor s'assombrit et une
   étoile d'affiche éclate au point de contact ; en bas, le nom du move claque en grand ; l'image donne un coup de
   zoom. Tout dure un instant et rien ne passe devant les riders. */
import { type Camera } from '../jeu/camera';
import { type Duo } from '../jeu/duo';
import { type Move } from '../jeu/duo-moves';
import { type Partie } from '../jeu/partie';
import { persoDe } from '../jeu/persos';
import { ecrisTexte, largeurTexte } from './police';
import { type Cadre, repereEcran, repereMonde } from './vue';

/** durée de l'étoile, puis du nom (s) */
const ETOILE = 0.5;
const NOM = 0.85;
const RAYON = 92;
const POINTES = 13;
/** coup de zoom sur les deux riders : force, et part du chemin que fait la caméra vers eux */
const ZOOM = 0.32;
const CENTRE = 0.7;
/** le nom claque : il arrive plus gros et se tasse (s) */
const CLAQUE = 0.09;
/** le zoom entre d'un coup (s), puis ressort en douceur */
const ENTREE = 0.05;

const sortie = (t: number, debut: number, fin: number): number =>
  Math.max(0, Math.min(1, (fin - t) / (fin - debut)));

const doux = (t: number): number => t * t * (3 - 2 * t);

/** Étoile à pointes inégales, comme sur une vieille affiche. */
function etoile(ctx: CanvasRenderingContext2D, rayon: number, creux: number, tour: number): void {
  ctx.beginPath();
  for (let i = 0; i < POINTES * 2; i++) {
    const a = tour + (i * Math.PI) / POINTES;
    const r = i % 2 ? rayon * creux : rayon * (i % 4 ? 1 : 0.78);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.fill();
}

type Effet = Pick<Move, 'nom' | 'place' | 'ecart' | 'contact' | 'couleur'>;

/** hauteur du milieu des deux corps, sur une figure à deux corps */
const MILIEU_TANDEM = 28;

export class EcranMove {
  private move: Effet | null = null;
  private numero = 0;
  private tandem: Duo['tandem'] = null;
  /** temps réel depuis le contact (s) */
  depuis = 99;

  /** Vrai au moment précis du contact, ou quand ils s'accrochent. */
  maj(d: Duo, dt: number): boolean {
    this.depuis += dt;
    if (d.tandem !== this.tandem) {
      this.tandem = d.tandem;
      if (d.tandem) return this.montre({ ...d.tandem.def, place: 'cote', ecart: 0, contact: MILIEU_TANDEM });
    }
    if (!d.contact || d.numero === this.numero) return false;
    this.numero = d.numero;
    return d.dernierMove !== null && this.montre(d.dernierMove);
  }

  private montre(m: Effet): true {
    this.move = m;
    this.depuis = 0;
    return true;
  }

  /** Coup de zoom du contact, et la caméra qui va vers eux. */
  cadre(zoom: number, cam: Camera, p: Partie): { zoom: number; cam: Camera } {
    const t = this.depuis;
    const f = Math.min(1, t / ENTREE) * doux(sortie(t, 0.26, 0.6));
    if (f <= 0) return { zoom, cam };
    const { x, y } = p.skateur.corps;
    const k = f * CENTRE;
    return {
      zoom: zoom * (1 + ZOOM * f),
      cam: { ...cam, x: cam.x + (x - cam.x) * k, y: cam.y + (y - 30 - cam.y) * k },
    };
  }

  /** Derrière les riders. */
  fond(c: Cadre, p: Partie): void {
    const m = this.move;
    if (!m || this.depuis > ETOILE) return;
    const { ctx } = c;
    const t = this.depuis;
    const force = sortie(t, ETOILE * 0.55, ETOILE);
    repereEcran(c);
    ctx.fillStyle = `rgba(18,8,40,${0.62 * force})`;
    ctx.fillRect(0, 0, c.largeur, c.hauteur);
    repereMonde(c);
    const { x, y, sens } = p.skateur.corps;
    const avant = m.place === 'face' ? 0.5 : m.place === 'dos' ? -0.5 : 0;
    ctx.save();
    ctx.translate(x + sens * m.ecart * avant, y - m.contact);
    ctx.globalAlpha = force;
    const r = RAYON * (0.35 + 0.65 * Math.min(1, t / 0.07)) * (1 + t * 0.3);
    const tour = Math.floor(t * 14) * 0.11;
    ctx.fillStyle = '#16121f';
    etoile(ctx, r * 1.1, 0.6, tour);
    ctx.fillStyle = m.couleur;
    etoile(ctx, r, 0.58, tour);
    ctx.fillStyle = '#ffffff';
    etoile(ctx, r * 0.68, 0.55, tour + 0.1);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /** Le nom du move, en bas au centre, et qui l'a fait. */
  devant(c: Cadre, d: Duo): void {
    const m = this.move;
    if (!m || this.depuis > NOM) return;
    const t = this.depuis;
    const { ctx } = c;
    repereEcran(c);
    const place = Math.max(
      1,
      Math.floor(Math.min((c.largeur * 0.42) / largeurTexte(m.nom, 1), c.hauteur / 85)),
    );
    const claque = 1 + 0.7 * sortie(t, 0, CLAQUE);
    const taille = place * claque;
    const y = c.hauteur * 0.85;
    ctx.globalAlpha = sortie(t, NOM * 0.8, NOM);
    const l = Math.round(largeurTexte(m.nom, taille) + taille * 12);
    const h = Math.round(taille * 13);
    ctx.fillStyle = '#16121f';
    ctx.fillRect(
      Math.round((c.largeur - l) / 2 - place),
      Math.round(y - h / 2 - place),
      l + place * 2,
      h + place * 2,
    );
    ctx.fillStyle = m.couleur;
    ctx.fillRect(Math.round((c.largeur - l) / 2), Math.round(y - h / 2), l, h);
    ecrisTexte(ctx, m.nom, c.largeur / 2, y - taille * 3.5, taille, '#16121f', 'centre', null);
    const qui = `${persoDe(d.actif.id).nom} + ${persoDe(d.autre.id).nom}`;
    const petit = Math.max(1, Math.round(place * 0.5));
    ecrisTexte(ctx, qui, c.largeur / 2, y + h / 2 + place * 1.5, petit, '#ffffff', 'centre');
    ctx.globalAlpha = 1;
  }
}
