/* Ce que jouent les personnages dans les écrans de choix et de stats : des suites de courts passages (attendre, sauter,
   fêter…). Logique pure : pour un temps donné, l'animation, son image et la hauteur du saut. */
import { type Stat } from './progression';

export interface Passage {
  anim: string;
  /** durée (s) */
  duree: number;
  /** hauteur du saut (unités) ; l'animation s'étale alors sur toute sa durée */
  saut?: number;
  /** vitesse du décor (unités/s) : il roule */
  roule?: number;
}

/** Une suite de passages, reprise sans fin à partir de `reprise`. */
export interface Numero {
  passages: readonly Passage[];
  reprise: number;
}

export interface Instant {
  /** rang du passage dans le numéro */
  rang: number;
  passage: Passage;
  /** temps depuis le début du passage (s) */
  depuis: number;
  /** hauteur au-dessus du sol (unités) */
  hauteur: number;
}

const enBoucle = (...passages: Passage[]): Numero => ({ passages, reprise: 0 });

/** Personne n'est encore choisi : chacun attend, et regarde le joueur. */
export const ATTENTE: Numero = enBoucle(
  { anim: 'p8_repos', duree: 2 },
  { anim: 'p8_regard_joueur', duree: 1.5 },
);

/** Celui qu'on ne joue pas sort la caméra, vise, et s'emballe de temps en temps : c'est lui qui filmera. */
export const FILMEUR: Numero = {
  passages: [
    { anim: 'p8_sk_filme_bas', duree: 0.45 },
    { anim: 'p8_sk_filme_attend', duree: 0.8 },
    { anim: 'p8_sk_filme_content', duree: 1.2 },
    { anim: 'p8_sk_filme_attend', duree: 2 },
  ],
  reprise: 2,
};

const ROULE = 90;

/** On vient de le choisir : il saute sur sa planche, fait un flip, fête ça et s'en va en roulant. */
export const CHOISI: Numero = {
  passages: [
    { anim: 'p8_sk_ollie', duree: 0.16, roule: ROULE },
    { anim: 'p8_sk_kickflip', duree: 0.62, saut: 26, roule: ROULE * 2 },
    { anim: 'p8_sk_reception', duree: 0.22, roule: ROULE * 2 },
    { anim: 'p8_sk_fete', duree: 1.3, roule: ROULE },
    { anim: 'p8_sk_roule', duree: 2.4, roule: ROULE },
  ],
  reprise: 3,
};

export const EN_BALADE: Numero = enBoucle({ anim: 'p8_sk_roule', duree: 2, roule: ROULE });

/** L'effet d'une stat, montré par le personnage : plus elle est haute, plus ça se voit. */
export function demonstration(stat: Stat, niveau: number): Numero {
  const suite: Passage = { anim: 'p8_sk_roule', duree: 2, roule: ROULE };
  const montre = (...passages: Passage[]): Numero => ({
    passages: [...passages, suite],
    reprise: passages.length,
  });
  const pose: Passage = { anim: 'p8_sk_reception', duree: 0.22, roule: ROULE };
  if (stat === 'vitesse') return montre({ anim: 'p8_sk_pousse', duree: 1.5, roule: ROULE * (1 + niveau) });
  if (stat === 'pop')
    return montre(
      { anim: 'p8_sk_ollie', duree: 0.45 + 0.05 * niveau, saut: 10 + 6 * niveau, roule: ROULE },
      pose,
    );
  if (stat === 'equilibre')
    return montre({ anim: 'p8_sk_manual', duree: 0.8 + 0.3 * niveau, roule: ROULE * 1.5 });
  return montre({ anim: 'p8_sk_superman', duree: 0.8, saut: 30, roule: ROULE * 2 }, pose, {
    anim: 'p8_sk_fete',
    duree: 0.2 * niveau,
    roule: ROULE,
  });
}

/** Où en est le numéro après `t` secondes. */
export function instantDe(n: Numero, t: number): Instant {
  const somme = (de: number) => n.passages.slice(de).reduce((s, p) => s + p.duree, 0);
  const total = somme(0);
  const cycle = somme(n.reprise);
  let reste = t < total ? t : total - cycle + ((t - total) % cycle);
  let rang = 0;
  while (rang < n.passages.length - 1 && reste >= n.passages[rang]!.duree) reste -= n.passages[rang++]!.duree;
  const passage = n.passages[rang]!;
  const part = Math.min(1, reste / passage.duree);
  return { rang, passage, depuis: reste, hauteur: (passage.saut ?? 0) * 4 * part * (1 - part) };
}

/** L'image de l'animation à montrer : étalée sur un saut, sinon en boucle à son rythme. */
export function imageDuPassage(i: Instant, images: number, fps: number): number {
  if (!i.passage.saut) return Math.floor(i.depuis * fps) % images;
  return Math.min(images - 1, Math.floor((i.depuis / i.passage.duree) * images));
}
