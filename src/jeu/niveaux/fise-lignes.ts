/* Les lignes du FISE. En bas, le street et les bowls ; au milieu, le deck suspendu ; tout en haut, au-dessus du
   module géant, une ligne qu'on gagne en enchaînant un looping suspendu et une voûte. */
import { type Constructeur } from './constructeur';
import { poseSurMassif } from './massifs';
import {
  descend,
  finitSur,
  ligne,
  monte,
  type Morceau,
  pisteDuNiveau,
  sautEnBoucle,
  sautEnVoute,
} from './lignes';

const TRIBUNE: Morceau[] = [{ plat: 200 }, { boost: true }, { barre: 420 }, { plat: 1500 }];
const HAUTE: Morceau[] = [{ plat: 140 }, { bosse: 320, haut: 40 }, { plat: 750 }];
const SOMMET: Morceau[] = [
  { plat: 500 },
  { boost: true },
  { barre: 460 },
  { plat: 300 },
  { trou: 220, chute: 70, nom: 'LE VIDE DU MODULE GÉANT' },
  { plat: 300 },
  { boost: true },
  { bosse: 320, haut: 50 },
  { barre: 420 },
  { plat: 550 },
  { trou: 220, chute: 70, nom: 'LE GRAND FRISSON' },
  { plat: 100 },
  { boost: true },
  { barre: 420 },
  { plat: 50 },
  { trou: 220, chute: 100, nom: 'LA DERNIÈRE MARCHE' },
  { plat: 300 },
  { boost: true },
  { bosse: 320, haut: 50 },
  { pente: 600, chute: 200 },
  { boost: true },
  { barre: 420 },
  { trou: 210, chute: 30, nom: 'AU-DESSUS DU BOWL' },
  { plat: 800 },
];

export function lignesDuFise(k: Constructeur): void {
  const tribune = ligne(k, 4900, -620, TRIBUNE);
  monte(k, pisteDuNiveau(k, 4760, 'sol'), 4760, tribune[0]!, 5300);
  poseSurMassif(k, tribune[0]!);
  finitSur(k, tribune, pisteDuNiveau(k, 8150, 'sol'), 8150);
  sautEnBoucle(k, tribune[0]!, 6800);

  const haute = ligne(k, 7010, -825, HAUTE);
  sautEnVoute(k, haute[0]!, 7900);

  const sommet = ligne(k, 8700, -1025, SOMMET);
  const deck = pisteDuNiveau(k, 12700, 'plateforme');
  descend(k, sommet[1]!, 12470, deck, 13100);
  monte(k, deck, 12450, sommet[2]!, 13000);
  monte(k, pisteDuNiveau(k, 14930, 'sol'), 14930, sommet[3]!, 15500);
  finitSur(k, sommet, pisteDuNiveau(k, 17700, 'sol'), 17700);
}
