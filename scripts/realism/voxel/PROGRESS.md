# Change to ray-traced voxels: where it stands

Checkpoint of 29 December 2026. Work goes on; this file is brought up to date with the checkpoints and goes away when the change is complete.

## Decided by the owner
- The whole game in the ray-traced voxel look of the lobby; its atmosphere and environment are liked, the slot machines too.
- People in the "elegant" design: slim figures of fine cubes, calm faces with dark rounded eyes, mitten hands, clean clothes. Figures made from real anatomy were rejected and must not come back.
- The real Las Vegas skyline for each place and hour; one ambience for each place.

## Rooms (33)
- **Live** (listed in `docs/assets/world/rooms.json`): registration_lobby, strip_sidewalk, main_resort, casino_floor_south, mandalay_beach, high_limit_salon, betty_bar, cabana_row, hotel_tower, race_sports_book, guest_room, guest_corridor, skyfall_lounge, beach_club, rave_stage, gentlemans_club, staff_corridor, reef_tunnel, shark_reef, mandalay_place, strip_excalibur.
- **Drafts with their light, not switched on yet**, with what `check-rooms.mjs` and `smoke-test-traced.mjs` say once they are listed:
  - foundation_room: guests stand in two chairs and a palm. valet_garage: a guest stands in the cabriolet. strip_luxor: guests and Viv stand in a sphinx, a stool and the souvenir stall.
  - house_of_blues: eight guests 4.25 m up stand on nothing, one in the drum kit. hob_green_room: guests in the billiard table, the drums and a wall; too many triangles from the middle of the room.
  - sky_bridge: a guest in the telescope; the simple room hardly takes over from afar. excalibur_courtyard: Maya stands in a wall; too few parts have a simple level. luxor_atrium: too few parts have a simple level.
- The scripts of shark_reef, mandalay_place, house_of_blues, hob_green_room, luxor_atrium and excalibur_courtyard were changed after their last `pack`: pack them again.
- **Modelled, light still to be worked out**: convention_center, ultra_arena, spa, delano_wing.
- strip_excalibur still shows the older neon martini (`stripRelic` in `R.keep`) until it is drawn in cubes; the thing called `martini` is a glass of 15 cm.
- A room that is not listed keeps its older look and stays playable.

Each room is one script in `rooms/`; `README.md` ("Converting a room", "Near and far") and `../world/README.md` tell how to build, bake and pack it. The bakes themselves are not kept in the repository: they can be made again from the scripts (30 to 70 minutes a room).

## People (203)
- **In the game** since 19:39: every person of the walk has a figure of the new design. `figures/` holds the generator (its `README.md` tells how to write a recipe, build and look); `named.py`, `staff.py` and `guests.py` hold one short recipe a person.
- These are first recipes. Next: named people, staff and guests each worked out as characters, movement on every form, casino pages, portraits, two independent reviews and their repairs.

## Still to come
- Casino pages, horses and athletes in the same look; still pictures.
- Changelog, credits, documentation; the full test set (only the quick checks run at checkpoints).
- The walkthrough film, recorded again with the new people and one ambience for each place.
