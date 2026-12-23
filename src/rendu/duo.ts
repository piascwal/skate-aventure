/* Le duo à l'écran. Au relais, celui qui arrive file de sa place à celle du joueur, l'autre s'écarte : ils se croisent
   en se tapant dans la main. Ils volent ensuite côte à côte jusqu'à la réception, puis l'autre reprend sa place
   derrière. Seul le dessin bouge : la physique et la caméra restent sur le joueur. */
import { type Pose, poseFigure } from '../jeu/animation';
import { type Duo } from '../jeu/duo';
import { borne, rapprocheAngle } from '../jeu/geometrie/vecteur';
import { type Partie } from '../jeu/partie';
import { type Suiveur } from '../jeu/suiveur';
import { dureeFlip } from '../jeu/tricks/figures';
import { ecrisTexte, largeurTexte } from './police';
import { type Placement } from './sprite';
import { type Cadre } from './vue';

/** durée du croisement, puis du retour derrière le joueur après la réception (s) */
const CROISEMENT = 0.2;
const RETOUR = 0.4;
/** il n'arrive jamais de plus loin que ça (u) */
const ELAN_MAX = 260;
/** écart entre les deux riders côte à côte */
const COTE = { x: 46, y: 10 };
/** l'astuce s'affiche au début de la partie, tant qu'aucun relais n'a été passé (s) */
const DUREE_ASTUCE = 14;

const doux = (t: number): number => t * t * (3 - 2 * t);

export class VueDuo {
  /** décalage du rider que l'on joue, pendant qu'il arrive */
  decalage = { x: 0, y: 0 };
  /** 1 : à côté du joueur, 0 : à sa place, derrière */
  private avec = 0;
  private elan = { x: 0, y: 0 };
  private temps = 99;
  private vu = 0;
  private ici: Placement = { x: 0, y: 0, angle: 0, sens: 1 };

  constructor(private readonly duo: Duo) {}

  maj(p: Partie, s: Suiveur, dt: number): void {
    const c = p.skateur.corps;
    if (this.duo.numero !== this.vu) {
      this.vu = this.duo.numero;
      const d = { x: this.ici.x - c.x, y: this.ici.y - c.y };
      const k = Math.min(1, ELAN_MAX / Math.max(1, Math.hypot(d.x, d.y)));
      this.elan = { x: d.x * k, y: d.y * k };
      this.temps = 0;
      this.ici.angle = c.angle;
    }
    this.temps += dt;
    this.avec = this.duo.ensemble ? 1 : Math.max(0, this.avec - dt / RETOUR);
    const croise = doux(borne(this.temps / CROISEMENT, 0, 1));
    this.decalage = { x: this.elan.x * (1 - croise), y: this.elan.y * (1 - croise) };
    const k = doux(this.avec);
    const cote = { x: c.x - c.sens * COTE.x * croise, y: c.y - COTE.y * croise };
    this.ici = {
      x: s.x + (cote.x - s.x) * k,
      y: s.y + (cote.y - s.y) * k,
      angle: k > 0 ? rapprocheAngle(this.ici.angle, k > 0.5 ? c.angle * 0.5 : s.angle, 14 * dt) : s.angle,
      sens: k > 0.5 ? c.sens : s.sens,
    };
  }

  get place(): Placement {
    return this.ici;
  }

  /** À côté du joueur (ou en train de reprendre sa place) : on le voit aussi dans le replay. */
  get visible(): boolean {
    return this.avec > 0;
  }

  /** En l'air avec le joueur : sa figure, ou un ollie ; null : il fait ses propres gestes. */
  pose(p: Partie): Pose | null {
    if (!this.duo.ensemble) return null;
    const { figure, numero } = this.duo;
    if (figure) return poseFigure(figure, `duo-${figure.def.id}-${numero}`, dureeFlip(p.skateur.tricks));
    return { anim: 'p8_sk_ollie', cle: 'duo-saut', images: [3], boucle: false, horsPlanche: false };
  }
}

/** Au début, une ligne en bas de l'écran dit comment passer le relais. */
export function dessineAstuceDuo(c: Cadre, p: Partie): void {
  const d = p.duo;
  if (!d || d.numero > 0 || p.temps > DUREE_ASTUCE) return;
  const texte = `SAUT EN L’AIR : ${d.autre.nom} PREND LE RELAIS`;
  const k = Math.max(1, Math.floor((c.largeur * 0.5) / largeurTexte(texte, 1)));
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  ecrisTexte(c.ctx, texte, c.largeur / 2, c.hauteur * 0.9, k, '#ffd84a', 'centre');
}
