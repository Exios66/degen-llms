/** What photo mode offers. Shared by the camera (View3D) and its controls (PhotoMode). */

/** Radians either way, radians of tilt (`up`: how far below the subject the camera may go where there is a sky to look up to), how much wider than the walk's lens, tiles of distance and height, tiles the subject may move in, and tiles kept from a tall wall. */
export const PHOTO_LIMITS = { yaw: [-1.2, 1.2], pitch: [0.14, 1.36], up: -0.5, wide: [1, 2.2], dist: [3.4, 26], y: [0.2, 4.6], area: [2, 28], lens: [0, 1.25], exposure: [-2, 2], wall: 1.2 };

/**
 * Darkroom finishes, laid over the room's own grade: numbers multiply it,
 * colours replace it. `pixel` is the walk's pixel look.
 */
export const FINISHES = {
  natural: { label: "Natural" },
  noir: { label: "Noir", sat: 0, contrast: 1.2, shadow: 0x050508, light: 0xf6f1ea, bloom: 0.8, vignette: 1.9, grain: 0.055 },
  golden: { label: "Golden", sat: 0.98, contrast: 1.04, shadow: 0x2a1610, light: 0xffeccb, bloom: 1.25, vignette: 1.35 },
  neon: { label: "Neon", sat: 1.34, contrast: 1.2, shadow: 0x1a0a4a, light: 0xfbe9ff, bloom: 1.2, vignette: 1.6 },
  pixel: { label: "Pixel" },
};

/** What the player does in the picture. The first leaves them as they were found. */
export const PLAYER_POSES = [
  ["", "As you were"], ["wave", "Waving"], ["cheer", "Winning"], ["dance", "Dancing"], ["guard", "Arms folded"], ["look_up", "Looking up"], ["hidden", "Out of the picture"],
];
