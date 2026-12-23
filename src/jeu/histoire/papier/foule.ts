/* La foule des commentaires sous chaque vidéo : des inconnus, plus nombreux à chaque fois. On n'a pas le temps de les
   lire tous, seulement de les voir défiler ; ceux qui font avancer l'histoire sont dans les films. */

export type Inconnu = readonly [de: string, texte: string];

export interface Foule {
  /** nombre de commentaires affiché quand les vues s'arrêtent */
  total: number;
  /** commentaires qui défilent par seconde (0 : ils arrivent un par un et restent là) */
  debit: number;
  gens: readonly Inconnu[];
}

const PARTOUT: readonly Inconnu[] = [
  ['ROMY', 'ENCORE !'],
  ['TOTO34', 'LE PETIT EST TROP FORT'],
  ['ANOUK', 'JE VEUX LE MÊME PÈRE'],
  ['BILAL', 'EN BOUCLE DEPUIS HIER'],
  ['MARCO', 'BRAVISSIMO !'],
  ['PIXELLE', 'LE CASQUE, LA CLASSE'],
  ['GASPARD', 'MON DOS A MAL POUR LUI'],
  ['SOFIA', 'OLÉ !'],
  ['TIMÉO', 'ABONNÉ DIRECT'],
  ['PROF DE MATHS', 'ET LES DEVOIRS ?'],
  ['ELIOTT', 'WOUAH'],
  ['NINA', 'JE MONTRE ÇA À PAPA'],
];

/** Ceux de la vidéo `numero` d'abord, puis tous les autres. */
const avec = (total: number, debit: number, ...gens: Inconnu[]): Foule => ({
  total,
  debit,
  gens: debit ? [...gens, ...PARTOUT] : gens,
});

const FOULES: readonly Foule[] = [
  avec(
    7,
    0,
    ['LOUISON', 'PREMIÈRE !'],
    ['LE VOISIN', 'C’ÉTAIT DONC ÇA, LE BRUIT'],
    ['HUGO', 'ILS SONT QUI ?'],
    ['CARLA', 'JOLI, LE COUCHER DE SOLEIL'],
    ['BASILE', 'PAS MAL'],
  ),
  avec(
    64,
    1,
    ['OSCAR', 'OUILLE'],
    ['MAËLLE', 'JE L’AI REPASSÉE 5 FOIS'],
    ['DR MOREAU', 'JE SUIS KINÉ, APPELEZ-MOI'],
  ),
  avec(1240, 1.5, ['PAU', 'BENVINGUTS !'], ['CLOÉ', 'LE FILS A GAGNÉ, NON ?'], ['IVAN', 'REVANCHE !']),
  avec(8900, 2, ['TYLER', 'SO COOL !'], ['MALO', 'LA TÊTE EN BAS !'], ['ROSALIE', 'J’AI LE VERTIGE']),
  avec(31000, 2.5, ['ABBY', 'MY STREET !'], ['KEVIN', 'ALLEZ LE MILLION !'], ['JULES', 'ET LE FEU ROUGE ?']),
  avec(412000, 3.5, ['FANNY', 'JE N’EN PEUX PLUS'], ['PEDRO', 'JAJAJA'], ['LILOU', 'ILS RIENT PAR TERRE !']),
  avec(
    530000,
    3.5,
    ['AXEL', 'J’Y ÉTAIS !'],
    ['MANON', 'EN MÊME TEMPS, LES DEUX !'],
    ['ENZO', 'ALLEZ MONTPELLIER'],
  ),
  avec(700000, 4, ['YUKI', 'SUGOI !'], ['ADAM', 'QUEL RUN'], ['ZOÉ', 'J’AI PLEURÉ, C’EST TOUT']),
];

export const foule = (video: number): Foule => FOULES[video - 1]!;
