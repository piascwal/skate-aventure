/* Point d'entrée : écran, ressources de la banque, application, vérification de version. */
import { chargeRessources } from './moteur/banque';
import { surveilleInstallation } from './moteur/application';
import { creeEcran } from './moteur/ecran';
import { appliqueNouvelleVersion, installeHorsLigne, telechargeNouvelleVersion } from './moteur/hors-ligne';
import { surveilleVersion } from './moteur/mise-a-jour';
import { surveilleTaille } from './moteur/taille-ecran';
import { bloqueZoom } from './moteur/zoom';
import { App } from './ui/app';
import { installeHabillage } from './ui/habillage';
import { chargePreferences } from './ui/preferences';
import { orienteApp } from './ui/reglages';
import { textePixel } from './ui/texte-pixel';
import './ui/style.css';

const PERSONNAGE = 'mat';
/** les amis de MAT dans l'histoire */
const AMIS = ['clem', 'roro'] as const;

function montreMiseAJour(): void {
  const maj = document.getElementById('maj');
  if (maj) maj.dataset.disponible = '1';
}

function banniereMiseAJour(): void {
  const maj = document.getElementById('maj');
  maj?.querySelector('span')?.replaceChildren(textePixel('Nouvelle version'));
  maj?.querySelector('button')?.replaceChildren(textePixel('Mettre à jour'));
  maj?.querySelector('button')?.addEventListener('click', appliqueNouvelleVersion);
}

/** Garde le jeu dans l'appareil, puis guette les nouvelles versions (dans cet ordre : une version déjà gardée se
    télécharge en fond, et le bandeau ne vient que quand elle est prête). */
async function suitLesVersions(): Promise<void> {
  await installeHorsLigne(montreMiseAJour);
  surveilleVersion(__VERSION__, () => {
    if (!telechargeNouvelleVersion()) montreMiseAJour();
  });
}

async function demarre(): Promise<void> {
  const canvas = document.getElementById('ecran') as HTMLCanvasElement;
  surveilleInstallation();
  surveilleTaille();
  bloqueZoom(document, [canvas, document.getElementById('tactile')!]);
  installeHabillage();
  const ecran = creeEcran(canvas);
  banniereMiseAJour();
  const res = await chargeRessources(PERSONNAGE, AMIS);
  orienteApp(chargePreferences());
  const app = new App(ecran, res);
  (window as unknown as { app: App }).app = app;
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  // après le chargement : les images déjà reçues ne sont pas téléchargées deux fois
  void suitLesVersions();
}

void demarre();
