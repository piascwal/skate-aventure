/* Menu Réglages : son, volume, plein écran, version, et les commandes (clavier et tactile). */
import { ASTUCES, COMMANDES } from '../jeu/commandes';
import { appPleinEcran } from '../moteur/application';
import { type Audio } from '../moteur/audio';
import { regleVibration, vibrationPossible } from '../moteur/vibration';
import { bouton, boutonIcone, el, urlIcone } from './dom';
import { textePixel } from './texte-pixel';
import { type Preferences, enregistrePreferences } from './preferences';
import { type Sauvegarde, reinitialise } from './sauvegarde';

export function basculePleinEcran(): void {
  try {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  } catch {
    /* plein écran indisponible (iPhone) : rien */
  }
}

async function verrouille(sens: 'landscape' | 'any'): Promise<void> {
  const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  await orientation.lock?.(sens);
}

/** L'application installée est déjà en plein écran : il ne reste qu'à suivre le réglage paysage. */
export function orienteApp(prefs: Preferences): void {
  if (appPleinEcran()) void verrouille(prefs.paysage ? 'landscape' : 'any').catch(() => {});
}

/** Plein écran et paysage forcé (si le réglage le veut et si le navigateur le permet ; sinon rien). */
export function pleinEcranPaysage(prefs: Preferences): void {
  if (appPleinEcran()) return orienteApp(prefs);
  if (!prefs.paysage || document.fullscreenElement) return;
  try {
    void document.documentElement
      .requestFullscreen?.({ navigationUI: 'hide' })
      .then(() => verrouille('landscape'))
      .catch(() => {});
  } catch {
    /* pas de plein écran sur ce navigateur (iPhone) : on joue tel quel */
  }
}

function lignePleinEcran(): HTMLElement[] {
  if (appPleinEcran()) return [];
  const b = boutonIcone(urlIcone('plein-ecran'), 'Plein écran', basculePleinEcran);
  return [el('div', { class: 'ligne' }, 'Plein écran', b)];
}

function lignesSon(prefs: Preferences, audio: Audio): HTMLElement[] {
  const son = el('input', { type: 'checkbox', 'aria-label': 'Son' });
  son.checked = prefs.son;
  const volume = el('input', { type: 'range', min: '0', max: '1', step: '0.05', 'aria-label': 'Volume' });
  volume.value = String(prefs.volume);
  const applique = () => {
    prefs.son = son.checked;
    prefs.volume = Number(volume.value);
    audio.regle(prefs.volume, !prefs.son);
    enregistrePreferences(prefs);
  };
  son.addEventListener('change', applique);
  volume.addEventListener('input', applique);
  return [
    el('label', { class: 'ligne' }, 'Son', son),
    el('label', { class: 'ligne' }, 'Volume', volume),
    ...lignePleinEcran(),
  ];
}

function caseACocher(
  prefs: Preferences,
  cle: 'histoire' | 'troisD' | 'paysage' | 'vibration',
  libelle: string,
): HTMLElement {
  const c = el('input', { type: 'checkbox', 'aria-label': libelle });
  c.checked = prefs[cle];
  c.addEventListener('change', () => {
    prefs[cle] = c.checked;
    enregistrePreferences(prefs);
    if (cle === 'paysage') orienteApp(prefs);
    if (cle === 'vibration') regleVibration(prefs.vibration);
  });
  return el('label', { class: 'ligne' }, libelle, c);
}

function lignesCommandes(): HTMLElement[] {
  const tactile = matchMedia('(pointer: coarse)').matches;
  return [
    el('h3', {}, 'Commandes'),
    ...COMMANDES.map((c) =>
      el(
        'div',
        { class: 'ligne' },
        c.libelle,
        el('span', { class: 'touches' }, tactile ? c.tactile : c.touchesAffichees),
      ),
    ),
    ...ASTUCES.map((a) => el('div', { class: 'ligne astuce' }, el('span', {}, `${a.titre} : ${a.texte}`))),
  ];
}

/** Une confirmation dit d'abord ce qui est effacé et ce qui reste. */
function ligneReinitialiser(s: Sauvegarde, ecran: HTMLElement): HTMLElement {
  const b = bouton('Réinitialiser la progression', () => {
    const reglages = [...ecran.childNodes];
    const revient = () => ecran.replaceChildren(...reglages);
    const efface = () => {
      reinitialise(s);
      b.replaceChildren(textePixel('Progression réinitialisée'));
      b.disabled = true;
      revient();
    };
    ecran.replaceChildren(
      el(
        'div',
        { class: 'panneau' },
        el('h2', { class: 'sous-titre' }, 'Repartir de zéro'),
        el('div', {}, 'Effacés : histoire, lieux ouverts, défis, stats, planches et skate coins.'),
        el('div', {}, 'Gardés : records et réglages.'),
        el(
          'div',
          { class: 'rangee' },
          bouton('Effacer', efface),
          bouton('Annuler', revient, 'bouton principal'),
        ),
      ),
    );
  });
  return el('div', { class: 'rangee' }, b);
}

/** `sauvegarde` : absente pendant une partie, où l'on ne peut pas réinitialiser la progression. */
export function menuReglages(
  prefs: Preferences,
  audio: Audio,
  retour: () => void,
  sauvegarde: Sauvegarde | null = null,
): HTMLElement {
  const ecran = el('div', { class: 'ecran-menu voile' });
  ecran.append(
    el(
      'div',
      { class: 'panneau' },
      el('h2', { class: 'sous-titre' }, 'Réglages'),
      el(
        'div',
        { class: 'reglages' },
        ...lignesSon(prefs, audio),
        caseACocher(prefs, 'paysage', 'Plein écran à l’horizontale'),
        vibrationPossible() && caseACocher(prefs, 'vibration', 'Vibrations'),
        caseACocher(prefs, 'histoire', 'Vidéos avant les niveaux'),
        caseACocher(prefs, 'troisD', 'Vidéos en 3D'),
        sauvegarde && ligneReinitialiser(sauvegarde, ecran),
        ...lignesCommandes(),
      ),
      el('div', { class: 'discret' }, `v${__VERSION__} · ${__COMMIT__}`),
      bouton('Retour', retour, 'bouton principal'),
    ),
  );
  return ecran;
}
