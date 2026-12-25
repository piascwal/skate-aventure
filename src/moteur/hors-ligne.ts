/* Le jeu gardé dans l'appareil (service worker, voir src/hors-ligne/) : où en est le téléchargement, et
   passage à une nouvelle version déjà téléchargée, seulement quand le joueur le demande. */
export type EtatHorsLigne =
  /** navigateur sans service worker, ou premier téléchargement pas commencé */
  { phase: 'absent' } | { phase: 'telechargement'; pourcent: number } | { phase: 'pret' };

/** au-delà, on recharge même si la nouvelle version n'a pas pris la main */
const DELAI_RELEVE = 3000;
/** premier téléchargement interrompu : attentes (ms) avant de le reprendre, puis à chaque retour du réseau */
const REPRISES = [5000, 30000, 120000];

let etat: EtatHorsLigne = { phase: 'absent' };
let inscription: ServiceWorkerRegistration | null = null;
let surPrete: () => void = () => {};
let reprises = 0;
const ecouteurs = new Set<(e: EtatHorsLigne) => void>();

/** L'état d'après l'annonce du service worker, ou null si le message n'en est pas une. */
export function etatDe(message: unknown): EtatHorsLigne | null {
  const { type, faits, total } = (message ?? {}) as Record<string, unknown>;
  if (type !== 'progres' || typeof faits !== 'number' || typeof total !== 'number' || total <= 0) return null;
  if (faits >= total) return { phase: 'pret' };
  return { phase: 'telechargement', pourcent: Math.floor((faits / total) * 100) };
}

/** Appelle `f` tout de suite puis à chaque changement ; rend de quoi arrêter. */
export function suitHorsLigne(f: (e: EtatHorsLigne) => void): () => void {
  ecouteurs.add(f);
  f(etat);
  return () => ecouteurs.delete(f);
}

function recoit(e: MessageEvent): void {
  // une mise à jour se télécharge à côté : le jeu actuel reste prêt
  if (inscription?.active && e.source !== inscription.active) return;
  const nouveau = etatDe(e.data);
  if (nouveau) change(nouveau);
}

function change(nouveau: EtatHorsLigne): void {
  etat = nouveau;
  for (const f of ecouteurs) f(etat);
}

/** Le jeu n'est pas encore gardé et le téléchargement s'est arrêté : on le reprend (ce qui est déjà là reste). */
function reprend(): void {
  if (!inscription?.active && !inscription?.installing) void inscrit();
}

function reprendPlusTard(): void {
  const attente = REPRISES[reprises++];
  if (attente !== undefined) setTimeout(reprend, attente);
}

function surveilleInstallation(r: ServiceWorkerRegistration): void {
  const sw = r.installing;
  sw?.addEventListener('statechange', () => {
    if (sw.state === 'installed' && r.active) surPrete();
    if (sw.state === 'redundant' && !r.active) reprendPlusTard();
  });
}

/** Garde le jeu dans l'appareil ; `prete` est appelé quand une nouvelle version est entièrement téléchargée. */
export async function installeHorsLigne(prete: () => void): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  surPrete = prete;
  navigator.serviceWorker.addEventListener('message', recoit);
  addEventListener('online', reprend);
  await inscrit();
  // sans cet accord, Android peut effacer le jeu quand la place manque
  await navigator.storage?.persist?.().catch(() => false);
}

async function inscrit(): Promise<void> {
  try {
    const url = `${import.meta.env.BASE_URL}sw.js`;
    const r = await navigator.serviceWorker.register(url, { updateViaCache: 'none' });
    inscription = r;
    if (r.waiting && r.active) surPrete();
    if (!r.active) change({ phase: 'telechargement', pourcent: 0 });
    surveilleInstallation(r);
    r.onupdatefound = () => surveilleInstallation(r);
    r.active?.postMessage('etat');
  } catch {
    /* pas de service worker ici (page d'aperçu, navigation privée) : on joue en ligne */
  }
}

/** Une version plus récente est en ligne : vrai si on la télécharge en fond (`prete` suivra), faux si le jeu
    n'est pas gardé dans l'appareil (il suffit alors de recharger la page). */
export function telechargeNouvelleVersion(): boolean {
  if (!inscription?.active) {
    reprend();
    return false;
  }
  if (inscription.waiting) surPrete();
  else if (!inscription.installing) void inscription.update().catch(() => {});
  return true;
}

/** Passe à la version téléchargée, puis recharge la page. */
export function appliqueNouvelleVersion(): void {
  const attente = inscription?.waiting;
  if (!attente) return location.reload();
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  setTimeout(() => location.reload(), DELAI_RELEVE);
  attente.postMessage('active');
}
