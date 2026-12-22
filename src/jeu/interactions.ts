/* Contacts entre le skateur et les objets : étoiles, ressorts, boosters, balises, passants, arrivée. */
import { direction, normaleDe } from './geometrie/vecteur';
import { eparpille } from './objets';
import { type Partie, message } from './partie';
import { HAUTEUR_SKATEUR, JEU } from './reglages';
import { faitChuter } from './skateur';
import { banque, decolle } from './tricks/figures';

const RAYON_SKATEUR = 18;
const RAYON_PNJ = 20;

/** Centre du corps du skateur (au-dessus des pieds, selon son inclinaison). */
export function centre(p: Partie): { x: number; y: number } {
  const c = p.skateur.corps;
  const n = normaleDe(direction(c.angle));
  return { x: c.x + (n.x * HAUTEUR_SKATEUR) / 2, y: c.y + (n.y * HAUTEUR_SKATEUR) / 2 };
}

const proche = (a: { x: number; y: number }, b: { x: number; y: number }, r: number) =>
  (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r;

/** Une étoile de plus ; dans un contest, où elle ne rapporte pas de points, elle chauffe le public. */
function gagneEtoile(p: Partie): void {
  p.etoiles++;
  p.sons.push('etoile');
  if (p.contest) p.ferveur = Math.min(1, p.ferveur + JEU.ferveurEtoile);
}

function ramasse(p: Partie): void {
  const m = centre(p);
  for (const e of p.objets.etoiles) {
    if (e.prise || !proche(m, e, RAYON_SKATEUR + JEU.rayonEtoile)) continue;
    e.prise = true;
    gagneEtoile(p);
  }
  for (const e of p.objets.perdues) {
    if (e.vie > 2 || !proche(m, e, RAYON_SKATEUR + JEU.rayonEtoile)) continue;
    e.vie = 0;
    gagneEtoile(p);
  }
}

function rebondit(p: Partie): void {
  const sk = p.skateur;
  const c = sk.corps;
  for (const r of p.objets.ressorts) {
    if (r.depuis < 0.3 || !proche(c, r, JEU.rayonRessort + 6) || c.vy < -50) continue;
    // trajectoire exacte depuis le ressort (sans contrôle en l'air) : les chaînes de ressorts tombent juste
    const d = direction(r.angle - Math.PI / 2);
    const garde = c.sol || sk.propulse ? 0 : c.vx * 0.3;
    c.x = r.x;
    c.y = r.y;
    c.vx = d.x * (r.force ?? JEU.vitesseRessort) + garde;
    c.vy = d.y * (r.force ?? JEU.vitesseRessort);
    if (c.sol) c.ignore = { trace: c.sol.trace, s: c.sol.s, temps: 0.15 };
    c.sol = null;
    c.rentree = null;
    r.depuis = 0;
    sk.propulse = true;
    sk.depuisDecollage = 0;
    sk.charge = null;
    decolle(sk.tricks);
    p.sons.push('ressort');
  }
}

function accelere(p: Partie): void {
  const sol = p.skateur.corps.sol;
  if (!sol) return;
  for (const b of p.objets.boosts) {
    if (b.trace !== sol.trace || Math.abs(b.s - sol.s) > 16) continue;
    if (sol.vitesse * b.sens < JEU.vitesseBoost) {
      sol.vitesse = b.sens * JEU.vitesseBoost;
      p.sons.push('boost');
    }
  }
}

function balises(p: Partie): void {
  for (const b of p.objets.balises) {
    if (b.active || p.skateur.corps.x < b.x) continue;
    b.active = true;
    p.respawn = { trace: b.trace, s: b.s };
    p.sons.push('balise');
  }
  const { chrono, boucle } = p.niveau;
  const avecArrivee = chrono === undefined || boucle === true;
  if (p.arrivee === null && avecArrivee && p.skateur.corps.x >= p.objets.arrivee.x) {
    if (boucle) p.tourFini = true;
    else p.arrivee = 0;
    banque(p.skateur.tricks);
    p.sons.push('arrivee');
  }
}

function choc(p: Partie): void {
  const sk = p.skateur;
  const perdues = Math.min(p.etoiles, JEU.etoilesPerduesMax);
  const m = centre(p);
  p.objets.perdues.push(...eparpille(m.x, m.y, perdues));
  p.etoiles = 0;
  sk.invincible = JEU.invincibilite;
  faitChuter(sk);
  p.sons.push('perte');
}

const vitesseDe = (c: Partie['skateur']['corps']): number =>
  c.sol ? Math.abs(c.sol.vitesse) : Math.hypot(c.vx, c.vy);

function passants(p: Partie): void {
  const sk = p.skateur;
  const m = centre(p);
  for (const pnj of p.objets.pnjs) {
    if (pnj.ko > 0 || !proche(m, { x: pnj.x, y: pnj.y - RAYON_PNJ }, RAYON_SKATEUR + RAYON_PNJ)) continue;
    // en boule, ou lancé assez vite : on renverse le passant au lieu de tomber
    if (sk.boule || vitesseDe(sk.corps) >= JEU.vitesseDegomme) {
      pnj.ko = 4;
      p.score += JEU.pointsBoule;
      p.sons.push('paf');
      message(p, `+${JEU.pointsBoule}`, 'points');
    } else if (!sk.corps.sol && sk.corps.vy > 0 && sk.corps.y < pnj.y - RAYON_PNJ) {
      pnj.ko = 4;
      sk.corps.vy = -480;
      p.score += 200;
      p.sons.push('paf');
      message(p, '+200', 'info');
    } else if (sk.invincible <= 0 && sk.chute <= 0) choc(p);
  }
}

export function interagit(p: Partie): void {
  ramasse(p);
  rebondit(p);
  accelere(p);
  balises(p);
  passants(p);
}
