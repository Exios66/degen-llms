/** The walk's own names for sounds, played by the resort's shared sound engine. */
import { armSound, footstep, setScene, sfx } from "../../../js/sound.js";
import { TILE } from "./MapTiles.js";

const EFFECT = { win: "bigWin", secret: "unlock", denied: "error" };

/** The band for each `bgm` name a map can carry. */
const BED = { casino: "casino", secret: "lounge", encounter: "club", title: "water", lobby: "hotel" };

/** Each room: what the place sounds like, which no other room shares, and its band where the map's own `bgm` does not fit. */
export const ROOMS = {
  registration_lobby: { air: "lobby" }, hotel_tower: { air: "lifts" }, guest_corridor: { air: "hall", band: "calm" }, guest_room: { air: "hush", band: "calm" },
  delano_wing: { air: "suites", band: "hotel" }, spa: { air: "spa", band: "water" }, gentlemans_club: { air: "velvet" }, staff_corridor: { air: "service" },
  main_resort: { air: "floor" }, casino_floor_south: { air: "south", band: "casino" }, high_limit_salon: { air: "salon" },
  race_sports_book: { air: "sports", band: "casino" }, foundation_room: { air: "members" },
  betty_bar: { air: "bar", band: "lounge" }, skyfall_lounge: { air: "sky", band: "lounge" }, house_of_blues: { air: "crowd", band: "club" }, hob_green_room: { air: "backstage" },
  mandalay_place: { air: "shops" }, sky_bridge: { air: "bridge" }, convention_center: { air: "expo" }, ultra_arena: { air: "arena" },
  reef_tunnel: { air: "reef", band: "water" }, shark_reef: { air: "jungle", band: "water" },
  mandalay_beach: { air: "beach", band: "pool" }, cabana_row: { air: "cabanas", band: "pool" }, beach_club: { air: "party", band: "pool" }, rave_stage: { air: "rave", band: "club" },
  strip_sidewalk: { air: "street", band: "strip" }, strip_luxor: { air: "luxor", band: "strip" }, strip_excalibur: { air: "fair", band: "strip" },
  luxor_atrium: { air: "tomb" }, excalibur_courtyard: { air: "court", band: "strip" }, valet_garage: { air: "garage", band: "strip" },
};

/** What each floor is underfoot: by the name of the floor, or by the kind of tile on the floor plan. */
const UNDERFOOT = {
  casinoCarpet: "carpet", pitCarpet: "carpet", hotelCarpet: "carpet", clubCarpet: "carpet",
  lobbyMarble: "stone", blackMarble: "stone", onyxRunner: "stone", border: "stone",
  deckStone: "wet", reefStone: "wet", spaStone: "wet", stageBoards: "wood", parquet: "wood", deckWood: "wood",
  sand: "sand", asphalt: "grit", concrete: "grit", ice: "ice",
  [TILE.LOBBY]: "stone", [TILE.VIP]: "stone", [TILE.PATH]: "stone", [TILE.TRIM]: "stone", [TILE.AQUA]: "wet", [TILE.SPA]: "wet",
  [TILE.SAND]: "sand", [TILE.ROAD]: "grit", [TILE.STAGE]: "wood", [TILE.ICE]: "ice", [TILE.GLASS]: "glass",
};

const LATE_NIGHT = 3;

export const audioManager = {
  arm: armSound,
  sfx: (kind) => sfx(EFFECT[kind] ?? kind),
  /** @param {string | undefined} floor name of the floor as built @param {number} tile its kind on the floor plan @param {boolean} running */
  footstep: (floor, tile, running) => footstep(UNDERFOOT[floor] ?? UNDERFOOT[tile] ?? "carpet", running),
  /** @param {string} mapId @param {string} [bgm] @param {number} [phase] part of the resort day */
  playRoom: (mapId, bgm, phase) => {
    const { air, band } = ROOMS[mapId] ?? {};
    setScene(band ?? BED[bgm] ?? "hotel", { air, night: phase === LATE_NIGHT });
  },
  /** Before the walk begins: the lobby, as pictured behind the title. */
  playTitle: () => setScene("hotel", { air: "lobby" }),
};
