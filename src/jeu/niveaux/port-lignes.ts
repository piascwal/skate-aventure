/* Les lignes du port. Le quai court tout en bas ; au-dessus, les passerelles, les murs et les toits du niveau
   sont reliés entre eux par des ponts de grue : on peut traverser le port sans jamais redescendre. */
import { type Constructeur } from './constructeur';
import { poseSurMassif } from './massifs';
import { descend, finitSur, ligne, monte, type Morceau, pisteDuNiveau } from './lignes';

const DOCKS: Morceau[] = [
  { plat: 300 },
  { barre: 420 },
  { plat: 600 },
  { trou: 220, chute: 50, nom: 'D’UN DOCK À L’AUTRE' },
  { plat: 300 },
  { boost: true },
  { barre: 420 },
  { trou: 220, chute: 50, nom: 'LE TROU DES GRUES' },
  { plat: 500 },
  { boost: true },
  { plat: 100 },
  { barre: 420 },
];
const GRUES: Morceau[] = [
  { plat: 200 },
  { boost: true },
  { barre: 460 },
  { trou: 220, chute: 70, nom: 'LA FLÈCHE DE LA GRUE' },
  { plat: 300 },
  { bosse: 320, haut: 50 },
  { boost: true },
  { barre: 420 },
  { trou: 220, chute: 70, nom: 'LE CONTREPOIDS' },
  { plat: 500 },
  { boost: true },
  { barre: 420 },
  { plat: 650 },
  { trou: 220, chute: 70, nom: 'AU-DESSUS DU CHANTIER' },
  { plat: 500 },
  { boost: true },
  { plat: 350 },
  { pente: 600, chute: 250 },
  { barre: 420 },
];
const ENTREPOTS: Morceau[] = [
  { plat: 200 },
  { boost: true },
  { barre: 460 },
  { trou: 220, chute: 50, nom: 'D’UN ENTREPÔT À L’AUTRE' },
  { bosse: 320, haut: 50 },
  { boost: true },
  { barre: 420 },
  { plat: 600 },
  { trou: 220, chute: 50, nom: 'LE DERNIER ENTREPÔT' },
  { pente: 260, chute: -70 },
  { boost: true },
  { barre: 420 },
  { pente: 340, chute: 110 },
];
const PHARE: Morceau[] = [
  { plat: 200 },
  { boost: true },
  { barre: 460 },
  { trou: 220, chute: 70, nom: 'LE SAUT DU PHARE' },
  { bosse: 320, haut: 50 },
  { boost: true },
  { barre: 420 },
  { trou: 220, chute: 70, nom: 'LE SAUT DE LA DIGUE' },
  { plat: 500 },
  { boost: true },
  { barre: 420 },
  { plat: 600 },
  { trou: 220, chute: 80, nom: 'VERS LA CRIÉE' },
  { plat: 100 },
  { boost: true },
  { barre: 420 },
];

function ouest(k: Constructeur): void {
  const docks = ligne(k, 4950, -430, DOCKS);
  const grue = pisteDuNiveau(k, 7000, 'plateforme');
  monte(k, pisteDuNiveau(k, 4450, 'plateforme'), 4450, docks[0]!, 5100);
  descend(k, docks[0]!, 6390, grue, 6960);
  monte(k, grue, 7720, docks[2]!, 8450);
  finitSur(k, docks, pisteDuNiveau(k, 10000, 'plateforme'), 10000);

  const grues = ligne(k, 15850, -760, GRUES);
  monte(k, pisteDuNiveau(k, 15300, 'plateforme'), 15300, grues[0]!, 15980);
  monte(k, pisteDuNiveau(k, 17900, 'sol'), 17900, grues[2]!, 19000);
  descend(k, grues[2]!, 20600, pisteDuNiveau(k, 21800, 'sol'), 21800);
  finitSur(k, grues, pisteDuNiveau(k, 23700, 'plateforme'), 23700);
}

function est(k: Constructeur): void {
  const entrepots = ligne(k, 28450, -480, ENTREPOTS);
  monte(k, pisteDuNiveau(k, 27950, 'plateforme'), 27950, entrepots[0]!, 28580);
  descend(k, entrepots[1]!, 31320, pisteDuNiveau(k, 32250, 'sol'), 32250);
  monte(k, pisteDuNiveau(k, 30800, 'sol'), 30800, entrepots[2]!, 31830);
  poseSurMassif(k, entrepots[1]!);
  poseSurMassif(k, entrepots[2]!);
  finitSur(k, entrepots, pisteDuNiveau(k, 34050, 'sol'), 34050);

  const phare = ligne(k, 39800, -680, PHARE);
  monte(k, pisteDuNiveau(k, 39460, 'plateforme'), 39460, phare[0]!, 39930);
  descend(k, phare[2]!, 44230, pisteDuNiveau(k, 45400, 'sol'), 45400);
  finitSur(k, phare, pisteDuNiveau(k, 46750, 'plateforme'), 46750);
}

export function lignesDuPort(k: Constructeur): void {
  ouest(k);
  est(k);
}
