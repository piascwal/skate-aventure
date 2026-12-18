/* Une image du jeu : fond en parallaxe, public, décors lointains, terrain, objets, skateur (et
   fantômes), particules, étalonnage, interface. */
import { decalageSecousse } from '../jeu/camera';
import { type Pose } from '../jeu/animation';
import { type Partie } from '../jeu/partie';
import { PHYSIQUE } from '../jeu/reglages';
import { type Ressources } from '../moteur/banque';
import { type Effets, etalonnage, lignesVitesse } from './effets';
import { type Fantome, dessineFantomes } from './fantomes';
import { dessineFond, dessineNeige } from './fond';
import { dessineHud } from './hud';
import { type Lecteur } from './lecteur';
import { dessineDecors, dessineObjets } from './objets';
import { PALETTES } from './palette';
import { dessinePublic } from './public';
import { dessineSkateur } from './skateur';
import { dessineTerrain } from './terrain';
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
}

export function dessineJeu(c0: Cadre, p: Partie, pose: Pose, lecteur: Lecteur, v: Visuels, x: Extras): void {
  const palette = PALETTES[p.niveau.ambiance];
  const s = decalageSecousse(c0.cam, c0.temps);
  const c = { ...c0, cam: { ...c0.cam, x: c0.cam.x + s.x, y: c0.cam.y + s.y } };
  dessineFond(c, palette, p.niveau.ambiance);
  dessinePublic(c, p.niveau.publics, v.res, palette, x.ferveur);
  dessineDecors(c, p.niveau.decors, v.res, true);
  repereMonde(c);
  dessineTerrain(c, p.niveau.traces, palette);
  dessineDecors(c, p.niveau.decors, v.res, false);
  dessineObjets(c, p.objets, v.res, v.icones.get('etoile') ?? null);
  dessineFantomes(c.ctx, x.fantomes, v.res);
  dessineSkateur(c.ctx, p.skateur, pose, lecteur, v.res, c.temps);
  x.effets?.dessine(c);
  if (palette.neige) dessineNeige(c);
  const corps = p.skateur.corps;
  const vitesse = corps.sol ? Math.abs(corps.sol.vitesse) : Math.hypot(corps.vx, corps.vy);
  if (x.hud) lignesVitesse(c, vitesse / PHYSIQUE.vitesseMax, corps.sens);
  etalonnage(c, palette, x.effets?.eclair ?? 0);
  if (x.hud) dessineHud(c, p, v.icones);
}
