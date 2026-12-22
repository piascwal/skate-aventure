/* Le contest du FISE, le samedi soir devant la mairie de Montpellier : la « spine ramp », deux mini-rampes dos
   à dos (en W) sur une scène en hauteur, au milieu du public. Deux runs de 45 secondes notés par le jury, la
   meilleure note compte. Tout se joue dans les courbes : pomper pour monter, enchaîner les airs au coping,
   passer le spine d'une rampe à l'autre. Un plateau à chaque bout, où l'on peut se
   poser et repartir, fermé par un panneau (wall ride en l'air ou en manual). */
import { type ReglesContest, paliersDe } from '../contest';
import { Tortue } from '../geometrie/tortue';
import { type PointTrace, type Trace, pointA } from '../geometrie/trace';
import { type Vec } from '../geometrie/vecteur';
import { Constructeur } from './constructeur';
import { type Niveau } from './types';

const DUREE_RUN = 45;

/** hauteur du coping (et des plateaux) au-dessus du fond plat : trois fois le skateur */
const COPING = -140;
/** hauteur de la crête du spine : les trois quarts des plateaux, comme sur les photos */
const CRETE = -105;
const FOND = 250;
/** épaisseur du spine entre ses deux copings */
const SPINE = 10;
const PLATEAU = 260;
/** Les adversaires (inventés) : la première note est celle du champion en titre. */
const REGLES: ReglesContest = {
  runs: 2,
  duree: DUREE_RUN,
  coping: COPING,
  objectifs: { variete: 16, combo: 50000, hauteur: 200, posees: 8 },
  rivaux: [
    { nom: 'NINO', note: 86 },
    { nom: 'JADE', note: 79 },
    { nom: 'CLEM', note: 72 },
    { nom: 'TAO', note: 64 },
    { nom: 'RORO', note: 55 },
    { nom: 'LOU', note: 46 },
    { nom: 'SACHA', note: 35 },
  ],
};
/** petite courbe au pied du panneau qui ferme chaque plateau : on y rebondit vers la rampe */
const RENVOI = 30;
/** hauteur du sol de la place sous le plancher de la scène */
const PLACE = 130;
/** le transfert se pose dans la courbe d'en face, à cette distance de la crête (le long de la courbe) */
const POSE_TRANSFERT = 45;
/** en sortant d'une rampe, on se pose sur le plateau à cette distance du bord */
const POSE_PLATEAU = 80;

const bout = (t: Trace): Vec => t.points[t.points.length - 1]!;

/** Angle de la courbe à la crête, moins haute que les plateaux : presque la verticale. */
const ANGLE_CRETE = (Math.acos(1 - CRETE / COPING) * 180) / Math.PI;

/** Une mini-rampe : courbe, fond plat, courbe ; elle monte à la verticale du côté du plateau. */
function miniRampe(k: Constructeur, x: number, y: number, degres: [number, number]): Trace {
  const t = k.ajoute(
    new Tortue(x, y, degres[0]).courbeVers(-COPING, 0).droit(FOND).courbeVers(-COPING, -degres[1]),
    'module',
  );
  t.coping = true;
  return t;
}

/** Les plateaux, reliés à la courbe seulement en plongeant : en montant, on saute au coping. */
function plateaux(k: Constructeur, gauche: Trace, droite: Trace): { depart: Trace; fin: Trace } {
  const a = gauche.points[0]!;
  const b = bout(droite);
  const depart = k.ajoute(
    new Tortue(a.x - PLATEAU - RENVOI, COPING - RENVOI - 20, 90)
      .droit(20)
      .courbeVers(RENVOI, 0)
      .droit(PLATEAU),
    'module',
  );
  depart.ferme = true;
  depart.mur = true;
  depart.repos = depart.longueur - PLATEAU;
  depart.liens.push({ s: depart.longueur, sens: 1, vers: gauche.id, sVers: 0 });
  const fin = k.ajoute(new Tortue(b.x, b.y).droit(PLATEAU).courbeVers(RENVOI, -90).droit(20), 'module');
  fin.ferme = true;
  fin.mur = true;
  fin.repos = PLATEAU;
  fin.liens.push({ s: 0, sens: -1, vers: droite.id, sVers: droite.longueur });
  return { depart, fin };
}

export function niveauContest(numero: number): Niveau {
  const k = new Constructeur();
  const gauche = miniRampe(k, 0, COPING, [90, ANGLE_CRETE]);
  const droite = miniRampe(k, bout(gauche).x + SPINE, CRETE, [ANGLE_CRETE, 90]);
  const bordG = bout(gauche);
  const bordD = droite.points[0]!;
  const plat = (x: number): PointTrace => ({ x, y: COPING, angle: 0 });
  gauche.sorties = {
    debut: plat(gauche.points[0]!.x - POSE_PLATEAU),
    fin: pointA(droite, POSE_TRANSFERT),
  };
  droite.sorties = {
    debut: pointA(gauche, gauche.longueur - POSE_TRANSFERT),
    fin: plat(bout(droite).x + POSE_PLATEAU),
  };
  k.gaps.push({ nom: 'SPINE TRANSFER', x0: bordG.x, x1: bordD.x, points: 400, deuxSens: true });
  const { depart, fin } = plateaux(k, gauche, droite);
  // la scène dessine elle-même la rampe et ses plateaux
  k.illustres.push(...k.traces.map((t) => t.id));
  return k.niveau({
    numero,
    nom: 'CONTEST DU FISE',
    ambiance: 'contest',
    depart,
    departS: depart.longueur - 90,
    tempsReference: DUREE_RUN,
    chrono: DUREE_RUN,
    contest: REGLES,
    paliers: paliersDe(REGLES.rivaux),
    scene: {
      x0: depart.points[0]!.x,
      x1: bout(fin).x,
      plancher: 0,
      place: PLACE,
      coping: COPING,
      rampes: [gauche.id, droite.id],
      plateaux: [depart.id, fin.id],
    },
  });
}
