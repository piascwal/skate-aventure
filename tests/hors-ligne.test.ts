import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { empreintes, serviceWorker } from '../scripts/hors-ligne';
import { etatDe } from '../src/moteur/hors-ligne';

const PORTEE = 'https://exemple.test/jeu/';

type Evenement = Record<string, unknown>;

/** Un appareil : son cache survit d'une version du service worker à l'autre. */
function appareil() {
  const cache = new Map<string, string>();
  const demandes: string[] = [];
  let panne = '';
  let echecs = Infinity;
  const enRoute: { installing: unknown; waiting: unknown } = { installing: null, waiting: null };
  const faux = {
    keys: async () => [...cache.keys()].map((url) => ({ url })),
    put: async (cle: string, r: { corps: string }) => void cache.set(cle, r.corps),
    match: async (cle: string, o?: { ignoreSearch: boolean }) => {
      const sans = (u: string) => u.split('?')[0];
      const autre = o?.ignoreSearch && [...cache.keys()].find((c) => sans(c) === sans(cle));
      return cache.get(autre || cle);
    },
    delete: async (r: { url: string }) => cache.delete(r.url),
  };
  const lance = (fichiers: Record<string, string>) => {
    const ecoute = new Map<string, (e: Evenement) => void>();
    const self = {
      registration: Object.assign(enRoute, { scope: PORTEE }),
      clients: { matchAll: async () => [], claim: async () => {} },
      addEventListener: (nom: string, f: (e: Evenement) => void) => ecoute.set(nom, f),
    };
    const fetch = async (demande: string | { url: string }, o: { integrity: string }) => {
      const chemin = (typeof demande === 'string' ? demande : demande.url).slice(PORTEE.length);
      if (chemin === panne && echecs-- > 0) throw new Error('réseau');
      demandes.push(chemin);
      return { ok: true, corps: o.integrity };
    };
    runInNewContext(serviceWorker(fichiers), {
      self,
      fetch,
      URL,
      AbortSignal,
      setTimeout: (f: () => void) => setTimeout(f, 0),
      caches: { open: async () => faux },
    });
    const etape = async (nom: string) => {
      let attente: unknown;
      ecoute.get(nom)!({ waitUntil: (p: unknown) => (attente = p) });
      await attente;
    };
    const demande = async (url: string) => {
      let reponse: unknown;
      ecoute.get('fetch')!({ request: { method: 'GET', url }, respondWith: (p: unknown) => (reponse = p) });
      return reponse;
    };
    return { etape, demande };
  };
  const coupe = (chemin: string, fois = Infinity) => {
    panne = chemin;
    echecs = fois;
  };
  return { cache, demandes, enRoute, lance, coupe };
}

describe('jeu gardé dans l’appareil', () => {
  it('ne retélécharge que ce qui a changé, et garde l’ancienne version jusqu’à la relève', async () => {
    const a = appareil();
    const v1 = a.lance({ 'index.html': 'i1', 'a.png': 'a1', 'b.png': 'b1' });
    await v1.etape('install');
    await v1.etape('activate');
    expect(a.demandes).toHaveLength(3);
    a.demandes.length = 0;
    const v2 = a.lance({ 'index.html': 'i2', 'a.png': 'a1' });
    await v2.etape('install');
    expect(a.demandes).toEqual(['index.html']);
    expect(await v1.demande(PORTEE)).toBe('i1');
    await v2.etape('activate');
    expect(await v2.demande(PORTEE)).toBe('i2');
    expect(a.cache.size).toBe(2);
  });

  it('reprend un téléchargement interrompu', async () => {
    const a = appareil();
    const fichiers = { 'index.html': 'i', 'a.png': 'a', 'b.png': 'b' };
    a.coupe('index.html');
    await expect(a.lance(fichiers).etape('install')).rejects.toThrow();
    a.coupe('');
    a.demandes.length = 0;
    await a.lance(fichiers).etape('install');
    expect(a.demandes).toEqual(['index.html']);
  });

  it('redemande un fichier qui a échoué, sans tout abandonner', async () => {
    const a = appareil();
    a.coupe('a.png', 3);
    await a.lance({ 'index.html': 'i', 'a.png': 'a' }).etape('install');
    expect(a.cache.size).toBe(2);
  });

  it('une version ne fait pas le ménage dans celle qui se télécharge', async () => {
    const a = appareil();
    const v2 = a.lance({ 'index.html': 'i2' });
    await v2.etape('install');
    await a.lance({ 'index.html': 'i3' }).etape('install');
    a.enRoute.installing = {};
    await v2.etape('activate');
    expect(a.cache.size).toBe(2);
    a.enRoute.installing = null;
    await v2.etape('activate');
    expect(a.cache.size).toBe(1);
  });

  it('recompte avant de se dire prête, si l’on a effacé ses fichiers en route', async () => {
    const a = appareil();
    const put = a.cache.set.bind(a.cache);
    let efface = false;
    a.cache.set = (cle, corps) => {
      put(cle, corps);
      if (!efface && a.cache.size === 2) {
        efface = true;
        a.cache.clear();
      }
      return a.cache;
    };
    await a.lance({ 'index.html': 'i', 'a.png': 'a' }).etape('install');
    expect(a.cache.size).toBe(2);
  });

  it('sans réseau, montre l’image d’une autre version plutôt que rien', async () => {
    const a = appareil();
    await a.lance({ 'a.png': 'a1' }).etape('install');
    a.coupe('a.png');
    expect(await a.lance({ 'a.png': 'a2' }).demande(`${PORTEE}a.png`)).toBe('a1');
  });

  it('laisse passer version.json et les autres sites', async () => {
    const sw = appareil().lance({ 'index.html': 'i' });
    expect(await sw.demande(`${PORTEE}version.json?t=1`)).toBeUndefined();
    expect(await sw.demande('https://ailleurs.test/index.html')).toBeUndefined();
  });

  it('relève tous les fichiers du build, sauf version.json et sw.js', () => {
    const dossier = mkdtempSync(join(tmpdir(), 'dist-'));
    mkdirSync(join(dossier, 'sprites'));
    for (const f of ['index.html', 'version.json', 'sw.js', 'sprites/a.png'])
      writeFileSync(join(dossier, f), f);
    const e = empreintes(dossier);
    expect(Object.keys(e)).toEqual(['index.html', 'sprites/a.png']);
    expect(e['index.html']).toMatch(/^sha256-.{43}=$/);
  });

  it('traduit l’avancement en pourcentage', () => {
    expect(etatDe({ type: 'progres', faits: 1, total: 3 })).toEqual({
      phase: 'telechargement',
      pourcent: 33,
    });
    expect(etatDe({ type: 'progres', faits: 3, total: 3 })).toEqual({ phase: 'pret' });
    expect(etatDe('autre')).toBeNull();
    expect(etatDe(null)).toBeNull();
  });
});
