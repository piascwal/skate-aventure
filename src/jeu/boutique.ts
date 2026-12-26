/* La boutique de skates : une collection à découvrir. On commence avec une seule planche ; les autres sont en ombre et se
   débloquent avec les skate coins ramassés (jamais dépensés), en trouvant celle qui se cache dans un niveau, ou en gagnant un
   contest. Les planches sont à la famille : débloquée par l'un, l'autre roule avec aussi, en histoire comme en arcade. Règles pures. */
import { COLLECTION } from './collection';
import { ficheDe } from './missions/liste';
import { type Acquis } from './missions/types';
import { NIVEAUX } from './niveaux';
import { type Perso } from './persos/types';
import { PLANCHES, type Planche, TROPHEE } from './planches';
import { type Rang } from './sequences';

/** Ce qu'on a ramassé et découvert. */
export interface Caisse {
  /** skate coins ramassés en tout : ce nombre ne baisse jamais */
  ramasses: number;
  /** planches débloquées : gardées pour toujours, même si les seuils changent */
  debloquees: string[];
  /** celles dont on a déjà vu le dessin à la boutique */
  vues: string[];
}

export const caisseVide = (): Caisse => ({ ramasses: 0, debloquees: [], vues: [] });

/** Comment on l'obtient : `seuil` skate coins, ou la première place d'un contest ; et le niveau où elle se cache. */
export interface Article {
  planche: Planche;
  seuil: number | null;
  /** contest à gagner */
  contest: string | null;
  /** niveau où elle se cache */
  lieu: string | null;
  /** on peut rouler avec */
  aToi: boolean;
  /** débloquée, mais son dessin n'a pas encore été dévoilé */
  nouvelle: boolean;
}

/** Ce qu'on a réussi, tous personnages et modes confondus. */
export interface Exploits {
  acquis: readonly Readonly<Record<string, Acquis>>[];
  rangs: readonly Readonly<Record<string, Rang>>[];
}

/** skate coins à ramasser pour la première, puis en plus pour chaque suivante. Une traversée en rapporte une centaine. */
const PREMIER_SEUIL = 100;
const PAS = [150, 200, 250, 300] as const;

/** Total à atteindre pour la n-ième planche (à partir de 0). */
export function seuilDe(n: number): number {
  let total = PREMIER_SEUIL;
  for (let i = 0; i < n; i++) total += PAS[Math.min(i, PAS.length - 1)]!;
  return total;
}

/** Les planches qui se gagnent en finissant premier : nom du contest, identifiant. */
export const PRIX_DE_CONTEST = { 'HANGAR 13': 'treize', 'LE CONTEST': TROPHEE.id } as const;

/** planches sur la première page du mur */
const PREMIERE_PAGE = 10;

interface Lieu {
  numero: number;
  nom: string;
  cachee: Planche | null;
}

/** Les niveaux ne sont construits qu'une fois. */
let lieux: Lieu[] | null = null;
const tousLesLieux = (): Lieu[] =>
  (lieux ??= NIVEAUX.map((creer) => {
    const n = creer();
    return { numero: n.numero, nom: n.nom, cachee: ficheDe(n)?.planche.modele ?? null };
  }));

const contestDe = (id: string): string | null =>
  Object.entries(PRIX_DE_CONTEST).find(([, prix]) => prix === id)?.[0] ?? null;

/** Une d'ici, une de là : les nouveaux dessins arrivent tôt. */
const alterne = <T>(a: readonly T[], b: readonly T[]): T[] =>
  Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]])
    .flat()
    .filter((x) => x !== undefined);

/** Toutes les planches sauf celles de départ, dans l'ordre où on les débloque ; les prix de contest ferment la première page du mur,
    pour qu'on les voie tout de suite. */
function collection(): Planche[] {
  const cachees = tousLesLieux().flatMap((l) => l.cachee ?? []);
  const propres = new Set(COLLECTION.map((p) => p.id));
  const tout = [
    ...alterne(
      cachees.filter((p) => !propres.has(p.id)),
      COLLECTION,
    ),
    TROPHEE,
  ];
  const contests = tout.filter((p) => contestDe(p.id) !== null);
  const autres = tout.filter((p) => contestDe(p.id) === null);
  const avant = PREMIERE_PAGE - 2 - contests.length;
  return [...autres.slice(0, avant), ...contests, ...autres.slice(avant)];
}

/** Tout le mur : la planche du personnage, celle de l'autre rider, puis la collection. */
export function rayon(perso: Perso, caisse: Caisse): Article[] {
  const autres = [...PLANCHES.filter((p) => p.id !== perso.planche.id), ...collection()];
  let rang = 0;
  const depart = {
    planche: perso.planche,
    seuil: null,
    contest: null,
    lieu: null,
    aToi: true,
    nouvelle: false,
  };
  return [
    depart,
    ...autres.map((planche) => {
      const contest = contestDe(planche.id);
      const aToi = caisse.debloquees.includes(planche.id);
      return {
        planche,
        seuil: contest ? null : seuilDe(rang++),
        contest,
        lieu: tousLesLieux().find((l) => l.cachee?.id === planche.id)?.nom ?? null,
        aToi,
        nouvelle: aToi && !caisse.vues.includes(planche.id),
      };
    }),
  ];
}

/** Débloque tout ce qui est mérité. La planche de départ de l'un se débloque pour l'autre : les deux murs comptent. */
export function debloque(caisse: Caisse, persos: readonly Perso[], e: Exploits): void {
  const niveau = (nom: string | null) => tousLesLieux().find((l) => l.nom === nom)?.numero ?? 0;
  const merite = (a: Article): boolean =>
    (a.seuil !== null && caisse.ramasses >= a.seuil) ||
    (a.contest !== null && e.rangs.some((r) => r[niveau(a.contest)] === 'S')) ||
    (a.lieu !== null && e.acquis.some((x) => x[niveau(a.lieu)]?.missions.includes('planche')));
  for (const perso of persos)
    for (const a of rayon(perso, caisse)) if (!a.aToi && merite(a)) caisse.debloquees.push(a.planche.id);
}

/** Le dessin d'une planche vient d'être dévoilé. */
export function devoile(caisse: Caisse, a: Article): void {
  a.nouvelle = false;
  if (!caisse.vues.includes(a.planche.id)) caisse.vues.push(a.planche.id);
}

/** Le total à atteindre pour la prochaine planche (null : toutes celles qui se débloquent ainsi le sont). */
export const prochainSeuil = (articles: readonly Article[]): number | null =>
  articles.find((a) => a.seuil !== null && !a.aToi)?.seuil ?? null;

/** Le personnage sur la planche choisie (la sienne si celle-ci n'est pas à lui). */
export function surSaPlanche(perso: Perso, id: string, articles: readonly Article[]): Perso {
  const a = articles.find((x) => x.planche.id === id && x.aToi);
  return a ? { ...perso, planche: a.planche } : perso;
}
