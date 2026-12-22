import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { configDefaults, defineConfig } from 'vitest/config';
import { horsLigne } from './scripts/hors-ligne';

const version: string = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

function commitCourt(): string {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'local';
  }
}

const commit = commitCourt();

/** Écrit version.json à la racine de dist/ : le jeu le relit pour proposer la mise à jour. */
const fichierVersion = (): Plugin => ({
  name: 'fichier-version',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version, commit }) });
  },
});

export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(version), __COMMIT__: JSON.stringify(commit) },
  plugins: [fichierVersion(), horsLigne()],
  server: { host: true },
  // La banque clonée dans .cache a ses propres tests : ils ne concernent pas le jeu.
  test: { exclude: [...configDefaults.exclude, '.cache/**'] },
});
