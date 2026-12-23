/* Le public en feu : la jauge pleine débloque un moment les figures spéciales. */
import { type Partie, message } from './partie';
import { JEU } from './reglages';

/** Jauge pleine : le public reste en feu un moment et débloque les figures spéciales, puis retombe. */
export function majFeu(p: Partie, dt: number): void {
  const t = p.skateur.tricks;
  if (t.enFeu > 0) {
    t.enFeu -= dt;
    p.ferveur = t.enFeu > 0 ? 1 : JEU.ferveurApresFeu;
    return;
  }
  if (p.ferveur >= 1) {
    t.enFeu = JEU.dureeFeu;
    p.sons.push('acclamation');
    message(p, 'EN FEU !', 'parfait');
    return;
  }
  p.ferveur = Math.max(0, p.ferveur - JEU.baisseFerveur * dt);
}
