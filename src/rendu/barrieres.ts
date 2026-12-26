/* Les barrières illustrées du public (« <lieu>-barriere » : gauche, milieu, droite), penchées comme le sol. */
import { type Public } from '../jeu/niveaux/types';
import { type Ressources } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';
import { UNITE_PAR_PIXEL } from './pixels';
import { type Cadre, visibleX } from './vue';

/** Dessine les barrières de la zone, `recul` unités derrière la piste ; faux si le lieu n'a pas les siennes. */
export function barrieresIllustrees(
  c: Cadre,
  zone: Public,
  res: Ressources,
  lieu: string,
  recul: number,
): boolean {
  const [gauche, milieu, droite] = res.props.get(`${lieu}-barriere`)?.images ?? [];
  if (!gauche || !milieu || !droite) return false;
  const [v0, v1] = visibleX(c, 60);
  const debut = zone.x0 - zone.pas / 2;
  const fin = zone.x0 + (zone.ys.length - 0.5) * zone.pas;
  const y = (x: number) => {
    const i = Math.max(0, Math.min(zone.ys.length - 1.001, (x - zone.x0) / zone.pas));
    const n = Math.floor(i);
    return zone.ys[n]! + ((zone.ys[n + 1] ?? zone.ys[n]!) - zone.ys[n]!) * (i - n) - recul;
  };
  const pose = (img: ImageRognee, x: number) => {
    const l = img.largeur * UNITE_PAR_PIXEL;
    if (x > v1 || x + l < v0) return;
    const h = img.hauteur * UNITE_PAR_PIXEL;
    c.ctx.save();
    c.ctx.transform(1, (y(x + l) - y(x)) / l, 0, 1, x, y(x));
    c.ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, 0, -h, l, h);
    c.ctx.restore();
  };
  const lm = milieu.largeur * UNITE_PAR_PIXEL;
  let x = debut;
  pose(gauche, x);
  x += gauche.largeur * UNITE_PAR_PIXEL;
  const ld = droite.largeur * UNITE_PAR_PIXEL;
  for (; x + lm <= fin - ld; x += lm) pose(milieu, x);
  pose(droite, x);
  return true;
}
