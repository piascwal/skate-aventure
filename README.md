# Skate and Son

(Le dépôt, l'adresse en ligne et les clés de sauvegarde gardent l'ancien nom, `skate-aventure` : les changer
casserait les liens et effacerait les records.)

Jeu de skate en 2D, pixel art 8 bits, avec les sensations des jeux de plateforme rapides : pentes qui
accélèrent, boucles, tremplins, demi-lunes, ressorts et boosters. En l'air, on enchaîne flips et grabs ; la
réception au bon moment rapporte un bonus, et un manual ou un grind prolonge le combo. Le skateur (MAT, de
sprite-bank) vit sa vie : il pousse, se réceptionne, fête ses gros combos, et quand on le laisse tranquille il
tape sa planche, descend, regarde autour, s'étire, bâille… jusqu'à s'endormir.

Entre les niveaux, une **histoire** : MAT, Clem et Roro (personnages 8 bits de la banque) vont de
lieu en lieu jusqu'au FISE : Marseille, Hangar 13, Barcelone, Venice Beach, San Francisco, The Big One, puis Montpellier,
la journée et le contest du soir. À côté, un mode **arcade** : on choisit son personnage, chaque niveau a ses
**missions** et cache des **points de stats** (Vitesse, Pop, Équilibre, Style) qui changent vraiment la conduite. Décor en parallaxe, public qui réagit aux combos, terrain
texturé, grain et particules.

Jouable au clavier, à la manette et au tactile, en plein écran, sur ordinateur, tablette et téléphone. À
plusieurs sur le même Wi-Fi (lan-kit) : chacun voit les autres en fantômes sur le même niveau, classement à
l'arrivée (sans histoire ni stats : tout le monde a les mêmes talents). Deux modes, **Chrono** et **Tricks**, et choix du
personnage (MAT ou MAR-1).

## Commandes

Toutes les touches sont dans **Réglages > Commandes** (source unique : `src/jeu/commandes.ts`). Jeu mobile :
un joystick (flèches, stick ou joystick tactile) et trois boutons : Saut, Trick, Manual.

- Joystick gauche / droite : freiner, pousser (et garder l'équilibre en manual) ; bas : s'accroupir (pomper),
  et en boule si l'on va vite.
- **Saut** : tenir = se préparer, lâcher = ollie, plus haut si l'on a tenu longtemps. Le joystick
  vers le bas ne fait jamais sauter : le lâcher donne seulement l'élan.
- **Trick** (`src/jeu/bouton-trick.ts`) : taper = flip, tenir = grab ; joystick neutre ou vers l'avant :
  figure au hasard (`tricks/hasard.ts`), haut, bas ou arrière : figure choisie.
- **Manual** : un appui au sol pose le manual ; seul un saut le termine (le combo continue en l'air). Manual
  appuyé pendant le saut : on retombe en manual (juste avant le sol = manual parfait) ; sinon le combo est encaissé.
- **Public en feu** (`src/jeu/tricks/speciaux.ts`) : jauge pleine = `JEU.dureeFeu` secondes où Trick TENU en
  l'air fait une figure spéciale exagérée (planche `p8_skate_speciaux`) au lieu d'un grab ; tapé, il fait
  toujours des flips. Tirée au hasard, elle reste la même tant que le bouton est tenu ; lâcher et rappuyer en donne une
  autre. La jauge (`rendu/jauge.ts`) est à côté du bouton Pause et s'enflamme quand elle est pleine ; halo doré autour
  du skateur (`rendu/aura.ts`). Une chute la remet à zéro.
- **Sauts** (`ollie` dans `src/jeu/skateur.ts`) : sur sol presque plat (moins de 25°), la hauteur ne dépend que
  du bouton (tapé ou chargé), jamais de la vitesse ; seuls les rampes et tremplins ajoutent leur élan (les
  grands sauts sont voulus par le niveau). Slide armé, un saut qui allait survoler une barre courte (main
  courante) est retenu juste assez pour s'y poser (`viseLaBarre`). En plein slide, saut d'une hauteur fixe (`sautSlideMin/Max`), le
  temps d'un flip. L'aimant à rail ne tire qu'à la descente.
- **Ralenti du meilleur combo** (`jeu/ralenti-lecture.ts`, `rendu/combo-ralenti.ts`) : chaque figure tombe en
  grand en haut quand elle commence, puis le combo s'affiche en entier ; bouton de vitesse (×0,25, ×0,5, ×1).
- **Replay en 3D** (`ui/replay.ts`, `rendu/papier/replay/`, règles pures dans `jeu/replay/`) : le ralenti du meilleur
  combo est filmé en 3D dans le vrai niveau en papier. Le sol et les pistes ont un volume (`terrain.ts`), le reste est
  peint par le dessin du jeu sur des dalles transparentes (`dalles.ts`, 26 au plus sur la carte graphique). La caméra
  part du cadrage du jeu, change de prise à chaque figure, tourne autour des plus grands sauts (super ralenti,
  `rythme.ts`) et se remet de face sur une paroi. Ce qui passerait devant le skateur est percé (`percee.ts`).
  Dans l'histoire, c'est l'autre rider qui a filmé : son viseur (`rendu/viseur.ts`, le même que dans les films) est posé sur
  l'image, et lui n'y est jamais. Le ciel tourne avec la caméra
  (`ciel.ts`) et le mur du lieu prolonge le fond vers le bas (`fond.ts`) : jamais d'aplat au bord du cadre. Three.js n'est chargé qu'à l'ouverture ; tout est rendu au retour. Sans WebGL, si ça rame (`fluidite.ts`) ou avec le
  réglage `troisD` coupé, c'est le ralenti dessiné par le jeu.
- **Écran de chargement** (`ui/chargement.ts`) : avant une vidéo ou le replay en 3D, MAT roule devant le port dès l'appui.
  Seuls des calques bougent (`animate` sur `transform` et `opacity`) : le navigateur les anime même quand la préparation
  bloque le processeur, alors ne rien y dessiner image par image. Il reste au moins 0,9 s, sans clignoter.
- **Figures composées** (`src/jeu/tricks/composees.ts`) : le premier flip d'un saut est un flip de base, parfois
  (`chanceInventeeAuPremier`) une figure inventée ; les suivants du même saut combinent des poses du corps déjà
  dans la banque (`tricks/poses.ts` : sommeil, course, salto…) et la planche dessinée en code. Le joystick
  choisit la famille du flip, le hasard sa variante (hardflip, varial, laser…). S'il reste assez de temps en
  l'air (`physique/prevision.ts` rejoue le saut d'avance), la figure s'allonge : flip double, puis deux ou trois
  poses d'affilée (« CANNONBALL SLEEP DOUBLE HEELFLIP »), qui comptent chacune dans le multiplicateur. La
  planche (`src/jeu/planches.ts`, dessin `rendu/planche-pixels.ts` et `rendu/planche-code.ts`) est un petit
  modèle en volume posé sur la grille de pixels du tampon, avec une couleur dominante par planche. Son dessous
  (forme et illustration : `rendu/planche-deck.ts`, `rendu/planche-motifs.ts`) est la même image que dans le choix de
  la planche : une planche de plus demande son motif. Celles à découvrir (`jeu/collection.ts`) ont une illustration qui
  couvre tout le dessous (`rendu/motifs/`) : dessins originaux, jamais un logo officiel ni un nom de skateur.
- Joystick vers le haut en sortant tout droit d'une rampe : handplant (`src/jeu/handplant.ts`), tenu tant que le
  haut reste appuyé, avec une jauge d'équilibre comme le manual (stat Équilibre) ; un seul par saut.
- Demi-lunes (`Constructeur.demiLune`) : les deux parois finissent à la verticale, on saute des deux côtés ;
  au-dessus du coping, la flèche du côté du plateau fait sortir. Un looping bouclé sur la piste compte comme
  une figure (« LOOPING ») : en manual, il multiplie le combo.
- Rampes verticales (`src/jeu/coping.ts`, réglages `sautBord*`) : lâché dans les 70 % du haut en montant (ou tenu
  jusqu'au bord), le saut monte jusqu'au bord et le dépasse, avec au moins 0,8 s en l'air ; lâché plus bas, il écarte
  de la paroi. `tests/rampe.test.ts` le vérifie sur toutes les rampes de tous les niveaux.
- **Murs** (`src/jeu/mur.ts`, tracés `mur` : bouts du hangar et du contest, murs de l'arène) : y arriver en l'air, ou
  rouler contre le mur du bout, fait un WALL RIDE ; Saut repousse de l'autre côté avec l'élan d'arrivée, haut fait un
  handplant contre le mur (lâcher repousse aussi). Le combo y est gardé, et l'équilibre du manual attend.
- Lancé assez vite (`JEU.vitesseDegomme`) ou en boule, on renverse les passants au lieu de tomber.
- **Sauts spéciaux** (`src/jeu/gaps.ts`) : passages nommés du niveau (escalier, funbox, transfert depuis le
  quarter, trou de la passerelle), franchis d'un seul saut : ils comptent comme une figure du combo.
- Tomber sur une barre fait toujours un slide ; pour en changer, sauter et retomber dessus (le combo continue).
- Lignes hautes : joystick vers le haut à un embranchement = on prend la montée ; vers le bas sur une ligne haute =
  on redescend ; sans rien tenir, on reste sur sa ligne. Sur le panneau, la flèche blanche qui bouge est celle à tenir.
- Joystick vers le bas à un embranchement : on reste en bas (sous la barre ou la rampe qui monte). Un panneau
  (`src/rendu/aiguillages.ts`) l'annonce : flèche jaune vers le haut, flèche blanche vers le bas. Les chemins du
  bas ont leurs propres modules (`niveaux/niveau1-bas.ts`).
- **Élan** (`src/jeu/elan.ts`) : presque à l'arrêt, tenir bas (Saut pour charger plus vite), puis lâcher le
  bas : départ en boule, sans pousser.
- Il faut avoir fini sa figure (ou lâché son grab) avant de toucher le sol, sinon c'est la chute ; lâcher juste
  avant = réception parfaite (+50 %). Le combo vaut la somme des points × le nombre de figures enchaînées.

## Développer

```bash
npm install
npm run dev        # récupère les images de sprite-bank puis lance Vite
npm run check      # types, lint, format, tests
npm run build      # dist/ (avec version.json et sw.js)
```

`npm run sprites` prend l'étiquette la plus récente de la version majeure de `sprites.json` (`v2` → `v2.x`), la
clone dans `.cache/` et lance le script de la banque qui copie dans `public/sprites/` les seules images que
demande `games/skate-aventure.json` (publié dans la banque). Pour essayer une banque pas encore publiée :
`SPRITE_BANK_DIR=../sprite-bank npm run sprites`.

## Publication

`.github/workflows/deploy.yml` : à chaque changement sur `main`, récupère les images, lance `npm run check`,
construit et publie sur GitHub Pages (réglage du dépôt : Pages > Source = GitHub Actions). La banque relance
aussi ce workflow à chaque nouvelle version (liste `rebuild` de son `version.yml`).

La version (`package.json`) et le commit sont injectés au build et affichés sur l'écran titre et dans
Réglages. Le jeu relit `version.json` au lancement, au retour au premier plan et toutes les 10 minutes : si une
version plus récente est en ligne, un bandeau « Mettre à jour » s'affiche (jamais pendant une course).

### Zoom de Safari

`moteur/zoom.ts` empêche l'iPad et l'iPhone de zoomer au double appui ou au pincement, sans perdre d'appui (Safari ignore
`user-scalable=no`, et `touch-action` n'y suffit pas). Les commandes tactiles n'écoutent que les Pointer Events, qui
partent toujours ; dans les menus, à partir du 2e appui rapproché, le clic annulé est refait par le code. Un bouton
de jeu ne doit donc jamais dépendre de `click`.

### Application installable, jouable hors ligne

- **Installer** : `public/manifest.webmanifest` (plein écran, paysage) ; le bouton « Installer » du titre
  (`ui/installer.ts`) n'apparaît que si l'appareil le permet ; sur iPhone il montre les deux gestes à faire. Dans
  l'application installée, le jeu est déjà en plein écran (`appPleinEcran`) : on ne règle plus que l'orientation.
- **Logo** : `scripts/icone.mjs` le compose avec les images de la banque (MAT, MAR-1, soleil du port) dans
  `public/icone/`, à chaque construction (`npm run icone`).
- **Hors ligne** : `scripts/hors-ligne.ts` relève l'empreinte de chaque fichier de `dist/` et écrit `sw.js` à partir de
  `src/hors-ligne/service-worker.js`. Tout le jeu (18 Mo) est gardé dans l'appareil à la première visite ; le
  titre affiche l'avancement, puis « Jouable hors ligne ». Un nouveau fichier du build est gardé sans rien faire, mais
  rien ne doit être chargé depuis un autre site.
- **Mise à jour** : seuls les fichiers changés sont téléchargés, en fond ; le bandeau vient quand tout est là, et la
  relève ne se fait qu'au bouton (ou en fermant puis rouvrant le jeu).
- **Jamais une version trouée** : chaque fichier raté est redemandé, la version recompte ses fichiers dans le cache avant
  de se dire prête, et une version ne fait pas le ménage pendant que la suivante se télécharge. Une image absente
  n'empêche pas de jouer (`moteur/banque.ts`) ; si le jeu ne peut vraiment pas démarrer, l'écran le dit et propose
  de réessayer.
- À plusieurs, il faut Internet pour se trouver (serveurs de découverte de lan-kit) : sans réseau, l'écran le dit.

## Architecture

```
src/moteur/     boucle à pas fixe, écran, entrées, audio synthétisé, ressources de la banque, version
src/jeu/        règles pures et testées (sans DOM ni canvas)
  geometrie/    tracés (lignes brisées), tortue pour les écrire, grille de recherche
  physique/     au sol (pente, poussée, liens entre tracés, décroché) et en l'air (réception à sens unique)
  tricks/       catalogue, combo, figures (flip, grab, réception, manual, grind)
  niveaux/      constructeur et les huit niveaux (niveau1 : Marseille, hangar : Hangar 13, niveau2 : Barcelone, plage :
                Venice Beach, san-francisco, big-one, fise, contest-fise)
  histoire/     films entre les niveaux (clip : plans, acteurs, mots ; recits + chapitres-films : le récit avec
                la bande, joué par le personnage choisi), ancien scénario en répliques ; progression.ts : stats
  skateur.ts    entrées → physique → tricks ; animation.ts et attente.ts choisissent l'animation
  partie.ts     une partie : objets, score, chrono ; interactions.ts : skate coins, ressorts, passants…
src/rendu/      dessin canvas : fond en parallaxe par lieu, public, terrain texturé (tuiles générées),
                objets, skateur, particules et étalonnage (vignette, grain), cinématiques, police pixel
src/reseau/     protocole validé, hôte et invité autour de lan-kit, fantômes
src/ui/         application, menus, réglages, progression, histoire, joystick tactile et manette, sons,
                écrans du jeu à plusieurs
```

### Le jeu à plusieurs

`src/ui/jeu-plusieurs.ts` déroule les écrans (`ui/plusieurs.ts`) ; l'hôte crée la partie, choisit le mode et le niveau
dans le salon, chacun y choisit son personnage. Règles dans `src/jeu/modes.ts` :

- **Chrono** : le meilleur temps gagne ; les niveaux sans arrivée (hangar, contest) ne sont pas proposés.
- **Tricks** : `DUREE_TRICKS` (2 minutes) sur n'importe quel niveau, le plus de points en combos gagne, sans jury.
  Passer l'arrivée ramène au départ (`Niveau.boucle`), le score et le chrono continuent.

Le chrono suit le temps réel depuis le départ (`horloge` de `Session`) : une pause ou un téléphone qui rame ne font
pas gagner de temps. L'hôte tient le classement ; chaque partie a un numéro (`course`), une arrivée tardive de la
précédente ne compte pas.

**Voir où en est l'autre** (`rendu/hud-course.ts`, règles pures dans `jeu/duel.ts`) : en chrono, une barre de course en
haut, où la tête de chacun (`rendu/tete-perso.ts`) avance vers le drapeau ; dans les deux modes, le classement en direct à
droite, le premier en grand. Un dépassement fait clignoter la ligne et monter une flèche (verte : je passe, rouge : on me
passe). L'ordre ne change que pour un vrai écart (`MARGE_CHRONO`), jamais deux fois en une seconde.

**Personnages** (`src/jeu/persos/`) : une fiche par skateur (poses des figures composées, figures spéciales, planche
dessinée en code). Quand la banque n'a pas une animation pour lui, un `Repli` montre une autre de ses images (MAR-1 :
ennui, fierté, joie). Ajouter ses vraies planches dans la banque suffit : le repli ne sert plus. Les autres
personnages que MAT ne se chargent qu'en ouvrant « Histoire », « Arcade » ou « À plusieurs ».

### Le rider choisi et celui qui filme

« Histoire » demande d'abord qui incarner, MAT ou MAR-1 (`ui/choix-rider.ts`, `Preferences.rider`, à part du choix fait à
plusieurs). L'autre suit et filme (`jeu/suiveur.ts`, testé sur tous les niveaux) : il repasse là où le joueur vient de
passer, à sa propre vitesse, tantôt collé, tantôt à la traîne. Il ne compte pas dans la partie (ni score, ni chute, ni
choc), roule à côté des barres basses, ne fait que des ollies et des flips, attend quand le joueur s'arrête et ne refait
pas ses détours. Sur la mini-rampe du contest, il filme depuis le plateau.

Il filme caméra à la main, et il réagit (`jeu/reaction.ts`) : content ou fou de joie sur un beau combo, surpris ou apeuré
quand le joueur tombe, puis moqueur, avec une bulle. Ses images sont
dans la banque : `p8_skate_filme` (il roule, pousse, saute, attend) et `p8_skate_filme_vie` (ses réactions). Un nouveau
rider doit avoir ces deux planches et `p8_skate_duo`.

### Le duo

En histoire comme en arcade, tous les niveaux se jouent à deux riders (`jeu/duo.ts`, dessin `rendu/duo.ts`), sauf le contest, un run en
solo sur une scène trop petite (`duoPossible`) :

- **Relais** : Saut appuyé EN L'AIR, pendant la montée seulement (`DUO.apresSommet` : petite marge au sommet), une fois
  par saut. L'autre arrive, ils font un move à deux, et
  le combo continue avec les figures de celui qui arrive. Un petit rebond (`DUO.rebond`) laisse le temps d'un
  flip, sauf quand la trajectoire est réglée d'avance (ressort, rampe verticale, voltige). Un grab est lâché, un flip se
  finit d'abord, une longue figure est coupée au bout de `DUO.patience`. À moins de `DUO.tropTard` du sol, Saut prépare le saut suivant.
- **Figure à deux** : jusqu'à la réception, ils volent côte à côte. Un flip se fait à deux : le sien, et
  la dernière de l'autre (« MELON X KICKFLIP »), ou la même (« TWIN KICKFLIP »). Points × 1,5, et une figure de plus.
- **Le geste d'abord** (`rendu/ecran-move.ts`) : au contact, le temps se fige, la caméra tient les deux riders sans trembler et le
  décor s'assombrit derrière un coup de bombe de peinture en gros pixels (`rendu/bombe.ts`). Les riders tiennent la pose, les
  PLANCHES bougent (`jeu/duo-planches.ts` : BOARD SWAP, BOARD TOSS, AROUND THE WORLD…), tirées à part du move et au temps réel.
- Pas de bouton en plus : sur écran tactile, le bouton Saut montre le portrait de l'autre quand le relais est possible.
- **Figure à deux corps** (`jeu/tandem.ts`) : à la place d'un grab, ils s'accrochent l'un à l'autre (PIGGYBACK GRAB,
  DOUBLE SUPERMAN, LEAPFROG…), tant que le bouton est tenu. Une seule image pour les deux (planches `p8_skate_tandem…`
  de la banque, rangées avec MAT). Elles sortent toutes avant de revenir. Ajouter une figure : une ligne dans `NOMS`.
- **Le relais est un move à deux** (`jeu/duo-moves.ts`) : HIGH FIVE, BEAR HUG, HUMAN ELEVATOR… 250 points et deux figures
  au multiplicateur. On les voit tous avant d'en revoir un. Une figure tapée trop tôt attend que le geste ait été vu.
- **On le sent** (`rendu/ecran-move.ts`) : le jeu se fige un instant puis reprend au ralenti, la caméra zoome, une étoile
  éclate derrière les riders, le nom claque en bas, et le téléphone ou la manette vibre (`moteur/vibration.ts`, réglage
  « Vibrations » ; un iPhone ne le permet pas, l'écran suffit).
- Ajouter un move : une entrée de `MOVES` (place, écart, geste de chaque rider), avec ses images dans la planche
  `p8_skate_duo` de la banque : chaque rider y fait sa moitié du geste, tourné vers la droite.
- L'autre filme, sur les talons du joueur, et lance la caméra au moment du relais. Un combo à deux se revoit à deux
  (`ImageRalenti.ami`), avec le viseur : leurs deux noms quand ils sont dans le plan, sinon celui qui filme (`signature`).
- La physique et la caméra restent sur le joueur : seul le dessin change de rider. Jamais de duo à plusieurs.

### Les deux modes en solo

`ui/solo.ts` (`JeuSolo`) déroule les écrans, `ui/sauvegarde.ts` garde ce qui est gagné, séparément :

- **Histoire** : le rider, le lieu, sa vidéo, le niveau, et « Suivant » enchaîne sur la vidéo du lieu suivant. Ni missions, ni
  points à trouver : les stats sont complètes dès le début (`STATS_PLEINES`). On ne garde que les records et les rangs.
- **Arcade** : le personnage, puis la boutique (`ui/boutique.ts` : planche, stats, Jouer), puis le niveau et ses missions,
  sans vidéo. Missions, stats et records sont propres à chaque personnage (`Sauvegarde.arcade`).
- Une sauvegarde d'avant la v0.84 (une seule progression) est reprise : niveaux finis et records dans l'histoire, et tout
  le reste à MAT en arcade.

### La boutique et les skate coins

- **Skate coins** (`rendu/jeton.ts`) : des mini planches dorées qui flottent et tournent dans les niveaux (100 à
  200 pour une simple traversée, bien plus en cherchant les lignes hautes). Ils donnent aussi des points et, au hangar,
  chauffent le public. En solo, ils s'ajoutent à un total qui ne baisse jamais, à la pause et à la fin (`JeuSolo.encaisse`).
- **En jeu pendant un combo** (`jeu/mise.ts`) : ramassés hors combo, ils sont gagnés tout de suite ; pendant un combo, ils sont
  misés (`Partie.mise`) et gagnés quand il est posé. À la chute, au choc ou dans un trou, ils s'échappent, puis retrouvent leur
  place dans le niveau. Ce qui est déjà gagné ne se perd jamais. À l'écran (`rendu/hud-coins.ts`), le compteur est petit à côté
  du chrono et grossit un moment à chaque gain ; la mise se voit à droite du score du combo (dessous sur un écran debout).
- **Règles** (`jeu/boutique.ts`, testées) : rien ne s'achète, tout se débloque. On commence avec la planche de son personnage ;
  les autres sont en ombre. Chacune demande un total de skate coins (`seuilDe` : 100, 250, 450, 700, 1000, puis 300 de plus à
  chaque fois), sauf les prix de contest (`PRIX_DE_CONTEST`), pour qui y finit premier, en histoire ou en arcade. Trouver la
  planche cachée d'un niveau la débloque aussi. Tout est commun à MAT et MAR-1 ; chacun garde la planche qu'il a choisie. Une
  planche débloquée le reste, même si les seuils changent. Une planche de plus : dans `jeu/collection.ts`, avec son motif.
- **L'écran** (`ui/boutique.ts`, dessin `rendu/boutique*.ts`) : après le choix du personnage en arcade ; ailleurs par un bouton
  « Boutique » (pause, bilan, choix du niveau de l'histoire), qui annonce les planches à dévoiler. Le mur défile par pages de
  dix (`boutique-plan.ts`) : une vraie zone qui défile, invisible, avec des boutons, et la toile à pixels entiers la suit. Une
  planche débloquée se dévoile quand on la touche. « Rouler avec » la choisit et mène au niveau ; en pause, « Reprendre avec »
  continue la partie. La planche prise en main est un vrai volume (`rendu/planche-volume.ts`), qu'on tourne du doigt.
- La planche choisie se voit dans les figures et le ralenti ; en roulant, elle est peinte dans l'image du personnage.
- Images de la banque : `boutique-fond` (`rendu/boutique-decor.ts` ajoute des lattes ou coupe le plafond pour poser l'étagère à
  la bonne hauteur) et `skate-coin` (huit étapes d'un tour, `moteur/reduction.ts` les met à la taille voulue).

### Les missions

En arcade seulement. `src/jeu/missions/` : neuf par niveau (huit au hangar et au contest, qui n'ont pas d'arrivée). Trois paliers de score
(ceux des rangs B, A, S, ou la note du jury), un gros combo, un chrono, les lettres S-K-A-T-E à prendre dans une même
partie en changeant de ligne, la planche cachée, un grab précis à un endroit précis (un panneau l'annonce avant le
saut ; au hangar et au contest, un message au départ), et un passage à réussir dans un combo. `fiches.ts` donne les
valeurs et la place de chaque objet, `liste.ts` les textes, `suivi.ts` ce qui se passe pendant la partie
(`Partie.missions`, absent dans l'histoire et à plusieurs).

- Une mission réussie ou un point de stats trouvé est enregistré tout de suite (`noteMissions` de `ui/sauvegarde.ts`),
  même si l'on quitte ; ce qui est trouvé ne revient plus.
- « Réinitialiser la progression » (Réglages, depuis l'écran titre) efface l'histoire, les défis, les stats, les planches et les skate coins de tous, et remet
  tous les points dans les niveaux ; records et réglages restent. Un niveau ou une stat de plus : les tests exigent que
  `POINTS_CACHES` reste égal à `POINTS_A_REMPLIR` et que chaque niveau cache au moins un point.
- **Points de stats** : 20 en tout, pile de quoi remplir les quatre stats ; les rangs n'en donnent plus. Les stats, records
  et rangs d'avant sont gardés, et un ancien rang valide ses paliers de score.
- **Paliers** réglés avec le duo, sur des joueurs simulés aux stats de départ : le premier est à la portée d'un débutant, le
  deuxième d'un joueur moyen, le troisième demande de longs combos à deux et des stats bien remplies.
- À l'écran, les missions s'appellent « défis ». Pendant la partie, on ne voit que le score, le temps et la figure en
  cours ; la jauge du public et le mot S-K-A-T-E n'apparaissent que quand ils bougent, le reste est dans la pause et
  le bilan.
- `tests/missions.test.ts` vérifie que chaque objet peut être ramassé.
- Lettres et points de stats viennent de la banque (`lettres-skate`, `point-stats`) ; la planche cachée et le panneau du
  grab sont dessinés en code (`rendu/missions.ts`).

### Le choix du niveau

`ui/choix-niveau.ts` : le lieu choisi prend tout l'écran, dessiné par le jeu (une session en vitrine, avec les riders placés
par `ui/cadrage.ts`), son nom en géant et Jouer. En bas, la pellicule des lieux (`ui/vignette-niveau.ts`) : on touche, on balaie
la scène ou on prend les flèches du clavier, et un rideau passe pendant que le décor change. Un lieu de plus s'y ajoute
tout seul (elle défile s'il le faut) ; un nom trop long a sa version courte dans `COURTS`. Le premier lieu pas encore fini
est déjà choisi. En arcade, un volet montre les défis en cartes (`ui/defis.ts`), dorées une fois réussies ; à la pause,
c'est la liste courte (`ui/liste-missions.ts`).

**L'ordre des lieux** (`jeu/deblocage.ts`) : finir un lieu en histoire (franchir l'arrivée, ou aller au bout du run au Hangar
et au contest, quel que soit le rang) ouvre le suivant dans les deux modes. Un lieu déjà joué reste ouvert, et tout l'est à
plusieurs. Un lieu fermé est en ombre, avec ce qu'il faut finir (`ui/lieu-verrouille.ts`) ; à la première visite après son
ouverture, son cadenas saute (`lieuxVus` dans la sauvegarde).

Deux réglages distincts (`Preferences`) : `histoire` coupe les vidéos,
`troisD` les garde en 2D sans jamais télécharger Three.js.

### Choisir son personnage, et ses stats

`ui/choix-rider.ts` (histoire et arcade) : personne n'est choisi d'avance ; toucher un personnage le met en avant (il fait un
kickflip, l'autre sort la caméra et le filme, dans les deux modes), et « C'est parti » lance. `ui/progres.ts` : les
stats, où le personnage montre l'effet de celle qu'on touche. Les deux dessinent sur `ui/toile-plateaux.ts` (la grande
diagonale) des `rendu/plateau.ts` (le lieu d'un personnage, son nom, lui) ; ce qu'il joue est écrit dans `jeu/numeros.ts`.
Un personnage de plus : son lieu dans `LIEUX` de `rendu/plateau.ts`.

### Le terrain

Un niveau est une suite de **tracés** : des lignes brisées écrites à la tortue (`droit`, `courbe`, `pente`,
`bosse`, `boucle`, `demiLune`). Au sol, le skateur avance le long d'un tracé (abscisse `s`, vitesse le long du
tracé) : la pente accélère, et l'on passe d'un tracé à l'autre par des **liens** (un tremplin posé sur le sol, le
sol qui continue après une demi-lune). En bout de tracé, on décolle ; si le bout est vertical (bord de rampe),
on retombera dedans. En l'air, on se réceptionne sur le premier segment traversé par les pieds, seulement du
côté où l'on roule : c'est ce qui permet les boucles et les plateformes traversables par-dessous.

**Lieux illustrés** : un niveau qui a un `lieu` (`port`, `ville`) prend ses couches de fond, son sol, ses murs
(`<lieu>-mur`), son public et la couleur des surfaces dessinées en code (`rendu/materiaux.ts`) dans la banque. Le
centre-ville (niveau 3) a été illustré en plein jour : ses images sont recolorées en lumière d'après-midi au
chargement (`rendu/etalonnage-lieu.ts` : lumière dorée, ombres violettes ; « ?lumiere= » pour comparer) ; son mobilier de rue illustré (banc, bac, barrière, tremplin, quarter,
escalier) est décrit dans `niveaux/modules-ville.ts` (profil relevé sur l'image, `pied` = ligne de roulage vue
de trois quarts).

**Jetée de la plage** (`rendu/jetee.ts`) : kit `<lieu>-kit-jetee` de la banque sur les plateformes du lieu (plancher cisaillé
sur les pentes, pilotis jusqu’à ce qui porte, croix une fois sur deux) ; son garde-corps est une barre glissable (`Constructeur.gardeCorps`,
`habillage` du tracé).

**Mémoire** : les planches d'animation (cases de 256 px) sont réduites une fois à l'échelle d'affichage
(`reduite` de `rendu/sprite.ts`), cinq fois moins de mémoire d'image ; mesures avec `outils/lag.cjs`.
La caméra ne dépasse jamais le début du monde (`camera.ts`) : on ne voit plus le vide derrière le départ.
Chaque niveau part du haut d'un deck (`niveaux/depart.ts`, option `deck` de `Constructeur.niveau`) : on plonge dans
le niveau par une descente, le public regarde depuis le deck, et un mur ferme le deck à gauche (wall ride, plein
jusqu'en bas, habillé du mur illustré du lieu s'il en a un). Au hangar, on part sur le deck de gauche (`X_DEPART`).

**Barres** (`rendu/rails.ts`, `rendu/rails-profil.ts`) : un mélange voulu. Les barres posées sur une route vue
en profondeur gardent le kit un peu décalé (`kit-rail`) ; celles posées sur un module, une mezzanine, ou très
hautes, sont de profil (`kit-rail-profil` : fût à fourche, tour en treillis au-delà de 160).

**Pesanteur sur les murs et les plafonds** (`physique/sol.ts`) : on ne pousse plus en surplomb ; au plafond ou en haut
d'un looping, on tient seulement si la vitesse bat la pesanteur dans la courbe (`tenueCourbe`), sinon on
décroche et on tombe. Un looping précédé d'un long plat a donc un booster.

**Hangar** (`niveaux/hangar.ts`, niveau 2) : skatepark couvert illustré (`hangar-*` de la banque, en plein
jour) ; sans les images, le dessin en code (`rendu/fond-hangar.ts`) prend le relais. La charpente
(`<lieu>-charpente`) s'accroche en haut de l'écran ; les modules et la mezzanine sont dessinés avec le kit de
profil `<lieu>-kit-rampe` (`rendu/kit-rampe.ts` : bande pliée le long de la surface, flanc dessous, coping
sur les lèvres) ; sous les decks, le mur `hangar-mur` (`facadeDeMur` de `niveaux/murs.ts`). Run chronométré (`chrono` : 2 minutes, pas d'arrivée ni de bonus de temps, le
HUD décompte) dans une arène fermée par deux murs verticaux (`arene` : en l'air sous le haut des murs, on ne
les traverse pas) ; les modules sont des morceaux du sol, pris dans les deux sens. Les bouts du monde (`ferme`)
sont des murs dont la flèche ne fait jamais sortir.
Le run est noté par le jury comme au contest (`jeu/contest.ts` : un seul run, ses propres objectifs et rivaux) ; en
solo, le bilan montre le classement complet. Les skate coins n'y rapportent pas de points : ils chauffent le public.

**Plage** (`niveaux/plage.ts`, niveau 4) : Californie en plein midi, dessinée en code (`rendu/fond-plage.ts`).
Snake run, puis deux lignes : les piscines vides en bas (combos), la jetée en haut (barres, trous) ; le pipe
(deux loopings), les vagues de béton et la tour du sauveteur.

**San Francisco** (`niveaux/san-francisco.ts`, niveau 5) : la plus longue descente, en rues en pente ; la ligne du haut
court sur les toits. Fond en code (`rendu/fond-san-francisco.ts`) : matin de brume, pont suspendu rouge, maisons en bois
peint, tramway à câble. La chaussée (trottoir, rails) vient de `Palette.rue` (`rendu/matieres-sol.ts`).

**The Big One** (`niveaux/big-one.ts`, niveau 6) : un stade plein, de nuit, et sa méga-rampe : planches sur échafaudage
(`Palette.echafaudage`), tribunes, écran géant (`rendu/fond-big-one.ts`). Aucune marque ni nom d'événement réel. Ces deux
lieux, Marseille et Barcelone ont une arche d'arrivée à damier dessinée en code (`rendu/arche.ts`) : celle du festival
est réservée au FISE.

**Ordre des niveaux** : les sauvegardes sont rangées par numéro de niveau. Changer l'ordre demande d'augmenter `PARCOURS`
et de compléter `remetEnOrdre` (`ui/sauvegarde.ts`, vérifié par `tests/parcours.test.ts`), et la version du protocole.

**FISE** (`niveaux/fise.ts`) : le parcours de la finale, toujours suivi du contest en dernier (`NIVEAUX` l'ajoute après les autres et lui
donne son numéro). Méga-rampe (plongée, tremplin géant au-dessus de la table, quarter géant d'où l'on sort sur
le deck en tenant l'avant), puis le street course (marches et rampes, funbox, hubba, bowl, spine, arrivée).
Fond en code (`rendu/fond-fise.ts`) : fin d'après-midi, gradins pleins, écran géant, drapeaux.

**Contest du FISE** (`niveaux/contest-fise.ts`, dernier niveau) : le samedi soir devant la mairie, deux mini-rampes
dos à dos (la « spine ramp ») sur une scène en hauteur. Règles dans `jeu/contest.ts` : deux runs de 45 secondes
(`Niveau.contest`), chacun noté sur 100 par le jury (variété des figures posées, plus gros combo, hauteur,
propreté), la meilleure note donne la place parmi les rivaux et le rang. Courbes marquées `coping`
(`jeu/coping.ts`) : bas pour pomper, et le lâcher sur le plat ou en
descendant accélère (élan pris sans s'arrêter), saut au bord comme sur toute rampe
verticale, mais de hauteur plafonnée. Au-dessus de chaque bord (`sorties`), la flèche vers l'avant pose
dans la courbe d'en face (spine) ou sur le plateau, trajectoire calculée. En roulant sur un plateau, on s'arrête tout
seul avant le panneau (`repos`) ; le wall ride s'y fait en l'air ou en manual. Décor en code d'après des photos : `rendu/scene-contest.ts` (rampe,
plateaux, portique), `rendu/foule.ts` (public derrière et devant), `rendu/fond-contest.ts` (mairie, place, jury).

**Murs** (`niveaux/murs.ts`) : la façade `<lieu>-mur` de la banque est dessinée derrière la piste ; son
couronnement est un sol dur. Un ressort au pied d'un mur pose le skateur dessus (trajectoire calculée d'avance) ;
les murs s'enchaînent en escalier ou de l'un à l'autre (gap nommé). Rater le ressort : on reste sur le quai.

**Loopings** (`rendu/loopings.ts`) : kit `kit-looping` de la banque (bande de piste pliée le long du cercle,
piliers en treillis sur socles, roue géante au centre), teinté comme les rails.

**Lignes** (`niveaux/lignes.ts`, puis un fichier `<niveau>-lignes.ts` par niveau) : chaque niveau à traverser a
plusieurs lignes, reliées tout du long. `ligne` écrit une piste en hauteur morceau par morceau (plat, barre, bosse,
pente, trou, boost) ; `monte` et `descend` la relient à une autre piste (`Lien.choix` : prise seulement joystick vers
le haut ou le bas) ; `finitSur` la termine sur une autre ; `sautEnBoucle` et `sautEnVoute` lancent vers la ligne du
dessus par la voltige. Rater un trou n'arrête rien : on continue sur la ligne du dessous. Ces pistes ont
`Trace.haute` (mâts espacés jusqu'au sol, dans `rendu/voutes.ts`) et le fond suit le sol qui passe dessous. Le
chemin sans rien tenir reste celui du niveau d'origine. Vérifié par `tests/lignes.test.ts`.

**Massifs** (`niveaux/massifs.ts`, dessin `rendu/massifs.ts`) : au lieu de flotter sur des mâts, une ligne haute peut
courir sur le dessus d'un grand mur (`poseSurMassif`) et une Sky Line s'accrocher à sa façade (`adosse`). La façade
vient de la banque quand le lieu en a une (`<lieu>-mur`), sinon c'est une matière dessinée en code : falaise,
béton, façades de maisons ou échafaudage (`rendu/tuiles-lieux.ts`).

**Choix** : un tremplin, un quarter ou une barre ne doit jamais faire passer par-dessus un embranchement
(`tests/pieges.test.ts` lance le skateur de chacun d'eux et vérifie qu'il retombe avant le panneau).

**Voltige**, ou « Sky Lines » (`niveaux/voltige.ts`, dessin `rendu/voutes.ts`) : les phases à grande vitesse. Un booster lance sur
un tremplin, on s'envole, et l'on se pose sur une piste suspendue où l'on roule la tête en bas. Trois pièces à
enchaîner : `voute` (plafond pris vers l'avant, « SKY ARCH »), `creux` (« SKY BOWL », rampe en l'air qui relance vers la voûte
suivante) et `boucleVolante` (looping suspendu pris à la verticale, « SKY LOOP ») ; `palier` pose la plateforme où
l'on retombe. Chaque vol est réglé d'avance (`Trace.envol` : vitesse, rotation, trajectoire guidée) et la piste
suivante est posée là où il arrive. Trop lent (`mini`), on sort comme d'une rampe et l'on retombe sur le sol, qui
continue toujours dessous ; joystick vers le bas : on n'y monte pas. Avec l'accès `'toujours'`, le tremplin est sur
le chemin : on le prend sans rien choisir. Le combo n'est pas encaissé d'une piste à l'autre.

**Enchaînements** (`niveaux/enchainements.ts`) : des modules suspendus séparés par des vides où l'on place un trick ou un
relais. Le départ de chaque vol est réglé (`envol.libre` : même vitesse, même pente), puis le joueur est libre.
`marche` (« SKY STEP », avec une barre si l'on veut), `serpent` (« SKY SNAKE », piste en vagues), `jumelles` (« SKY TWIN »,
deux loopings) et `fusee` (« SKY ROCKET », un looping qui recrache vers le haut). Les plats sont longs : un relais au
dernier moment rallonge le vol et l'on s'y pose quand même (`tests/enchainements.test.ts`).
Où : `niveaux/bouquets.ts` finit chaque niveau à traverser par un long enchaînement, sur le chemin et différent
partout ; `niveaux/escales.ts` en sème de plus courtes au sol et sur les lignes hautes ; plus celles d'origine : port,
ville, `plage-grand-huit.ts`, `big-one-tour.ts`, `san-francisco-rues.ts`, `fise-ciel.ts`. Pas au hangar ni au contest.
`tests/lignes.test.ts` vérifie que qui tient juste la droite en prend au moins 8 par niveau, et que chaque tremplin,
lancé ou presque arrêté, mène à la sienne.

**Rails** (`rendu/rails.ts`) : dessinés avec le kit `kit-rail` de la banque (tube répété le long de la barre,
colliers, poteaux étirés jusqu'au support donné par `appui`). Les pièces neutres sont teintées selon l'ambiance
(`rendu/teinte.ts`) : les prochains assets se font en lumière de jour neutre.

**Films « livre animé »** (`jeu/histoire/papier/`, dessin `rendu/papier/`) : MAT est le père, MAR-1 le fils. Les couches
de fond des niveaux, le public et les personnages sont des découpages de papier debout dans un théâtre en 3D (Three.js),
filmés par une vraie caméra (`PriseCamera` : point visé, distance, tour, hauteur, roulis) ; les décors se plient et se
déplient (`DecorPapier.ouvre` / `ferme`), un `parcours` écrit à la tortue devient un ruban (looping). La description des
plans est pure et testée (`etat.ts`). Three.js est un fichier à part, téléchargé au premier film seulement
(`ui/projection-papier.ts`), et toute sa mémoire est rendue à la fin ; sans 3D, le film en 2D du niveau prend la suite.
Chaque niveau a son film (`film-<lieu>.ts`), et la fin en a deux, contest gagné ou non (`film-fin.ts`) ; `papier/films.ts`
fait le choix. Au contest, la mairie n'est pas répétée et le portique vient du code du niveau (`rendu/papier/portique.ts`).

**L'histoire** : le FISE invite ceux dont les vidéos font un million de vues. Un père et son fils roulent bien, mais
seuls dans leur coin : ils partent de zéro, tournent une vidéo par lieu et vont apprendre chez les plus grands. Chaque lieu a
sa **légende** (`legendes.ts`, personnages inventés) qui leur transmet une chose : Nora à tomber (Hangar 13), Tomas à slider
(Barcelone), Lani à prendre de la vitesse sans pousser (Venice Beach), Joe à regarder loin (San Francisco), Victor à y aller
malgré la peur (The Big One). On les voit progresser : la rencontre (`echange.ts`), puis « essai 1 » raté, « essai 14 » raté,
« essai 38 » réussi (`lecon.ts`), puis la vidéo. Ils s'en resservent : savoir tomber au Big One, tout à la suite au FISE. Au
contest, les cinq légendes sont dans le public ; à la fin, c'est à eux qu'un enfant vient demander d'apprendre. Chaque film commence par la page de la vidéo d'avant (`bilan.ts`,
`Ecran`) : elle joue (`rendu/extrait.ts`), ses vues remplissent la barre du million, et parmi les commentaires
(`rendu/commentaires.ts`, réseau inventé), un inconnu, jamais le même, les envoie chez la légende suivante ; la foule
des autres (`foule.ts`) défile dessous, de plus en plus vite. À San Francisco, il manque 360 000 vues ; au Big One, ils tombent, croient avoir tout perdu, et
c'est cette gamelle qui passe le million. Ils se chambrent, rien n'est expliqué ; deux fils muets se répètent : un sticker
par lieu sur la planche, à sa place parmi huit (`rendu/papier/planche.ts`, `rendu/stickers.ts`), et le check, qui gagne un geste par lieu
(`check.ts`, `gestes.ts` : planches `p8_check` et `p8_check_2`, élan puis contact, les deux collés à la portée de chacun).
Dans une leçon (`lecon.ts`), la légende montre d'abord sur sa planche (« COMME ÇA. »), puis viennent leurs ratés, et le bon. Pendant que
l'un rate, l'autre le filme au téléphone.

**Bande son des films** (`jeu/musique/partition.ts`, `moteur/orchestre/`, `ui/bande-son.ts`) : un morceau punk rock à
cuivres, original, écrit en notes et synthétisé par le téléphone (aucun fichier audio, donc rien de plus à garder hors
ligne). Chaque plan dit quel genre il veut (`musique: [{ genre: 'refrain', mesures: 8 }]`) et sa durée s'écrit en
`mesures(n)` : la musique change avec l'image. Elle est enregistrée une fois pendant le chargement, puis c'est elle qui
donne l'heure au film. `FilmPapier.ton` décale tout le morceau. Les légendes (`dit`) passent sur un deuxième carton
au-delà de deux lignes ; `tests/papier.test.ts` vérifie qu'elles tiennent dans la bande et restent lisibles.

**Films en 2D** : dessinés dans le même tampon en vrais pixels que le jeu (pixels de MAT en nombre entier de pixels
du tampon). Chaque plan peut avoir un mouvement de caméra (`camera` : travelling, coup de zoom en paliers
entiers) ; le fond suit moins la caméra que les personnages, ce qui donne du relief.

Les tests `tests/niveaux.test.ts` font jouer un joueur automatique qui tient la droite : chaque niveau doit
pouvoir se finir. `tests/hangar.test.ts` fait des allers-retours au hasard dans le hangar.

## Feuille de route

Idées validées pour plus tard (pas encore codées) :

- **Personnages et planches** : un écran de choix du skateur et de la planche, chacun avec ses stats ; les
  enchaînements les plus longs (figures, slide, manual, de nouveau en l'air) se débloquent avec les stats.
- **Mode contre-la-montre** : seul le temps à l'arrivée compte, pas les combos.
- Niveaux 2 à 7 illustrés dans la direction
  artistique du port ; passants et ennemis dans le même style ;
  loopings plus travaillés (structure, matière).

### Plage illustrée en entier, ciel du FISE, riders du public (v0.50.0)

- Kit béton de la plage (`plage-kit-beton`) : il sert de kit de rampe (bande, flanc), habille le fond des piscines
  vides (`Trace.piscine` : paroi d'en face et margelle carrelée, `rendu/beton.ts`) et les bancs à slider
  (`habillage: 'banc'`). `plage-mur` habille le mur du deck de départ (`MURS.plage`).
- Modules (`niveaux/plage-beton.ts`) : tremplin à la vague, tour du sauveteur dont on slide la main courante
  (`habillage: 'image'` : barre dessinée par l'image), présentoir de surfs ; l'arche d'arrivée d'un lieu
  (`<lieu>-arche`) remplace l'arche par défaut (`rendu/objets.ts`).
- Un niveau dessiné en code prend le ciel illustré de son ambiance s'il existe (`<ambiance>-ciel`, `cielIllustre`) :
  le FISE a le sien.
- Riders du public (`public-rider-*`, skate, rollers, trottinettes) : environ 30 % des spectateurs, dans tous les lieux
  (`RIDERS` de `rendu/public.ts`).

### Missions par niveau (v0.56.0)

- Voir « Les missions ». L'interface en grip tape sert maintenant dans tous les niveaux.
- Un ressort lance toujours aussi haut : l'aimant des barres freinait la montée, et l'on n'arrivait plus sur certains
  murs (criée du port, immeubles de la ville).
