/** The walk's own names for sounds, played by the resort's shared sound engine. */
import { armSound, setScene, sfx } from "../../../js/sound.js";

const EFFECT = { win: "bigWin", secret: "unlock", denied: "error" };

/** Sound bed for each `bgm` name a map can carry. */
const BED = { casino: "casino", secret: "lounge", encounter: "club", title: "water", lobby: "hotel" };

/** Rooms whose air is not what their music name says. */
const ROOM_BED = {
  strip_sidewalk: "strip", strip_luxor: "strip", strip_excalibur: "strip", valet_garage: "strip",
  mandalay_beach: "pool", beach_club: "pool", cabana_row: "pool", rave_stage: "club", house_of_blues: "club",
  shark_reef: "water", reef_tunnel: "water", spa: "water", betty_bar: "lounge", skyfall_lounge: "lounge",
  race_sports_book: "casino", casino_floor_south: "casino", guest_room: "calm", guest_corridor: "calm",
};

export const audioManager = {
  arm: armSound,
  sfx: (kind) => sfx(kind.startsWith("foot_") ? "step" : EFFECT[kind] ?? kind),
  playRoom: (mapId, bgm) => setScene(ROOM_BED[mapId] ?? BED[bgm] ?? "hotel"),
};
