/* Le skateur n'est jamais caché : tout ce qui passe entre la caméra et lui (une rampe au premier plan, le bord d'un
   looping) est percé d'un trou autour de lui, au bord en damier. La piste sous ses pieds reste entière. */
import { type Material, type PerspectiveCamera, Vector2, Vector3 } from 'three';

/** rayon du trou, autour du milieu du corps (unités) */
const RAYON = 40;
/** ce qui dépasse à peine de la piste, ou de la feuille du skateur, n'est pas percé (unités) */
const MARGES = { haut: 1.5, devant: 0.5 };
/** en l'air, on perce aussi un peu sous ses pieds : il n'y a pas de piste à garder */
const SOUS_LES_PIEDS = -10;
const MILIEU = 25;

const SOMMET = `#include <project_vertex>
  vMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;`;

const TROU = `#include <clipping_planes_fragment>
  if (vViewPosition.z < uDevant && dot(vMonde - uPieds, uHaut) > uSeuil) {
    float ecart = distance(gl_FragCoord.xy, uCentre) / uRayon;
    bool damier = mod(floor(gl_FragCoord.x / 2.0) + floor(gl_FragCoord.y / 2.0), 2.0) < 0.5;
    if (ecart < 0.82 || (ecart < 1.0 && damier)) discard;
  }`;

export class Percee {
  private readonly valeurs = {
    uCentre: { value: new Vector2() },
    uRayon: { value: 0 },
    uDevant: { value: 0 },
    uPieds: { value: new Vector3() },
    uHaut: { value: new Vector3(0, 1, 0) },
    uSeuil: { value: MARGES.haut },
  };

  /** À appeler sur chaque matière qui pourrait passer devant lui. */
  applique(m: Material): void {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.valeurs);
      s.vertexShader = `varying vec3 vMonde;\n${s.vertexShader.replace('#include <project_vertex>', SOMMET)}`;
      s.fragmentShader = `varying vec3 vMonde;
uniform vec2 uCentre; uniform float uRayon; uniform float uDevant; uniform vec3 uPieds; uniform vec3 uHaut; uniform float uSeuil;
${s.fragmentShader.replace('#include <clipping_planes_fragment>', TROU)}`;
    };
    m.customProgramCacheKey = () => 'percee';
  }

  /** `angle` : celui du skateur (radians) ; la caméra est déjà placée, l'image fait `l` × `h` pixels. */
  maj(camera: PerspectiveCamera, pieds: Vector3, angle: number, enLAir: boolean, l: number, h: number): void {
    const v = this.valeurs;
    v.uPieds.value.copy(pieds);
    v.uSeuil.value = enLAir ? SOUS_LES_PIEDS : MARGES.haut;
    v.uHaut.value.set(Math.sin(angle), Math.cos(angle), 0);
    camera.updateMatrixWorld();
    const centre = pieds.clone().addScaledVector(v.uHaut.value, MILIEU);
    const loin = -centre.clone().applyMatrix4(camera.matrixWorldInverse).z;
    centre.project(camera);
    v.uCentre.value.set(((centre.x + 1) / 2) * l, ((centre.y + 1) / 2) * h);
    v.uRayon.value = (RAYON * h) / 2 / (loin * Math.tan((camera.fov * Math.PI) / 360));
    v.uDevant.value = loin - MARGES.devant;
  }
}
