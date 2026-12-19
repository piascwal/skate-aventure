import { describe, expect, it } from 'vitest';
import { Grille } from '../src/jeu/geometrie/grille';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { type Commande, type Corps, type Terrain, corpsAuRepos } from '../src/jeu/physique/corps';
import { avanceSol } from '../src/jeu/physique/sol';
import { Constructeur } from '../src/jeu/niveaux/constructeur';

const DT = 1 / 120;
const rien: Commande = { dir: 0, accroupi: false, pousseAutorisee: true };

/** Un sol plat et une barre qui en part à x = 300 et monte. */
function fourche(): { terrain: Terrain; c: Corps } {
  const k = new Constructeur();
  const sol = k.ajoute(new Tortue(0, 0).droit(2000), 'sol');
  const barre = k.rail(300, 0, 500, -150);
  k.embranche(sol, barre, 300);
  const c: Corps = { ...corpsAuRepos(0, 0), sol: { trace: sol.id, s: 100, vitesse: 500 } };
  return { terrain: { traces: k.traces, grille: new Grille(k.traces) }, c };
}

function roule(c: Corps, terrain: Terrain, cmd: Commande): void {
  for (let i = 0; i < 0.8 / DT && c.sol; i++) avanceSol(c, terrain, cmd, DT);
}

describe('embranchements', () => {
  it('par défaut, on prend la barre qui part du sol', () => {
    const { terrain, c } = fourche();
    roule(c, terrain, rien);
    expect(c.sol?.trace ?? -1).not.toBe(0);
    expect(c.y).toBeLessThan(-20);
  });

  it('joystick vers le bas : on reste en bas et on passe dessous', () => {
    const { terrain, c } = fourche();
    roule(c, terrain, { ...rien, resteEnBas: true });
    expect(c.sol?.trace).toBe(0);
    expect(c.x).toBeGreaterThan(400);
  });
});
