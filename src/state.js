/* Gemeinsamer Spielzustand, den alle Module benutzen. */
export const G = {
  scene: null, camera: null, renderer: null, quality: 2, touch: false,
  running: false, paused: true, menu: null,
  hour: 17.6, night: 0, t: 0,
  peds: [], cops: [], cars: [], bottles: [], uses: [], helis: [],
  player: null, wanted: null, world: null, ui: null, audio: null, fx: null, save: null,
};
