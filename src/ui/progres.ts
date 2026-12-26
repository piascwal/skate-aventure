/* Les stats d'un personnage, en arcade : il trouve des points dans les niveaux, on les répartit entre ses quatre stats. Il
   roule chez lui, et montre l'effet de chaque stat touchée : plus elle est haute, plus il va vite, saute haut… */
import { POINTS_CACHES } from '../jeu/missions/liste';
import { EN_BALADE, demonstration } from '../jeu/numeros';
import { type Son } from '../jeu/partie';
import { type Perso } from '../jeu/persos/types';
import { STATS, STAT_MAX, type Stat, depense } from '../jeu/progression';
import { type Ressources } from '../moteur/banque';
import { vibre } from '../moteur/vibration';
import { Plateau } from '../rendu/plateau';
import { bouton, el } from './dom';
import { type Progression, pointsRamasses } from './sauvegarde';
import { dessinPixel } from './texte-pixel';
import { ToilePlateaux } from './toile-plateaux';

export interface ActionsProgres {
  /** points trouvés dans la partie qu'on vient de finir */
  gagnes: number;
  enregistre: () => void;
  son: (s: Son) => void;
  continuer: () => void;
}

/** part de l'écran où roule le personnage */
const PART = 0.4;

/** un pictogramme par stat, sur 9 × 9 pixels */
const PICTOS: Readonly<Record<Stat, readonly string[]>> = {
  vitesse: [
    '....####.',
    '...####..',
    '..####...',
    '.#######.',
    '....####.',
    '...###...',
    '..###....',
    '.##......',
    '.#.......',
  ],
  pop: [
    '....#....',
    '...###...',
    '..#####..',
    '.#######.',
    '...###...',
    '...###...',
    '.........',
    '.#######.',
    '..#...#..',
  ],
  equilibre: [
    '........#',
    '......##.',
    '....##...',
    '..##..#..',
    '##...###.',
    '.....###.',
    '..#...#..',
    '.###.....',
    '#########',
  ],
  style: [
    '....#....',
    '....##...',
    '..#.##...',
    '..#####..',
    '.######..',
    '.##.####.',
    '.#...###.',
    '.##..##..',
    '..####...',
  ],
};

/** Les crans d'une stat ; `neuf` : le dernier vient d'être gagné. */
function crans(n: number, neuf: boolean): HTMLElement {
  const classe = (i: number) => (i < n ? `plein${neuf && i === n - 1 ? ' neuf' : ''}` : '');
  return el(
    'span',
    { class: 'crans', role: 'img', 'aria-label': `${n} sur ${STAT_MAX}` },
    ...Array.from({ length: STAT_MAX }, (_, i) => el('i', { class: classe(i) })),
  );
}

function ligneStat(
  p: Progression,
  s: (typeof STATS)[number],
  neuve: boolean,
  montre: () => void,
  plus: () => void,
): HTMLElement {
  const n = p.stats[s.id];
  const etiquette = el(
    'button',
    { class: 'nom-stat', type: 'button' },
    dessinPixel(PICTOS[s.id]),
    el('span', { class: 'textes-stat' }, s.nom, el('small', {}, s.effet)),
  );
  etiquette.addEventListener('click', montre);
  const b = bouton('+', plus, 'bouton plus');
  b.setAttribute('aria-label', `Ajouter un point : ${s.nom}`);
  b.disabled = !p.libres || n >= STAT_MAX;
  return el(
    'div',
    { class: `ligne-stat ${s.id}` },
    etiquette,
    crans(n, neuve),
    n >= STAT_MAX ? el('b', {}, 'MAX') : b,
  );
}

/** Ce qu'il y a à placer, ou ce qu'il reste à trouver. */
function pointsAPlacer(p: Progression, gagnes: number): HTMLElement {
  const s = p.libres > 1 ? 's' : '';
  if (p.libres)
    return el('div', { class: 'a-placer' }, `${gagnes > 0 ? 'Trouvé ! ' : ''}${p.libres} point${s} à placer`);
  return el('div', { class: 'trouves' }, `Points trouvés ${pointsRamasses(p)}/${POINTS_CACHES}`);
}

export function menuProgres(p: Progression, perso: Perso, res: Ressources, a: ActionsProgres): HTMLElement {
  const plateau = new Plateau(res, perso, EN_BALADE);
  const toile = new ToilePlateaux(plateau, {
    second: null,
    part: () => PART,
    ombres: () => [0, 0],
    pose: () => a.son('reception'),
  });
  const volet = el('div', { class: 'volet-stats' });
  const montre = (s: Stat) => plateau.joue(demonstration(s, p.stats[s]));
  const dessine = (neuve: Stat | null) => {
    const plus = (s: Stat) => {
      if (!depense(p.stats, p.libres, s)) return;
      p.libres--;
      a.enregistre();
      a.son('banque');
      vibre([20]);
      montre(s);
      dessine(s);
    };
    volet.replaceChildren(
      pointsAPlacer(p, a.gagnes),
      ...STATS.map((s) =>
        ligneStat(
          p,
          s,
          s.id === neuve,
          () => montre(s.id),
          () => plus(s.id),
        ),
      ),
      bouton('Continuer', a.continuer, 'bouton principal'),
    );
  };
  dessine(null);
  const ecran = el('div', { class: 'ecran-menu ecran-perso ecran-stats' }, toile.canvas, volet);
  ecran.style.setProperty('--part', String(PART));
  return ecran;
}
