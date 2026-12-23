/* Ralenti du meilleur combo : chaque figure tombe en grand en haut de l'écran quand elle commence (bam, bam,
   bam), les précédentes remontent en plus petit ; à la fin, le combo s'affiche en entier, sur plusieurs
   lignes s'il le faut, jamais coupé. Tout reste en haut : le skateur, au milieu, n'est jamais caché. */
import { type Apparition } from '../jeu/ralenti-lecture';
import { pixelTexte } from './hud';
import { HAUTEUR_GLYPHE, ecrisTexte, largeurTexte } from './police';
import { type Cadre, repereEcran } from './vue';

const OR = '#ffd84a';
const BLANC = '#ffffff';
const CYAN = '#9ff0ff';
/** durée du « bam » : la figure arrive très grosse et blanche, puis se pose */
const IMPACT = 0.16;
/** figures précédentes encore visibles au-dessus de la dernière */
const PRECEDENTES = 3;
/** combo entier : au-delà, il s'écrit plus petit */
const LIGNES_EN_GRAND = 3;

/** Coupe le texte en lignes qui tiennent dans `largeur` (au mot près, sans jamais couper un mot). */
export function enLignes(texte: string, taille: number, largeur: number): string[] {
  const lignes: string[] = [];
  let ligne = '';
  for (const mot of texte.split(' ')) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (ligne && largeurTexte(essai, taille) > largeur) {
      lignes.push(ligne);
      ligne = mot;
    } else ligne = essai;
  }
  if (ligne) lignes.push(ligne);
  return lignes;
}

/** La dernière figure en grand (elle arrive énorme et blanche, puis se pose), son rang dans le combo
    dessous, les précédentes au-dessus en petit, de plus en plus pâles. */
function figures(c: Cadre, noms: readonly Apparition[], k: number): void {
  const derniere = noms.at(-1);
  if (!derniere) return;
  // assez grand pour claquer, jamais plus large que l'écran
  const pose = Math.max(
    k,
    Math.min(k * 3, Math.floor((c.largeur * 0.92) / largeurTexte(derniere.nom.toUpperCase(), 1))),
  );
  // la place réservée est celle du texte posé : le « bam » déborde autour sans rien pousser
  const haut = PRECEDENTES * k * 13 + k * 6;
  const f = Math.min(1, derniere.depuis / IMPACT);
  const taille = Math.round(pose * (1 + 0.8 * (1 - f)));
  const y = haut + (pose * HAUTEUR_GLYPHE) / 2 - (taille * HAUTEUR_GLYPHE) / 2;
  const couleur = derniere.depuis < IMPACT * 0.6 ? BLANC : OR;
  ecrisTexte(c.ctx, derniere.nom, c.largeur / 2, y, taille, couleur, 'centre');
  ecrisTexte(
    c.ctx,
    `× ${noms.reduce((n, a) => n + a.poids, 0)}`,
    c.largeur / 2,
    haut + pose * HAUTEUR_GLYPHE + k * 4,
    k * 2,
    CYAN,
    'centre',
  );
  noms.slice(-PRECEDENTES - 1, -1).forEach((n, i, liste) => {
    const rang = liste.length - i;
    c.ctx.globalAlpha = 1 - rang * 0.22;
    ecrisTexte(c.ctx, n.nom, c.largeur / 2, haut - rang * k * 13, k * 1.5, BLANC, 'centre');
    c.ctx.globalAlpha = 1;
  });
}

/** Toutes les figures du combo, et la hauteur prise ; un très long combo s'écrit plus petit, pour laisser le skateur visible. */
function comboEntier(c: Cadre, noms: readonly Apparition[], k: number): number {
  const nom = noms.map((n) => n.nom).join(' + ');
  const large = c.largeur * 0.88;
  const grand = enLignes(nom, k * 2, large).length <= LIGNES_EN_GRAND;
  const taille = grand ? k * 2 : k * 1.25;
  const lignes = enLignes(nom, taille, large);
  const pas = taille * 10;
  const haut = k * 16 + lignes.length * pas;
  c.ctx.fillStyle = '#0b0b18d0';
  c.ctx.fillRect(0, k * 4, c.largeur, haut);
  ecrisTexte(c.ctx, 'MEILLEUR COMBO', c.largeur / 2, k * 7, k * 1.5, CYAN, 'centre');
  lignes.forEach((l, i) => ecrisTexte(c.ctx, l, c.largeur / 2, k * 17 + i * pas, taille, OR, 'centre'));
  return k * 4 + haut;
}

/** Rend la hauteur du bandeau qui couvre le haut de l'écran (0 pendant le combo). */
export function dessineComboRalenti(c: Cadre, noms: readonly Apparition[], enPause: boolean): number {
  repereEcran(c);
  const k = pixelTexte(c);
  if (enPause) return comboEntier(c, noms, k);
  figures(c, noms, k);
  return 0;
}
