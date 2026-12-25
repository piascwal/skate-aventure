/* Garde tout le jeu dans l'appareil pour y jouer sans réseau. Le build remplace __FICHIERS__ par la liste
   { chemin: empreinte } de dist/ (scripts/hors-ligne.ts) et écrit le résultat dans sw.js.
   - Chaque fichier est rangé sous son empreinte : une mise à jour ne télécharge que ce qui a changé, et un
     téléchargement interrompu reprend où il en était.
   - La nouvelle version attend, téléchargée, que le joueur la demande (ou que le jeu ait été fermé). */
const FICHIERS = __FICHIERS__;

const CACHE = 'skate-and-son';
const EN_PARALLELE = 8;
/** on prévient la page tous les N fichiers */
const PAS_ANNONCE = 5;
/** attente (ms) avant de redemander les fichiers qui ont échoué */
const PAUSES = [1000, 3000, 8000];
/** au-delà (ms), un réseau trop faible compte comme pas de réseau */
const DELAI_RESEAU = 15000;

const cleDe = (chemin) =>
  new URL(`${chemin}?empreinte=${encodeURIComponent(FICHIERS[chemin])}`, self.registration.scope).href;

/** Le chemin du jeu que vise une adresse, ou null si elle n'en fait pas partie (version.json, autre site…). */
function cheminDe(adresse) {
  if (!adresse.startsWith(self.registration.scope)) return null;
  const chemin = decodeURI(new URL(adresse).pathname.slice(new URL(self.registration.scope).pathname.length));
  const fichier = chemin === '' ? 'index.html' : chemin;
  return Object.hasOwn(FICHIERS, fichier) ? fichier : null;
}

/** Télécharge un fichier en vérifiant son empreinte ; si le navigateur en gardait un ancien, on le redemande. */
async function telecharge(chemin) {
  const url = new URL(chemin, self.registration.scope).href;
  const integrity = FICHIERS[chemin];
  const r = await fetch(url, { integrity }).catch(() => fetch(url, { integrity, cache: 'reload' }));
  if (!r.ok) throw new Error(`Téléchargement impossible : ${chemin}`);
  return r;
}

async function annonce(faits, total) {
  const pages = await self.clients.matchAll({ includeUncontrolled: true });
  for (const p of pages) p.postMessage({ type: 'progres', faits, total });
}

async function manquants(cache) {
  const presents = new Set((await cache.keys()).map((r) => r.url));
  return Object.keys(FICHIERS).filter((c) => !presents.has(cleDe(c)));
}

/** Télécharge ces fichiers ; un échec n'arrête pas les autres. */
async function telechargeTous(cache, chemins) {
  const total = Object.keys(FICHIERS).length;
  let faits = total - chemins.length;
  const ouvrier = async () => {
    for (let c = chemins.pop(); c !== undefined; c = chemins.pop()) {
      try {
        await cache.put(cleDe(c), await telecharge(c));
        if (++faits % PAS_ANNONCE === 0) void annonce(faits, total);
      } catch {
        /* repris au tour suivant */
      }
    }
  };
  await Promise.all(Array.from({ length: EN_PARALLELE }, ouvrier));
}

/** Télécharge ce qui manque, et seulement cela. On recompte à la fin dans le cache lui-même : une version n'est
    prête que si tous ses fichiers y sont vraiment (une autre version a pu faire le ménage entre-temps). */
async function complete() {
  const cache = await caches.open(CACHE);
  const total = Object.keys(FICHIERS).length;
  let reste = await manquants(cache);
  for (let essai = 0; reste.length > 0 && essai <= PAUSES.length; essai++) {
    if (essai > 0) await new Promise((suite) => setTimeout(suite, PAUSES[essai - 1]));
    await telechargeTous(cache, reste);
    reste = await manquants(cache);
  }
  await annonce(total - reste.length, total);
  if (reste.length > 0) throw new Error(`${reste.length} fichiers manquent`);
}

/** Efface les fichiers des versions précédentes, sauf si une autre version est en route : ce serait effacer les
    siens. On repassera au prochain lancement. */
async function menage() {
  const { installing, waiting } = self.registration;
  if (installing || waiting) return;
  const cache = await caches.open(CACHE);
  const utiles = new Set(Object.keys(FICHIERS).map(cleDe));
  await Promise.all((await cache.keys()).map((r) => (utiles.has(r.url) ? null : cache.delete(r))));
}

/** Le fichier gardé ; s'il manque, le réseau ; sans réseau, le même fichier d'une autre version. */
async function repond(requete, chemin) {
  const cache = await caches.open(CACHE);
  const garde = await cache.match(cleDe(chemin));
  if (garde) return garde;
  try {
    return await fetch(requete, { signal: AbortSignal.timeout(DELAI_RESEAU) });
  } catch (erreur) {
    const autre = await cache.match(cleDe(chemin), { ignoreSearch: true });
    if (autre) return autre;
    throw erreur;
  }
}

self.addEventListener('install', (e) => e.waitUntil(complete()));
self.addEventListener('activate', (e) => e.waitUntil(menage().then(() => self.clients.claim())));
self.addEventListener('message', (e) => {
  if (e.data === 'active') void self.skipWaiting();
  // la page demande où l'on en est : on répare au passage un cache abîmé
  if (e.data === 'etat') e.waitUntil(complete().then(menage, () => {}));
});
self.addEventListener('fetch', (e) => {
  const chemin = e.request.method === 'GET' ? cheminDe(e.request.url) : null;
  if (chemin) e.respondWith(repond(e.request, chemin));
});
