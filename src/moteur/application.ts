/* Le jeu installé comme une application : proposition d'installer, et façon dont il est affiché. */
interface PropositionInstallation extends Event {
  prompt(): Promise<unknown>;
}

let proposition: PropositionInstallation | null = null;
const ecouteurs = new Set<() => void>();

/** À appeler dès le lancement : Android et les ordinateurs n'annoncent qu'une fois que le jeu est installable. */
export function surveilleInstallation(): void {
  const change = (p: PropositionInstallation | null) => {
    proposition = p;
    for (const f of ecouteurs) f();
  };
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    change(e as PropositionInstallation);
  });
  addEventListener('appinstalled', () => change(null));
}

export const surInstallable = (f: () => void): void => {
  ecouteurs.clear();
  ecouteurs.add(f);
};

/** iPhone et iPad, dans Safari : l'installation passe par le menu Partager, aucun bouton ne peut l'ouvrir. */
export const installationManuelle = (): boolean =>
  (navigator as Navigator & { standalone?: boolean }).standalone === false;

export const installable = (): boolean => proposition !== null || installationManuelle();

/** Ouvre la fenêtre d'installation du navigateur ; elle ne sert qu'une fois. */
export function proposeInstallation(): void {
  const p = proposition;
  proposition = null;
  for (const f of ecouteurs) f();
  void p?.prompt().catch(() => {});
}

/** Vrai dans l'application installée quand elle occupe déjà tout l'écran (Android) : rien à demander de plus. */
export const appPleinEcran = (): boolean =>
  !document.fullscreenElement && matchMedia('(display-mode: fullscreen)').matches;
