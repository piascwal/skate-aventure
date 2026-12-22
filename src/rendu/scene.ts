/* Une image du jeu : fond en parallaxe, public, décors lointains, terrain, objets, skateur (et
   fantômes), particules, étalonnage, interface. */
import { decalageSecousse } from '../jeu/camera';
import { type Pose } from '../jeu/animation';
import { type Partie } from '../jeu/partie';
import { PHYSIQUE } from '../jeu/reglages';
import { type Ressources } from '../moteur/banque';
import { type Effets, etalonnage, lignesVitesse } from './effets';
import { type Fantome, dessineFantomes } from './fantomes';
import { dessineAiguillages } from './aiguillages';
import { dessineAura } from './aura';
import { etalonneLieu, voileDuLieu } from './etalonnage-lieu';
import { dessineBoule } from './boule';
import { dessineRafale } from './rafale';
import { dessineFond, dessineNeige } from './fond';
import { dessineFondImages, dessinePremierPlan } from './fond-images';
import { dessineHud } from './hud';
import { dessineHudKit } from './hud-kit';
import { type Lecteur } from './lecteur';
import { dessineDecors, dessineObjets } from './objets';
import { PALETTES } from './palette';
import { dessinePublic } from './public';
import { kitLooping } from './loopings';
import { kitRampe } from './kit-rampe';
import { kitRail, poteauxDansLesMurs } from './rails';
import { dessineSkateur } from './skateur';
import { dessineTerrain } from './terrain';
import { choisitMateriau } from './materiaux';
import { type Cadre, repereMonde } from './vue';

export interface Visuels {
  res: Ressources;
  icones: Map<string, CanvasImageSource>;
}

export interface Extras {
  fantomes: readonly Fantome[];
  hud: boolean;
  effets: Effets | null;
  /** excitation du public (0 à 1) */
  ferveur: number;
  /** ralenti du meilleur combo : le skateur enregistré remplace celui de la partie */
  ralenti?: Fantome;
}

/** Le skateur de la partie, ou celui du ralenti à sa place. */
function joueur(c: Cadre, p: Partie, pose: Pose, lecteur: Lecteur, v: Visuels, ralenti?: Fantome): void {
  if (ralenti) return dessineFantomes(c.ctx, [ralenti], v.res, true);
  dessineAura(c, p);
  dessineSkateur(c.ctx, p.skateur, pose, lecteur, v.res, c.temps);
  dessineBoule(c, p);
  dessineRafale(c, p);
}

export function dessineJeu(c0: Cadre, p: Partie, pose: Pose, lecteur: Lecteur, v: Visuels, x: Extras): void {
  const palette = PALETTES[p.niveau.ambiance];
  const s = decalageSecousse(c0.cam, c0.temps);
  const c = { ...c0, cam: { ...c0.cam, x: c0.cam.x + s.x, y: c0.cam.y + s.y } };
  const lieu = p.niveau.lieu;
  etalonneLieu(v.res, lieu);
  choisitMateriau(lieu);
  if (!lieu || !dessineFondImages(c, v.res, lieu)) dessineFond(c, palette, p.niveau.ambiance);
  const pieces = {
    rail: kitRail(v.res, p.niveau.ambiance),
    looping: kitLooping(v.res, p.niveau.ambiance),
    rampe: kitRampe(v.res, lieu),
    supports: p.niveau.traces,
    illustres: p.niveau.illustres,
  };
  // décors lointains, pieds des barres posées sur les murs (que la façade cache), façades, puis le public
  dessineDecors(c, p.niveau.decors, v.res, 'lointain');
  repereMonde(c);
  if (pieces.rail) poteauxDansLesMurs(c, p.niveau.traces, pieces.rail, pieces);
  dessineDecors(c, p.niveau.decors, v.res, 'facade');
  dessinePublic(c, p.niveau.publics, v.res, palette, x.ferveur, p.niveau.lieu);
  repereMonde(c);
  const traces = p.niveau.traces.filter((t) => !p.niveau.illustres.includes(t.id));
  const sol = lieu ? v.res.props.get(`${lieu}-sol`)?.images[0] : undefined;
  dessineTerrain(c, traces, palette, sol, pieces);
  repereMonde(c);
  dessineAiguillages(c, traces);
  dessineDecors(c, p.niveau.decors, v.res, 'devant');
  dessineObjets(c, p.objets, v.res, v.icones.get('etoile') ?? null);
  dessineFantomes(c.ctx, x.fantomes, v.res);
  joueur(c, p, pose, lecteur, v, x.ralenti);
  x.effets?.dessine(c);
  if (lieu) dessinePremierPlan(c, v.res, lieu);
  if (palette.neige) dessineNeige(c);
  const corps = p.skateur.corps;
  const vitesse = corps.sol ? Math.abs(corps.sol.vitesse) : Math.hypot(corps.vx, corps.vy);
  if (x.hud && !lieu) lignesVitesse(c, vitesse / PHYSIQUE.vitesseMax, corps.sens);
  etalonnage(c, { ...palette, voile: voileDuLieu(lieu) ?? palette.voile }, x.effets?.eclair ?? 0, !lieu);
  const kit = lieu ? v.res.props.get('hud-skate') : undefined;
  if (x.hud) dessineHud(c, p, v.icones, kit ? (cc, pp) => dessineHudKit(cc, pp, kit) : undefined);
}
