/* Une image du jeu : fond, décors lointains, terrain, objets, skateur (et fantômes), interface. */
import { type Pose } from '../jeu/animation';
import { type Partie } from '../jeu/partie';
import { type Ressources } from '../moteur/banque';
import { type Fantome, dessineFantomes } from './fantomes';
import { dessineFond, dessineNeige } from './fond';
import { dessineHud } from './hud';
import { type Lecteur } from './lecteur';
import { dessineDecors, dessineObjets } from './objets';
import { PALETTES } from './palette';
import { dessineSkateur } from './skateur';
import { dessineTerrain } from './terrain';
import { type Cadre, repereMonde } from './vue';

export interface Visuels {
  res: Ressources;
  icones: Map<string, CanvasImageSource>;
}

export function dessineJeu(
  c: Cadre,
  p: Partie,
  pose: Pose,
  lecteur: Lecteur,
  v: Visuels,
  fantomes: readonly Fantome[] = [],
  hud = true,
): void {
  const palette = PALETTES[p.niveau.ambiance];
  dessineFond(c, palette);
  dessineDecors(c, p.niveau.decors, v.res, true);
  repereMonde(c);
  dessineTerrain(c, p.niveau.traces, palette);
  dessineDecors(c, p.niveau.decors, v.res, false);
  dessineObjets(c, p.objets, v.res, v.icones.get('etoile') ?? null);
  dessineFantomes(c.ctx, fantomes, v.res);
  dessineSkateur(c.ctx, p.skateur, pose, lecteur, v.res, c.temps);
  if (palette.neige) dessineNeige(c);
  if (hud) dessineHud(c, p, v.icones);
}
