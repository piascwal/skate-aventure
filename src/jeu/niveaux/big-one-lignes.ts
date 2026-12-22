/* Les lignes du stade (The Big One). En bas, les modules et les bowls ; au milieu, des passerelles de barres ; tout en
   haut, une ligne de vitesse qu'on gagne par un looping suspendu, puis par une voûte. */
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

const PASSERELLE: Morceau[] = [{ plat: 400 }, { barre: 420 }, { plat: 1050 }];
const HAUTE: Morceau[] = [
  { plat: 340 },
  { boost: true },
  { bosse: 320, haut: 50 },
  { barre: 460 },
  { plat: 1500 },
];
const SOMMET: Morceau[] = [
  { plat: 500 },
  { boost: true },
  { barre: 460 },
  { plat: 1100 },
  { trou: 220, chute: 60, nom: 'LE VIDE DES PROJECTEURS' },
  { plat: 300 },
  { boost: true },
  { barre: 420 },
  { plat: 700 },
  { trou: 220, chute: 60, nom: 'LE GRAND VIDE' },
  { plat: 300 },
  { bosse: 320, haut: 50 },
  { boost: true },
  { plat: 2000 },
  { pente: 900, chute: 385 },
  { boost: true },
  { barre: 420 },
  { plat: 280 },
  { trou: 210, chute: 30, nom: 'AU-DESSUS DU BOWL' },
  { plat: 400 },
  { boost: true },
  { barre: 420 },
  { trou: 210, chute: 30, nom: 'LE DOUBLE BOWL' },
  { plat: 700 },
];
const MEZZANINE: Morceau[] = [{ plat: 300 }, { boost: true }, { barre: 420 }, { plat: 800 }];

export function lignesDuStade(k: Constructeur): void {
  const passerelle = ligne(k, 2900, -300, PASSERELLE);
  monte(k, pisteDuNiveau(k, 2800, 'sol'), 2800, passerelle[0]!, 3270);
  finitSur(k, passerelle, pisteDuNiveau(k, 5750, 'sol'), 5750);
  sautEnBoucle(k, passerelle[0]!, 4700);

  const haute = ligne(k, 4910, -505, HAUTE);
  descend(k, haute[0]!, 5780, pisteDuNiveau(k, 6900, 'plateforme'), 6900);
  sautEnVoute(k, haute[0]!, 7500);

  const sommet = ligne(k, 8300, -705, SOMMET);
  finitSur(k, sommet, pisteDuNiveau(k, 21100, 'sol'), 21100);
  monte(k, pisteDuNiveau(k, 16360, 'sol'), 16360, sommet[2]!, 16880);

  const mezzanine = ligne(k, 11950, -250, MEZZANINE);
  monte(k, pisteDuNiveau(k, 11600, 'plateforme'), 11600, mezzanine[0]!, 12150);
  descend(k, sommet[1]!, 12480, mezzanine[0]!, 13080);
  poseSurMassif(k, mezzanine[0]!);
  finitSur(k, mezzanine, pisteDuNiveau(k, 14480, 'sol'), 14480);
}
