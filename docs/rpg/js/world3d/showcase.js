/**
 * A resort room as live scenery, with its staff and guests but no player: the
 * casino's title screen, and the stills taken by scripts/capture-venue-art.cjs.
 */
import { MathUtils } from "../../../vendor/three.bundle.js";
import { SHARED } from "../../../js/gfx/kit.js";
import { randomGuest } from "../../../js/gfx/looks.js";
import { castForNpc } from "../../../js/gfx/cast.js";
import {
  buildMapLayersForId, doorsForMap, getMapDefinition, getNpcsForMap, worldInstalled, installWorld,
} from "../systems/MapData.js";
import { loadWorld } from "../systems/MapLoader.js";
import { crowdActors, walkCrowd } from "./crowd.js";
import { dressingFor } from "./dressing.js";
import { View3D } from "./View3D.js";

/** Relative to the casino page, which is where these scenes are shown. */
const DATA = "rpg/js/data";
/** Tiles between the camera and the guest in the resort walk. */
const WALK_DISTANCE = 20;
const FACING = { up: Math.PI, down: 0, left: -Math.PI / 2, right: Math.PI / 2 };
const PIT_DEALERS = { blackjack: "steve_harvey", holdem: "judi_bench", roulette: "sofia_volume" };

/**
 * @param {HTMLElement} parent
 * @param {string} mapId
 * @param {(t: number, aspect: number) => { eye: number[], at: number[], fov?: number }} shot camera over time, in tiles
 */
export async function mountRoom(parent, mapId, shot) {
  if (!worldInstalled()) installWorld(await loadWorld(DATA));
  const view = await View3D.create(parent, { tileSize: 32 });
  view.canvas.removeAttribute("tabindex");
  const dressing = dressingFor(mapId);
  view.load({
    mapId, dressing, layers: buildMapLayersForId(mapId), def: getMapDefinition(mapId),
    doors: doorsForMap(mapId), doorLabel: (id) => getMapDefinition(id).label,
  });
  const staff = getNpcsForMap(mapId).flatMap((npc) => {
    const { pose = "idle", object = false, ...look } = castForNpc(npc, npc.zone ? { id: PIT_DEALERS[npc.zone] } : null) ?? randomGuest(npc.id);
    return object ? [] : [{ id: npc.id, look, pose, x: npc.x + 0.5, z: npc.y + 0.5, facing: FACING[npc.direction] ?? 0 }];
  });
  const actors = [...staff, ...crowdActors(mapId, dressing?.crowd, view.crowd)];
  const { camera } = view.stage;
  view.onFrame((dt, t) => {
    const { eye, at, fov = 34 } = shot(t, camera.aspect);
    walkCrowd(actors, dt);
    view.sync(actors, dt, t);
    view.frame({ x: at[0], z: at[2] }, dt, t);
    // The walls stay whole: nobody needs to be seen behind them here.
    SHARED.uCut.value = 0;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.set(...eye);
    camera.lookAt(...at);
    // As in the walk: the horizon lies level where the camera looks, and at eye level for one that does not look down.
    const [x, y, z] = eye.map((v, i) => v - at[i]); const steep = MathUtils.smoothstep(y / Math.hypot(x, y, z), 0.06, 0.38);
    view.room.city?.face(Math.atan2(x, z), steep);
    // Rooms set their glow, haze and focus for the walk's camera, some twenty tiles off. Closer in, lamps fill more of the picture.
    const far = Math.hypot(eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]); const near = Math.min(1, far / WALK_DISTANCE);
    view.stage.air.focus = far; view.stage.air.haze *= near;
    if (view.stage.bloom) view.stage.bloom.strength *= 0.4 + 0.6 * near;
  });
  /** Settled once the town round the room, or behind its windows, is there at full size, or never will be: stills wait for it. */
  view.outside = () => view.shown.then(() => Promise.allSettled([view.room.city, ...(view.room.glass?.panes ?? []).map(({ out }) => out.city)].filter(Boolean).map((city) => city.whole.then(() => city.hasten()))));
  return view;
}
