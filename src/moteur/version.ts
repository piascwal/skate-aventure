/* Versions du jeu : comparaison pure (semver simple « 1.4.0 »). */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return Math.sign(d);
  }
  return 0;
}

export const estPlusRecente = (distante: string, locale: string): boolean =>
  compareVersions(distante, locale) > 0;

/** Lit la version d'un version.json, ou null s'il est invalide. */
export function versionDe(json: unknown): string | null {
  if (!json || typeof json !== 'object') return null;
  const v = (json as Record<string, unknown>).version;
  return typeof v === 'string' && /^\d+(\.\d+){0,3}$/.test(v) ? v : null;
}
