/* La boutique de skates : ce qu'on y trouve, à quel prix, et ce qu'on a déjà. Les planches sont à la famille : achetée ou trouvée
   par l'un, l'autre roule avec aussi, en histoire comme en arcade. Celles qui se cachent dans les niveaux sont à vendre : les
   trouver, c'est les avoir gratuitement (et être remboursé si on l'avait achetée). Règles pures. */
import { ficheDe } from './missions/liste';
import { type Acquis } from './missions/types';
import { NIVEAUX } from './niveaux';
import { type Perso } from './persos/types';
import { PLANCHES, type Planche } from './planches';

/** Skate coins. Une traversée de niveau en rapporte 100 à 200, bien plus en cherchant les lignes hautes. */
export const PRIX: Readonly<Record<string, number>> = {
  ancre: 200,
  neon: 300,
  metro: 300,
  vague: 400,
  pont: 450,
  eclair: 500,
  soleil: 600,
  trophee: 1000,
};

/** Le porte-monnaie, et ce qu'on a acheté avec. */
export interface Caisse {
  coins: number;
  achetees: string[];
}

export const caisseVide = (): Caisse => ({ coins: 0, achetees: [] });

export interface Article {
  planche: Planche;
  prix: number;
  /** on peut rouler avec */
  aToi: boolean;
  /** niveau où elle se cache, tant qu'on ne l'a pas */
  lieu: string | null;
}

type AcquisParNiveau = Readonly<Record<string, Acquis>>;

/** Les planches cachées, avec leur niveau (les niveaux ne sont construits qu'une fois). */
let cachees: { planche: Planche; numero: number; lieu: string }[] | null = null;
const planchesCachees = () =>
  (cachees ??= NIVEAUX.flatMap((creer) => {
    const n = creer();
    const planche = ficheDe(n)?.planche.modele;
    return planche ? [{ planche, numero: n.numero, lieu: n.nom }] : [];
  }));

/** Tout le mur : la planche du personnage, l'autre planche de départ, puis une par niveau. `acquis` : ceux de chaque
    personnage. */
export function rayon(perso: Perso, caisse: Caisse, acquis: readonly AcquisParNiveau[]): Article[] {
  const depart = [perso.planche, ...PLANCHES.filter((p) => p.id !== perso.planche.id)];
  return [
    ...depart.map((planche) => ({ planche, prix: 0, aToi: true, lieu: null })),
    ...planchesCachees().map(({ planche, numero, lieu }) => {
      const trouvee = acquis.some((a) => a[numero]?.missions.includes('planche'));
      const aToi = trouvee || caisse.achetees.includes(planche.id);
      return { planche, prix: PRIX[planche.id] ?? 0, aToi, lieu: aToi ? null : lieu };
    }),
  ];
}

/** Achète si l'on a de quoi ; renvoie vrai si c'est fait. */
export function achete(caisse: Caisse, a: Article): boolean {
  if (a.aToi || caisse.coins < a.prix) return false;
  caisse.coins -= a.prix;
  caisse.achetees.push(a.planche.id);
  a.aToi = true;
  a.lieu = null;
  return true;
}

/** Une planche vient d'être trouvée dans un niveau : déjà achetée, elle est remboursée. Renvoie la somme rendue. */
export function rembourse(caisse: Caisse, id: string): number {
  if (!caisse.achetees.includes(id)) return 0;
  caisse.achetees = caisse.achetees.filter((x) => x !== id);
  const prix = PRIX[id] ?? 0;
  caisse.coins += prix;
  return prix;
}

/** Le personnage sur la planche choisie (la sienne si celle-ci n'est pas, ou plus, à lui). */
export function surSaPlanche(perso: Perso, id: string, articles: readonly Article[]): Perso {
  const a = articles.find((x) => x.planche.id === id && x.aToi);
  return a ? { ...perso, planche: a.planche } : perso;
}
