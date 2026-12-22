/* Les lignes de la plage. En bas, la promenade (bowls, transferts) ; au milieu, la jetée et le toit des cabines
   (barres et combos) ; tout en haut, les pontons du ciel (vitesse, trous, loopings suspendus). On passe de
   l'une à l'autre tout le long du niveau. */
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { adosse, poseSurMassif } from './massifs';
import { descend, finitSur, ligne, monte, pisteDuNiveau, sautEnBoucle, sautEnVoute } from './lignes';

/** Au-dessus du pipe : on y monte par un looping suspendu depuis la jetée. */
function pontons(k: Constructeur): void {
  const jetee = pisteDuNiveau(k, 6200, 'plateforme');
  sautEnBoucle(k, jetee, 6150, 'haut');
  const l = ligne(k, 6360, -440, [{ plat: 440 }, { barre: 420 }, { plat: 1500 }]);
  descend(k, l[0]!, 8180, pisteDuNiveau(k, 8850, 'sol'), 8850);
  sautEnBoucle(k, l[0]!, 8640);
}

/** Les pontons du ciel, au-dessus du grand huit, puis la ligne des bassins. */
function ciel(k: Constructeur): void {
  const toit = pisteDuNiveau(k, 12700, 'plateforme');
  const l = ligne(k, 8800, -640, [
    { plat: 700 },
    { bosse: 320, haut: 50 },
    { boost: true },
    { barre: 460 },
    { trou: 210, chute: 60, nom: 'LE VIDE DU GRAND HUIT' },
    { plat: 300 },
    { boost: true },
    { barre: 420 },
    { plat: 1000 },
    { boost: true },
    { plat: 160 },
  ]);
  descend(k, l[1]!, 12600, toit, 13250);
  const bassins = ligne(k, 13550, -420, [
    { plat: 500 },
    { barre: 420 },
    { boost: true },
    { trou: 200, chute: 50, nom: 'AU-DESSUS DU BASSIN' },
    { barre: 380 },
    { plat: 400 },
    { boost: true },
    { trou: 210, chute: 50, nom: 'LE GRAND BASSIN' },
    { plat: 760 },
    { pente: 560, chute: -140 },
    { plat: 460 },
  ]);
  finitSur(k, l, bassins[0]!, 13950);
  monte(k, toit, 13330, bassins[0]!, 13850);
  phare(k, bassins[2]!);
}

/** Le saut du phare : une voûte lance par-dessus la boucle des bassins, jusqu'au dernier ponton. */
function phare(k: Constructeur, bassins: Trace): void {
  descend(k, bassins, 17500, pisteDuNiveau(k, 18600, 'sol'), 18600);
  poseSurMassif(k, bassins);
  adosse(k, sautEnVoute(k, bassins, 17900));
  const haut = ligne(k, 18700, -660, [
    { plat: 700 },
    { barre: 420 },
    { boost: true },
    { trou: 210, chute: 80, nom: 'LE SAUT DU PHARE' },
    { plat: 500 },
  ]);
  const vagues = ligne(k, 19650, -200, [
    { plat: 300 },
    { boost: true },
    { barre: 420 },
    { trou: 190, chute: 30, nom: 'LA VAGUE DE BOIS' },
    { plat: 900 },
    { barre: 420 },
    { plat: 300 },
  ]);
  const tour = pisteDuNiveau(k, 24400, 'plateforme');
  monte(k, pisteDuNiveau(k, 20050, 'sol'), 20050, vagues[0]!, 20690);
  finitSur(k, haut, vagues[1]!, 22300);
  finitSur(k, vagues, tour, 24270);
  // depuis la tour, un dernier ponton jusqu'au bout de la plage
  const fin = ligne(k, 24850, -270, [
    { plat: 260 },
    { boost: true },
    { barre: 460 },
    { trou: 200, chute: 40, nom: 'LE DERNIER PONTON' },
    { plat: 120 },
    { barre: 380 },
  ]);
  finitSur(k, fin, pisteDuNiveau(k, 27560, 'sol'), 27560);
}

export function lignesDeLaPlage(k: Constructeur): void {
  // du sol au toit des cabines, sans passer par les voûtes
  monte(k, pisteDuNiveau(k, 12350, 'sol'), 12350, pisteDuNiveau(k, 12700, 'plateforme'), 12900);
  pontons(k);
  ciel(k);
}
