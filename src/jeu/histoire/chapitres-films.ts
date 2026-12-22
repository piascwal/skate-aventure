/* Le récit de chaque film, moment par moment : le personnage choisi et sa bande avant chaque niveau,
   selon le rang du niveau d'avant ; puis la fin, après le dernier niveau. */
import { type Rang } from '../sequences';
import { type Moment } from './recits';

const bon = (r: Rang | null): boolean => r === 'S' || r === 'A';

const AVANT_PORT: readonly Moment[] = [
  {
    duree: 2.6,
    fond: 'trame',
    roles: [{ qui: 'joueur', anim: 'p8_dort', x: 0, puis: 'p8_reveil', a: 1.4 }],
    parle: null,
    legende: 'SEPT HEURES. LE PORT DORT ENCORE.',
  },
  {
    duree: 2.8,
    fond: 'vitesse',
    roles: [
      { qui: 'joueur', anim: 'p8_surprise', x: -50 },
      { qui: 'roro', anim: 'p8_repos', x: 60, arrive: 'droite' },
    ],
    parle: 'roro',
    legende: 'T’AS VU L’AFFICHE ? À LA STATION !',
    gros: 'LE GRAND CONTEST',
  },
  {
    duree: 2.6,
    fond: 'rayons',
    roles: [
      { qui: 'clem', anim: 'p8_saut', x: -80, arrive: 'gauche', puis: 'p8_victoire', a: 1.3 },
      { qui: 'joueur', anim: 'p8_joie', x: 10, sens: -1 },
      { qui: 'roro', anim: 'p8_repos', x: 90, sens: -1 },
    ],
    parle: 'clem',
    legende: 'JE FILME TOUT. MONTRE CE QUE TU SAIS FAIRE !',
  },
  {
    duree: 2.2,
    fond: 'trame',
    roles: [
      { qui: 'joueur', anim: 'p8_fierte', x: 0 },
      { qui: 'roro', anim: 'p8_repos', x: 90, sens: -1 },
    ],
    parle: 'joueur',
    legende: 'C’EST PARTI.',
  },
];

const PORT_REUSSI: Moment = {
  duree: 2.6,
  fond: 'rayons',
  roles: [
    { qui: 'joueur', anim: 'p8_fierte', x: -40 },
    { qui: 'roro', anim: 'p8_victoire', x: 60, sens: -1 },
  ],
  parle: 'roro',
  legende: 'LE PORT N’AVAIT JAMAIS VU ÇA !',
};

const PORT_RATE: Moment = {
  duree: 2.6,
  fond: 'trame',
  roles: [
    { qui: 'joueur', anim: 'p8_tristesse', x: -40, puis: 'p8_gratte_tete', a: 1.4 },
    { qui: 'roro', anim: 'p8_repos', x: 60, sens: -1 },
  ],
  parle: 'joueur',
  legende: 'BON… JE PEUX FAIRE MIEUX.',
};

function avantHangar(r: Rang | null): Moment[] {
  return [
    bon(r) ? PORT_REUSSI : PORT_RATE,
    {
      duree: 2.6,
      fond: 'vitesse',
      roles: [
        { qui: 'clem', anim: 'p8_saut', x: 60, arrive: 'droite' },
        { qui: 'joueur', anim: 'p8_surprise', x: -40 },
      ],
      parle: 'clem',
      legende: 'IL PLEUT ! ON FILE AU HANGAR, JE TOURNE TA VIDÉO.',
    },
    {
      duree: 2.6,
      fond: 'rayons',
      roles: [
        { qui: 'clem', anim: 'p8_repos', x: 70, sens: -1 },
        { qui: 'joueur', anim: 'p8_fierte', x: -30 },
      ],
      parle: 'clem',
      legende: 'DEUX MINUTES DE RUN. LE PLUS GROS COMBO.',
      gros: '2:00 CHRONO',
    },
  ];
}

const HANGAR_REUSSI: Moment = { ...PORT_REUSSI, legende: 'LE HANGAR EN TREMBLE ENCORE !' };

function avantVille(r: Rang | null): Moment[] {
  return [
    bon(r) ? HANGAR_REUSSI : PORT_RATE,
    {
      duree: 2.6,
      fond: 'vitesse',
      roles: [
        { qui: 'clem', anim: 'p8_victoire', x: 50, arrive: 'droite' },
        { qui: 'joueur', anim: 'p8_surprise', x: -40, puis: 'p8_rire', a: 1.2 },
      ],
      parle: 'clem',
      legende: 'MA VIDÉO TOURNE DÉJÀ PARTOUT !',
      gros: '10 000 VUES',
    },
    {
      duree: 2.4,
      fond: 'vitesse',
      roles: [
        { qui: 'joueur', anim: 'p8_sk_roule', x: 40, arrive: 'gauche' },
        { qui: 'clem', anim: 'p8_course', x: -40, arrive: 'gauche' },
        { qui: 'roro', anim: 'p8_course', x: -100, arrive: 'gauche' },
      ],
      parle: null,
      legende: 'DIRECTION LE CENTRE-VILLE.',
    },
  ];
}

function avantPlage(r: Rang | null): Moment[] {
  return [
    {
      duree: 2.6,
      fond: 'rayons',
      roles: [
        { qui: 'roro', anim: bon(r) ? 'p8_victoire' : 'p8_repos', x: 60, arrive: 'droite' },
        { qui: 'joueur', anim: 'p8_surprise', x: -40 },
      ],
      parle: 'roro',
      legende: 'UN SPONSOR T’INVITE EN CALIFORNIE !',
      gros: 'CALIFORNIE',
    },
    {
      duree: 2.6,
      fond: 'vitesse',
      roles: [
        { qui: 'clem', anim: 'p8_saut', x: -70, arrive: 'gauche' },
        { qui: 'joueur', anim: 'p8_joie', x: 30 },
      ],
      parle: 'clem',
      legende: 'PISCINES VIDES, PIPE EN BÉTON… LE PARADIS.',
    },
  ];
}

function avantQualifs(r: Rang | null): Moment[] {
  return [
    {
      duree: 2.6,
      fond: 'trame',
      roles: [
        { qui: 'joueur', anim: 'p8_essouffle', x: -30 },
        { qui: 'clem', anim: bon(r) ? 'p8_victoire' : 'p8_repos', x: 70, sens: -1 },
      ],
      parle: 'joueur',
      legende: 'J’AI LES JAMBES EN COMPOTE.',
    },
    {
      duree: 2.8,
      fond: 'rayons',
      roles: [
        { qui: 'roro', anim: 'p8_repos', x: 70, arrive: 'droite' },
        { qui: 'joueur', anim: 'p8_peur', x: -40 },
      ],
      parle: 'roro',
      legende: 'CE SOIR, LES QUALIFS. AVEC UN VRAI PUBLIC.',
      gros: 'LES QUALIFS',
    },
    {
      duree: 2.2,
      fond: 'trame',
      roles: [
        { qui: 'joueur', anim: 'p8_sk_tape_planche', x: 0 },
        { qui: 'roro', anim: 'p8_victoire', x: 80, sens: -1 },
      ],
      parle: 'roro',
      legende: 'FAIS-LES CRIER.',
    },
  ];
}

function avantFinale(r: Rang | null): Moment[] {
  return [
    {
      duree: 2.6,
      fond: 'trame',
      roles: [
        { qui: 'joueur', anim: 'p8_frissonne', x: -30 },
        { qui: 'roro', anim: bon(r) ? 'p8_victoire' : 'p8_repos', x: 70, sens: -1 },
      ],
      parle: 'joueur',
      legende: 'IL FAIT UN FROID DE CANARD ICI.',
    },
    {
      duree: 2.6,
      fond: 'rayons',
      roles: [
        { qui: 'clem', anim: 'p8_victoire', x: -80, arrive: 'gauche' },
        { qui: 'roro', anim: 'p8_victoire', x: 80, arrive: 'droite' },
        { qui: 'joueur', anim: 'p8_fierte', x: 0 },
      ],
      parle: 'joueur',
      legende: 'POUR LE PORT. POUR LA BANDE.',
      gros: 'LA DEMI-FINALE',
    },
  ];
}

/** Récit joué avant le niveau `n` (1 = premier). */
export function recitAvant(n: number, rangPrecedent: Rang | null): readonly Moment[] {
  if (n <= 1) return AVANT_PORT;
  if (n === 2) return avantHangar(rangPrecedent);
  if (n === 3) return avantVille(rangPrecedent);
  if (n === 4) return avantPlage(rangPrecedent);
  if (n === 5) return avantQualifs(rangPrecedent);
  if (n === 6) return avantFinale(rangPrecedent);
  return avantFise(rangPrecedent);
}

function avantFise(r: Rang | null): Moment[] {
  return [
    {
      duree: 2.6,
      fond: 'vitesse',
      roles: [
        { qui: 'clem', anim: bon(r) ? 'p8_victoire' : 'p8_repos', x: -70, arrive: 'gauche' },
        { qui: 'joueur', anim: 'p8_surprise', x: 20 },
        { qui: 'roro', anim: 'p8_victoire', x: 100, sens: -1 },
      ],
      parle: 'clem',
      legende: 'LA FINALE DU GRAND CONTEST… AU FISE !',
      gros: 'MONTPELLIER',
    },
    {
      duree: 2.8,
      fond: 'rayons',
      roles: [
        { qui: 'roro', anim: 'p8_repos', x: 80, sens: -1 },
        { qui: 'joueur', anim: 'p8_fierte', x: -20 },
      ],
      parle: 'roro',
      legende: 'TU PARS DU HAUT DE LA MÉGA-RAMPE. NE REGARDE PAS EN BAS.',
      gros: 'LA FINALE',
    },
  ];
}

const FIN_GAGNEE: readonly Moment[] = [
  {
    duree: 3,
    fond: 'rayons',
    roles: [
      { qui: 'clem', anim: 'p8_victoire', x: -90, sens: 1 },
      { qui: 'joueur', anim: 'p8_sk_fete', x: 0 },
      { qui: 'roro', anim: 'p8_victoire', x: 90, sens: -1 },
    ],
    parle: 'clem',
    legende: 'LE JURY EST UNANIME !',
    gros: 'CHAMPION !',
  },
  {
    duree: 2.6,
    fond: 'trame',
    roles: [
      { qui: 'joueur', anim: 'p8_tope', x: -20, puis: 'p8_rire', a: 0.9 },
      { qui: 'roro', anim: 'p8_repos', x: 60, sens: -1 },
    ],
    parle: 'roro',
    legende: 'ET L’AN PROCHAIN, LES X-GAMES ?',
  },
];

const FIN_PERDUE: readonly Moment[] = [
  {
    duree: 2.8,
    fond: 'trame',
    roles: [
      { qui: 'joueur', anim: 'p8_tristesse', x: -30 },
      { qui: 'clem', anim: 'p8_repos', x: 60, arrive: 'droite' },
    ],
    parle: 'clem',
    legende: 'PAS DE PODIUM… MAIS LE PUBLIC T’ADORE.',
  },
  {
    duree: 2.6,
    fond: 'rayons',
    roles: [
      { qui: 'joueur', anim: 'p8_fierte', x: 0 },
      { qui: 'roro', anim: 'p8_repos', x: 80, arrive: 'droite' },
    ],
    parle: 'joueur',
    legende: 'RENDEZ-VOUS L’AN PROCHAIN. JE SERAI PRÊT.',
    gros: 'À SUIVRE…',
  },
];

/** Récit de la fin, après le dernier niveau. */
export function recitFinal(rang: Rang | null): readonly Moment[] {
  return bon(rang) ? FIN_GAGNEE : FIN_PERDUE;
}
