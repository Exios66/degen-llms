# Change to ray-traced voxels: where it stands

Checkpoint of 26 December 2026, 19:55 UTC. Work goes on; this file is brought up to date with the checkpoints and goes away when the change is complete.

## Decided by the owner
- The whole game in the ray-traced voxel look of the lobby; its atmosphere and environment are liked, the slot machines too.
- People in the "elegant" design: slim figures of fine cubes, calm faces with dark rounded eyes, mitten hands, clean clothes. Figures made from real anatomy were rejected and must not come back.
- The real Las Vegas skyline for each place and hour; one ambience for each place.

## Rooms (33)
- **Live** (listed in `docs/assets/world/rooms.json`): registration_lobby, strip_sidewalk, main_resort, casino_floor_south, mandalay_beach, high_limit_salon, betty_bar, cabana_row, hotel_tower, race_sports_book, guest_room, guest_corridor, skyfall_lounge, beach_club.
- **Drafts with their light, not switched on yet**: foundation_room, house_of_blues, hob_green_room, rave_stage, reef_tunnel, sky_bridge, strip_luxor, luxor_atrium, strip_excalibur, excalibur_courtyard.
- **Modelled, light still to be worked out**: gentlemans_club, valet_garage, mandalay_place, convention_center, staff_corridor, ultra_arena, shark_reef, spa, delano_wing.
- A room that is not listed keeps its older look and stays playable.

Each room is one script in `rooms/`; `README.md` ("Converting a room", "Near and far") and `../world/README.md` tell how to build, bake and pack it. The bakes themselves are not kept in the repository: they can be made again from the scripts (30 to 70 minutes a room).

## People (203)
- **In the game** since 19:39: every person of the walk has a figure of the new design. `figures/` holds the generator (its `README.md` tells how to write a recipe, build and look); `named.py`, `staff.py` and `guests.py` hold one short recipe a person.
- These are first recipes. Next: named people, staff and guests each worked out as characters, movement on every form, casino pages, portraits, two independent reviews and their repairs.

## Still to come
- Casino pages, horses and athletes in the same look; still pictures.
- Changelog, credits, documentation; the full test set (only the quick checks run at checkpoints).
- The walkthrough film, recorded again with the new people and one ambience for each place.
