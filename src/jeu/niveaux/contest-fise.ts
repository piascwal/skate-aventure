/* Le contest du FISE, le samedi soir devant la mairie de Montpellier : la « spine ramp », deux mini-rampes dos
   à dos (en W) sur une scène en hauteur, au milieu du public. Deux runs de 45 secondes notés par le jury, la
   meilleure note compte. Tout se joue dans les courbes : pomper pour monter, enchaîner les airs au coping,
   passer le spine d'une rampe à l'autre. Un plateau à chaque bout, fermé par une petite courbe qui renvoie. */
import { PALIERS_CONTEST } from '../contest';
import { Tortue } from '../geometrie/tortue';
import { type Trace } from '../geometrie/trace';
import { type Vec } from '../geometrie/vecteur';
import { Constructeur } from './constructeur';
import { type Niveau } from './types';

const DUREE_RUN = 45;
const RUNS = 2;

/** hauteur du coping (et des plateaux) au-dessus du fond plat : trois fois le skateur */
const COPING = -140;
const FOND = 250;
/** épaisseur du spine entre ses deux copings */
const SPINE = 10;
const PLATEAU = 260;
/** petite courbe au fond de chaque plateau */
const RENVOI = 60;
/** hauteur du sol de la place sous le plancher de la scène */
const PLACE = 130;
/** le transfert se pose là dans la courbe d'en face (part du quart de cercle, depuis le coping) */
const PART_TRANSFERT = 0.2;

const bout = (t: Trace): Vec => t.points[t.points.length - 1]!;

/** Une mini-rampe : courbe, fond plat, courbe ; ses deux bouts finissent à la verticale. */
function miniRampe(k: Constructeur, x: number): Trace {
  const t = k.ajoute(
    new Tortue(x, COPING, 90).courbeVers(-COPING, 0).droit(FOND).courbeVers(-COPING, -90),
    'module',
  );
  t.coping = true;
  return t;
}

/** Point du quart de cercle où se pose le transfert, `cote` : 1 vers la droite, -1 vers la gauche. */
function poseDuTransfert(bord: Vec, cote: 1 | -1): Vec {
  const a = (PART_TRANSFERT * Math.PI) / 2;
  const r = -COPING;
  return { x: bord.x + cote * r * (1 - Math.cos(a)), y: bord.y + r * Math.sin(a) };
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
  depart.liens.push({ s: depart.longueur, sens: 1, vers: gauche.id, sVers: 0 });
  const fin = k.ajoute(new Tortue(b.x, b.y).droit(PLATEAU).courbeVers(RENVOI, -90).droit(20), 'module');
  fin.ferme = true;
  fin.liens.push({ s: 0, sens: -1, vers: droite.id, sVers: droite.longueur });
  return { depart, fin };
}

export function niveauContest(numero: number): Niveau {
  const k = new Constructeur();
  const gauche = miniRampe(k, 0);
  const droite = miniRampe(k, bout(gauche).x + SPINE);
  const bordG = bout(gauche);
  const bordD = droite.points[0]!;
  gauche.transfert = poseDuTransfert(bordD, 1);
  droite.transfert = poseDuTransfert(bordG, -1);
  k.gaps.push({ nom: 'SPINE TRANSFER', x0: bordG.x, x1: bordD.x, points: 400, deuxSens: true });
  const { depart, fin } = plateaux(k, gauche, droite);
  // barre à plat sur le plateau de droite, posée sur ses pieds : aller et retour
  k.railSur(fin, bout(droite).x + 70, 32, 130);
  const x0 = depart.points[0]!.x;
  const x1 = bout(fin).x;
  return k.niveau({
    numero,
    nom: 'CONTEST DU FISE',
    ambiance: 'contest',
    depart,
    departS: depart.longueur - 90,
    tempsReference: DUREE_RUN,
    chrono: DUREE_RUN,
    contest: { runs: RUNS, duree: DUREE_RUN, coping: COPING },
    paliers: PALIERS_CONTEST,
    scene: {
      x0,
      x1,
      plancher: 0,
      place: PLACE,
      spine: { x0: bordG.x, x1: bordD.x, y: COPING },
      plateaux: [
        { x0, x1: 0, y: COPING },
        { x0: bout(droite).x, x1, y: COPING },
      ],
    },
  });
}
