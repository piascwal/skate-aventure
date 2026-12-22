/* Interface du contest : pendant un run, la note que le jury donnerait maintenant et le nombre de figures
   différentes ; entre deux runs, la carte du jury avec le détail de la note, sans cacher le skateur. */
import { type Contest, JURY, type Note, meilleureNote, noteDe, placeDe } from '../jeu/contest';
import { echelleInterface } from './pixels';
import { ecrisTexte } from './police';
import { type Cadre, repereEcran } from './vue';

const CREME = '#ffecb2';
const ENCRE = '#1a1020';
const OR = '#ffd84a';
const CYAN = '#3ae0ff';

const CRITERES: readonly { cle: keyof typeof JURY; nom: string }[] = [
  { cle: 'variete', nom: 'VARIÉTÉ' },
  { cle: 'combo', nom: 'COMBO' },
  { cle: 'hauteur', nom: 'HAUTEUR' },
  { cle: 'proprete', nom: 'PROPRETÉ' },
];
const LARGEUR_CARTE = 150;
const HAUTEUR_CARTE = 82;
const LARGEUR_BARRE = 60;

const ordinal = (place: number): string => (place === 1 ? '1ER' : `${place}E`);

/** À gauche pendant le run : la note en direct, la place qu'elle donnerait et la variété. */
function enDirect(c: Cadre, contest: Contest, k: number): void {
  const n = noteDe(contest);
  const x = 7 * k;
  // sous le score, le chrono et la jauge du public
  const y = 106 * k;
  ecrisTexte(c.ctx, `NOTE ${n.total}`, x, y, k, OR, 'gauche', ENCRE);
  ecrisTexte(c.ctx, `FIGURES ${contest.figures.size}`, x, y + 10 * k, k, CREME, 'gauche', ENCRE);
  const place = placeDe(Math.max(n.total, meilleureNote(contest)), contest.regles.rivaux);
  ecrisTexte(c.ctx, ordinal(place), x + 60 * k, y, k, CYAN, 'gauche', ENCRE);
  if (contest.notes.length)
    ecrisTexte(c.ctx, `À BATTRE ${meilleureNote(contest)}`, x, y + 20 * k, k, CYAN, 'gauche', ENCRE);
}

function critere(c: Cadre, n: Note, i: number, x: number, y: number, k: number): void {
  const { cle, nom } = CRITERES[i]!;
  const max = JURY[cle];
  ecrisTexte(c.ctx, nom, x, y, k, CREME, 'gauche', null);
  const bx = x + 54 * k;
  c.ctx.fillStyle = '#4a3a5e';
  c.ctx.fillRect(bx, y, LARGEUR_BARRE * k, 6 * k);
  c.ctx.fillStyle = n[cle] >= max ? OR : CYAN;
  c.ctx.fillRect(bx, y, Math.round((LARGEUR_BARRE * k * n[cle]) / max), 6 * k);
  ecrisTexte(c.ctx, String(n[cle]), bx + (LARGEUR_BARRE + 16) * k, y, k, CREME, 'droite', null);
}

/** La carte du jury, en haut de l'écran. */
function carte(c: Cadre, contest: Contest, n: Note, k: number): void {
  const l = LARGEUR_CARTE * k;
  const x = Math.round((c.largeur - l) / 2);
  const y = 6 * k;
  c.ctx.fillStyle = ENCRE;
  c.ctx.fillRect(x - k, y - k, l + 2 * k, (HAUTEUR_CARTE + 2) * k);
  c.ctx.fillStyle = '#2c2046';
  c.ctx.fillRect(x, y, l, HAUTEUR_CARTE * k);
  c.ctx.fillStyle = '#ff3a6a';
  c.ctx.fillRect(x, y, l, 2 * k);
  ecrisTexte(
    c.ctx,
    contest.regles.runs > 1 ? `RUN ${contest.notes.length}` : 'LE JURY',
    x + 8 * k,
    y + 9 * k,
    k,
    CREME,
    'gauche',
    null,
  );
  ecrisTexte(c.ctx, `${n.total}/100`, x + l - 8 * k, y + 6 * k, 2 * k, OR, 'droite', ENCRE);
  CRITERES.forEach((_, i) => critere(c, n, i, x + 8 * k, y + (26 + i * 10) * k, k));
  const rang = `${ordinal(placeDe(meilleureNote(contest), contest.regles.rivaux))} AU CLASSEMENT`;
  ecrisTexte(c.ctx, rang, c.largeur / 2, y + 70 * k, k, CYAN, 'centre', null);
}

export function dessineContest(c: Cadre, contest: Contest): void {
  repereEcran(c);
  const k = echelleInterface(c.largeur, c.hauteur);
  const derniere = contest.notes.at(-1);
  if (contest.pause !== null && derniere) carte(c, contest, derniere, k);
  else enDirect(c, contest, k);
}
