/* Ce qui sert à jouer, et rien d'autre : skate coins, score, chrono, combo en cours, équilibre du manual,
   et les messages qui s'envolent au-dessus du skateur. */
import { type Partie, tempsAffiche } from '../jeu/partie';
import { base, libelle, multiplicateur } from '../jeu/tricks/combo';
import { dessineIconeJeton } from './jeton';
import { ecrisTexte, largeurTexte } from './police';
import { type Cadre, repereEcran, repereMonde } from './vue';

const OR = '#ffd84a';
const BLANC = '#ffffff';

/** Temps au centième, pour départager une course. */
export const chronoPrecis = (s: number): string => {
  const c = Math.round(s * 100);
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(c / 6000)}:${deux(Math.floor(c / 100) % 60)}.${deux(c % 100)}`;
};

export const chrono = (s: number): string => {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
};

/** Taille d'un pixel de texte selon l'écran. */
export const pixelTexte = (c: Cadre): number => Math.max(2, Math.round(Math.min(c.largeur, c.hauteur) / 170));

function compteurs(c: Cadre, p: Partie, icones: Map<string, CanvasImageSource>): void {
  const k = pixelTexte(c);
  const marge = k * 6;
  const ligne = k * 11;
  const icone = k * 8;
  const horloge = icones.get('horloge');
  dessineIconeJeton(c.ctx, marge, marge, icone);
  const jetons = p.mise.length ? `${p.jetons} +${p.mise.length}` : String(p.jetons);
  ecrisTexte(c.ctx, jetons, marge + icone + k * 3, marge + k / 2, k, p.jetons ? OR : BLANC);
  if (horloge) c.ctx.drawImage(horloge, marge, marge + ligne, icone, icone);
  ecrisTexte(c.ctx, chrono(tempsAffiche(p)), marge + icone + k * 3, marge + ligne + k / 2, k, BLANC);
  ecrisTexte(c.ctx, String(p.score).padStart(6, '0'), c.largeur / 2, marge, k * 1.5, BLANC, 'centre');
}

function combo(c: Cadre, p: Partie): void {
  const cb = p.comboAffiche;
  if (!cb) return;
  const k = pixelTexte(c);
  const y = c.hauteur * 0.2;
  ecrisTexte(c.ctx, libelle(cb), c.largeur / 2, y, k, '#9ff0ff', 'centre');
  ecrisTexte(c.ctx, `${base(cb)} × ${multiplicateur(cb)}`, c.largeur / 2, y + k * 10, k * 1.5, OR, 'centre');
}

function equilibre(c: Cadre, p: Partie): void {
  const t = p.skateur.tricks;
  if (t.phase !== 'manual' && p.skateur.handplant <= 0) return;
  const k = pixelTexte(c);
  const l = k * 40;
  const x = c.largeur / 2 - l / 2;
  const y = c.hauteur * 0.2 + k * 24;
  c.ctx.fillStyle = '#000000aa';
  c.ctx.fillRect(x - k, y - k, l + 2 * k, k * 4);
  c.ctx.fillStyle = Math.abs(t.equilibre) > 0.7 ? '#ff5a5a' : '#6cff8a';
  const sens = p.skateur.corps.sens;
  c.ctx.fillRect(x + (l / 2) * (1 + t.equilibre * sens) - k, y, k * 2, k * 2);
}

function messages(c: Cadre, p: Partie): void {
  repereMonde(c);
  const k = 2;
  for (const m of p.messages) {
    const couleur = m.genre === 'points' ? OR : m.genre === 'parfait' ? '#6cff8a' : BLANC;
    const taille = m.genre === 'points' ? k * 1.5 : k;
    c.ctx.globalAlpha = Math.min(1, m.vie * 3);
    ecrisTexte(c.ctx, m.texte, m.x - largeurTexte(m.texte, taille) / 2, m.y, taille, couleur, 'gauche');
  }
  c.ctx.globalAlpha = 1;
}

export function dessineHud(
  c: Cadre,
  p: Partie,
  icones: Map<string, CanvasImageSource>,
  kit?: (c: Cadre, p: Partie) => boolean,
): void {
  messages(c, p);
  repereEcran(c);
  if (!kit?.(c, p)) {
    compteurs(c, p, icones);
    combo(c, p);
  }
  equilibre(c, p);
}
