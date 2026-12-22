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

/** Télécharge ce qui manque, et seulement cela. */
async function complete() {
  const cache = await caches.open(CACHE);
  const presents = new Set((await cache.keys()).map((r) => r.url));
  const chemins = Object.keys(FICHIERS);
  const manquants = chemins.filter((c) => !presents.has(cleDe(c)));
  let faits = chemins.length - manquants.length;
  const ouvrier = async () => {
    for (let c = manquants.pop(); c !== undefined; c = manquants.pop()) {
      await cache.put(cleDe(c), await telecharge(c));
      if (++faits % PAS_ANNONCE === 0) void annonce(faits, chemins.length);
    }
  };
  await Promise.all(Array.from({ length: EN_PARALLELE }, ouvrier));
  await annonce(chemins.length, chemins.length);
}

/** Efface les fichiers des versions précédentes. */
async function menage() {
  const cache = await caches.open(CACHE);
  const utiles = new Set(Object.keys(FICHIERS).map(cleDe));
  await Promise.all((await cache.keys()).map((r) => (utiles.has(r.url) ? null : cache.delete(r))));
}

async function repond(requete, chemin) {
  const cache = await caches.open(CACHE);
  return (await cache.match(cleDe(chemin))) ?? fetch(requete);
}

self.addEventListener('install', (e) => e.waitUntil(complete()));
self.addEventListener('activate', (e) => e.waitUntil(menage().then(() => self.clients.claim())));
self.addEventListener('message', (e) => {
  if (e.data === 'active') void self.skipWaiting();
  // la page demande où l'on en est : on répare au passage un cache abîmé
  if (e.data === 'etat') e.waitUntil(complete().catch(() => {}));
});
self.addEventListener('fetch', (e) => {
  const chemin = e.request.method === 'GET' ? cheminDe(e.request.url) : null;
  if (chemin) e.respondWith(repond(e.request, chemin));
});
