/* Une image du jeu : fond en parallaxe, public, décors lointains, terrain, objets, skateur (et
   fantômes), particules, étalonnage, interface. */
import { decalageSecousse } from '../jeu/camera';
import { type Pose } from '../jeu/animation';
import { type Partie } from '../jeu/partie';
import { MAT } from '../jeu/persos';
import { type Perso } from '../jeu/persos/types';
import { vitesseDe } from '../jeu/physique/corps';
import { PHYSIQUE } from '../jeu/reglages';
import { type Ressources } from '../moteur/banque';
import { teinte } from '../moteur/images';
import { type Effets, etalonnage, lignesVitesse } from './effets';
import { type Fantome, dessineFantomes } from './fantomes';
import { type EcranMove } from './ecran-move';
import { type Filmeur } from './filmeur';
import { dessineAiguillages } from './aiguillages';
import { dessineAura } from './aura';
import { etalonneLieu, voileDuLieu } from './etalonnage-lieu';
import { dessineAstuceDuo } from './duo';
import { dessineBoule } from './boule';
import { dessineRafale } from './rafale';
import { dessineFond } from './fond';
import { couchesIllustrees, dessineFondImages, dessinePremierPlan } from './fond-images';
import { dessinePublicDevant } from './foule';
import { dessineScene } from './scene-contest';
import { dessineHud } from './hud';
import { dessineContest } from './hud-contest';
import { type Concurrent, dessineCourse } from './hud-course';
import { dessineHudKit } from './hud-kit';
import { dessineMissions, dessineObjetsMissions } from './missions';
import { type Lecteur } from './lecteur';
import { dessineDecors, dessineObjets } from './objets';
import { PALETTES } from './palette';
import { dessinePublic } from './public';
import { dessineMassifs } from './massifs';
import { kitLooping } from './loopings';
import { kitRampe } from './kit-rampe';
import { kitStreet } from './muret';
import { kitJetee } from './jetee';
import { kitBeton } from './beton';
import { kitRail, poteauxDansLesMurs } from './rails';
import { dessineSkateur } from './skateur';
import { type KitDessin, dessineTerrain } from './terrain';
import { choisitMateriau } from './materiaux';
import { type Cadre, repereMonde } from './vue';

export interface Visuels {
  res: Ressources;
  icones: Map<string, CanvasImageSource>;
}

export const creeVisuels = (res: Ressources): Visuels => ({
  res,
  icones: new Map([...res.icones].map(([k, img]) => [k, k === 'etoile' ? teinte(img, '#ffd84a') : img])),
});

export interface Extras {
  fantomes: readonly Fantome[];
  hud: boolean;
  effets: Effets | null;
  /** excitation du public (0 à 1) */
  ferveur: number;
  /** ralenti du meilleur combo : le skateur enregistré (et l'autre, en duo) remplace celui de la partie */
  ralenti?: readonly Fantome[];
  /** personnage du joueur (MAT si absent) */
  perso?: Perso;
  /** dans l'histoire : l'autre rider, derrière le joueur */
  filmeur?: Filmeur | null;
  /** en duo : l'effet à l'écran des moves à deux */
  move?: EcranMove | null;
  /** à plusieurs : les joueurs, du premier au dernier */
  course?: readonly Concurrent[];
}

/** Le skateur de la partie, ou celui du ralenti à sa place. */
function joueur(c: Cadre, p: Partie, pose: Pose, lecteur: Lecteur, v: Visuels, x: Extras): void {
  const { ralenti, perso = MAT } = x;
  if (ralenti) return dessineFantomes(c.ctx, ralenti, v.res, true);
  x.move?.fond(c, p);
  repereMonde(c);
  x.filmeur?.dessine(c.ctx, v.res);
  // au relais du duo, il arrive de la place de l'autre
  const { corps } = p.skateur;
  const { x: x0, y: y0 } = corps;
  const d = x.filmeur?.decalage;
  if (d) Object.assign(corps, { x: x0 + d.x, y: y0 + d.y });
  // pendant un geste à deux, la lueur cacherait l'autre
  if (!p.duo?.move) dessineAura(c, p);
  dessineSkateur(c.ctx, p.skateur, pose, lecteur, v.res, c.temps, perso);
  dessineBoule(c, p);
  dessineRafale(c, p);
  Object.assign(corps, { x: x0, y: y0 });
}

/** Score, chrono, combo et, pour un contest, la note du jury. */
function interfaceDuJeu(c: Cadre, p: Partie, v: Visuels, course?: readonly Concurrent[]): void {
  const kit = v.res.props.get('hud-skate');
  dessineHud(c, p, v.icones, kit ? (cc, pp) => dessineHudKit(cc, pp, kit) : undefined);
  dessineAstuceDuo(c, p);
  if (p.contest) dessineContest(c, p.contest);
  if (p.missions) dessineMissions(c, p.missions, p.contest !== null);
  if (course) dessineCourse(c, course);
}

/** Kits de la banque pour les barres, loopings, rampes et jetées du niveau, et ce qui porte les poteaux. */
export const piecesDuNiveau = (p: Partie, v: Visuels): KitDessin => ({
  rail: kitRail(v.res, p.niveau.ambiance, p.niveau.lieu),
  looping: kitLooping(v.res, p.niveau.ambiance),
  rampe: kitRampe(v.res, p.niveau.lieu),
  jetee: kitJetee(v.res, p.niveau.lieu),
  beton: kitBeton(v.res, p.niveau.lieu),
  street: kitStreet(v.res, p.niveau.lieu),
  supports: p.niveau.traces,
  illustres: p.niveau.illustres,
});

export function dessineJeu(c0: Cadre, p: Partie, pose: Pose, lecteur: Lecteur, v: Visuels, x: Extras): void {
  const palette = PALETTES[p.niveau.ambiance];
  const s = decalageSecousse(c0.cam, c0.temps);
  const c = { ...c0, cam: { ...c0.cam, x: c0.cam.x + s.x, y: c0.cam.y + s.y } };
  const { lieu, scene, chrono, boucle } = p.niveau;
  etalonneLieu(v.res, lieu);
  choisitMateriau(lieu);
  const ambiance = p.niveau.ambiance;
  if (!lieu || !dessineFondImages(c, v.res, lieu))
    dessineFond(c, palette, ambiance, couchesIllustrees(c, v.res, ambiance));
  const pieces = piecesDuNiveau(p, v);
  // décors lointains, pieds des barres posées sur les murs (que la façade cache), façades, puis le public
  dessineDecors(c, p.niveau.decors, v.res, 'lointain');
  repereMonde(c);
  dessineMassifs(c, p.niveau, v.res);
  if (pieces.rail) poteauxDansLesMurs(c, p.niveau.traces, pieces.rail, pieces);
  dessineDecors(c, p.niveau.decors, v.res, 'facade');
  dessinePublic(c, p.niveau.publics, v.res, palette, x.ferveur, lieu ?? ambiance);
  repereMonde(c);
  const traces = p.niveau.traces.filter((t) => !p.niveau.illustres.includes(t.id) && !(t.haute && t.massif));
  const sol = lieu ? v.res.props.get(`${lieu}-sol`)?.images[0] : undefined;
  const humeur = { ferveur: x.ferveur, chute: p.skateur.chute > 0 && !x.ralenti };
  if (scene) dessineScene(c, p.niveau.traces, scene, v.res, humeur);
  dessineTerrain(c, traces, palette, sol, pieces);
  repereMonde(c);
  dessineAiguillages(c, traces);
  dessineDecors(c, p.niveau.decors, v.res, 'devant');
  const arrivee = chrono === undefined || boucle === true;
  dessineObjets(c, p.objets, v.res, v.icones.get('etoile') ?? null, arrivee, lieu ?? ambiance);
  if (p.missions && !x.ralenti) dessineObjetsMissions(c, p.missions, v.res);
  dessineFantomes(c.ctx, x.fantomes, v.res);
  joueur(c, p, pose, lecteur, v, x);
  x.effets?.dessine(c);
  dessinePremierPlan(c, v.res, lieu ?? ambiance);
  if (scene) dessinePublicDevant(c, scene, x.ferveur, couchesIllustrees(c, v.res, ambiance));
  const corps = p.skateur.corps;
  if (x.hud && !lieu) lignesVitesse(c, vitesseDe(corps) / PHYSIQUE.vitesseMax, corps.sens);
  etalonnage(c, { ...palette, voile: voileDuLieu(lieu) ?? palette.voile }, x.effets?.eclair ?? 0, !lieu);
  if (x.hud) interfaceDuJeu(c, p, v, x.course);
  if (p.duo) x.move?.devant(c, p.duo);
}
