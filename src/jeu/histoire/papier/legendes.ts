/* Les légendes de chaque lieu : les plus grands riders du coin, chez qui le père et le fils vont apprendre une chose
   de plus. Personnages inventés. */

export type QuiLegende = 'nora' | 'tomas' | 'lani' | 'joe' | 'victor' | 'enfant';

export type PoseLegende = 'regarde' | 'crie' | 'parle' | 'montre' | 'roule';

export interface Legende {
  nom: string;
  /** ce qu'on dit d'eux, sous leur nom */
  titre: string;
  /** images de la banque : au repos, puis bras levés */
  pnj: string;
  /** images de la banque : parle, montre, roule */
  gestes?: string;
  couleur: string;
}

export const LEGENDES: Record<QuiLegende, Legende> = {
  nora: {
    nom: 'NORA',
    titre: 'LA PATRONNE DU HANGAR',
    pnj: 'public-rider-skate-bonnet',
    gestes: 'legende-nora',
    couleur: '#ffb45a',
  },
  tomas: {
    nom: 'TOMÁS',
    titre: 'LE ROI DES BANCS',
    pnj: 'public-rider-skate-dreads',
    gestes: 'legende-tomas',
    couleur: '#ff7a6a',
  },
  lani: {
    nom: 'LANI',
    titre: 'REINE DE LA VAGUE',
    pnj: 'public-surfeuse',
    gestes: 'legende-lani',
    couleur: '#5ae0c8',
  },
  joe: {
    nom: 'JOE',
    titre: '40 ANS SANS FREINER',
    pnj: 'public-rider-skate-casquette',
    gestes: 'legende-joe',
    couleur: '#9ae06a',
  },
  victor: {
    nom: 'VICTOR',
    titre: 'LE PLUS HAUT DU MONDE',
    pnj: 'public-tatoue',
    gestes: 'legende-victor',
    couleur: '#c89aff',
  },
  enfant: { nom: 'LE PETIT', titre: '', pnj: 'public-enfant', couleur: '#ffd84a' },
};
