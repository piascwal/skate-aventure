/* Tous les réglages du jeu, en unités du monde (u) et en secondes.
   Le skateur mesure HAUTEUR_SKATEUR u debout ; les valeurs de physique s'inspirent des jeux de plateforme
   rapides des années 90 (pente qui accélère, boucles, décroché à basse vitesse sur un mur). */

export const HAUTEUR_SKATEUR = 48;

export const PHYSIQUE = {
  gravite: 945,
  /** accélération due à la pente (debout, puis accroupi : on « pompe ») */
  pente: 540,
  penteAccroupi: 760,
  pousse: 260,
  frein: 900,
  frottement: 60,
  frottementAccroupi: 25,
  vitessePousseeMax: 420,
  vitesseMax: 1150,
  /** en dessous de cette vitesse, on décroche d'un mur ou d'un plafond */
  vitesseDecroche: 180,
  /** on décroche seulement d'un surplomb (normale tournée vers le bas) : jamais d'un mur de rampe */
  cosinusMur: -0.15,
  /** en surplomb (au-delà de la verticale), plus de poussée : au plafond, seule la vitesse fait tenir */
  cosinusPoussee: 0,
  /** dans une courbe en surplomb (haut de looping), part de la pesanteur que la vitesse doit compenser
      pour ne pas tomber (1 = physique réelle ; moins = un peu d'indulgence arcade) */
  tenueCourbe: 0.8,
  /** demi-longueur de l'arc sur lequel on mesure la courbure du tracé */
  arcCourbure: 6,
  airControle: 300,
  airVitesseControleMax: 420,
  /** saut le plus court (simple appui) et le plus haut (chargé) : de quoi monter sur un banc à l'arrêt */
  ollieMin: 450,
  ollieMax: 620,
  chargeMax: 0.45,
  /** sol dont la normale monte au moins autant (pente jusqu'à 60°) : le saut part tout droit vers le haut,
      aussi haut que sur du plat, quelles que soient la vitesse et la pente (montées, barres en descente) */
  cosinusPopVertical: 0.5,
  /** sol plus doux que ça (pente de moins de 25°) : le saut ne dépend que du bouton, jamais de la vitesse */
  cosinusSolDoux: 0.906,
  /** après un décroché, on ignore ce tracé un court instant pour ne pas s'y recoller */
  delaiRecollage: 0.25,
  /** distance le long du tracé quitté sur laquelle on ne se repose pas tout de suite */
  porteeIgnore: 400,
  /** écart horizontal toléré pour retomber dans la rampe d'où l'on est sorti à la verticale */
  toleranceRentree: 22,
  /** vitesse donnée vers le plateau quand on sort d'une rampe par le haut (flèche de ce côté) */
  sortieRampe: 160,
  /** sortie d'une mini-rampe : si l'on est à moins de cette hauteur du bord, on monte au moins à cette vitesse */
  sautSortie: 12,
  elanSortie: 200,
  /** wall ride : pente à partir de laquelle une paroi est un mur, vitesse de montée minimale, part de l'élan
      horizontal gardée en s'y accrochant en l'air (si l'on arrive au moins à cette vitesse) */
  sinusMur: 0.9,
  vitesseWallride: 120,
  accrocheMur: 0.85,
  accrocheMini: 100,
  /** repoussé du mur : vitesse vers l'autre côté (celle de l'arrivée, entre ces bornes), et vers le haut */
  renvoiMin: 420,
  renvoiMax: 800,
  sautDuMur: 430,
  /** saut vers le bord d'une rampe verticale : part de la rampe (depuis le haut) où il part vers le haut, sinus de
      la pente où commence la rampe, vitesse de redescente encore pardonnée tout en haut de la course */
  partHauteRampe: 0.7,
  sinusPied: 0.42,
  retardBord: 150,
  /** coup de pouce du saut tapé puis chargé, vitesse au bord d'au moins ça (0,8 s en l'air : de quoi faire un
      grab), et vitesse au-delà de laquelle le saut n'ajoute plus rien (plafond strict sur une mini-rampe) */
  sautCopingMin: 70,
  sautCopingMax: 130,
  sautBordMin: 380,
  vitesseBordMax: 800,
  vitesseCopingMax: 640,
  /** voltige : distance au bord du tremplin où le saut attend le bord pour partir */
  zoneEnvol: 260,
  /** tangente presque verticale en bout de tracé : sortie « vert » (on retombera dans la rampe) */
  sinusVert: 0.9,
  /** vitesse de redressement du skateur en l'air (radians par seconde) */
  redressement: 5,
  /** aimant à rail (slide armé) : portée devant le rail, hauteur, freinage de la montée, gravité en plus */
  aimantAvant: 340,
  aimantHauteur: 320,
  aimantFrein: 6,
  aimantGravite: 1.6,
  /** part de l'aimant gardée pendant la montée d'un saut voulu (ollie, pop) : aucune, pour qu'un même
      saut monte toujours pareil ; l'aimant ne tire qu'à la descente */
  aimantSautVoulu: 0,
  /** saut depuis une barre (en plein slide) : toujours la même hauteur, quelles que soient la vitesse, la
      pente de la barre et l'aimant, juste de quoi placer un flip et retomber sur la barre. Vitesse de montée
      du saut tapé et du saut chargé (u/s) : environ 0,5 s et 0,65 s en l'air */
  sautSlideMin: 290,
  sautSlideMax: 380,
  /** barre qu'on allait survoler : on vise ce point avant son bout, sans retenir l'élan sous cette part */
  marqueBarre: 24,
  retenueBarre: 0.45,
  /** Slide armé : on rattrape un rail même si les pieds sont passés jusqu'à cette distance dessous */
  rattrapageRail: 26,
  /** vitesse minimale sur une barre : on va toujours jusqu'au bout */
  vitesseGrindMin: 260,
} as const;

export const TRICKS = {
  dureeFlip: 0.32,
  /** figures composées : durée d'un flip double (en flips simples), temps gardé libre avant la réception,
      chance de prendre une forme longue quand elle tient, chance d'inventer dès le premier flip */
  dureeGrandFlip: 1.4,
  margeFigureLongue: 0.14,
  chanceFigureLongue: 0.6,
  chanceInventeeAuPremier: 0.2,
  /** durée minimale d'une figure spéciale (public en feu) ; elle continue tant que Trick est tenu */
  dureeSpecial: 0.5,
  recuperationGrab: 0.05,
  pointsGrabParSeconde: 240,
  /** réception dans ce délai après la fin du dernier trick : réception parfaite */
  fenetreParfaite: 0.22,
  bonusParfait: 0.5,
  /** tolérance : un trick presque fini à la réception compte quand même */
  grace: 0.06,
  /** répéter un trick dans le même combo rapporte moins */
  facteurRepetition: 0.5,
  pointsManualParSeconde: 120,
  pointsGrindParSeconde: 200,
  /** dérive de l'équilibre en manual, qui augmente avec la durée */
  deriveManual: 0.4,
  deriveManualCroissance: 0.12,
  correctionManual: 3.6,
  /** durée minimale d'un manual pour qu'il compte */
  manualMin: 0.25,
  /** fenêtre pour déclencher un manual juste après la réception */
  fenetreManual: 0.45,
  /** Manual pressé dans ce délai avant la réception : manual parfait */
  fenetreManualParfait: 0.2,
  airMinPoints: 0.9,
  pointsAirParSeconde: 60,
  grosCombo: 1500,
  /** bouton Trick : au-delà de cette durée d'appui, c'est un grab (ou un manual au sol), sinon un flip */
  appuiLong: 0.16,
  /** handplant sur le coping : points de la pose, points par seconde tenue, vitesse de retombée dans la
      rampe, dérive de l'équilibre (plus forte qu'en manual) */
  pointsHandplant: 300,
  pointsHandplantParSeconde: 260,
  deriveHandplant: 0.7,
  deriveHandplantCroissance: 0.35,
  relanceHandplant: 40,
  pointsWallride: 150,
} as const;

export const JEU = {
  /** freinage après la ligne d'arrivée (part de la vitesse perdue par seconde) */
  freinArrivee: 2.2,
  pointsJeton: 10,
  invincibilite: 2,
  jetonsPerdusMax: 20,
  dureeChute: 1.1,
  rayonJeton: 9,
  rayonRessort: 18,
  vitesseRessort: 820,
  /** vitesse minimale pour se mettre en boule (accroupi) */
  vitesseBoule: 280,
  /** au-delà de cette vitesse, on renverse les passants au lieu de tomber */
  vitesseDegomme: 520,
  pointsBoule: 300,
  vitesseBoost: 950,
  /** saut en sortant d'une barre par son bout (Saut tenu en arrivant ou appuyé dans le délai) */
  popBoutDeBarre: 600,
  delaiSautBoutDeBarre: 0.2,
  /** élan sur place : vitesse au départ, gain en tenant bas (par seconde) et par appui sur Saut, maximum,
      charge minimale pour partir (un bas à peine touché ne lance pas) */
  elanMin: 300,
  elanParSeconde: 380,
  elanParAppui: 120,
  elanMax: 700,
  elanSeuil: 60,
  /** dans une mini-rampe, vitesse maximale donnée en lâchant le bas */
  elanRampeMax: 620,
  /** temps de référence par niveau pour le bonus de temps (secondes) */
  bonusTempsParSeconde: 50,
  respawnHauteur: 2000,
  /** points d'un combo qui mettent le public au maximum */
  pointsFerveur: 1500,
  /** au-delà de ce combo, le public acclame */
  pointsAcclamation: 600,
  /** retombée de l'excitation du public, par seconde */
  baisseFerveur: 0.22,
  /** jauge pleine : le public reste en feu ce temps-là (figures spéciales débloquées) */
  dureeFeu: 8,
  /** jauge après le feu */
  /** skate coin ramassé pendant un contest : part de la jauge du public */
  ferveurJeton: 0.03,
  ferveurApresFeu: 0.5,
} as const;
