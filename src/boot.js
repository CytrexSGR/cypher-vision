// Cypher Vision boot: load three.js as modules, hand it to the classic scene scripts, then run them in order.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

Object.assign(window, { THREE, OrbitControls, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, Pass, FullScreenQuad, GLTFLoader, RoomEnvironment, Reflector });

// the world: ?welt=hoehle loads src/13-welt-hoehle.js after the island parts; without it the island in the rift stays as it is.
// PART_ADDED[part] = { scene: [...], island: [...] } lists what each part hung into the scene, so a world can hide the parts it replaces.
const WORLDS = ['insel', 'hoehle', 'unterwasser', 'halle', 'dach'];   // an unknown ?welt= shows the island
const WELT_Q = new URLSearchParams(location.search).get('welt');
const WELT = WORLDS.includes(WELT_Q) ? WELT_Q : 'insel';
const drop = name => { const i = PARTS.indexOf(name); if (i >= 0) PARTS.splice(i, 1); };   // only what is in the list
const PART_ADDED = {};
Object.assign(window, { WELT, PART_ADDED });

const PARTS = ['01-audio', '02-renderer', '03-sky', '04-screen', '05-island', '06-stage-dj', '07-basis', '07-world', '08-asteroids', '08b-hopper', '08c-armada', '08d-crawler', '08e-dance', '09-skirmish', '09b-destroyers', '09c-logo', '10-lights-show-camera', '11-loop', '12-regie', '12b-cues'];
// parts an own world does not build at all (2026-10-18): before, every world built the whole
// space scenery and then hid it. The cave keeps 07-world (its truss arch is the cave's light rig, and 07 needs 03's rift)
const WELT_SKIP = {
  unterwasser: ['03-sky', '07-world', '09-skirmish', '09b-destroyers'],
  abschrift:   ['03-sky', '07-world', '09-skirmish', '09b-destroyers'],
  hoehle:      ['09-skirmish', '09b-destroyers'],
  visual:      ['03-sky', '07-world', '09-skirmish', '09b-destroyers'],
  halle:       ['03-sky', '07-world', '09-skirmish', '09b-destroyers'],
  dach:        ['03-sky', '07-world', '09-skirmish', '09b-destroyers'] };
for (const p of WELT_SKIP[WELT] || []) drop(p);
if ((WELT_SKIP[WELT] || []).includes('09b-destroyers')) window.DESTROYERS = { on: 0, attack: 0, fade: 0, ships: [] };   // 12-regie and the worlds set it
if (WELT !== 'insel') PARTS.push('13-welt-' + WELT);
// extra parts a world brings along, loaded after its world file
const WELT_EXTRA = { unterwasser: ['13a-uw-wrack', '13b-uw-leben', '13c-uw-boote', '13d-uw-regie', '14-dj-taucher', '14b-unterwasser-buehne', '14c-unterwasser-material', '14d-uw-anlage', '14h-uw-holotiere'],
  visual: [] };   // the visual world: every track's programme, then the player
PARTS.push(...(WELT_EXTRA[WELT] || []));
// ?stream=1: the stage plays live to the studio's clock for a broadcast (16-stream gives every part the clock, the chapter and the coming break and drop)
const STREAM_ON = new URLSearchParams(location.search).has('stream');
const STREAM_WELT = { insel: ['16r-ruhe', '16f-umbau', '16o-stoff', '16t-baeume', '16p-boden', '16x-boxen', '16s-dinge', '16q-pult', '16q-pult-modern', '16q-pult-front', '16c-himmel', '16w-wiese', '16b-regie', '16b-weg', '16b-ereignis', '16v-wand', '16m-maschinen-teile', '16m-maschinen', '16m-rennen', '16g-sofa', '16g-dachgarten', '16h-trommeln', '16u-flut', '16y-orbit', '17a-figur', '17b-publikum', '17h-reihe', '17c-gaeste', '17d-oktopusse', '16l-club-teile', '16l-club-raum', '16l-club', '17f-helden', '17g-dj', '16k-kulisse', '17a-himmelswesen', '16i-nebeninseln'], visual: [], hoehle: ['16h-hoehle-live'], unterwasser: ['16u-unterwasser-live'], halle: [], dach: [] };
if (STREAM_ON) {
  if (WELT === 'visual') drop();   // the live motor replaces the track player
  if (WELT === 'unterwasser') drop();
  PARTS.push('16-stream', '16g-graph', ...(STREAM_WELT[WELT] || []), ...(WELT === 'insel' ? ['16i-zwischen', '16j-fluege', '16v-noten'] : []), '16e-podeste', '16e-taenzer', '16e-koerper', '16a-ansage', '16n-notiz', '16u-livecode', '16g-graph-ansicht', '16d-wuensche', '16g-griffe', '16y-arcade', ...(WELT === 'insel' ? ['16y-sauber', '16y-tempo'] : []), '16z-blitzschutz');
}
// an own world covers the picture until all its parts are in: the loop starts with 11-loop, and until the world's parts have
// hidden what they replace, the old island stage showed for about 13 s (measured 2026-10-18, the old stage is not needed)
const COVER = WELT !== 'insel' ? document.createElement('div') : null;
if (COVER) {
  COVER.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#020c12;display:flex;align-items:center;justify-content:center;' +
    'color:#5fa8b8;font:14px/1.4 system-ui,sans-serif;letter-spacing:.2em;transition:opacity 1.2s ease';
  COVER.textContent = 'CYPHER VISION'; document.body.appendChild(COVER);
}
if (STREAM_ON) { const b = window.__blende = document.createElement('div'); b.style.cssText = 'position:fixed;inset:0;z-index:99998;background:#000;opacity:1'; document.body.appendChild(b); }   // 16z lifts it
if (/[?&](fx|code|titles|ui|input|track)=/.test(location.search)) PARTS.push('18-settings');   // choices of the setup page
window.PART_MS = {};   // load time per part, for finding the slow ones
for (const p of PARTS) {
  const before = { scene: new Set(window.scene?.children ?? []), island: new Set(window.island?.children ?? []) };
  const t0 = performance.now();
  await new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = `src/${p}.js`; s.async = false;
    s.onload = ok; s.onerror = () => fail(new Error('could not load ' + p));
    document.body.appendChild(s);
  });
  // classic-script consts are not window properties: read them through an indirect eval
  const sc = (0, eval)('typeof scene !== "undefined" ? scene : null'), is = (0, eval)('typeof island !== "undefined" ? island : null');
  window.scene = sc; window.island = is; PART_MS[p] = Math.round(performance.now() - t0);
  PART_ADDED[p] = { scene: sc ? sc.children.filter(o => !before.scene.has(o)) : [], island: is ? is.children.filter(o => !before.island.has(o)) : [] };
}
window.PARTS_DONE = true;
if (COVER) requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => {   // a few frames, so the world's updaters ran once
  COVER.style.opacity = '0'; setTimeout(() => COVER.remove(), 1300);
})));   // every part and the world file are loaded: the ?regie autostart (12-regie.js) waits for this, so a world's own hooks are in place
