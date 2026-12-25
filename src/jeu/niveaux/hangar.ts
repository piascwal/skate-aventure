/* Le skatepark couvert (niveau 2). Deux minutes de run filmées par Clem et notées par le jury, sans
   ligne d'arrivée : une arène
   fermée par deux murs verticaux (on y monte, on retombe dedans et on repart dans l'autre sens) ; entre
   les deux, des modules symétriques qui se prennent dans les deux sens (funbox, spine, bowl, pyramide),
   une barre au-dessus du bowl, une mezzanine sur ressort et un deck en haut de chaque mur. */
import { type ReglesContest, paliersDe } from '../contest';
import { Tortue } from '../geometrie/tortue';
import { type GenreTrace, type Trace } from '../geometrie/trace';
import { Constructeur } from './constructeur';
import { facadeDeMur } from './murs';
import { type Niveau } from './types';

/** hauteur des decks au-dessus du sol de l'arène */
const DECK = -260;
const RAYON_MUR = 110;
const DUREE_RUN = 120;
/** Un seul run, long : le jury demande plus de figures différentes qu'à la mini-rampe. Clem filme, il ne court pas. */
const REGLES: ReglesContest = {
  runs: 1,
  duree: DUREE_RUN,
  coping: DECK,
  objectifs: { variete: 36, combo: 150000, hauteur: 260, posees: 20 },
  rivaux: [
    { nom: 'JADE', note: 80 },
    { nom: 'TAO', note: 71 },
    { nom: 'NINO', note: 62 },
    { nom: 'RORO', note: 53 },
    { nom: 'LOU', note: 44 },
    { nom: 'SACHA', note: 35 },
    { nom: 'MAX', note: 24 },
  ],
};

const bout = (t: Trace) => t.points[t.points.length - 1]!;

/** Morceaux du sol de l'arène, de gauche à droite, chacun relié au précédent dans les deux sens. */
function chaine(k: Constructeur, depart: Trace, morceaux: [GenreTrace, (t: Tortue) => void][]): Trace[] {
  const traces: Trace[] = [];
  let avant = depart;
  for (const [genre, dessine] of morceaux) {
    const p = bout(avant);
    const t = new Tortue(p.x, p.y);
    dessine(t);
    const trace = k.ajoute(t, genre);
    k.relie(avant, trace);
    traces.push(trace);
    avant = trace;
  }
  return traces;
}

/** le pied des murs sous les decks, caché sous le sol de l'arène */
const PIED_DES_DECKS = 40;
/** les murs du bout du monde montent jusque-là, et sont aussi larges qu'une image de mur */
const HAUT_DU_BOUT = DECK - 460;
const LARGEUR_BOUT = 437;
/** on part sur le deck de gauche, au milieu du public */
const X_DEPART = -480;

/** Mur illustré du lieu sous un deck (à la place de la tranche de sol), et le mur haut qui le ferme. */
function sousLeDeck(k: Constructeur, deck: Trace, x: number, largeur: number, bout: number): void {
  facadeDeMur(k, x, DECK, largeur, PIED_DES_DECKS);
  facadeDeMur(k, bout, HAUT_DU_BOUT, LARGEUR_BOUT, PIED_DES_DECKS);
  k.illustres.push(deck.id);
}

/** Deck de départ en haut à gauche, puis le mur où l'on plonge (relié seulement en avançant). */
function deckGauche(k: Constructeur): { deck: Trace; mur: Trace } {
  const deck = k.ajoute(
    new Tortue(-760, HAUT_DU_BOUT, 90)
      .droit(DECK - HAUT_DU_BOUT - 60)
      .courbeVers(60, 0)
      .droit(700),
    'sol',
  );
  deck.ferme = true;
  deck.mur = true;
  sousLeDeck(k, deck, -760, 760, -760 - LARGEUR_BOUT);
  const mur = k.ajoute(new Tortue(0, DECK, 90).droit(-DECK - RAYON_MUR).courbeVers(RAYON_MUR, 0), 'module');
  deck.liens.push({ s: deck.longueur, sens: 1, vers: mur.id, sVers: 0 });
  k.etoilesSol(deck, -520, 5);
  k.public(deck, -700, -40);
  k.decor('enceinte-34', deck, -600, { profondeur: 0.8 });
  return { deck, mur };
}

/** Sol de l'arène : funbox, spine, bowl et pyramide, posés dans le sol pour se prendre dans les deux sens. */
function arene(k: Constructeur, mur: Trace): Trace[] {
  return chaine(k, mur, [
    ['sol', (t) => t.droit(420)],
    ['module', (t) => plateau(t, 160, 360, -90, 60)],
    ['sol', (t) => t.droit(420)],
    ['module', (t) => t.bosse(320, 110, 100)],
    ['sol', (t) => t.droit(260)],
    ['sol', (t) => plateau(t, 240, 300, 120, 100)],
    ['sol', (t) => t.droit(300)],
    ['module', (t) => plateau(t, 140, 180, -70, 50)],
    ['sol', (t) => t.droit(400)],
    ['module', (t) => t.courbeVers(RAYON_MUR, -90).droit(-DECK - RAYON_MUR)],
  ]);
}

/** Pente, plat, pente inverse : une funbox (dy < 0) ou un creux (dy > 0), symétrique. */
function plateau(t: Tortue, pente: number, plat: number, dy: number, rayon: number): void {
  const { x, y } = t.position;
  t.rejoint(x + pente, y + dy, rayon)
    .droit(plat)
    .rejoint(x + 2 * pente + plat, y, rayon);
}

/** Barres, mezzanine sur ressort, étoiles : de quoi faire des lignes différentes dans chaque sens. */
function garnit(k: Constructeur, sols: Trace[]): void {
  const [s1, funbox, s2, spine, s3, bowl, s4, pyramide, s5] = sols;
  k.rail(40, DECK + 70, 500, 90);
  k.railSur(funbox!, 760, 40, 300);
  k.etoilesAuDessus(funbox!, 770, 80, 8, 36);
  k.etoilesSol(s1!, 180, 6);
  const mezzanine = k.plateforme(1360, -300, 420);
  k.railSur(mezzanine, 1420, 40, 300);
  k.etoilesAuDessus(mezzanine, 1430, 80, 8, 36);
  k.ressort(s2!, 1440);
  k.etoilesLigne(1440, -120, 5, 0, 40);
  k.etoilesArc(bout(spine!).x - 160, bout(spine!).y - 150, 6, 280, 80);
  k.etoilesSol(s3!, bout(spine!).x + 40, 5);
  const xb = bowl!.points[0]!.x;
  k.rail(xb - 30, -50, bout(bowl!).x - xb + 60, 0);
  k.etoilesAuDessus(bowl!, xb + 40, 90, 14, 40);
  k.etoilesSol(s4!, bout(bowl!).x + 30, 6);
  k.railSur(pyramide!, pyramide!.points[0]!.x + 170, 36, 140);
  k.etoilesArc(pyramide!.points[0]!.x + 40, -140, 6, 240, 70);
  const fin = bout(s5!).x;
  k.rail(fin - 470, -100, 460, -90);
  for (const [t, a, b] of [
    [s1, 120, 520],
    [s2, 1220, 1620],
    [s4, bout(bowl!).x + 10, bout(s4!).x],
    [s5, bout(pyramide!).x + 10, fin],
  ] as const)
    k.public(t!, a, b);
  k.decor('jury-break', s3!, bout(spine!).x + 120, { profondeur: 0.7 });
  k.decor('caisse', s5!, fin - 120);
}

/** Deck d'en haut à droite (on y sort en tenant la flèche au-dessus du mur), avec sa barre. */
function deckDroite(k: Constructeur, mur: Trace): void {
  const p = bout(mur);
  const deck = k.ajoute(
    new Tortue(p.x, p.y)
      .droit(800)
      .courbeVers(60, -90)
      .droit(DECK - HAUT_DU_BOUT - 60),
    'sol',
  );
  deck.ferme = true;
  deck.mur = true;
  sousLeDeck(k, deck, p.x, 860, p.x + 860);
  deck.liens.push({ s: 0, sens: -1, vers: mur.id, sVers: mur.longueur });
  k.railSur(deck, p.x + 240, 46, 380);
  k.etoilesAuDessus(deck, p.x + 260, 86, 9, 40);
  k.public(deck, p.x + 40, p.x + 760);
  k.decor('stand-bmx', deck, p.x + 600, { profondeur: 0.6 });
}

export function niveauHangar(): Niveau {
  const k = new Constructeur();
  k.lieu = 'hangar';
  const { deck, mur } = deckGauche(k);
  const sols = arene(k, mur);
  garnit(k, sols);
  const murDroit = sols[sols.length - 1]!;
  mur.mur = true;
  murDroit.mur = true;
  deckDroite(k, murDroit);
  return k.niveau({
    numero: 2,
    nom: 'HANGAR 13',
    ambiance: 'hangar',
    lieu: 'hangar',
    depart: deck,
    // sur le deck, pas sur le mur qui le ferme (on y partait la tête en bas, au fond du noir)
    departS: k.sA(deck, X_DEPART),
    tempsReference: DUREE_RUN,
    chrono: DUREE_RUN,
    contest: REGLES,
    paliers: paliersDe(REGLES.rivaux),
    arene: { x0: mur.points[0]!.x, x1: bout(murDroit).x, y: DECK },
  });
}
