/* Préférences et progression du joueur, gardées dans le navigateur. */
import { ecris, lis } from '../moteur/stockage';

export interface Preferences {
  son: boolean;
  volume: number;
  pseudo: string;
}

export interface Progression {
  /** dernier niveau débloqué (1 = le premier) */
  debloque: number;
  records: Record<string, number>;
}

const CLE_PREFS = 'skate-aventure:preferences';
const CLE_PROGRES = 'skate-aventure:progression';

export const chargePreferences = (): Preferences => lis(CLE_PREFS, { son: true, volume: 0.7, pseudo: '' });
export const enregistrePreferences = (p: Preferences): void => ecris(CLE_PREFS, p);

export const chargeProgression = (): Progression => lis(CLE_PROGRES, { debloque: 1, records: {} });
export const enregistreProgression = (p: Progression): void => ecris(CLE_PROGRES, p);

/** Note un résultat ; renvoie true si c'est un nouveau record. */
export function noteResultat(p: Progression, niveau: number, total: number, nbNiveaux: number): boolean {
  p.debloque = Math.min(nbNiveaux, Math.max(p.debloque, niveau + 1));
  const record = total > (p.records[niveau] ?? 0);
  if (record) p.records[niveau] = total;
  enregistreProgression(p);
  return record;
}
