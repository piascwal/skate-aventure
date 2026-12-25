/* Les planches d'un personnage en arcade : la sienne, celles de départ, et celles qu'il a trouvées dans les niveaux. */
import { type Niveau } from '../niveaux/types';
import { type Perso } from '../persos/types';
import { PLANCHES, type Planche } from '../planches';
import { ficheDe } from './liste';
import { type Acquis } from './types';

export interface PlancheAuChoix {
  planche: Planche;
  /** niveau où elle se cache encore ; null : on peut rouler avec */
  cachee: string | null;
}

/** La planche du personnage d'abord, puis l'autre planche de départ, puis une par niveau. */
export function planchesDe(
  perso: Perso,
  acquis: Readonly<Record<string, Acquis>>,
  niveaux: readonly Pick<Niveau, 'nom' | 'numero'>[],
): PlancheAuChoix[] {
  const depart = [perso.planche, ...PLANCHES.filter((p) => p.id !== perso.planche.id)];
  return [
    ...depart.map((planche) => ({ planche, cachee: null })),
    ...niveaux.flatMap((n) => {
      const planche = ficheDe(n)?.planche.modele;
      const trouvee = acquis[n.numero]?.missions.includes('planche') ?? false;
      return planche ? [{ planche, cachee: trouvee ? null : n.nom }] : [];
    }),
  ];
}

/** Le personnage sur la planche choisie (la sienne si elle n'est pas, ou plus, trouvée). */
export function surSaPlanche(perso: Perso, id: string, choix: readonly PlancheAuChoix[]): Perso {
  const p = choix.find((c) => c.planche.id === id && c.cachee === null);
  return p ? { ...perso, planche: p.planche } : perso;
}
