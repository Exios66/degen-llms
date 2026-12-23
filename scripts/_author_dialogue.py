#!/usr/bin/env python3
"""Authoring tool: merges the Phase 4 dialogue nodes into
docs/rpg/js/data/dialogues.json.

This script is the source for the dialogue nodes it defines, written as
readable Python literals instead of hand-edited into a 2,000-line JSON file.
Re-running it is idempotent (nodes are replaced, never duplicated) and
deterministic (a second run is byte-identical). A node defined here is
overwritten on every run, so change it here and re-run rather than editing the
JSON. Dialogue nodes this script does not define live only in dialogues.json
and are edited there.
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TARGET = ROOT / "docs/rpg/js/data/dialogues.json"

NODES: dict[str, dict] = {
    # ── Las Vegas Blvd ────────────────────────────────────────────────────
    "doorman_dante_greet": {
        "speaker": "Doorman Dante",
        "text": "Good evening, and welcome to the Mandalay Bay. The doors are gold, the air is cold, and nobody has ever found a clock in there.",
        "choices": [
            {"label": "What's inside?", "next": "doorman_dante_tour"},
            {"label": "Anywhere I shouldn't go?", "next": "doorman_dante_warn"},
            {"label": "Just getting my bearings.", "next": "doorman_dante_bye"},
        ],
    },
    "doorman_dante_tour": {
        "speaker": "Doorman Dante",
        "text": "Registration is straight ahead and the casino is just past it. Sports book to the west, more casino to the east, and from there it's the shops, the arena and eleven acres of beach.",
        "setFlag": "met_doorman_dante",
        "next": "doorman_dante_bye",
    },
    "doorman_dante_warn": {
        "speaker": "Doorman Dante",
        "text": "The High Limit Salon wants to see chips first. The Foundation Room wants to know your name. And doors marked \"staff only\" are for staff. Mostly.",
        "setFlag": "hint_venues",
        "next": "doorman_dante_bye",
    },
    "doorman_dante_bye": {
        "speaker": "Doorman Dante",
        "text": "We're open all night. While you're out here, walk the Boulevard once, from the pyramid to the castle. It's a good night for it.",
        "startQuest": "south_strip_stroll",
    },
    "cab_line_carl_greet": {
        "speaker": "Cab Line Carl",
        "text": "Forty minutes for a cab. I've been in this line since the buffet closed. The buffet closed in March.",
        "choices": [
            {"label": "Why not just walk?", "next": "cab_line_carl_walk"},
            {"label": "Is there anyone to call?", "next": "cab_line_carl_card"},
            {"label": "Good luck out here.", "next": "cab_line_carl_bye"},
        ],
    },
    "cab_line_carl_walk": {
        "speaker": "Cab Line Carl",
        "text": "Walk? On the Strip? The next hotel looks close because it's enormous. It's a mile away. That's how they get you.",
        "next": "cab_line_carl_bye",
    },
    "cab_line_carl_card": {
        "speaker": "Cab Line Carl",
        "text": "Take this. A guy handed it to me. No name on it, just a number: 555-0199. I rang it once. Somebody knew my name.",
        "setFlag": "egg_wrong_number",
        "next": "cab_line_carl_bye",
    },
    "cab_line_carl_bye": {
        "speaker": "Cab Line Carl",
        "text": "If a cab pulls up and nobody's looking, I never saw you.",
    },
    # ── Valet / parking ───────────────────────────────────────────────────
    "valet_vic_greet": {
        "speaker": "Valet Vic",
        "text": "Welcome to the garage. Keys are on the hook, cars are up the ramp, and that golf cart is having a rest.",
        "choices": [
            {"label": "Take a car for a spin.", "encounter": "vegas_strip_drive"},
            {"label": "Where are the exits?", "next": "valet_vic_directions"},
            {"label": "Can I get the comped cart?", "next": "valet_vic_cart"},
            {"label": "Anything worth seeing down here?", "next": "valet_vic_garage"},
            {"label": "I'll walk.", "next": "valet_vic_bye"},
        ],
    },
    "valet_vic_directions": {
        "speaker": "Valet Vic",
        "text": "Take the east ramp for the Strip, or the south elevators for registration. Row F is just dust and one sad coupe.",
        "next": "valet_vic_bye",
    },
    "valet_vic_cart": {
        "speaker": "Valet Vic",
        "text": "The cart's for Platinum members and up. Keep playing with your card in and one day somebody will throw you the keys.",
        "setFlag": "hint_golf_cart",
        "next": "valet_vic_bye",
    },
    "valet_vic_garage": {
        "speaker": "Valet Vic",
        "text": "There's a coupe in Row F that's been here since the Fourth of July. And the old cabinet by the keys desk still runs, if you fancy driving the Strip without the traffic.",
        "next": "valet_vic_bye",
    },
    "valet_vic_bye": {
        "speaker": "Valet Vic",
        "text": "The Strip is up the east ramp and the elevators are south. Drive safe, even on foot.",
    },
    "valet_vic_challenge": {
        "speaker": "Valet Vic",
        "text": "Hey, watch the ramp! Cars come down here faster than you'd think. You all right? Good. I'm Vic. If it has wheels, it's mine for the night.",
        "reputation": {"staff": 1},
        "next": "valet_vic_greet",
    },
    "keys_desk_arcade_greet": {
        "speaker": "Keys Desk Cabinet",
        "text": "An old arcade cabinet with a cracked plastic wheel. The sign over the screen still flickers: Strip Drive, one player.",
        "choices": [
            {"label": "Grab the wheel.", "encounter": "vegas_strip_drive"},
            {"label": "Leave it.", "next": "keys_desk_arcade_bye"},
        ],
    },
    "keys_desk_arcade_bye": {
        "speaker": "Keys Desk Cabinet",
        "text": "The screen goes back to its demo. A tiny taxi drives off without you.",
    },
    "row_f_coupe_greet": {
        "speaker": "Row F Coupe",
        "text": "Dust on the hood and a faded Fourth of July sticker. The parking meter gave up counting months ago.",
        "choices": [
            {"label": "Peek inside.", "next": "row_f_coupe_peek"},
            {"label": "Back away.", "next": "row_f_coupe_bye"},
        ],
    },
    "row_f_coupe_peek": {
        "speaker": "Row F Coupe",
        "text": "In the glovebox: a valet ticket for a Mr. M. Nobody, a book of matches from the Skyfall, and a note that says \"back in 20\".",
        "setFlag": "met_row_f_coupe",
        "next": "row_f_coupe_bye",
    },
    "row_f_coupe_bye": {
        "speaker": "Row F Coupe",
        "text": "You leave it be. Somewhere behind you a pipe drips.",
    },
    # ── Registration lobby ────────────────────────────────────────────────
    "bell_desk_bruno_greet": {
        "speaker": "Bell Desk Bruno",
        "text": "Bell desk. I carry luggage, shopping bags and, once, a harp. What have you got?",
        "choices": [
            {"label": "Can you hold shopping bags?", "next": "bell_desk_bruno_bags"},
            {"label": "How's the sky bridge haul?", "next": "bell_desk_bruno_bridge"},
            {"label": "Nothing yet.", "next": "bell_desk_bruno_bye"},
        ],
    },
    "bell_desk_bruno_bags": {
        "speaker": "Bell Desk Bruno",
        "text": "Buy anything at the Shoppes and Bev at bag check sends it straight to your room. You can always look through it in your bag.",
        "setFlag": "hint_mall_bag",
        "next": "bell_desk_bruno_bye",
    },
    "bell_desk_bruno_bridge": {
        "speaker": "Bell Desk Bruno",
        "text": "Six bags in one crossing is the record. A guy from Reno, in 2011. He dropped one halfway and we don't talk about it.",
        "next": "bell_desk_bruno_bye",
    },
    "bell_desk_bruno_bye": {
        "speaker": "Bell Desk Bruno",
        "text": "Trolley's over there if you change your mind.",
    },
    # ── Casino floor south ────────────────────────────────────────────────
    "slot_tech_tessa_greet": {
        "speaker": "Slot Tech Tessa",
        "text": "Don't ask me which one is due. None of them are due, that's not how they work. Anything else, I'm your girl.",
        "choices": [
            {"label": "Which machine is loose?", "next": "slot_tech_tessa_loose"},
            {"label": "What's that brass bell up there?", "next": "slot_tech_tessa_bell"},
            {"label": "Any fruit machines left?", "next": "slot_tech_tessa_cherry"},
            {"label": "I'll figure it out.", "next": "slot_tech_tessa_bye"},
        ],
    },
    "slot_tech_tessa_loose": {
        "speaker": "Slot Tech Tessa",
        "text": "They all tell you what they pay back, if you know where to look. Read the odds before you play. It's the only thing on this floor that's free.",
        "startQuest": "jackpot_hunt",
        "encounter": "slots",
    },
    "slot_tech_tessa_bell": {
        "speaker": "Slot Tech Tessa",
        "text": "That's the old jackpot bell. Nobody's rung it since 1999, we send a text now. I still polish it. Somebody should hear it again.",
        "setFlag": "egg_jackpot_bell",
        "next": "slot_tech_tessa_bye",
    },
    "slot_tech_tessa_cherry": {
        "speaker": "Slot Tech Tessa",
        "text": "One. End of the aisle, real reels, pays in cherries. It isn't on any list I've been given, and I'm not going to ask.",
        "setFlag": "easter_cherry",
        "next": "slot_tech_tessa_bye",
    },
    "slot_tech_tessa_bye": {
        "speaker": "Slot Tech Tessa",
        "text": "If a screen freezes, wave at me. Please don't hit it. Everyone hits it.",
    },
    "slot_tech_tessa_challenge": {
        "speaker": "Slot Tech Tessa",
        "text": "I know that walk. You think you've spotted a pattern. You haven't, but I like the confidence.",
        "reputation": {"staff": 1},
        "encounter": "slots",
    },
    "cocktail_cora_greet": {
        "speaker": "Cocktail Cora",
        "text": "Drinks are on the way if you're playing, and I'm generous about what counts as playing. What can I get you?",
        "choices": [
            {"label": "Something on the house.", "encounter": "bar"},
            {"label": "How's the bar crawl going?", "next": "cocktail_cora_crawl"},
            {"label": "Later.", "next": "cocktail_cora_bye"},
        ],
    },
    "cocktail_cora_crawl": {
        "speaker": "Cocktail Cora",
        "text": "Betty's on the casino floor, the Skyfall at the top of the tower, and the beach club by the water. Three bars, three drinks, and Betty signs you a coaster.",
        "setFlag": "hint_bar_crawl",
        "next": "cocktail_cora_bye",
    },
    "cocktail_cora_bye": {
        "speaker": "Cocktail Cora",
        "text": "Flag me down. I circle every eleven minutes, like weather.",
    },
    # ── Race & sports book ────────────────────────────────────────────────
    "stable_hand_stu_greet": {
        "speaker": "Stable Hand Stu",
        "text": "I know every horse here by the way it breathes. It has never once helped me pick a winner. Want to meet them?",
        "choices": [
            {"label": "Show me the stables.", "encounter": "horse_stables"},
            {"label": "Any advice?", "next": "stable_hand_stu_tip"},
            {"label": "Just watching.", "next": "stable_hand_stu_bye"},
        ],
    },
    "stable_hand_stu_tip": {
        "speaker": "Stable Hand Stu",
        "text": "Never bet on a horse because of its name. Then again, I did it once and it paid for my truck.",
        "next": "stable_hand_stu_bye",
    },
    "stable_hand_stu_bye": {
        "speaker": "Stable Hand Stu",
        "text": "There's always another race. That's the good news and the bad news.",
    },
    # Blake predates Phase 4; re-authored here so the predictions board has a
    # door in the overworld and not just a deep link.
    "bookie_blake_greet": {
        "speaker": "Bookie Blake",
        "text": "The board is live. Every line you see moves, and every bet you make settles right here. What are you watching tonight?",
        "choices": [
            {"label": "Open sports book", "encounter": "sportsbook", "setFlag": "played_sportsbook"},
            {"label": "What's on the prediction board?", "encounter": "predictions",
             "setFlag": "played_predictions"},
            {"label": "What's your lock of the week?", "next": "bookie_blake_lock"},
            {"label": "Pass", "next": "bookie_blake_bye"},
        ],
    },
    # ── Craps pit ─────────────────────────────────────────────────────────
    "stickman_stan_greet": {
        "speaker": "Stickman Stan",
        "text": "Dice are out! Keep one hand on the rail, hit the back wall, and don't say the word. You know the one. It rhymes with \"heaven\".",
        "choices": [
            {"label": "Get me on the pass line.", "encounter": "craps", "setFlag": "played_craps"},
            {"label": "Which bets are the good ones?", "next": "stickman_stan_odds"},
            {"label": "Why can't I say it?", "next": "stickman_stan_superstition"},
            {"label": "I'll just watch the rail.", "next": "stickman_stan_bye"},
        ],
    },
    "stickman_stan_odds": {
        "speaker": "Stickman Stan",
        "text": "Pass line, with odds behind it. The odds bet is the only one in the building with no house edge at all. The pretty ones in the middle of the layout are there because they're pretty.",
        "setFlag": "hint_craps_odds",
        "next": "stickman_stan_bye",
    },
    "stickman_stan_superstition": {
        "speaker": "Stickman Stan",
        "text": "Because eight strangers have agreed it's bad luck, and they'll all look at you as if you turned the lights off.",
        "next": "stickman_stan_bye",
    },
    "stickman_stan_bye": {
        "speaker": "Stickman Stan",
        "text": "Dice are coming out. Watch your fingers and your bankroll.",
    },
    "stickman_stan_challenge": {
        "speaker": "Stickman Stan",
        "text": "You! You walked past twice and the shooter went cold both times. That's not bad luck, that's a job opening. Grab the rail.",
        "choices": [
            {"label": "Give me the dice.", "encounter": "craps", "setFlag": "played_craps",
             "reputation": {"staff": 1}},
            {"label": "I'm not the lucky type.", "next": "stickman_stan_challenge_decline"},
        ],
    },
    "stickman_stan_challenge_decline": {
        "speaker": "Stickman Stan",
        "text": "Nobody is until the dice say so. Table's here all night, and so is the cold streak.",
    },
    # ── Foundation Room ───────────────────────────────────────────────────
    "host_alexandra_greet": {
        "speaker": "Host Alexandra",
        "text": "Good evening. I'm Alexandra, and I keep the list. You're on it, so somebody must like you. That was probably me.",
        "choices": [
            {"label": "Seat me in the lounge.", "encounter": "foundation_room_lounge"},
            {"label": "What gets me comped?", "next": "host_alexandra_comps"},
            {"label": "Who else is up here?", "next": "host_alexandra_room"},
            {"label": "Just enjoying the view.", "next": "host_alexandra_bye"},
        ],
    },
    "host_alexandra_comps": {
        "speaker": "Host Alexandra",
        "text": "It's how long you play, not how much you win. Sit a while, tip well, lose gracefully. Your phone shows how close you are to the next tier.",
        "setFlag": "met_host_alexandra",
        "next": "host_alexandra_bye",
    },
    "host_alexandra_room": {
        "speaker": "Host Alexandra",
        "text": "Whitney and Warren. Whitney can count cards and never plays. Warren never counts and plays everything. They get along beautifully.",
        "next": "host_alexandra_bye",
    },
    "host_alexandra_bye": {
        "speaker": "Host Alexandra",
        "text": "The city looks better from here because you can't hear it.",
    },
    # ── The Shoppes at Mandalay Place ─────────────────────────────────────
    "boutique_bianca_greet": {
        "speaker": "Boutique Bianca",
        "text": "Welcome to the designer end. Everything here costs a little more than it should. We think of it as a service.",
        "choices": [
            {"label": "Show me the stores.", "encounter": "shops"},
            {"label": "What sells at 3am?", "next": "boutique_bianca_late"},
            {"label": "Only browsing.", "next": "boutique_bianca_bye"},
        ],
    },
    "boutique_bianca_late": {
        "speaker": "Boutique Bianca",
        "text": "Sunglasses and apology jewelry, in that order. The till always knows what kind of night you've had.",
        "next": "boutique_bianca_bye",
    },
    "boutique_bianca_bye": {
        "speaker": "Boutique Bianca",
        "text": "The sky bridge is that way. Mind the bags.",
    },
    "bag_check_bev_greet": {
        "speaker": "Bag Check Bev",
        "text": "Leave it with me and it goes to your room. Carry it yourself and it ends up in the pool. I've seen it happen.",
        "choices": [
            {"label": "Check my bag.", "encounter": "mall_bag"},
            {"label": "What's the record?", "next": "bag_check_bev_record"},
            {"label": "I'll hold on to it.", "next": "bag_check_bev_bye"},
        ],
    },
    "bag_check_bev_record": {
        "speaker": "Bag Check Bev",
        "text": "Six bags across the bridge in one trip. Bruno tells it better than I do, and he tells it wrong.",
        "next": "bag_check_bev_bye",
    },
    "bag_check_bev_bye": {
        "speaker": "Bag Check Bev",
        "text": "Your tag's good all night. So am I.",
    },
    "lottery_lena_greet": {
        "speaker": "Lottery Lena",
        "text": "Pick 3, Pick 4, the big Mandalay draw, and scratchcards if you can't wait. The odds are printed on the counter. I'd read them.",
        "choices": [
            {"label": "Buy a ticket.", "encounter": "lottery", "setFlag": "played_lottery"},
            {"label": "Nevada doesn't have a lottery.", "next": "lottery_lena_legal"},
            {"label": "Any strategy?", "next": "lottery_lena_strategy"},
            {"label": "Maybe later.", "next": "lottery_lena_bye"},
        ],
    },
    "lottery_lena_legal": {
        "speaker": "Lottery Lena",
        "text": "Correct! That's why this is a resort amusement, paid in chips. The sign behind me explains it in very small letters.",
        "setFlag": "hint_lottery_legal",
        "next": "lottery_lena_bye",
    },
    "lottery_lena_strategy": {
        "speaker": "Lottery Lena",
        "text": "Every number has the same chance, so pick ones you like. Birthdays, mostly. Just remember that everybody else is picking birthdays too.",
        "next": "lottery_lena_bye",
    },
    "lottery_lena_bye": {
        "speaker": "Lottery Lena",
        "text": "I'm here all night. The numbers aren't going anywhere either.",
    },
    # ── Sky bridge ────────────────────────────────────────────────────────
    "busker_bo_greet": {
        "speaker": "Busker Bo",
        "text": "Best acoustics in the building. Two hotels, one hallway, and everybody slows down because they're lost.",
        "choices": [
            {"label": "Play something.", "encounter": "rhythm"},
            {"label": "How's the crowd?", "next": "busker_bo_crowd"},
            {"label": "Keep it up.", "next": "busker_bo_bye"},
        ],
    },
    "busker_bo_crowd": {
        "speaker": "Busker Bo",
        "text": "Winners tip loud. Losers tip more. I've learned not to ask which one is walking toward me.",
        "next": "busker_bo_bye",
    },
    "busker_bo_bye": {
        "speaker": "Busker Bo",
        "text": "Same spot all night. The bridge doesn't close.",
    },
    "busker_bo_challenge": {
        "speaker": "Busker Bo",
        "text": "Hey, you walk in time! Most people don't. Do you play, or is it just good shoes?",
        "reputation": {"tourists": 1},
        "encounter": "rhythm",
    },
    # ── Convention center ─────────────────────────────────────────────────
    "badge_barry_greet": {
        "speaker": "Badge Barry",
        "text": "Expo registration. No badge, no entry. Lost badge, new badge. Someone else's badge, we need to talk.",
        "choices": [
            {"label": "What's the expo?", "next": "badge_barry_expo"},
            {"label": "Can I get a badge?", "next": "badge_barry_badge"},
            {"label": "Wrong hallway.", "next": "badge_barry_bye"},
        ],
    },
    "badge_barry_expo": {
        "speaker": "Badge Barry",
        "text": "This week it's industrial refrigeration. Last week it was hypnotists. They tipped better, or at least I think they did.",
        "next": "badge_barry_bye",
    },
    "badge_barry_badge": {
        "speaker": "Badge Barry",
        "text": "Here you go, one guest badge. Try not to wear it to the pool. You'd be amazed how often I have to say that.",
        "setFlag": "met_badge_barry",
        "next": "badge_barry_bye",
    },
    "badge_barry_bye": {
        "speaker": "Badge Barry",
        "text": "The casino is back across the bridge. Follow the loudest carpet.",
    },
    "vendor_val_greet": {
        "speaker": "Vendor Val",
        "text": "Booth 114. I've given away four thousand pens and sold nothing. My company calls that brand awareness.",
        "choices": [
            {"label": "What are you selling?", "encounter": "shops"},
            {"label": "Rough week?", "next": "vendor_val_week"},
            {"label": "Good luck.", "next": "vendor_val_bye"},
        ],
    },
    "vendor_val_week": {
        "speaker": "Vendor Val",
        "text": "Nine hours a day on carpet over concrete. The pool is two hundred feet away and I've seen it once, through a window, carrying a box.",
        "next": "vendor_val_bye",
    },
    "vendor_val_bye": {
        "speaker": "Vendor Val",
        "text": "Take a pen. Take two. Please.",
    },
    # ── Betty's Bar ───────────────────────────────────────────────────────
    "regular_reggie_greet": {
        "speaker": "Regular Reggie",
        "text": "Third stool from the end, twelve years now. Betty pours before I sit down. It's either friendship or a warning.",
        "choices": [
            {"label": "Best bar on property?", "next": "regular_reggie_bars"},
            {"label": "Seen anything strange?", "next": "regular_reggie_strange"},
            {"label": "Enjoy it.", "next": "regular_reggie_bye"},
        ],
    },
    "regular_reggie_bars": {
        "speaker": "Regular Reggie",
        "text": "Betty's for the pour, the Skyfall for the view, the beach club for the mistakes. In that order, if you can manage it.",
        "setFlag": "hint_bar_crawl",
        "next": "regular_reggie_bye",
    },
    "regular_reggie_strange": {
        "speaker": "Regular Reggie",
        "text": "The tower elevator skips a floor. Everybody notices and nobody says so. Ask Cleo upstairs. She has a way of not answering.",
        "setFlag": "hint_phantom_floor",
        "next": "regular_reggie_bye",
    },
    "regular_reggie_bye": {
        "speaker": "Regular Reggie",
        "text": "Tell Betty the ice is fine. She worries about the ice.",
    },
    # ── Skyfall Lounge ────────────────────────────────────────────────────
    "sommelier_sy_greet": {
        "speaker": "Sommelier Sy",
        "text": "Welcome to the sixty-fourth floor. The list is long, the pours are honest, and the window does most of the selling.",
        "choices": [
            {"label": "Pour me something.", "encounter": "bar"},
            {"label": "What's the view worth?", "next": "sommelier_sy_view"},
            {"label": "Just looking out.", "next": "sommelier_sy_bye"},
        ],
    },
    "sommelier_sy_view": {
        "speaker": "Sommelier Sy",
        "text": "About eleven dollars a glass, already in the price. From up here the Strip looks like something a child left plugged in.",
        "next": "sommelier_sy_bye",
    },
    "sommelier_sy_bye": {
        "speaker": "Sommelier Sy",
        "text": "Stay as long as you like. The sunrise is on the house.",
    },
    # ── Hotel tower ───────────────────────────────────────────────────────
    "concierge_cleo_greet": {
        "speaker": "Concierge Cleo",
        "text": "Concierge. Directions, tables, tickets, and the occasional impossible request. I enjoy those the most.",
        "choices": [
            {"label": "Who else is staying here?", "encounter": "guest_directory"},
            {"label": "Why does the elevator skip a floor?", "next": "concierge_cleo_floor"},
            {"label": "Nothing right now.", "next": "concierge_cleo_bye"},
        ],
    },
    "concierge_cleo_floor": {
        "speaker": "Concierge Cleo",
        "text": "There's no button for it, because officially there's no floor. If you hold your finger where the button should be, the elevator hums. I've never explained it to anyone and I'm not starting now.",
        "setFlag": "egg_phantom_floor",
        "next": "concierge_cleo_bye",
    },
    "concierge_cleo_bye": {
        "speaker": "Concierge Cleo",
        "text": "Dial 0 from the room. Someone answers. Usually me.",
    },
    # ── Gentleman's Club ──────────────────────────────────────────────────
    "club_hostess_viva_greet": {
        "speaker": "Viva",
        "text": "Welcome to the Velvet Ledger. Gold card, a suite upstairs, or a friend on the phone line. Any of the three gets you in, and here you are.",
        "choices": [
            {"label": "Open the club ledger.", "encounter": "gentlemans_club"},
            {"label": "Where do I make it rain?", "next": "club_hostess_viva_rain"},
            {"label": "Just looking.", "next": "club_hostess_viva_bye"},
        ],
    },
    "club_hostess_viva_rain": {
        "speaker": "Viva",
        "text": "Center stage. Send the tips down in one good wave and the whole room lights up. The room remembers who does it well.",
        "choices": [
            {"label": "Who still owes on Row F?", "next": "club_hostess_viva_list"},
            {"label": "Thanks.", "next": "club_hostess_viva_bye"},
        ],
    },
    "club_hostess_viva_list": {
        "speaker": "Viva",
        "text": "The gentleman with the coupe in Row F. He's been paying us \"tomorrow\" since July. Don't tell him I showed you the list.",
        "setFlag": "egg_velvet_guest_list",
        "next": "club_hostess_viva_bye",
    },
    "club_hostess_viva_bye": {
        "speaker": "Viva",
        "text": "No photographs, please. Land a perfect cascade and the big screen writes your initials in gold.",
        "choices": [
            {"label": "I'll aim for perfect.", "next": "club_hostess_viva_cascade"},
            {"label": "Understood.", "next": "club_hostess_viva_done"},
        ],
    },
    "club_hostess_viva_cascade": {
        "speaker": "Viva",
        "text": "Stop it right in the middle of the green. I'll tell them to warm up the screen.",
        "setFlag": "egg_perfect_cascade",
        "next": "club_hostess_viva_done",
    },
    "club_hostess_viva_done": {
        "speaker": "Viva",
        "text": "Have a wonderful night.",
    },
    "club_bottle_blair_greet": {
        "speaker": "Blair",
        "text": "I'm Blair. I look after the bottles. I can pour these in any order you call out. Most people can't even say them in order.",
        "choices": [
            {"label": "Show me the club menu.", "encounter": "gentlemans_club"},
            {"label": "What's off-menu?", "next": "club_bottle_blair_off"},
            {"label": "Can you do three aces?", "next": "club_bottle_blair_ace"},
            {"label": "Maybe later.", "next": "club_bottle_blair_bye"},
        ],
    },
    "club_bottle_blair_off": {
        "speaker": "Blair",
        "text": "There's one bottle that isn't on the menu. If you're asking, you're ready. I'll put it on your tab in pencil.",
        "setFlag": "egg_off_menu_pour",
        "next": "club_bottle_blair_bye",
    },
    "club_bottle_blair_ace": {
        "speaker": "Blair",
        "text": "Three aces in a row. I almost smiled. Don't tell anyone.",
        "setFlag": "egg_triple_ace",
        "next": "club_bottle_blair_bye",
    },
    "club_bottle_blair_bye": {
        "speaker": "Blair",
        "text": "Whenever you're ready. The ice isn't going anywhere, this is a very cold room.",
        "choices": [
            {"label": "About Louis…", "next": "club_bottle_blair_louis"},
            {"label": "About the tab…", "next": "club_bottle_blair_tab"},
            {"label": "Later.", "next": "club_bottle_blair_done"},
        ],
    },
    "club_bottle_blair_louis": {
        "speaker": "Blair",
        "text": "Louis XIII. A hundred years in the barrel. I'll wink when I pour it. That part's free.",
        "setFlag": "egg_louis_toast",
        "next": "club_bottle_blair_done",
    },
    "club_bottle_blair_tab": {
        "speaker": "Blair",
        "text": "Five bottles in one night, and the ledger draws a little crown beside your name.",
        "setFlag": "egg_velvet_bar_tab",
        "next": "club_bottle_blair_done",
    },
    "club_bottle_blair_done": {
        "speaker": "Blair",
        "text": "Ice bucket's waiting.",
    },
    "club_security_sasha_greet": {
        "speaker": "Sasha",
        "text": "Evening. Phones away, please. After that, you can relax. Everybody else has.",
        "choices": [
            {"label": "I'm on the list.", "encounter": "gentlemans_club"},
            {"label": "What's back there?", "next": "club_security_sasha_hall"},
            {"label": "Do I get a receipt?", "next": "club_security_sasha_monsoon"},
            {"label": "Understood.", "next": "club_security_sasha_bye"},
        ],
    },
    "club_security_sasha_hall": {
        "speaker": "Sasha",
        "text": "That's the service hall. Coats nobody came back for, and one gold umbrella. We're all curious about the umbrella.",
        "setFlag": "egg_velvet_back_hall",
        "next": "club_security_sasha_bye",
    },
    "club_security_sasha_monsoon": {
        "speaker": "Sasha",
        "text": "Here, a black napkin. It's stamped \"paid in weather\". Only people who made it pour get one.",
        "setFlag": "egg_monsoon_receipt",
        "next": "club_security_sasha_bye",
    },
    "club_security_sasha_bye": {
        "speaker": "Sasha",
        "text": "Enjoy yourself. If you tip well enough, the ledger underlines your name. I've seen it do it twice.",
        "choices": [
            {"label": "Show me the underline.", "next": "club_security_sasha_ledger"},
            {"label": "What about Dante?", "next": "club_security_sasha_felt"},
            {"label": "Understood.", "next": "club_security_sasha_done"},
        ],
    },
    "club_security_sasha_ledger": {
        "speaker": "Sasha",
        "text": "There you are. Underlined, twice. We don't do that for everyone.",
        "setFlag": "egg_velvet_ledger",
        "next": "club_security_sasha_done",
    },
    "club_security_sasha_felt": {
        "speaker": "Sasha",
        "text": "Dante at the felt turns up an ace now and then. When he likes your call, he nods. That's a standing ovation from Dante.",
        "setFlag": "egg_felt_ace",
        "next": "club_security_sasha_done",
    },
    "club_security_sasha_done": {
        "speaker": "Sasha",
        "text": "Enjoy your night.",
    },
    "club_security_sasha_challenge": {
        "speaker": "Sasha",
        "text": "Evening. Phone in your pocket, please. Thank you. Now, how can I help?",
        "reputation": {"staff": 1},
        "next": "club_security_sasha_greet",
    },
    # ── Guest corridor ────────────────────────────────────────────────────
    "housekeeper_hana_greet": {
        "speaker": "Housekeeper Hana",
        "text": "Twenty-fourth floor is mine. I know who slept in and who never went to bed.",
        "choices": [
            {"label": "Any rooms with a story?", "next": "housekeeper_hana_stories"},
            {"label": "What's the Delano wing like?", "next": "housekeeper_hana_delano"},
            {"label": "Sorry, I'll get out of your way.", "next": "housekeeper_hana_bye"},
        ],
    },
    "housekeeper_hana_stories": {
        "speaker": "Housekeeper Hana",
        "text": "Every room has one, and you only get yours by staying in it. Turn the TV on, open the minibar, answer the phone. The suite will tell you the rest.",
        "setFlag": "hint_room_vignettes",
        "next": "housekeeper_hana_bye",
    },
    "housekeeper_hana_delano": {
        "speaker": "Housekeeper Hana",
        "text": "Quieter. The carpet over there never repeats its pattern. I've walked it for nine years and I would know. Go and look.",
        "setFlag": "hint_delano_ghost",
        "next": "housekeeper_hana_bye",
    },
    "housekeeper_hana_bye": {
        "speaker": "Housekeeper Hana",
        "text": "Hanger goes on the outside handle. Inside means nothing to anybody.",
    },
    "housekeeper_hana_challenge": {
        "speaker": "Housekeeper Hana",
        "text": "You've walked past me twice now. Are you lost, or looking for something? I can help with either.",
        "reputation": {"staff": 1},
        "next": "housekeeper_hana_greet",
    },
    "neighbor_ned_greet": {
        "speaker": "Neighbor Ned",
        "text": "You're next door, aren't you? The walls here are thin. I know what you watch, and I know you lost on the river last night.",
        "choices": [
            {"label": "Sorry about the noise.", "next": "neighbor_ned_noise"},
            {"label": "Why are you out in the hall?", "next": "neighbor_ned_hall"},
        ],
    },
    "neighbor_ned_noise": {
        "speaker": "Neighbor Ned",
        "text": "The TV's fine. It's the slot machine sound on your phone. Every forty seconds. Ding. I hear it in my dreams.",
        "next": "neighbor_ned_bye",
    },
    "neighbor_ned_hall": {
        "speaker": "Neighbor Ned",
        "text": "I went to get ice and locked myself out. They said ten minutes. That was an hour ago. The ice is water now.",
        "next": "neighbor_ned_bye",
    },
    "neighbor_ned_bye": {
        "speaker": "Neighbor Ned",
        "text": "If you see a man in a robe and one slipper by the elevators, that's also me.",
    },
    "neighbor_nora_greet": {
        "speaker": "Neighbor Nora",
        "text": "I'm in 24-124. There's a bachelorette party on one side of me and a conference call on the other.",
        "choices": [
            {"label": "Which one's louder?", "next": "neighbor_nora_louder"},
            {"label": "Need anything?", "next": "neighbor_nora_need"},
        ],
    },
    "neighbor_nora_louder": {
        "speaker": "Neighbor Nora",
        "text": "The conference call. The party at least has a good playlist. The other guy has said \"circle back\" eleven times.",
        "next": "neighbor_nora_bye",
    },
    "neighbor_nora_need": {
        "speaker": "Neighbor Nora",
        "text": "A room on a different floor, please. If you can't do that, hang your door sign on the outside. It helps the rest of us believe.",
        "next": "neighbor_nora_bye",
    },
    "neighbor_nora_bye": {
        "speaker": "Neighbor Nora",
        "text": "Checkout's at eleven. I'm going to try to sleep until then. Wish me luck.",
    },
    # ── Guest room ────────────────────────────────────────────────────────
    "room_console_greet": {
        "speaker": "Room Console",
        "text": "The panel by the bed runs everything: curtains, lights, TV, phone. It's better organized than you are.",
        "choices": [
            {"label": "Use the room.", "encounter": "hotel_room"},
            {"label": "Try the odd button sequence.", "next": "room_console_konami"},
            {"label": "Leave it alone.", "next": "room_console_bye"},
        ],
    },
    "room_console_konami": {
        "speaker": "Room Console",
        "text": "Up, up, down, down. The curtains open on a view that isn't outside your window. It holds for a moment, and then they close.",
        "setFlag": "konami_mode",
        "next": "room_console_bye",
    },
    "room_console_bye": {
        "speaker": "Room Console",
        "text": "The panel dims. The room will wait.",
    },
    "minibar_greet": {
        "speaker": "Minibar",
        "text": "There's a sensor under every bottle. The little fridge hums, very sure of itself.",
        "choices": [
            {"label": "Open it.", "encounter": "hotel_minibar"},
            {"label": "Read the price card.", "next": "minibar_prices"},
            {"label": "Close the door.", "next": "minibar_bye"},
        ],
    },
    "minibar_prices": {
        "speaker": "Minibar",
        "text": "Water: more than your flight. Nuts: about the price of a paperback. Somebody had this laminated.",
        "next": "minibar_bye",
    },
    "minibar_bye": {
        "speaker": "Minibar",
        "text": "The door clicks shut. It sounds a lot like a till.",
    },
    # ── Delano wing ───────────────────────────────────────────────────────
    "delano_dana_greet": {
        "speaker": "Delano Dana",
        "text": "Welcome to the Delano. No slot machines, no bells, no hurry. People come over here when they've had enough of the other side.",
        "choices": [
            {"label": "Look at the carpet.", "next": "delano_dana_ghost"},
            {"label": "Why so quiet?", "next": "delano_dana_quiet"},
            {"label": "Nice up here.", "next": "delano_dana_bye"},
        ],
    },
    "delano_dana_ghost": {
        "speaker": "Delano Dana",
        "text": "You noticed. Follow the pattern with your eyes and it never comes back around. The fitters swore it repeats. It doesn't.",
        "setFlag": "egg_delano_ghost",
        "next": "delano_dana_bye",
    },
    "delano_dana_quiet": {
        "speaker": "Delano Dana",
        "text": "We have our own entrance, our own air and our own hours. Some guests never see a slot machine at all. I think about them a lot.",
        "next": "delano_dana_bye",
    },
    "delano_dana_bye": {
        "speaker": "Delano Dana",
        "text": "The bridge back is just there. You'll hear it before you see it.",
    },
    # ── Spa ───────────────────────────────────────────────────────────────
    "spa_attendant_ash_greet": {
        "speaker": "Attendant Ash",
        "text": "Welcome to the bathhouse. Steam, a cold plunge and a quiet room. Everyone says they'll only stay an hour.",
        "choices": [
            {"label": "Who comes here?", "next": "spa_attendant_ash_guests"},
            {"label": "Does it help?", "next": "spa_attendant_ash_help"},
            {"label": "Maybe later.", "next": "spa_attendant_ash_bye"},
        ],
    },
    "spa_attendant_ash_guests": {
        "speaker": "Attendant Ash",
        "text": "Winners at ten in the morning. Losers at four in the afternoon. Both of them fall asleep in the same chair.",
        "next": "spa_attendant_ash_bye",
    },
    "spa_attendant_ash_help": {
        "speaker": "Attendant Ash",
        "text": "The steam helps. The plunge helps more. Nothing here fixes a bad run at the tables, but it does make you slower about starting the next one.",
        "setFlag": "visited_spa",
        "next": "spa_attendant_ash_bye",
    },
    "spa_attendant_ash_bye": {
        "speaker": "Attendant Ash",
        "text": "Robes are on the hook. Take a cold one on the way out.",
    },
    # ── Mandalay Beach ────────────────────────────────────────────────────
    # Lou predates Phase 4; re-authored here so the pool complex hub and the
    # day's event board have overworld doors instead of only deep links.
    "lifeguard_lou_greet": {
        "speaker": "Lifeguard Lou",
        "text": "Eleven acres of pool, one whistle, and it's mine. The wave pool is right behind me. Timing is everything.",
        "choices": [
            {"label": "Get in the wave pool.", "encounter": "pool_wave",
             "setFlag": "pool_wave_pool"},
            {"label": "Walk me through the whole complex.", "encounter": "pool"},
            {"label": "What's on today?", "encounter": "pool_events"},
            {"label": "What happens out on the acres?", "next": "lifeguard_lou_quest",
             "unlessFlag": "quest_pool_vignettes_started",
             "setFlag": "quest_pool_vignettes_started"},
            {"label": "How am I getting on?", "next": "lifeguard_lou_quest_done",
             "requiresFlag": "quest_pool_vignettes_started"},
            {"label": "Thanks", "next": "lifeguard_lou_bye"},
        ],
    },
    "shark_reef_guide_greet": {
        "speaker": "Reef Guide",
        "text": "Sharks, rays, turtles and one very old sawfish, all through that tunnel. Photograph five kinds and we'll stop calling you a tourist.",
        "setFlag": "pool_shark_reef",
        "choices": [
            {"label": "How do the photos work?", "next": "shark_reef_guide_photos"},
            {"label": "Which one is hardest to catch?", "next": "shark_reef_guide_hard"},
            {"label": "Thanks", "next": "shark_reef_guide_bye"},
        ],
    },
    "shark_reef_guide_photos": {
        "speaker": "Reef Guide",
        "text": "Use the camera on the stand. Wait until something swims into the frame, then press. Your collections keep track of what you've got.",
        "next": "shark_reef_guide_bye",
    },
    "shark_reef_guide_hard": {
        "speaker": "Reef Guide",
        "text": "The sawfish. It lies on the bottom looking like a piece of furniture. Half our guests walk straight past it.",
        "next": "shark_reef_guide_bye",
    },
    "shark_reef_guide_bye": {
        "speaker": "Reef Guide",
        "text": "The doors are just there. Please don't tap the glass. They tap back.",
    },
    # ── Cabana row ────────────────────────────────────────────────────────
    "cabana_curtis_greet": {
        "speaker": "Cabana Curtis",
        "text": "Cabana row. You get shade, a fridge, a TV nobody watches, and me. People come for the shade.",
        "choices": [
            {"label": "Book a cabana.", "encounter": "pool_cabanas"},
            {"label": "Worth the money?", "next": "cabana_curtis_worth"},
            {"label": "I'll take a lounger.", "next": "cabana_curtis_bye"},
        ],
    },
    "cabana_curtis_worth": {
        "speaker": "Cabana Curtis",
        "text": "Worth it if you're staying six hours. Not worth it if you're staying two. Everyone tells me two and stays six.",
        "next": "cabana_curtis_bye",
    },
    "cabana_curtis_bye": {
        "speaker": "Cabana Curtis",
        "text": "Hal's in the hot tub, if you'd like a conversation you can't leave.",
    },
    "hot_tub_hal_greet": {
        "speaker": "Hot Tub Hal",
        "text": "A hundred and two degrees, all day, every day. I've been in this tub long enough to have opinions about the filter.",
        "choices": [
            {"label": "Get in.", "encounter": "pool_hot_tubs"},
            {"label": "How long have you been here?", "next": "hot_tub_hal_long"},
            {"label": "Too hot for me.", "next": "hot_tub_hal_bye"},
        ],
    },
    "hot_tub_hal_long": {
        "speaker": "Hot Tub Hal",
        "text": "I checked in on Thursday. I think it's still Thursday. I've eaten two meals in here and both of them were nachos.",
        "next": "hot_tub_hal_bye",
    },
    "hot_tub_hal_bye": {
        "speaker": "Hot Tub Hal",
        "text": "The wave pool's back through the west gate, if you'd like your water with some weather in it.",
    },
    # ── Rave stage ────────────────────────────────────────────────────────
    "rave_dj_greet": {
        "speaker": "Moonlight DJ",
        "text": "Moonlight set. The sand's still warm, the waves are on a timer, and nobody out here knows what day it is. Perfect.",
        "choices": [
            {"label": "Get on the sand.", "encounter": "pool_rave"},
            {"label": "What's the timer?", "next": "rave_dj_timer"},
            {"label": "Just listening.", "next": "rave_dj_bye"},
        ],
    },
    "rave_dj_timer": {
        "speaker": "Moonlight DJ",
        "text": "There's a wave every four minutes, and I drop the bass on the third one. Everybody thinks it's magic. It's a maintenance schedule.",
        "setFlag": "hint_wave_timing",
        "next": "rave_dj_bye",
    },
    "rave_dj_bye": {
        "speaker": "Moonlight DJ",
        "text": "Set goes till the lifeguards get tired. They never get tired.",
    },
    "rave_dj_challenge": {
        "speaker": "Moonlight DJ",
        "text": "I saw you nodding along back there. That's how it starts. Come on, get on the sand.",
        "reputation": {"tourists": 1},
        "encounter": "pool_rave",
    },
    # ── Shark Reef ────────────────────────────────────────────────────────
    "reef_dj_greet": {
        "speaker": "Reef DJ",
        "text": "Yes, there's a DJ at the aquarium. The sharks don't mind. I asked one, at length.",
        "choices": [
            {"label": "What do you play?", "next": "reef_dj_set"},
            {"label": "Do the fish react?", "next": "reef_dj_fish"},
            {"label": "Only in Vegas.", "next": "reef_dj_bye"},
        ],
    },
    "reef_dj_set": {
        "speaker": "Reef DJ",
        "text": "Something slow. It keeps the families calm, and nobody notices they've been in a tunnel for forty minutes.",
        "next": "reef_dj_bye",
    },
    "reef_dj_fish": {
        "speaker": "Reef DJ",
        "text": "The sand tiger does a lap every time the bass drops. The biologist says it's a coincidence. She's sounding less sure every week.",
        "setFlag": "hint_reef_glass",
        "next": "reef_dj_bye",
    },
    "reef_dj_bye": {
        "speaker": "Reef DJ",
        "text": "The tunnel's that way. Mind the glass. Everybody taps the glass.",
    },
    # ── House of Blues ────────────────────────────────────────────────────
    "hob_bouncer_greet": {
        "speaker": "HOB Bouncer",
        "text": "Stage door. If you're on the list, you're in. The list is short tonight, because the headliner's in a mood.",
        "choices": [
            {"label": "What's on the rider?", "next": "hob_bouncer_list"},
            {"label": "Who's playing?", "next": "hob_bouncer_who"},
            {"label": "I'm with the headliner.", "next": "hob_bouncer_backstage"},
            {"label": "I'll watch from the floor.", "next": "hob_bouncer_bye"},
        ],
    },
    "hob_bouncer_backstage": {
        "speaker": "HOB Bouncer",
        "text": "All right, you're on the list. The green room's behind me. And don't touch the bowl of candy.",
        "setFlag": "hob_backstage",
        "next": "hob_bouncer_bye",
    },
    "hob_bouncer_list": {
        "speaker": "HOB Bouncer",
        "text": "One bowl of M&Ms, green ones only. It's in the contract. We've done it every night for nine years, and nobody has ever eaten one.",
        "setFlag": "egg_green_room",
        "next": "hob_bouncer_bye",
    },
    "hob_bouncer_who": {
        "speaker": "HOB Bouncer",
        "text": "Big enough to fill the room, humble enough to use the stage door. That's a good time to catch somebody.",
        "next": "hob_bouncer_bye",
    },
    "hob_bouncer_bye": {
        "speaker": "HOB Bouncer",
        "text": "Doors in twenty minutes. The bar's open now.",
        "startQuest": "headliner",
    },
    "hob_headliner_greet": {
        "speaker": "The Headliner",
        "text": "You got past Marcus? Nobody gets past Marcus. Sit down. No photos, and I'll tell you a secret: this is my favorite room on the tour.",
        "choices": [
            {"label": "How's the crowd tonight?", "next": "hob_headliner_crowd"},
            {"label": "Nine years of green M&Ms?", "next": "hob_headliner_mms"},
            {"label": "Break a leg.", "next": "hob_headliner_bye"},
        ],
    },
    "hob_headliner_crowd": {
        "speaker": "The Headliner",
        "text": "Casino crowds are honest. They've already lost money, so nobody's pretending. Best listeners on the circuit.",
        "next": "hob_headliner_bye",
    },
    "hob_headliner_mms": {
        "speaker": "The Headliner",
        "text": "It isn't about the candy. If the bowl's right, somebody read the whole contract. If they read the whole contract, the lights won't fall on me.",
        "setFlag": "egg_green_room",
        "next": "hob_headliner_bye",
    },
    "hob_headliner_bye": {
        "speaker": "The Headliner",
        "text": "Stand by the rail when we start. That's where it sounds best. And if they need a drummer, say yes.",
    },
    # ── ULTRA Arena ───────────────────────────────────────────────────────
    "merch_marge_greet": {
        "speaker": "Merch Marge",
        "text": "Shirts, hats, and one poster nobody buys until the encore. I've worked every sport that has a ball, and a few that don't.",
        "choices": [
            {"label": "Show me the table.", "encounter": "shops"},
            {"label": "What sells best?", "next": "merch_marge_best"},
            {"label": "Just passing through.", "next": "merch_marge_bye"},
        ],
    },
    "merch_marge_best": {
        "speaker": "Merch Marge",
        "text": "Whatever the winner's wearing, about ninety seconds after they win. I keep both boxes open and guess fast.",
        "next": "merch_marge_bye",
    },
    "merch_marge_bye": {
        "speaker": "Merch Marge",
        "text": "The concourse goes all the way around. If you get lost, keep walking.",
    },
    # ── Staff corridor ────────────────────────────────────────────────────
    "count_room_cal_greet": {
        "speaker": "Count Room Cal",
        "text": "You're not supposed to be back here, and I'm not supposed to talk to you. I'm Cal. I count the money.",
        "choices": [
            {"label": "Show me the bank.", "encounter": "bank"},
            {"label": "How much comes through?", "next": "count_room_cal_much"},
            {"label": "I was never here.", "next": "count_room_cal_bye"},
        ],
    },
    "count_room_cal_much": {
        "speaker": "Count Room Cal",
        "text": "By my second year the number stopped meaning anything. Now it's just weight. I can tell a good night by my back.",
        "setFlag": "met_count_room_cal",
        "next": "count_room_cal_bye",
    },
    "count_room_cal_bye": {
        "speaker": "Count Room Cal",
        "text": "Door at the end goes back to the floor. Walk like you belong and nobody checks.",
    },
}


def main() -> None:
    dialogues = json.loads(TARGET.read_text())
    dialogues.update(NODES)
    TARGET.write_text(json.dumps(dialogues, indent=2, ensure_ascii=False) + "\n")
    print(f"dialogues.json: {len(dialogues)} nodes ({len(NODES)} authored here)")


if __name__ == "__main__":
    main()
