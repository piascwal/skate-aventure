/* L'effet visuel de chaque son du jeu : poussière, éclats, confettis, éclair et secousse de la caméra. */
import { type Camera } from '../jeu/camera';
import { type Partie, type Son } from '../jeu/partie';
import { vibre } from '../moteur/vibration';
import { type Effets } from '../rendu/effets';

/** un move à deux : une claque, puis le contrecoup (ms) */
const VIBRATION_MOVE = [45, 35, 70];

/** Effet visuel de chaque son du jeu (réception, chute, skate coin…). */
export function effetDe(s: Son, p: Partie, e: Effets, cam: Camera): void {
  const c = p.skateur.corps;
  if (s === 'reception' || s === 'ollie') e.emet('poussiere', c.x, c.y, s === 'ollie' ? 5 : 10, c.sens);
  if (s === 'chute') {
    e.emet('poussiere', c.x, c.y, 18, c.sens);
    cam.secousse = 6;
  }
  if (s === 'parfait') {
    e.emet('eclat', c.x, c.y - 24, 16);
    e.eclair = 0.35;
  }
  if (s === 'jeton' || s === 'ressort' || s === 'boost') e.emet('eclat', c.x, c.y - 24, 6);
  if (s === 'encaisse') e.emet('eclat', c.x, c.y - 24, 18);
  if (s === 'objet') e.emet('eclat', c.x, c.y - 24, 20);
  // un move à deux : ni éclats, ni éclair, ni secousse, on doit voir le geste (`rendu/ecran-move.ts`)
  if (s === 'tag') vibre(VIBRATION_MOVE);
  if (s === 'mission') {
    e.emet('confetti', c.x, c.y - 60, 30);
    e.eclair = 0.3;
  }
  if (s === 'acclamation') {
    e.emet('confetti', c.x, c.y - 60, 40);
    cam.secousse = 2.5;
  }
  if (s === 'paf' || s === 'perte') cam.secousse = 4;
  if (s === 'trick') enchaine(p, e, cam);
}

/** Figure ajoutée à un combo : plus il est long, plus ça secoue et ça brille. */
function enchaine(p: Partie, e: Effets, cam: Camera): void {
  const n = p.skateur.tricks.combo.elements.length;
  if (n < 2 || p.duo?.move || p.duo?.tandem) return;
  const c = p.skateur.corps;
  e.emet('eclat', c.x, c.y - 24, Math.min(24, 4 + n * 3));
  cam.secousse = Math.max(cam.secousse, Math.min(5, 0.8 + n * 0.6));
  if (n >= 4) e.eclair = Math.max(e.eclair, Math.min(0.3, 0.06 * n));
}
