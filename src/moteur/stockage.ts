/* Lecture et écriture dans localStorage, sans jamais planter (navigation privée, quota…). */
export function lis<T>(cle: string, defaut: T): T {
  try {
    const brut = localStorage.getItem(cle);
    return brut === null ? defaut : { ...defaut, ...(JSON.parse(brut) as T) };
  } catch {
    return defaut;
  }
}

export function ecris(cle: string, valeur: unknown): void {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    /* stockage indisponible : tant pis */
  }
}
