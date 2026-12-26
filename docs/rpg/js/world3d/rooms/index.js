/** Every room's furniture, by map id. */
import { ATTRACTION_ROOMS } from "./attractions.js";
import { CASINO_ROOMS } from "./casino.js";
import { HOTEL_ROOMS } from "./hotel.js";
import { NIGHTLIFE_ROOMS } from "./nightlife.js";
import { POOL_ROOMS } from "./pool.js";
import { STRIP_ROOMS } from "./strip.js";

export const ROOMS = {
  ...STRIP_ROOMS, ...CASINO_ROOMS, ...HOTEL_ROOMS, ...NIGHTLIFE_ROOMS, ...ATTRACTION_ROOMS, ...POOL_ROOMS,
};
