/* Point d'entrée : écran, ressources de la banque, application, vérification de version. */
import { chargeRessources } from './moteur/banque';
import { creeEcran } from './moteur/ecran';
import { surveilleVersion } from './moteur/mise-a-jour';
import { surveilleTaille } from './moteur/taille-ecran';
import { App } from './ui/app';
import { installeHabillage } from './ui/habillage';
import { textePixel } from './ui/texte-pixel';
import './ui/style.css';

const PERSONNAGE = 'mat';
/** les amis de MAT dans l'histoire */
const AMIS = ['clem', 'roro'] as const;

function banniereMiseAJour(): void {
  const maj = document.getElementById('maj');
  maj?.querySelector('span')?.replaceChildren(textePixel('Nouvelle version'));
  maj?.querySelector('button')?.replaceChildren(textePixel('Mettre à jour'));
  maj?.querySelector('button')?.addEventListener('click', () => location.reload());
  surveilleVersion(__VERSION__, () => {
    if (maj) maj.dataset.disponible = '1';
  });
}

async function demarre(): Promise<void> {
  const canvas = document.getElementById('ecran') as HTMLCanvasElement;
  surveilleTaille();
  installeHabillage();
  const ecran = creeEcran(canvas);
  banniereMiseAJour();
  const res = await chargeRessources(PERSONNAGE, AMIS);
  const app = new App(ecran, res);
  (window as unknown as { app: App }).app = app;
  document.addEventListener('contextmenu', (e) => e.preventDefault());
}

void demarre();
