/* « Jouer » reprend l'histoire : le premier niveau pas encore terminé, ou le premier si tout est fini. */

export function niveauAJouer(termines: Readonly<Record<string, unknown>>, nbNiveaux: number): number {
  for (let n = 1; n <= nbNiveaux; n++) if (!(String(n) in termines)) return n;
  return 1;
}
