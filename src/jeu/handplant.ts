/* Handplant : sorti à la verticale d'une rampe, joystick vers le haut pose la main sur le coping. Il tient
   tant que le joystick reste vers le haut, en équilibre la tête en bas (jauge comme le manual, corrigée
   avant/arrière, plus stable avec la stat Équilibre), et rapporte des points tant qu'il tient. Lâcher le haut :
   il retombe dans la rampe, le combo continue. Perdre l'équilibre : chute. Un seul handplant par saut. */
import { repousse } from './mur';
import { capDe } from './tricks/catalogue';
import { type EntreeJeu } from './entree';
import { TRICKS as R } from './reglages';
import { type Skateur } from './skateur';
import { ajoute, prolonge } from './tricks/combo';

/** distance maximale au coping pour poser la main */
const PORTEE_HANDPLANT = 120;
/** durée de la pose de la main (première image) */
const APPUI = 0.15;

export const HANDPLANT = { id: 'handplant', nom: 'Handplant', anim: 'p8_sk_handplant' } as const;

/** Commence un handplant si l'on vient de sortir d'une rampe à la verticale ; vrai s'il commence. */
export function tenteHandplant(sk: Skateur, demande: boolean): boolean {
  const c = sk.corps;
  if (!demande || !c.rentree || c.rentree.approche || sk.handplant > 0 || sk.handplantFait || sk.chute > 0)
    return false;
  // seulement près du coping : pas de retour en arrière si l'on a filé loin de la rampe
  if (Math.hypot(c.x - c.rentree.x, c.y - c.rentree.y) > PORTEE_HANDPLANT) return false;
  sk.handplant = Number.EPSILON;
  sk.handplantFait = true;
  c.x = c.rentree.x;
  c.y = c.rentree.y;
  c.vx = 0;
  c.vy = 0;
  const t = sk.tricks;
  t.equilibre = t.combo.elements.length % 2 ? 0.08 : -0.08;
  ajoute(t.combo, HANDPLANT.id, HANDPLANT.nom, R.pointsHandplant * sk.talents.points);
  t.evenements.push({ type: 'trick', nom: HANDPLANT.nom });
  t.figure = null;
  return true;
}

/** Fin du handplant : il retombe tout droit dans la rampe (la physique le reprend par la « rentrée »), ou, contre
    un mur, il se repousse vers l'autre côté. */
function lache(sk: Skateur): void {
  sk.handplant = 0;
  sk.depuisDecollage = 0;
  if (sk.mur) return repousse(sk);
  sk.corps.vy = R.relanceHandplant;
}

/** Tient le handplant ; vrai tant qu'il dure (le corps reste posé sur le coping). Renvoie aussi s'il tombe. */
export function tientHandplant(sk: Skateur, e: EntreeJeu, dt: number): 'tient' | 'lache' | 'chute' | null {
  if (sk.handplant <= 0) return null;
  if (e.dirY !== -1) {
    lache(sk);
    return 'lache';
  }
  sk.handplant += dt;
  const t = sk.tricks;
  prolonge(t.combo, R.pointsHandplantParSeconde * sk.talents.points * dt);
  const derive = (R.deriveHandplant + R.deriveHandplantCroissance * sk.handplant) * sk.talents.derive;
  t.equilibre += Math.sign(t.equilibre || 1) * derive * dt * (0.5 + Math.abs(t.equilibre));
  const cap = capDe(e.dirX, 0, sk.corps.sens);
  if (cap === 'avant') t.equilibre -= R.correctionManual * dt;
  if (cap === 'arriere') t.equilibre += R.correctionManual * dt;
  if (Math.abs(t.equilibre) < 1) return 'tient';
  lache(sk);
  return 'chute';
}

/** Image du handplant : appui, puis équilibre (penché d'un côté ou de l'autre). */
export function imageHandplant(sk: Skateur): number {
  if (sk.handplant < APPUI) return 0;
  return sk.tricks.equilibre < 0 ? 1 : 2;
}
