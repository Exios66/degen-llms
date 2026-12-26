import { ensureAmenities, listPurchasedItems } from "../../../js/casino-amenities.js";
import { ensureHotel } from "../../../js/hotel.js";
import { withRoomNumber } from "./RoomNumber.js";
import { ensureRoomAmenities, MINIBAR_ITEMS } from "../../../js/room-amenities.js";

/**
 * Story items the overworld hands out. Wearables swap the player sprite tint;
 * everything else is flavor the Bag can show off.
 * @type {Record<string, { label: string, gift?: string, note: string, wearable?: boolean }>} `gift` is how a reward sentence names it
 */
export const RPG_ITEMS = {
  room_key: { label: "Room key card", note: "Room 24-118. Works on the third try." },
  players_card: { label: "MGM Rewards card", note: "Every bet you make counts toward the next tier." },
  reef_camera: { label: "Disposable reef camera", note: "Twenty-seven photos, and most of them will be of fins." },
  pool_wristband: { label: "Pool wristband", note: "Waterproof, and yours until checkout.", wearable: true },
  hob_setlist: { label: "House of Blues setlist", note: "Peeled off the stage floor. It still smells of smoke machine." },
  staff_lanyard: { label: "Back-of-house lanyard", note: "Nobody asks questions when you wear this.", wearable: true },
  velvet_token: { label: "Foundation Room token", note: "Heavier than a chip. A gift from Warren." },
  golden_chip: { label: "Golden statue chip", note: "The lion winked, and there was a chip by its paw.", wearable: true },

  // Quest rewards. Cosmetic by design, see docs/rpg/GDD.md.
  reef_badge: { label: "Reef Photographer badge", gift: "a Reef Photographer badge", note: "All five species, in focus.", wearable: true },
  betty_coaster: { label: "Betty's coaster", gift: "Betty's coaster", note: "Three bars, three drinks. Betty signed the back." },
  pit_lanyard: { label: "Pit regular lanyard", gift: "a pit regular lanyard", note: "Eight dealers know your name. At least two of them like you." },
  loose_slot_map: { label: "Slot floor map", gift: "the slot floor map", note: "Thirty years of Sal's notes on where the good machines are." },
  dnd_hanger: { label: "Do-not-disturb hanger", gift: "a do-not-disturb hanger", note: "Five stories from one room. You need the rest." },
  wave_wristband: { label: "Wave pool wristband", gift: "a wave pool wristband", note: "Eleven acres, four good stories, one sunburn.", wearable: true },
  mandalay_tote: { label: "Mandalay Place tote", gift: "a Mandalay Place tote", note: "Holds six of anything.", wearable: true },
  statue_wink: { label: "Golden statue wink", gift: "the golden statue wink", note: "The lion winked at you, just once. Nobody else saw." },
  keyring: { label: "Back-of-house key ring", gift: "the back-of-house key ring", note: "Joe's spare set. You've already found every door they open." },
};

function inventoryState(session) {
  const rpg = session.ensureRpgState();
  if (!Array.isArray(rpg.inventory)) rpg.inventory = [];
  return rpg.inventory;
}

/** @returns {boolean} true when the item is newly added */
export function giveItem(session, itemId) {
  if (!RPG_ITEMS[itemId]) return false;
  const inv = inventoryState(session);
  if (inv.includes(itemId)) return false;
  inv.push(itemId);
  return true;
}

export function hasItem(session, itemId) {
  return inventoryState(session).includes(itemId);
}

export function equippedItem(session) {
  const rpg = session.ensureRpgState();
  return rpg.equipped ?? null;
}

/** Wearables are cosmetic; the overworld reads this for a sprite accent. */
export function equipItem(session, itemId) {
  const rpg = session.ensureRpgState();
  if (!itemId) {
    rpg.equipped = null;
    return null;
  }
  if (!RPG_ITEMS[itemId]?.wearable || !hasItem(session, itemId)) return rpg.equipped ?? null;
  rpg.equipped = rpg.equipped === itemId ? null : itemId;
  return rpg.equipped;
}

/**
 * Everything the player is carrying: RPG story items, mall purchases, and
 * minibar raids: one bag across both surfaces.
 * @returns {{ id: string, label: string, note: string, source: string, wearable: boolean, equipped: boolean }[]}
 */
export function bagContents(session) {
  const equipped = equippedItem(session);
  const items = inventoryState(session)
    .filter((id) => RPG_ITEMS[id])
    .map((id) => ({
      id,
      label: RPG_ITEMS[id].label,
      note: withRoomNumber(RPG_ITEMS[id].note, session),
      source: "Resort",
      wearable: Boolean(RPG_ITEMS[id].wearable),
      equipped: equipped === id,
    }));

  ensureAmenities(session);
  for (const { item, store } of listPurchasedItems(session)) {
    items.push({
      id: `shop:${item.id}`,
      label: item.name,
      note: `Bought at ${store.name}`,
      source: "Shops",
      wearable: false,
      equipped: false,
    });
  }

  const hotel = ensureHotel(session);
  const ra = ensureRoomAmenities(hotel);
  const counts = new Map();
  for (const id of ra.minibarPurchases ?? []) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  for (const [id, count] of counts) {
    const item = MINIBAR_ITEMS[id];
    items.push({
      id: `minibar:${id}`,
      label: `${item?.label ?? id}${count > 1 ? ` ×${count}` : ""}`,
      note: item?.flavor ?? "Minibar raid.",
      source: "Minibar",
      wearable: false,
      equipped: false,
    });
  }

  return items;
}
