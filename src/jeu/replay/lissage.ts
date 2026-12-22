/* Moyenne glissante centrée : le replay connaît déjà la suite, la caméra peut donc suivre sans retard. */

/** les temps s'additionnent avec de petites erreurs d'arrondi */
const TOLERANCE = 1e-6;

/** Moyenne de `valeurs` sur `demi` secondes avant et après chaque image. */
export function lisse(valeurs: readonly number[], images: readonly { dt: number }[], demi: number): number[] {
  const temps: number[] = [];
  let t = 0;
  for (const i of images) temps.push((t += i.dt));
  let a = 0;
  let b = 0;
  let somme = 0;
  return valeurs.map((_, i) => {
    while (b < valeurs.length && temps[b]! <= temps[i]! + demi + TOLERANCE) somme += valeurs[b++]!;
    while (temps[a]! < temps[i]! - demi - TOLERANCE) somme -= valeurs[a++]!;
    return somme / (b - a);
  });
}
