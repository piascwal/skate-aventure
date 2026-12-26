/* Texte de l'interface avec la police pixel du jeu (la même que le HUD), pas une police du système.
   Chaque mot devient un petit SVG (un carré par pixel du glyphe) utilisé comme masque : la couleur
   vient du CSS (currentColor), la taille d'un pixel de --p, et le texte reste net à toute échelle. */
import { HAUTEUR_GLYPHE, LARGEUR_GLYPHE, glypheDe } from '../rendu/police';

const cache = new Map<string, string>();

/** Masque SVG d'un mot (majuscules) : chemin d'un carré par pixel allumé. */
function masque(mot: string): string {
  const connu = cache.get(mot);
  if (connu) return connu;
  let d = '';
  for (let i = 0; i < mot.length; i++) {
    const g = glypheDe(mot[i]!) ?? '';
    for (let p = 0; p < g.length; p++) {
      if (g[p] === '1') d += `M${i * LARGEUR_GLYPHE + (p % 5)} ${Math.floor(p / 5)}h1v1h-1z`;
    }
  }
  const l = Math.max(1, mot.length * LARGEUR_GLYPHE - 1);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l} ${HAUTEUR_GLYPHE}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
  const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  cache.set(mot, url);
  return url;
}

function mot(m: string): HTMLElement {
  const s = document.createElement('span');
  s.className = 'px-mot';
  s.style.setProperty('--l', String(Math.max(1, m.length * LARGEUR_GLYPHE - 1)));
  s.style.setProperty('--masque', masque(m));
  return s;
}

/** Texte pixel : les mots vont à la ligne s'il le faut ; le texte reste lisible par les lecteurs d'écran. */
export function textePixel(texte: string): HTMLElement {
  const s = document.createElement('span');
  s.className = 'px';
  const lu = document.createElement('span');
  lu.className = 'lecteur';
  lu.textContent = texte;
  s.append(lu);
  for (const m of texte.toUpperCase().split(/\s+/).filter(Boolean)) s.append(mot(m));
  return s;
}

/** Un petit dessin en pixels (« # » = allumé), de la couleur du texte. */
export function dessinPixel(lignes: readonly string[]): HTMLElement {
  const l = lignes[0]?.length ?? 1;
  let d = '';
  lignes.forEach((ligne, y) => {
    for (let x = 0; x < ligne.length; x++) if (ligne[x] === '#') d += `M${x} ${y}h1v1h-1z`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l} ${lignes.length}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
  const i = document.createElement('i');
  i.className = 'px-dessin';
  i.style.setProperty('--l', String(l));
  i.style.setProperty('--h', String(lignes.length));
  i.style.setProperty('--masque', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  return i;
}
