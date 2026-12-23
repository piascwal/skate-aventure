/* Tirage au sac : tout sort une fois avant de recommencer, et le dernier tiré ne revient pas aussitôt. */

/** Tire l'un des `tous` (`sac` : ce qui n'est pas encore sorti, rempli quand il est vide). */
export function tireDuSac<T extends { id: string }>(
  tous: readonly T[],
  sac: string[],
  dernier: string | null,
  tire: () => number,
): T {
  if (!sac.length) sac.push(...tous.map((m) => m.id));
  const choix = sac.filter((id) => id !== dernier);
  const id = choix[Math.min(choix.length - 1, Math.floor(tire() * choix.length))]!;
  sac.splice(sac.indexOf(id), 1);
  return tous.find((m) => m.id === id)!;
}
