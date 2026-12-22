/* Vérifie en tâche de fond si une version plus récente est en ligne (au lancement, au retour au
   premier plan, toutes les 10 minutes). Hors ligne : rien, sans message ni attente. */
import { estPlusRecente, versionDe } from './version';

const INTERVALLE = 10 * 60 * 1000;
const DELAI = 4000;

async function versionEnLigne(): Promise<string | null> {
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), DELAI);
  try {
    const url = `${import.meta.env.BASE_URL}version.json?t=${Date.now()}`;
    const r = await fetch(url, { cache: 'no-store', signal: ctrl.signal });
    return r.ok ? versionDe(await r.json()) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(minuteur);
  }
}

/** Appelle `surNouvelle` à chaque vérification qui trouve une version plus récente que `locale`. */
export function surveilleVersion(locale: string, surNouvelle: (v: string) => void): void {
  const verifie = async () => {
    const v = await versionEnLigne();
    if (v && estPlusRecente(v, locale)) surNouvelle(v);
  };
  void verifie();
  setInterval(() => void verifie(), INTERVALLE);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void verifie();
  });
}
