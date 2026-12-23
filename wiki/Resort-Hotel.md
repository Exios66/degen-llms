# Resort Hotel

You have a room upstairs. It costs money every night, it has a balcony over the Strip, and Carmen at the front desk has seen everything.

![The hotel in the casino version, where Carmen looks after your room and your bill](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/hotel.jpg)

## How to get there

| Version | Way in |
|---------|--------|
| **The casino** | **The Hotel** in the lobby, or the link `?guest=1&view=hotel-lobby` |
| **The resort walk** | The Tower Elevator Lobby. Clerk Carmen has the front desk, and your room is up the corridor |
| **The Python CLI** | **Exit to Hotel** in the lobby |

## Rooms

Every new save starts with a Deluxe King booked for two nights.

| Room | Upgrade | Bill each night |
|------|---------|-----------------|
| **Deluxe King** | None needed | $159: room $89, resort fee $45, parking $25 |
| **Panorama Suite** | $500, or a comp from Noir | $310: room $250, resort fee $45, parking $15 |
| **Chairman Penthouse** | $2,000, or a comp from Chairman | $935: room $890, resort fee $45, parking included |

Carmen sells an upgrade only when you are ahead on the casino floor. A comp has no such condition. An upgrade gives you a new room number, so you have to find the new door. See [MGM Rewards](MGM-Rewards) for the comps.

## The resort day

Two real hours are one resort day, and the clock keeps going while you are away. A day has four parts of half an hour each: Dawn over the bay, Midday chlorination, Neon dusk and 2 AM clarity.

At dawn:

- **One night is billed**, however long you were gone, and your booking gets one night shorter.
- **The check-in rule changes.** Your key works again once you have met the new one.
- **When the booking runs out**, Carmen checks you out. Nothing more is billed until you book again.

If you cannot pay, the hotel takes what you have and locks your room until you settle the rest at the front desk. Platinum members pay $20 less resort fee, and Chairman members pay none.

### Checking in

The rule for the day is one of these:

| Rule | What to do |
|------|------------|
| Phone | Find your booking on your phone, under **Room** |
| Front desk | Check in with Carmen |
| Both | Find it on the phone, then confirm it with Carmen |
| Ahead on the floor | Win more than you have lost, then see Carmen |

Carmen can complete any of them, although the last still needs you to be ahead.

### Finding your room

With a working key you can walk the hallway, which takes three good guesses, or skip it and go straight to your door.

## The front desk

| Ask for | What happens |
|---------|--------------|
| **Another night** | $150, or free with the Platinum comp |
| **Late checkout** | Once a stay. Free if you are ahead or have an offshore credit, otherwise $75. Your key works through the next dawn, and that night's bill waits a day |
| **Overdue charges** | Pay them and your room unlocks |
| **The folio** | Your bill so far, line by line |
| **Express checkout** | For Pearl and up. No line, and two more points on your stay bonus |
| **Standard checkout** | Settle up and hand back the key. Unused nights are held for your next booking |
| **A new stay** | One to seven nights, after you have checked out |

### Your stay is rated

At checkout your stay earns up to five stars: for paying your own way, sleeping at least one night, ordering in or visiting the spa, tipping housekeeping, and taking a wake-up call or finding three room stories. Two stars return 2% of the bill, three 4%, four 7% and five 10%.

## In your room

| Thing | What it does |
|-------|--------------|
| **Television** | Eight channels. House of Blues needs Gold |
| **Minibar** | Everything is on a sensor. Even opening the door costs $50 |
| **Room service** | Six dishes, from $19 to $72. Food clears your head |
| **Telephone** | 13 numbers, including a concierge, a bookie, the spa, The Velvet Ledger and a car for the Strip |
| **Around the room** | Small decisions, such as the balcony, housekeeping and a wake-up call |
| **Balcony** | A smoke break above the Strip, from any room |
| **Story album** | 18 stories that open up as you live here |

Some stories need things from elsewhere, such as a visit to the pool, something from the shops or a better room. The album gives hints for the ones you have not found.

## Seeing the whole resort

The hotel lobby shows how much of the resort you have seen. In the browser twelve things count: room stories, TV channels, room service, the balcony, pool stories, spa treatments, bars, dining stories, The Velvet Ledger, shops, Strip resorts and the guest book. You receive $100 at 25%, $250 at 50%, $750 at 75% and $2,500 at 100%.

The guest book lies open in the lobby. Sign it whenever you like. It also signs itself when you have found every room story.

## The rest of the lobby

- **Spa.** Six treatments from $45 to $320. Some clear your head, some leave you rested or glowing until dawn. Every fifth is free, and so is a cup of tea a day.
- **Pool.** See [Pool Complex](Pool-Complex).
- **Dining.** See [Resort Dining](Resort-Dining).
- **The Velvet Ledger.** A gentleman's club with a stage, a bar and three small games. It opens for Gold members, for guests with a suite or penthouse, for anyone who has called its line from their room, and for anyone who has been before.
- **Horse stables.** Eight horses to visit in the browser versions. You meet them again on the race track.
- **A car to the Strip.** See [Strip Ride](Strip-Ride).

The Python CLI has the hotel, the room, the pool, dining and the club. Its spa is on the **Casino Floor** menu.

## For developers

| Path | What it holds |
|------|---------------|
| `docs/js/hotel.js`, `docs/js/world-cycle.js` | Bookings, billing and the resort day |
| `docs/js/room-amenities.js` | What is in the room, and its stories |
| `docs/js/hotel-ui.js`, `docs/js/ui/hotel-desk.js` | The screens, used by the casino and the walk |
| `docs/js/resort-completion.js` | How much of the resort you have seen |
| `mandalay_bay/hotel.py`, `world_cycle.py`, `room_amenities.py`, `hotel_experience.py` | The same in Python |

## See also

- [MGM Rewards](MGM-Rewards)
- [Save Slots](Save-Slots)
