/* L'histoire de MAT, racontée entre les niveaux par les personnages 8 bits de la banque : MAT, Clem
   (qui filme tout) et Roro (le vieux du port). Chaque chapitre est une suite de répliques ; pendant
   une réplique, celui qui parle joue une animation, et les autres peuvent réagir. */
import { type Rang } from '../sequences';

export type Perso = 'mat' | 'clem' | 'roro';

export interface Replique {
  qui: Perso;
  /** animation de la banque jouée par celui qui parle */
  anim: string;
  texte: string;
  /** réactions des autres pendant la réplique */
  autres?: Partial<Record<Perso, string>>;
  /** le public réagit (acclamations) */
  public?: boolean;
}

export interface Chapitre {
  titre: string;
  /** qui est sur scène (de gauche à droite) */
  scene: readonly Perso[];
  /** un public est là (contest) */
  foule: boolean;
  repliques: readonly Replique[];
}

const bon = (r: Rang | null): boolean => r === 'S' || r === 'A';

/** Chapitre joué avant le niveau `n` (1 = premier), selon le rang obtenu au niveau précédent. */
export function chapitreAvant(n: number, rangPrecedent: Rang | null): Chapitre {
  const c = CHAPITRES[n - 1];
  if (!c) return { titre: '', scene: ['mat'], foule: false, repliques: [] };
  return c(rangPrecedent);
}

/** Chapitre de fin, après le dernier niveau. */
export function chapitreFinal(rang: Rang | null): Chapitre {
  if (bon(rang))
    return {
      titre: 'LE GRAND CONTEST',
      scene: ['clem', 'mat', 'roro'],
      foule: true,
      repliques: [
        { qui: 'roro', anim: 'p8_victoire', texte: 'Le jury est unanime…', public: true },
        { qui: 'clem', anim: 'p8_victoire', texte: 'MAT gagne le Grand Contest !', public: true },
        { qui: 'mat', anim: 'p8_sk_fete', texte: 'On l’a fait ! Tous ensemble !', public: true },
        {
          qui: 'mat',
          anim: 'p8_tope',
          texte: 'Merci la bande.',
          autres: { clem: 'p8_victoire', roro: 'p8_victoire' },
        },
        { qui: 'roro', anim: 'p8_repos', texte: 'Bon. Et l’an prochain, on vise les X-Games ?' },
        { qui: 'mat', anim: 'p8_rire', texte: 'Laisse-moi d’abord dormir une semaine.' },
      ],
    };
  return {
    titre: 'LE GRAND CONTEST',
    scene: ['clem', 'mat', 'roro'],
    foule: true,
    repliques: [
      { qui: 'mat', anim: 'p8_tristesse', texte: 'Pas de podium cette fois…' },
      {
        qui: 'clem',
        anim: 'p8_repos',
        texte: 'Ta vidéo a fait 10 000 vues. Le public t’adore.',
        public: true,
      },
      { qui: 'roro', anim: 'p8_repos', texte: 'Un contest, ça se rejoue. Reviens plus fort.' },
      { qui: 'mat', anim: 'p8_fierte', texte: 'Rendez-vous l’an prochain. Je serai prêt.' },
    ],
  };
}

const CHAPITRES: readonly ((r: Rang | null) => Chapitre)[] = [
  () => ({
    titre: 'CHAPITRE 1 : LE PORT',
    scene: ['clem', 'mat', 'roro'],
    foule: false,
    repliques: [
      { qui: 'mat', anim: 'p8_baille', texte: 'Sept heures du matin… le port est à nous.' },
      { qui: 'roro', anim: 'p8_repos', texte: 'MAT ! T’as vu l’affiche ? Le Grand Contest, à la station !' },
      { qui: 'mat', anim: 'p8_surprise', texte: 'Le Grand Contest ? Moi ?', autres: { clem: 'p8_victoire' } },
      { qui: 'clem', anim: 'p8_repos', texte: 'Je filme tout. Montre-moi ce que tu sais faire.' },
      { qui: 'roro', anim: 'p8_repos', texte: 'Commence par le port. Et ramasse les étoiles !' },
      { qui: 'mat', anim: 'p8_fierte', texte: 'C’est parti.' },
    ],
  }),
  (r) => ({
    titre: 'CHAPITRE 2 : LE HANGAR',
    scene: ['clem', 'mat', 'roro'],
    foule: false,
    repliques: [
      bon(r)
        ? { qui: 'roro', anim: 'p8_victoire', texte: 'Propre ! Le port n’avait jamais vu ça.' }
        : { qui: 'mat', anim: 'p8_gratte_tete', texte: 'Bon… je peux faire mieux.' },
      { qui: 'clem', anim: 'p8_saut', texte: 'Il pleut. On file au hangar : je tourne ta vidéo.' },
      { qui: 'clem', anim: 'p8_repos', texte: 'Deux minutes de run. Le plus gros combo possible.' },
      { qui: 'mat', anim: 'p8_fierte', texte: 'Deux minutes ? Je ne m’arrête pas.' },
    ],
  }),
  (r) => ({
    titre: 'CHAPITRE 3 : LE CENTRE-VILLE',
    scene: ['clem', 'mat', 'roro'],
    foule: false,
    repliques: [
      bon(r)
        ? {
            qui: 'roro',
            anim: 'p8_victoire',
            texte: 'Quelle vidéo ! Le hangar en tremble encore.',
            autres: { mat: 'p8_joie' },
          }
        : {
            qui: 'mat',
            anim: 'p8_gratte_tete',
            texte: 'Bon… je peux faire mieux.',
            autres: { roro: 'p8_repos' },
          },
      { qui: 'clem', anim: 'p8_repos', texte: 'Ma vidéo tourne déjà ! Prochaine étape : le centre-ville.' },
      { qui: 'roro', anim: 'p8_repos', texte: 'Attention aux passants. Et aux pigeons.' },
      { qui: 'mat', anim: 'p8_reflexion', texte: 'Des rails partout… il va falloir slider.' },
      { qui: 'clem', anim: 'p8_saut', texte: 'Bouton du haut au-dessus du rail. Facile.' },
    ],
  }),
  (r) => ({
    titre: 'CHAPITRE 4 : LA PLAGE',
    scene: ['clem', 'mat', 'roro'],
    foule: false,
    repliques: [
      bon(r)
        ? {
            qui: 'roro',
            anim: 'p8_victoire',
            texte: 'Un sponsor t’a vu en ville. Il t’invite en Californie !',
          }
        : { qui: 'roro', anim: 'p8_repos', texte: 'Un sponsor te laisse une chance : la Californie.' },
      { qui: 'mat', anim: 'p8_joie', texte: 'Les piscines vides ? Le pipe en béton ?' },
      { qui: 'clem', anim: 'p8_saut', texte: 'En haut la jetée, en bas les piscines. À toi de choisir.' },
    ],
  }),
  (r) => ({
    titre: 'CHAPITRE 5 : LES QUALIFS',
    scene: ['clem', 'mat', 'roro'],
    foule: true,
    repliques: [
      bon(r)
        ? { qui: 'clem', anim: 'p8_victoire', texte: 'Tout le monde parle de toi en ville !', public: true }
        : { qui: 'clem', anim: 'p8_repos', texte: 'C’était chaud, la ville. Tu tiens le coup ?' },
      { qui: 'mat', anim: 'p8_essouffle', texte: 'J’ai les jambes en compote.' },
      { qui: 'roro', anim: 'p8_repos', texte: 'Ce soir : les qualifs au skatepark. Il y aura du monde.' },
      { qui: 'mat', anim: 'p8_peur', texte: 'Du monde… genre, un public ?', public: true },
      { qui: 'roro', anim: 'p8_victoire', texte: 'Un vrai. Fais-les crier.' },
      { qui: 'mat', anim: 'p8_sk_tape_planche', texte: 'OK. On y va.' },
    ],
  }),
  (r) => ({
    titre: 'CHAPITRE 6 : LA DEMI-FINALE',
    scene: ['clem', 'mat', 'roro'],
    foule: true,
    repliques: [
      bon(r)
        ? { qui: 'roro', anim: 'p8_victoire', texte: 'Qualifié ! Direction la station !', public: true }
        : { qui: 'roro', anim: 'p8_repos', texte: 'Qualifié de justesse. Ça compte quand même.' },
      { qui: 'mat', anim: 'p8_frissonne', texte: 'Il fait un froid de canard ici.' },
      {
        qui: 'clem',
        anim: 'p8_victoire',
        texte: 'Il neige toujours à la station !',
        autres: { roro: 'p8_victoire' },
      },
      { qui: 'roro', anim: 'p8_repos', texte: 'Le jury regarde les combos. Enchaîne, ne t’arrête pas.' },
      {
        qui: 'mat',
        anim: 'p8_fierte',
        texte: 'Pour le port. Pour la bande.',
        autres: { clem: 'p8_victoire' },
      },
    ],
  }),
  (r) => ({
    titre: 'CHAPITRE 7 : LE FISE',
    scene: ['clem', 'mat', 'roro'],
    foule: true,
    repliques: [
      bon(r)
        ? {
            qui: 'roro',
            anim: 'p8_victoire',
            texte: 'En finale ! Direction le FISE, à Montpellier !',
            public: true,
          }
        : { qui: 'roro', anim: 'p8_repos', texte: 'En finale de justesse. Le FISE t’attend.' },
      { qui: 'mat', anim: 'p8_peur', texte: 'On part du haut de la méga-rampe ?', public: true },
      { qui: 'clem', anim: 'p8_victoire', texte: 'Tout le monde est là. Je filme tout !' },
      { qui: 'mat', anim: 'p8_sk_tape_planche', texte: 'Pour la bande. On y va.' },
    ],
  }),
  (r) => ({
    titre: 'CHAPITRE 8 : LE CONTEST DU SAMEDI SOIR',
    scene: ['clem', 'mat', 'roro'],
    foule: true,
    repliques: [
      bon(r)
        ? {
            qui: 'roro',
            anim: 'p8_victoire',
            texte: 'Quel parcours ! Toute la place t’attend.',
            public: true,
          }
        : { qui: 'roro', anim: 'p8_repos', texte: 'Il te reste le contest de ce soir pour les convaincre.' },
      { qui: 'mat', anim: 'p8_peur', texte: 'La mini-rampe, là-haut, devant la mairie ?', public: true },
      { qui: 'clem', anim: 'p8_repos', texte: 'Deux runs de 45 secondes. Le jury garde le meilleur.' },
      { qui: 'roro', anim: 'p8_repos', texte: 'Varie tes figures, et passe le spine.' },
      { qui: 'mat', anim: 'p8_sk_tape_planche', texte: 'Deux runs. Un seul suffira.' },
    ],
  }),
];

/** Animations des amis (ils n'ont que les planches p8_base et p8_actions). */
export const ANIMS_AMIS: readonly string[] = ['p8_repos', 'p8_marche', 'p8_saut', 'p8_victoire'];

/** Toutes les répliques possibles (pour les tests). */
export function toutesLesRepliques(): Replique[] {
  const rangs: (Rang | null)[] = [null, 'S', 'C'];
  return [...CHAPITRES.flatMap((c) => rangs.map((r) => c(r))), ...rangs.map((r) => chapitreFinal(r))].flatMap(
    (c) => [...c.repliques],
  );
}

/** Animations demandées à un personnage par l'histoire (pour vérifier la banque). */
export function animsDe(perso: Perso): string[] {
  const noms = toutesLesRepliques().flatMap((r) => [
    ...(r.qui === perso ? [r.anim] : []),
    ...(r.autres?.[perso] ? [r.autres[perso]] : []),
  ]);
  return [...new Set(noms)];
}
