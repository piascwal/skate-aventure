/* La jauge de spécial : une planche de skate couchée, en haut à droite, à côté du bouton Pause. Toujours là, elle
   se remplit avec les combos ; pleine (public en feu), elle s'enflamme, tremble et jette des étincelles tant que les
   figures spéciales sont débloquées. Posée à la taille de la banque, jamais étirée. */
import { type Partie } from '../jeu/partie';
import { JEU } from '../jeu/reglages';
import { type Prop } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';
import { ecrisTexte } from './police';
import { type Cadre } from './vue';

/** place des deux planches dans la fiche du kit */
const JAUGE_VIDE = 2;
export const JAUGE_PLEINE = 3;
const ENCRE = '#1a1020';
/** du bout de la flamme à sa base */
const FLAMMES = ['#ff5a1e', '#ff9a2a', '#ffd84a', '#fff0a0'] as const;
/** la planche s'allume : éclair blanc et onde (s) */
const ALLUMAGE = 0.5;
/** le feu va s'éteindre : les flammes clignotent (s) */
const FIN = 1.5;
/** demi-largeur gardée au milieu de l'écran pour l'autocollant des figures (pixels du tampon) */
const MILIEU = 90;

export interface Boite {
  x: number;
  y: number;
  l: number;
  h: number;
}

/** À gauche du bouton Pause ; juste dessous si l'écran debout n'a pas la place. */
export function placeJauge(largeur: number, k: number, pause: Boite, l: number, h: number) {
  const x = Math.round(pause.x - 5 * k - l);
  if (x >= largeur / 2 + MILIEU) return { x, y: Math.max(8 * k, Math.round(pause.y + (pause.h - h) / 2)) };
  return { x: Math.round(largeur - l - 4 * k), y: Math.round(pause.y + pause.h + 3 * k) };
}

const mesure = { cle: '', quand: -99, boite: { x: 0, y: 0, l: 0, h: 0 } };

/** Le bouton Pause dans le tampon : il suit les encoches, on le mesure dans la page (deux fois par seconde). */
function boutonPause(c: Cadre): Boite {
  const cle = `${c.largeur}x${c.hauteur}`;
  if (cle === mesure.cle && Math.abs(c.temps - mesure.quand) < 0.5) return mesure.boite;
  const b = document.getElementById('bouton-pause')?.getBoundingClientRect();
  const e = document.getElementById('ecran')?.getBoundingClientRect();
  const z = e?.width ? c.largeur / e.width : 1;
  // caché : sa place habituelle
  const boite =
    b?.width && e
      ? { x: (b.left - e.left) * z, y: (b.top - e.top) * z, l: b.width * z, h: b.height * z }
      : { x: c.largeur - 90, y: 14, l: 76, h: 76 };
  Object.assign(mesure, { cle, quand: c.temps, boite });
  return boite;
}

/** Planche verticale de la banque couchée à l'horizontale ; `part` : portion visible (0 à 1). */
function couchee(c: Cadre, img: ImageRognee, x: number, y: number, part = 1): void {
  if (part <= 0) return;
  const [l, h] = [img.hauteur, img.largeur];
  const ctx = c.ctx;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, Math.round(l * part), h);
  ctx.clip();
  ctx.translate(x, y + h);
  ctx.rotate(-Math.PI / 2);
  ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, 0, 0, h, l);
  ctx.restore();
}

/** Flammes en gros pixels qui montent de la planche. */
function flammes(c: Cadre, b: Boite, k: number): void {
  const pas = 2 * k;
  const n = Math.floor((b.l - 12 * k) / pas);
  for (let i = 0; i < n; i++) {
    const bord = Math.sin(((i + 0.5) / n) * Math.PI);
    const danse = Math.sin(c.temps * 11 + i * 1.7) + Math.sin(c.temps * 17 - i * 2.9);
    const haut = Math.round((3 + bord * 4 + danse * 1.6) * (0.5 + bord / 2));
    for (let j = 0; j < haut; j++) {
      const chaleur = Math.min(FLAMMES.length - 1, Math.floor(((haut - j) / haut) * FLAMMES.length));
      c.ctx.fillStyle = FLAMMES[chaleur]!;
      c.ctx.fillRect(b.x + 6 * k + i * pas, b.y + 6 * k - j * pas, pas, pas);
    }
  }
}

/** Étincelles qui jaillissent tout autour. */
function etincelles(c: Cadre, b: Boite, k: number): void {
  for (let i = 0; i < 10; i++) {
    const t = (c.temps * 1.4 + i * 0.37) % 1;
    const a = i * 2.4;
    const x = b.x + b.l / 2 + Math.cos(a) * b.l * (0.35 + t * 0.25);
    const y = b.y + b.h / 2 + Math.sin(a) * b.h * (0.35 + t * 0.55);
    c.ctx.fillStyle = i % 3 ? '#fff0a0' : '#7ff0ff';
    const cote = t < 0.6 ? 2 * k : k;
    c.ctx.fillRect(Math.round(x), Math.round(y), cote, cote);
  }
}

/** Au moment où elle se remplit : un éclair blanc et un cadre de lumière qui s'agrandit. */
function allumage(c: Cadre, img: ImageRognee, b: Boite, k: number, age: number): void {
  const f = 1 - age / ALLUMAGE;
  const e = Math.round((1 - f) * 12) * k;
  c.ctx.save();
  c.ctx.globalCompositeOperation = 'lighter';
  c.ctx.globalAlpha = f;
  for (let i = 0; i < 3; i++) couchee(c, img, b.x, b.y);
  c.ctx.strokeStyle = '#fff0a0';
  c.ctx.lineWidth = 2 * k;
  c.ctx.strokeRect(b.x - e, b.y - e, b.l + 2 * e, b.h + 2 * e);
  c.ctx.restore();
}

function enFeu(c: Cadre, pleine: ImageRognee, b0: Boite, k: number, reste: number): void {
  const age = JEU.dureeFeu - reste;
  const secoue = age < ALLUMAGE ? 2 : 1;
  const b = {
    ...b0,
    x: b0.x + Math.round(Math.sin(c.temps * 43) * secoue) * k,
    y: b0.y + Math.round(Math.sin(c.temps * 31) * secoue) * k,
  };
  const allume = reste > FIN || Math.floor(c.temps * 8) % 2 === 0;
  if (allume) flammes(c, b, k);
  couchee(c, pleine, b.x, b.y);
  if (allume) {
    c.ctx.save();
    c.ctx.globalCompositeOperation = 'lighter';
    c.ctx.globalAlpha = 0.25 + 0.25 * Math.sin(c.temps * 12);
    couchee(c, pleine, b.x, b.y);
    c.ctx.restore();
    etincelles(c, b, k);
  }
  if (age < ALLUMAGE) allumage(c, pleine, b, k, age);
  const couleur = Math.floor(c.temps * 5) % 2 ? '#ffffff' : '#ffd84a';
  ecrisTexte(c.ctx, 'SPECIAL !', b0.x + b0.l / 2, b0.y + b0.h + 2 * k, k, couleur, 'centre', ENCRE);
}

/** Où est la jauge (l'interface à plusieurs s'arrête avant). */
export function boiteJauge(c: Cadre, vide: ImageRognee, k: number): Boite {
  const [l, h] = [vide.hauteur, vide.largeur];
  return { ...placeJauge(c.largeur, k, boutonPause(c), l, h), l, h };
}

export function dessineJauge(c: Cadre, kit: Prop, p: Partie, k: number): void {
  const vide = kit.images[JAUGE_VIDE];
  const pleine = kit.images[JAUGE_PLEINE];
  if (!vide || !pleine) return;
  const b = boiteJauge(c, vide, k);
  // la planche pleine a des éclairs qui dépassent : on centre les deux l'une sur l'autre
  const dessus = {
    x: b.x + Math.round((b.l - pleine.hauteur) / 2),
    y: b.y + Math.round((b.h - pleine.largeur) / 2),
    l: pleine.hauteur,
    h: pleine.largeur,
  };
  const { enFeu: reste } = p.skateur.tricks;
  if (reste > 0) return enFeu(c, pleine, dessus, k, reste);
  couchee(c, vide, b.x, b.y);
  couchee(c, pleine, dessus.x, dessus.y, p.ferveur);
}
