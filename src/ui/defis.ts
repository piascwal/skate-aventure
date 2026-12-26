/* Les défis d'un niveau en cartes : un pictogramme, ce qu'il faut faire, et une coche. Une carte réussie passe en doré. */
import { ficheDe, milliers, minutes } from '../jeu/missions/liste';
import { type Acquis, type FicheMissions, type IdMission } from '../jeu/missions/types';
import { type Niveau } from '../jeu/niveaux/types';
import { el } from './dom';
import { dessinPixel } from './texte-pixel';

const COCHE = ['........#', '.......##', '#.....##.', '##...##..', '.##.##...', '..###....', '...#.....'];

/** un pictogramme par carte, sur 9 × 9 pixels */
const PICTOS = {
  score: [
    '#########',
    '#.#####.#',
    '#.#####.#',
    '.#######.',
    '...###...',
    '....#....',
    '....#....',
    '...###...',
    '..#####..',
  ],
  combo: [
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
  chrono: [
    '...###...',
    '....#....',
    '..#####..',
    '.##.#.##.',
    '.#..#..#.',
    '.#..##.#.',
    '.#.....#.',
    '.##...##.',
    '..#####..',
  ],
  lettres: [
    '.#######.',
    '##.....##',
    '#..####.#',
    '#.#.....#',
    '#..###..#',
    '#.....#.#',
    '#.####..#',
    '##.....##',
    '.#######.',
  ],
  planche: [
    '...###...',
    '..#####..',
    '.#######.',
    '..#####..',
    '..#####..',
    '..#####..',
    '.#######.',
    '..#####..',
    '...###...',
  ],
  grab: [
    '...#.#...',
    '.#.#.#.#.',
    '.#.#.#.#.',
    '.#.#.#.#.',
    '.#######.',
    '#.######.',
    '########.',
    '.######..',
    '..####...',
  ],
  passage: [
    '..#####..',
    '.##...##.',
    '##.....##',
    '#.......#',
    '#.......#',
    '##.....##',
    '.##...##.',
    '..##.##..',
    '####.####',
  ],
  stats: [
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
} as const;

type Picto = keyof typeof PICTOS;

interface Carte {
  picto: Picto;
  titre: string;
  /** précision, sous le titre */
  detail?: string;
  fait: boolean;
  /** seule sur sa ligne */
  large?: boolean;
}

const coche = (fait: boolean): HTMLElement => el('i', { class: 'coche' }, fait && dessinPixel(COCHE));

const ligne = (c: Carte, fin: HTMLElement): HTMLElement =>
  el(
    'li',
    { class: `defi ${c.picto}${c.fait ? ' fait' : ''}${c.large ? ' large' : ''}` },
    dessinPixel(PICTOS[c.picto]),
    el('div', { class: 'textes-defi' }, c.titre, c.detail ? el('small', {}, c.detail) : null),
    fin,
  );

const carte = (c: Carte): HTMLElement => ligne(c, coche(c.fait));

/** Les trois paliers de score sur une seule carte : on voit lequel est le prochain. */
function paliers(n: Niveau, faites: ReadonlySet<IdMission>): HTMLElement {
  const ids = ['score1', 'score2', 'score3'] as const;
  const jalons = ids.map((id, i) =>
    el('b', { class: `palier${faites.has(id) ? ' fait' : ''}` }, milliers(n.paliers[i]!)),
  );
  const fait = ids.every((id) => faites.has(id));
  return ligne(
    { picto: 'score', titre: n.contest ? 'Note' : 'Score', fait, large: true },
    el('div', { class: 'paliers' }, ...jalons),
  );
}

/** Un nom de passage long prend deux lignes : pas de précision en plus. */
const NOM_LONG = 14;

function cartesDe(f: FicheMissions, { missions, stats }: Acquis): Carte[] {
  const fait = (id: IdMission) => missions.includes(id);
  const carteDe = (id: Picto & IdMission, titre: string, detail: string, large = false): Carte => ({
    picto: id,
    titre,
    detail,
    fait: fait(id),
    large,
  });
  const { chrono, grab, passage, planche } = f;
  return [
    carteDe('combo', milliers(f.combo), 'en un combo', chrono === undefined),
    ...(chrono === undefined ? [] : [carteDe('chrono', minutes(chrono), 'ou moins')]),
    carteDe('lettres', 'S K A T E', '5 lettres'),
    fait('planche')
      ? carteDe('planche', planche.modele.nom, 'trouvée')
      : carteDe('planche', 'Planche', 'cachée'),
    carteDe('grab', `${grab.nom} ${grab.direction}`, grab.lieu, true),
    carteDe('passage', passage.nom, passage.nom.length > NOM_LONG ? '' : 'dans un combo'),
    {
      picto: 'stats',
      titre: `${stats.length}/${f.stats.length}`,
      detail: 'stats',
      fait: stats.length >= f.stats.length,
    },
  ];
}

export function cartesDefis(n: Niveau, acquis: Acquis): HTMLElement {
  const f = ficheDe(n);
  const cartes = f ? cartesDe(f, acquis).map(carte) : [];
  return el('ul', { class: 'defis' }, paliers(n, new Set(acquis.missions)), ...cartes);
}
