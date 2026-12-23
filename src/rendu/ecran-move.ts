/* Un move à deux, ou une figure à deux corps, se lit d'abord sur les riders : dès le relais la caméra vient sur eux et ne
   les lâche plus, sans aucun tremblement, le temps qu'on voie le geste. Derrière, le décor s'assombrit et un coup de
   bombe de peinture s'étale (`bombe.ts`) ; en bas, le nom claque. Rien ne passe devant les riders. */
import { type Camera } from '../jeu/camera';
import { type Duo } from '../jeu/duo';
import { type Move } from '../jeu/duo-moves';
import { type Partie } from '../jeu/partie';
import { persoDe } from '../jeu/persos';
import { Bombe } from './bombe';
import { ecrisTexte, largeurTexte } from './police';
import { type Cadre, repereEcran, repereMonde } from './vue';

/** durée du nom (s) */
const NOM = 1.05;
/** la caméra vient sur les riders (s), y reste après le contact, puis repart */
const ENTREE = 0.13;
const TENUE = 0.6;
const RETOUR = 0.4;
/** coup de zoom sur les deux riders */
const ZOOM = 0.5;
/** ce que la caméra vise au-dessus des pieds (u) */
const MILIEU = 30;
/** d'un move à une figure à deux corps, le milieu des deux glisse (par seconde) */
const GLISSE = 14;
/** le nom claque : il arrive plus gros et se tasse (s) */
const CLAQUE = 0.09;
/** le décor derrière eux */
const OMBRE = 0.5;

const sortie = (t: number, debut: number, fin: number): number =>
  Math.max(0, Math.min(1, (fin - t) / (fin - debut)));

const doux = (t: number): number => t * t * (3 - 2 * t);

type Effet = Pick<Move, 'nom' | 'place' | 'ecart' | 'couleur'>;

/** Milieu des deux riders, par rapport au joueur tourné vers la droite. */
const milieu = (m: Effet): number => m.ecart * (m.place === 'face' ? 0.5 : -0.5);

export class EcranMove {
  private move: Effet | null = null;
  private numero = 0;
  private tandem: Duo['tandem'] = null;
  private readonly bombe = new Bombe();
  /** temps réel depuis le contact (s) */
  depuis = 99;
  /** 0 : le cadre du jeu, 1 : la caméra est sur les deux riders */
  private force = 0;
  private centre = 0;

  /** Temps réel. Vrai au moment précis du contact, ou quand ils s'accrochent. */
  maj(d: Duo, dt: number): boolean {
    this.depuis += dt;
    const contact = this.touche(d);
    const arrive = d.move !== null && !d.contact;
    const vise = d.tandem ? 0 : d.move ? milieu(d.move.move) : this.centre;
    if (this.force <= 0) this.centre = vise;
    this.centre += (vise - this.centre) * Math.min(1, GLISSE * dt);
    const pas = arrive || this.depuis < TENUE ? dt / ENTREE : -dt / RETOUR;
    this.force = Math.max(0, Math.min(1, this.force + pas));
    return contact;
  }

  private touche(d: Duo): boolean {
    if (d.tandem !== this.tandem) {
      this.tandem = d.tandem;
      if (d.tandem) return this.montre({ ...d.tandem.def, place: 'cote', ecart: 0 });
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

  /** La caméra va vers eux, zoome un peu, et ne tremble plus. */
  cadre(zoom: number, cam: Camera, p: Partie): { zoom: number; cam: Camera } {
    const k = doux(this.force);
    if (k <= 0) return { zoom, cam };
    const { x, y, sens } = p.skateur.corps;
    return {
      zoom: zoom * (1 + ZOOM * k),
      cam: {
        ...cam,
        x: cam.x + (x + sens * this.centre - cam.x) * k,
        y: cam.y + (y - MILIEU - cam.y) * k,
        secousse: cam.secousse * (1 - k),
      },
    };
  }

  /** Derrière les riders. */
  fond(c: Cadre, p: Partie): void {
    const k = doux(this.force);
    if (k <= 0) return;
    const { ctx } = c;
    repereEcran(c);
    ctx.fillStyle = `rgba(18,8,40,${OMBRE * k})`;
    ctx.fillRect(0, 0, c.largeur, c.hauteur);
    if (!this.move || this.depuis > TENUE + RETOUR) return;
    repereMonde(c);
    const { x, y, sens } = p.skateur.corps;
    ctx.globalAlpha = k;
    this.bombe.dessine(ctx, this.move.couleur, this.depuis, x + sens * this.centre, y - MILIEU);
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
    // dessous : ce que font les planches, ou qui est accroché à qui
    const deux = `${persoDe(d.actif.id).nom} + ${persoDe(d.autre.id).nom}`;
    const qui = this.tandem || !d.jeu ? deux : `+ ${d.jeu.nom}`;
    const petit = Math.max(1, Math.round(place * 0.5));
    ecrisTexte(ctx, qui, c.largeur / 2, y + h / 2 + place * 1.5, petit, '#ffffff', 'centre');
    ctx.globalAlpha = 1;
  }
}
