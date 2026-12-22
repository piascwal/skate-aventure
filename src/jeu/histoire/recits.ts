/* Les films entre les niveaux racontent l'histoire : le personnage choisi (« joueur ») et sa bande (Clem
   qui filme tout, Roro le vieux du port) se parlent, réagissent, s'emballent. Chaque film est une suite de
   moments : qui est là, qui arrive en courant, ce qu'ils jouent, et une légende en bas, façon BD.
   Les amis n'ont pour l'instant que leurs planches de base (repos, course, saut, victoire). */
import { type Clip, type GenreFond, type Mot, type MouvementCamera, type Piste, type Plan } from './clip';

export type Qui = 'joueur' | 'clem' | 'roro';

interface Role {
  qui: Qui;
  anim: string;
  x: number;
  sens?: 1 | -1;
  /** il entre en courant (ou en poussant, pour le joueur) depuis ce côté */
  arrive?: 'gauche' | 'droite';
  /** puis il enchaîne cette animation à l'instant `a` */
  puis?: string;
  a?: number;
}

export interface Moment {
  duree: number;
  fond: GenreFond;
  roles: readonly Role[];
  /** qui parle (couleur de la légende), ou null pour le narrateur */
  parle: Qui | null;
  legende: string;
  /** gros mot qui claque en haut */
  gros?: string;
}

type Couleurs = readonly [string, string, string];

export const COULEURS_PERSOS: Readonly<Record<Qui, string>> = {
  joueur: '#ff5a4a',
  clem: '#ffd84a',
  roro: '#4ab0ff',
};
const NOMS: Readonly<Record<Exclude<Qui, 'joueur'>, string>> = { clem: 'CLEM', roro: 'RORO' };
const NARRATEUR = '#fff2d6';
const ENCRE = '#1a1a24';
/** taille de la police des légendes, et lettres par ligne à cette taille */
const TAILLE_LEGENDE = 1.6;
const LETTRES_PAR_LIGNE = 28;
const Y_LEGENDE = 66;
const INTERLIGNE = 13;
const Y_PIEDS = 55;
const ECHELLE = 2;
const HORS_CHAMP = 240;
const DUREE_ENTREE = 0.7;
const LARGEUR_GROS = 250;

/** « ? », « ! », « : » ne passent jamais seuls à la ligne. */
const SEULS = / (?=[?!:;]+( |$))/g;
const INSECABLE = '\u00a0';

export function decoupe(texte: string, parLigne = LETTRES_PAR_LIGNE): string[] {
  const lignes: string[] = [];
  let ligne = '';
  for (const mot of texte.replace(SEULS, INSECABLE).split(' ')) {
    if (ligne && `${ligne} ${mot}`.length > parLigne) {
      lignes.push(ligne);
      ligne = mot;
    } else ligne = ligne ? `${ligne} ${mot}` : mot;
  }
  if (ligne) lignes.push(ligne);
  return lignes.map((l) => l.replaceAll(INSECABLE, ' '));
}

function legende(m: Moment, nomJoueur: string): Mot[] {
  const nom = m.parle === null ? '' : m.parle === 'joueur' ? nomJoueur : NOMS[m.parle];
  const texte = nom ? `${nom} : ${m.legende}` : m.legende;
  const couleur = m.parle ? COULEURS_PERSOS[m.parle] : NARRATEUR;
  return decoupe(texte).map((l, i) => ({
    texte: l,
    debut: 0.25 + i * 0.5,
    fin: m.duree,
    x: 0,
    y: Y_LEGENDE + i * INTERLIGNE,
    taille: TAILLE_LEGENDE,
    entree: 'machine',
    couleur,
    ombre: ENCRE,
  }));
}

/** Pistes d'un rôle : l'entrée en courant (s'il y en a une), puis son jeu, puis la suite. */
function pistes(r: Role, duree: number): Piste[] {
  const pose = { x: r.x, y: Y_PIEDS, e: ECHELLE };
  const sens = r.sens ?? (r.arrive === 'droite' ? -1 : 1);
  const res: Piste[] = [];
  let debut = 0;
  if (r.arrive) {
    const depuis = r.arrive === 'gauche' ? -HORS_CHAMP : HORS_CHAMP;
    const course = r.qui === 'joueur' ? 'p8_sk_pousse' : 'p8_course';
    res.push({
      qui: r.qui,
      anim: course,
      debut: 0,
      fin: DUREE_ENTREE,
      sens: r.arrive === 'gauche' ? 1 : -1,
      boucle: true,
      cles: [
        { t: 0, ...pose, x: depuis },
        { t: DUREE_ENTREE, ...pose, f: 'sortie' },
      ],
    });
    debut = DUREE_ENTREE;
  }
  const bascule = r.puis && r.a !== undefined ? r.a : duree;
  res.push({ qui: r.qui, anim: r.anim, debut, fin: bascule, sens, cles: [{ t: debut, ...pose }] });
  if (r.puis && bascule < duree)
    res.push({ qui: r.qui, anim: r.puis, debut: bascule, fin: duree, sens, cles: [{ t: bascule, ...pose }] });
  return res;
}

/** Un moment du récit devient un plan du film. */
/** caméra d'un moment calme : lent travelling latéral (le fond, plus loin, glisse moins : relief) */
const TRAVELLING: MouvementCamera = {
  de: { x: -16, y: 0, zoom: 1 },
  vers: { x: 16, y: 0, zoom: 1 },
  f: 'lineaire',
};
/** caméra d'un moment fort : coup de zoom sur les personnages quand le gros mot claque */
const COUP_DE_ZOOM: MouvementCamera = {
  de: { x: 0, y: 0, zoom: 1 },
  vers: { x: 0, y: -16, zoom: 1.34 },
  debut: 0.3,
  fin: 0.42,
  f: 'sortie',
};

export function planDuMoment(m: Moment, c: Couleurs, nomJoueur: string): Plan {
  const gros: Mot[] = m.gros
    ? [
        {
          texte: m.gros,
          debut: 0.3,
          fin: m.duree,
          x: 0,
          y: -58,
          // les mots longs rétrécissent pour tenir à l'écran
          taille: Math.min(4, LARGEUR_GROS / (m.gros.length * 6)),
          entree: 'claque',
          couleur: c[2],
          ombre: ENCRE,
        },
      ]
    : [];
  return {
    duree: m.duree,
    fond: { genre: m.fond, couleurs: c },
    pistes: m.roles.flatMap((r) => pistes(r, m.duree)),
    mots: [...gros, ...legende(m, nomJoueur)],
    bandeau: true,
    camera: m.gros ? COUP_DE_ZOOM : TRAVELLING,
    ...(m.gros ? { secousses: [0.3] } : {}),
  };
}

/** Film d'un récit : ses moments, puis (s'il y en a) les plans de fin (titre du niveau, départ). */
export function filmDuRecit(moments: readonly Moment[], c: Couleurs, nomJoueur: string, fin: Plan[]): Clip {
  return { plans: [...moments.map((m) => planDuMoment(m, c, nomJoueur)), ...fin] };
}
