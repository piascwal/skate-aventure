/* Les récits de la finale, au FISE de Montpellier : avant le parcours de l'après-midi, puis avant le contest de
   tricks du samedi soir devant la mairie. */
import { type Rang } from '../sequences';
import { type Moment } from './recits';

const bon = (r: Rang | null): boolean => r === 'S' || r === 'A';

export function avantFise(r: Rang | null): Moment[] {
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
      legende: 'LE GRAND CONTEST… C’EST AU FISE !',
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
      gros: 'LE FISE',
    },
  ];
}

export function avantContest(r: Rang | null): Moment[] {
  return [
    {
      duree: 2.6,
      fond: 'vitesse',
      roles: [
        { qui: 'roro', anim: bon(r) ? 'p8_victoire' : 'p8_repos', x: 80, arrive: 'droite' },
        { qui: 'joueur', anim: 'p8_essouffle', x: -20, puis: 'p8_surprise', a: 1.2 },
      ],
      parle: 'roro',
      legende: 'SAMEDI SOIR. LA MINI-RAMPE, DEVANT LA MAIRIE.',
      gros: 'LA FINALE',
    },
    {
      duree: 3,
      fond: 'rayons',
      roles: [
        { qui: 'clem', anim: 'p8_repos', x: -80 },
        { qui: 'joueur', anim: 'p8_fierte', x: 20 },
      ],
      parle: 'clem',
      legende: 'DEUX RUNS DE 45 SECONDES. LE JURY GARDE LE MEILLEUR.',
      gros: 'VARIE TES TRICKS',
    },
  ];
}
