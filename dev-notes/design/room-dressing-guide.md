# Dressing a room

How to furnish an overworld room so all 33 feel like one resort.

## Files

- `docs/rpg/js/world3d/rooms/<group>.js`: the room records, plain data, no three.js import.
- `docs/js/gfx/props/<family>.js`: the models, built from the kit in `docs/js/gfx/kit.js`.
- `docs/rpg/js/world3d/dressing.js`: the record format and the collision rule (read its header).
- `docs/rpg/js/world3d/themes.js`: `theme.base` presets and everything a room may override.
- `docs/rpg/js/world3d/rooms/casino.js` (`main_resort`) and `docs/js/gfx/props/{core,casino}.js` are the reference for quality and style.

The floor plan (walls, floor tiles, doors) comes from `docs/rpg/js/data/maps/<id>.json` and stays as it is. A dressed room ignores the map's old `decor`; furniture is only what the record lists. Use `theme.patches` to change which finish covers an area and `tiles` only when the walkable ground itself is wrong.

## Scale and camera

One unit is one tile. Guests are about 1.75 tall with large heads. A door is 2.5 high, walls 3.1. The camera looks north from the south at 50° (42° outdoors), so:

- The **top and south face** of everything is what people see. Put the detail there.
- The north wall is the room's stage: put the landmark, the signs and the tall pieces along it.
- Keep things over 1.2 high out of the southern third unless they stand against a side wall. They hide the room (the cutaway only opens around the player).
- Nothing hangs over the middle of the room. Chandeliers go within 3 tiles of the north wall.

## Style

Stylised, rounded, premium: a hand-made miniature of a real resort at blue hour. Bevelled edges, brass trim, lacquer, velvet, warm pools of light, one accent colour per room. No flat grey boxes, no single-primitive props, no blocky stand-ins. Real Mandalay Bay motifs: gold glass towers, tropical planting, teak, carved stone, waterfalls, koi, orchids, tiki warmth, the wave pool, Shark Reef's sunken temple, House of Blues folk art.

- `mat: "glow"` with `boost` 1.2–2.2 is what blooms. Use it for strips, screens and bulbs, not for whole surfaces.
- `p.light()` is a real light (the nearest 3–8 to the player are lit). Intensity 4–10, two to eight per room.
- `p.halo()` is cheap. Keep `alpha` at 0.1–0.35.
- Pictures (`p.picture`) paint a canvas once per `key`; put every variable that changes the art in the key. Use `res` 128–768. Fonts: `FONT_DISPLAY`, `FONT_SCRIPT`, `FONT_UI`.
- Deterministic only: `p.rand()`, never `Math.random()`.
- Variation: tint, `v` variants, rotation. Repeat a prop freely, it is instanced.

## Playability

- Every room has a landmark, a clear route between its doors, 15 to 60 placed props, 4 to 12 `use` spots, 5 to 14 crowd guests with a pose or a path, and signs that name places in the world.
- `solid` is in tiles, before rotation. Leave aisles two tiles wide, one at the very least.
- Dealers and clerks stand behind (north of) their table or counter with `npcs: { id: { x, y, direction } }`. The player talks across up to 2.6 tiles.
- `use.prompt` is two or three words, verb first ("Play roulette", "Order a drink", "Sit down"). `encounter` ids are in `docs/rpg/js/systems/HostedEncounters.js`. `say` lines are short, dry and specific; a list rotates.
- Crowd guests are scenery: keep their paths on open floor and off door tiles, and seat them on real seats (`pose: "sit"` sinks them about 0.35; check the height with `y`).

## Hours

- Every room out of doors, and every one with a window (`theme.view`), follows the resort's clock. No room keeps an hour of its own; the sky is the city's, so a theme has none.
- A prop or a guest that belongs to part of the day says when: `when: [2, 3]` (0 dawn, 1 midday, 2 neon dusk, 3 late night). Such a prop may not be `solid`. Guests come and go by the doors. A `say` line takes it too: `{ say: "…", when: [0, 1] }`; leave at least one line for every hour.
- Texts without `when` must be true at noon and at midnight.
- Pave and light the set in the greys and sands of the real street. From the edge of the plan on, the ground turns into the city's picture.

## Budget

Under 550,000 triangles and 280 draw calls in view at Medium, shadows aside. Keep one prop under 15,000 triangles. Prefer `seg` 8–16 on small round parts.

## Check

```bash
node scripts/check-rooms.mjs <mapId>...      # reachability, names, overlaps: must pass
```
