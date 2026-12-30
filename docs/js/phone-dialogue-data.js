/**
 * Dynamic phone dialogue trees, text menus, and call scripts.
 * Content scales with rapport, tier, and play time.
 */

import { resolveLine, meetsRequirements, buildDialogueContext } from "./phone-rapport.js";
import {
  CALL_TREES, FALLBACK_CALL_TREE, WRONG_NUMBER_CALL_TREE,
} from "./phone-call-trees.js";

export { CALL_TREES, FALLBACK_CALL_TREE, WRONG_NUMBER_CALL_TREE };

/** @typedef {{ label: string, next?: string, rapport?: number, egg?: string, requires?: object, end?: boolean }} TreeChoice */
/** @typedef {{ text: string|Function, choices?: TreeChoice[], end?: boolean }} TreeNode */

/** Multi-turn SMS conversation trees keyed by contact → treeId → nodeId → node */
export const DIALOGUE_TREES = {
  attorney_brief: {
    courtroom: {
      start: {
        text: (ctx) => (ctx.band.id === "stranger" ? "Brief and Briefer, attorneys at law. It is only me, but it looks better on the door. What did the casino do?" : `${ctx.playerName}, my favorite client. The judge is asleep and I have a clean tie. What are we filing?`),
        choices: [
          { label: "Objection!", next: "objection", rapport: 2 },
          { label: "Question the dealer", next: "cross", rapport: 3, requires: { minRapport: 10 } },
          { label: "Ask the court for a drink", next: "motion_comp", rapport: 2, effect: { drink: "welcome_cocktail" } },
          { label: "Give an opening speech", next: "opening", rapport: 4, requires: { minRapport: 25 } },
        ],
      },
      objection: {
        text: "Lovely projection. On what grounds?",
        choices: [
          { label: "Hearsay", next: "hearsay", rapport: 2, egg: "legal_hearsay" },
          { label: "It was a bad beat", next: "bad_beat", rapport: 2 },
          { label: "The dealer smiled at me", next: "leading", rapport: 3 },
        ],
      },
      hearsay: {
        text: "Sustained. The man who told you that machine was due is not a witness. He is a man at a machine.",
        choices: [
          { label: "Settle this at Betty's", next: "sidebar_betty", rapport: 3, requires: { minRapport: 20 }, effect: { drink: "welcome_cocktail" } },
          { label: "No more questions", next: "rest", rapport: 1, end: true },
        ],
      },
      bad_beat: {
        text: "Overruled. Bad luck is legal in Nevada, and is in fact the main industry. The court awards you one deep sigh.",
        choices: [
          { label: "Appeal to Steve Harvest", next: "appeal_steve", rapport: 4, egg: "legal_appeal_steve" },
          { label: "Accept the ruling", next: "rest", rapport: 1, end: true },
        ],
      },
      leading: {
        text: "A smile before a face-up ace. I have won cases on less. The jury, also me, is outraged.",
        choices: [
          { label: "Demand to see the slot odds", next: "discovery", rapport: 5, requires: { minRapport: 30 } },
          { label: "Let it go", next: "rest", rapport: 1, end: true },
        ],
      },
      discovery: {
        text: "No subpoena needed. The house edge is printed beside every game here. Most honest document I have read all year.",
        end: true,
      },
      cross: {
        text: "The dealer takes the stand. Did you, or did you not, know my client was on sixteen?",
        choices: [
          { label: "Press harder", next: "badger", rapport: 4 },
          { label: "Ask about free drinks", next: "cross_comp", rapport: 2 },
        ],
      },
      badger: {
        text: "The dealer says everyone could see it, it was face up. No further questions. I should have prepared.",
        end: true,
      },
      cross_comp: {
        text: (ctx) => `The dealer cannot recall any free drinks. Your ${ctx.tier.label} card can. Show it to Betty.`,
        end: true,
      },
      motion_comp: {
        text: "Granted! One drink, for the relief of my client. It should be with you now. I had mine before court.",
        end: true,
      },
      opening: {
        text: (ctx) => `Members of the jury, ${ctx.playerName} has bet ${ctx.lifetimeWagered.toLocaleString()} dollars here and still says please to the staff. I ask you, is this the face of a loser?`,
        choices: [
          { label: "Bring it home", next: "closing", rapport: 5 },
          { label: "Call Tina as a witness", next: "witness_tina", rapport: 4, egg: "legal_witness_tina" },
        ],
      },
      closing: {
        text: "If the odds cannot be kind, let the drinks be free. I rest. I also bill, but mostly I rest.",
        end: true,
      },
      witness_tina: {
        text: "Tina went to the wrong courtroom and won a case there. We are all very proud.",
        end: true,
      },
      appeal_steve: {
        text: "Steve heard the appeal and asked a hundred people. Eighty-one said hit on sixteen. You have lost, but with good company.",
        end: true,
      },
      sidebar_betty: {
        text: "Settled out of court, over the drink now in front of you. This is why I love the law.",
        end: true,
      },
      rest: {
        text: "Court is adjourned. None of that was legal advice. The bit about tipping the dealer was, though.",
        end: true,
      },
    },
    retainer: {
      start: {
        text: "My fee, then. I like to do this quickly, while we still like each other.",
        choices: [
          { label: "Pay $500", next: "chips", rapport: 2, effect: { chips: -500, chipReason: "Harvey Brief retainer" } },
          { label: "Pay you in lunch", next: "comps", rapport: 2, effect: { buffetCredit: 1 } },
          { label: "Would you do it for free?", next: "probono", rapport: 1 },
        ],
      },
      chips: {
        text: "Paid in full. You now have a lawyer and I have dinner plans. Same time tomorrow?",
        end: true,
      },
      comps: {
        text: "Deal. I took two lunches as my fee and I am giving you one back. That is what we call a settlement.",
        end: true,
      },
      probono: {
        text: "For free? I would, but then I would have to be right. Ask me again when you reach the next tier.",
        end: true,
      },
    },
    drunk_court: {
      start: {
        text: (ctx) => `All rise. Slowly, in your case. ${ctx.playerName} against the floor, which I am told keeps moving. How do you plead?`,
        choices: [
          { label: "Objection, your honor", next: "slurred", rapport: 3, egg: "legal_drunk_objection" },
          { label: "Ask for a ride home", next: "uber", rapport: 2 },
          { label: "Sue the carpet", next: "carpet", rapport: 4, egg: "legal_drunk_carpet" },
        ],
      },
      slurred: {
        text: "Sustained. I did not understand one word, but you said it beautifully.",
        end: true,
      },
      uber: {
        text: "Granted. The elevator will take you home, and it is free. Text me when there is a pillow under you.",
        end: true,
      },
      carpet: {
        text: "The carpet has settled. You may sit on it for ten minutes and nobody will say anything.",
        end: true,
      },
    },
  },

  steve_harvey: {
    feud_board: {
      start: {
        text: "We asked a hundred people: name something you say at a roulette table. Six answers on the board. Go!",
        choices: [
          { label: "\"One more spin\"", next: "survey", rapport: 2, egg: "feud_survey" },
          { label: "\"Come on, red\"", next: "photo", rapport: 2 },
          { label: "\"I was just leaving\"", next: "family", rapport: 3, requires: { minRapport: 20 } },
        ],
      },
      survey: {
        text: "Number one answer! Eighty-four people. The other sixteen were still at the table and could not come to the phone.",
        end: true,
      },
      photo: {
        text: "On the board! Forty people say it to the wheel. The wheel has never once said anything back.",
        end: true,
      },
      family: {
        text: "Nobody said that. A hundred people, zero votes. You are the first person in history to even think it.",
        end: true,
      },
    },
    drunk_survey: {
      start: {
        text: "We asked a hundred people who should put the phone down. You are up there, my friend. What is on your mind?",
        choices: [
          { label: "Am I winning?", next: "winning", rapport: 2 },
          { label: "Is the wheel alive?", next: "wheel", rapport: 3, egg: "steve_drunk_wheel" },
          { label: "Sing me the theme tune", next: "theme", rapport: 4, egg: "steve_drunk_theme" },
        ],
      },
      winning: {
        text: "Your chip count is at the top of the screen, and it has not had a drink all night. Trust it over both of us.",
        end: true,
      },
      wheel: {
        text: "It is a wheel. It does not know you, it does not love you, and one of its pockets belongs to the house. Have some water.",
        end: true,
      },
      theme: {
        text: "I am not singing to you on a work phone. Hum it in the elevator. People will join in, it always happens.",
        end: true,
      },
    },
  },

  meryl_screech: {
    method_acting: {
      start: {
        text: "You have caught me between hands, darling, still in character. What shall we rehearse?",
        choices: [
          { label: "Shakespeare", next: "shakespeare", rapport: 3 },
          { label: "A detective film", next: "noir", rapport: 2, requires: { minTierIdx: 4 } },
          { label: "My award speech", next: "oscar", rapport: 4, requires: { minRapport: 25 } },
        ],
      },
      shakespeare: {
        text: "To hit, or not to hit. The strategy card answers it in one line, but where is the theater in that?",
        end: true,
      },
      noir: {
        text: "She walked up to my table with a small stack and a big sixteen. I showed a ten. It rained indoors that night.",
        end: true,
      },
      oscar: {
        text: "You would like to thank the shoe, the cut card, and me. Then you cry, take the chips, and leave while you are ahead.",
        end: true,
      },
    },
  },

  judi_bench: {
    bond_table: {
      start: {
        text: "Good evening. You have a minute, and I have a gin. What happened at the table?",
        choices: [
          { label: "The last card ruined me", next: "river", rapport: 2 },
          { label: "Do I have a tell?", next: "tell", rapport: 3, requires: { minRapport: 20 } },
          { label: "When do I go all in?", next: "allin", rapport: 2 },
        ],
      },
      river: {
        text: "It was always going to be one of fifty-two. You played it well and it came out badly. Those are two different things.",
        end: true,
      },
      tell: {
        text: (ctx) => (ctx.isDownBad ? "You sigh, dear. Just before you call. Do it when you have the best hand and you will make a fortune." : "Very little. You touch your chips when you are happy. I would start touching them more often."),
        end: true,
      },
      allin: {
        text: "When you would be glad to be called, and glad to be left alone. If only one is true, make it smaller.",
        end: true,
      },
    },
  },

  jennifer_lawless: {
    relatable: {
      start: {
        text: "Hi! I am on a break and eating fries over a very expensive table. Tell me everything.",
        choices: [
          { label: "I did something embarrassing", next: "trip", rapport: 2 },
          { label: "Is any table hot?", next: "hot", rapport: 2 },
          { label: "Tell me I will be fine", next: "pep", rapport: 3, requires: { minRapport: 15 } },
        ],
      },
      trip: {
        text: "I once wished a player happy birthday for a whole shift. It was his name tag. His name was Bertie. You will survive.",
        end: true,
      },
      hot: {
        text: "Honestly? Tables do not get hot, the cards have no memory. But mine has fries, so come here.",
        end: true,
      },
      pep: {
        text: "You will be so fine. Small bets, big water, and leave when it stops being fun. That is the entire speech.",
        end: true,
      },
    },
  },

  sofia_volume: {
    dale_roulette: {
      start: {
        text: "Finally, somebody to talk to! The wheel is spinning and I have eight seconds. Ask!",
        choices: [
          { label: "What is the lucky number?", next: "number", rapport: 2 },
          { label: "Red or black?", next: "color", rapport: 2 },
          { label: "Can you be louder?", next: "loud", rapport: 4, requires: { minRapport: 20 }, egg: "sofia_volume_max" },
        ],
      },
      number: {
        text: "Seventeen! Everybody loves seventeen. It wins exactly as often as the others, but the cheering is better.",
        end: true,
      },
      color: {
        text: "Red if you wore red, black if you did not. The little ball does not care, so at least match your outfit.",
        end: true,
      },
      loud: {
        text: "I can be heard from the pool! A man in the wave machine once won on my number. He was not even playing.",
        end: true,
      },
    },
  },

  octavia_spectacular: {
    sweetheart: {
      start: {
        text: "Hey, honey. I was just thinking about you. How are they treating you out there?",
        choices: [
          { label: "I could use a kind word", next: "pep", rapport: 2 },
          { label: "Blackjack or hold'em?", next: "game", rapport: 2 },
          { label: "Tell me a secret", next: "secrets", rapport: 4, requires: { band: "insider" } },
        ],
      },
      pep: {
        text: "You are polite, you tip, and you say good night. I would deal to you until sunrise, win or lose.",
        end: true,
      },
      game: {
        text: "Blackjack when you want it quick, hold'em when you want to stay for the stories. Both come with me smiling.",
        end: true,
      },
      secrets: {
        text: "The best seat at my table is the one on the end. More room for your elbows, and I bring that side the mints.",
        end: true,
      },
    },
  },

  nicole_widechart: {
    widechart: {
      start: {
        text: "Good evening. I keep a chart of everything. What would you like to know?",
        choices: [
          { label: "How is my night going?", next: "chart", rapport: 2 },
          { label: "Roulette, in one line", next: "roulette", rapport: 2 },
          { label: "Blackjack, in one line", next: "blackjack", rapport: 3, requires: { minRapport: 20 } },
        ],
      },
      chart: {
        text: (ctx) => (ctx.isUp ? "The line is going up. In my experience this is the best place to draw a box around it and have dinner." : ctx.isDownBad ? "The line is going down. It does not owe you a turn upward. I would put the pencil away for an hour." : "Nearly flat. For a night in a casino, flat is a beautiful line."),
        end: true,
      },
      roulette: {
        text: "Every bet on the layout costs you about the same in the long run, so choose the one you enjoy most.",
        end: true,
      },
      blackjack: {
        text: "Follow the strategy card and the house keeps less than a dollar in a hundred. Nothing else in the room is that kind.",
        end: true,
      },
    },
  },

  host_representative: {
    escalation: {
      start: {
        text: (ctx) => `Alexandra, your ${ctx.tier.label} host. You have my full attention and my best pen. What went wrong?`,
        choices: [
          { label: "Blackjack was cruel", next: "blackjack", rapport: 2 },
          { label: "The minibar prices", next: "minibar", rapport: 2 },
          { label: "I would like Chairman treatment", next: "chairman", rapport: 3, requires: { minTierIdx: 4 }, effect: { chips: 75, chipReason: "Host Chairman perk marker" } },
          { label: "Nothing, your staff are wonderful", next: "praise", rapport: 5, requires: { minRapport: 25 } },
        ],
      },
      blackjack: {
        text: "I am so sorry. I cannot change the cards, but I can make sure the walk back to your room smells of jasmine.",
        end: true,
      },
      minibar: {
        text: "I agree with you, and I have told them. In writing. Four times. The peanuts have a view, apparently.",
        end: true,
      },
      chairman: {
        text: "You are close enough that I have started practicing. Here is something from me to spend on the floor.",
        end: true,
      },
      praise: {
        text: (ctx) => `That goes straight on the staff wall, signed ${ctx.playerName}. You have no idea how far one kind note travels here.`,
        end: true,
      },
    },
    drunk_comp: {
      start: {
        text: "Good evening. I can hear the ice in your glass from here. How may I help, slowly?",
        choices: [
          { label: "Make the minibar free", next: "minibar", rapport: 3, egg: "host_drunk_minibar" },
          { label: "I love everybody", next: "love", rapport: 2 },
          { label: "I have to report Steve", next: "steve", rapport: 4, egg: "host_drunk_steve" },
        ],
      },
      minibar: {
        text: "Not even I can do that. What I can do is hide the bill until you have had breakfast.",
        end: true,
      },
      love: {
        text: "And everybody loves you. I will remind you of this in the morning, gently, and with coffee.",
        end: true,
      },
      steve: {
        text: "What has he done now? No, do not tell me. I will ask a hundred people.",
        end: true,
      },
    },
  },

  barkeep_betty: {
    gossip_chain: {
      start: {
        text: "Pull up a stool. I hear everything and I repeat most of it. Who do you want to know about?",
        choices: [
          { label: "Steve at roulette", next: "steve", rapport: 2 },
          { label: "Tina", next: "tina", rapport: 2 },
          { label: "Meryl at blackjack", next: "meryl", rapport: 3, requires: { minRapport: 15 } },
          { label: "The whale on the penny slots", next: "whale", rapport: 3, requires: { minRapport: 30 } },
        ],
      },
      steve: {
        text: "He called a photo finish. At roulette. The ball was still moving and half the table went home happy anyway.",
        end: true,
      },
      tina: {
        text: "She asked me the way to the buffet from inside the buffet. She had a plate.",
        end: true,
      },
      meryl: {
        text: "A man took too long on a pair of eights, so she gave him the whole balcony scene. He split them. He wept.",
        end: true,
      },
      whale: {
        text: "Bets ten thousand a hand upstairs, and comes down at midnight to play pennies. Says it is the only place he gets excited.",
        end: true,
      },
    },
    drunk_menu: {
      start: {
        text: (ctx) => `That is ${ctx.intox.totalDoses} so far, sweetheart, and I am counting because you stopped. There is a menu I keep under the bar. What do you need?`,
        choices: [
          { label: "One for the road", next: "onemore", rapport: 2, egg: "betty_drunk_onemore" },
          { label: "Just water", next: "water", rapport: 1 },
          { label: "Time to cut me off", next: "cutoff", rapport: 4, egg: "betty_drunk_cutoff" },
          { label: "Who do you have a crush on?", next: "cute", rapport: 3, requires: { minRapport: 15 }, egg: "betty_drunk_gossip" },
        ],
      },
      onemore: {
        text: "The road is a hallway and an elevator. You can have it with a straw and a bowl of nuts, and you will eat the nuts.",
        end: true,
      },
      water: {
        text: "Best order I have had all night. I put a lemon in it so nobody will know.",
        end: true,
      },
      cutoff: {
        text: "Come here, you. That took more nerve than any bet tonight. Water is on me and so is the good stool.",
        end: true,
      },
      cute: {
        text: "The man who fixes the ice machine. He has no idea. I have broken that machine eleven times.",
        end: true,
      },
    },
  },

  chip_chandler: {
    pit_intel: {
      start: {
        text: (ctx) => (ctx.playHours >= 2 ? `${ctx.playHours} hours in and still standing. You could do my job. What do you want to know?` : "First lap of the floor? I have walked it nine thousand times. What do you want to know?"),
        choices: [
          { label: "Where should I play blackjack?", next: "bj", rapport: 2 },
          { label: "How is roulette tonight?", next: "roulette", rapport: 2 },
          { label: "Who is having a bad night?", next: "tilt", rapport: 3, requires: { minRapport: 20 } },
          { label: "Where do the regulars go?", next: "insider", rapport: 5, requires: { band: "insider" } },
        ],
      },
      bj: {
        text: "Meryl if you want a show, Jennifer if you want a laugh, Nicole if you want to learn something. Same rules at all three.",
        end: true,
      },
      roulette: {
        text: "Loud. Sofia is on the wheel and people are cheering from the elevators. The odds are the same, but it feels better.",
        end: true,
      },
      tilt: {
        text: (ctx) => (ctx.isDownBad ? "You, a little. No shame in it. Walk past Betty's, sit for ten minutes, then see if you still want the next hand." : "A gentleman by the slots is explaining to a machine why it owes him. The machine is not taking notes."),
        end: true,
      },
      insider: {
        text: "The high-limit salon, late. It is quiet, the chairs are deep, and nobody minds if you only came to look.",
        end: true,
      },
    },
    drunk_pit: {
      start: {
        text: "I can see you from here, you know. You are waving at a plant. What can I do for you?",
        choices: [
          { label: "Should I double down?", next: "dd", rapport: 2, egg: "chip_drunk_dd" },
          { label: "Is Steve real?", next: "steve", rapport: 3, egg: "chip_drunk_steve" },
          { label: "Where is Tina?", next: "tina", rapport: 2 },
        ],
      },
      dd: {
        text: "On eleven, yes. On that idea you had about the fountain, no.",
        end: true,
      },
      steve: {
        text: "He is real. I have shaken his hand. The mustache got there first.",
        end: true,
      },
      tina: {
        text: "She was asking the same plant for directions about an hour ago. You would get on.",
        end: true,
      },
    },
  },

  tourist_tina: {
    lost_quest: {
      start: {
        text: "Okay! We are going to find each other. What can you see right now?",
        choices: [
          { label: "A gold carpet", next: "carpet", rapport: 2 },
          { label: "A big plant", next: "plant", rapport: 2 },
          { label: "Steve Harvest", next: "steve", rapport: 3, egg: "tina_steve" },
          { label: "I give up", next: "destiny", rapport: 1 },
        ],
      },
      carpet: {
        text: "Me too! I have been following it since lunch. I think it is one very long carpet.",
        end: true,
      },
      plant: {
        text: "I know that plant! We have history. Turn left at it, or right. One of those was the pool.",
        end: true,
      },
      steve: {
        text: "Then you are at roulette, or the races. Tell him I said hi. He will do the whole wink thing.",
        end: true,
      },
      destiny: {
        text: "That is what I did, and it was the best night! I found two bars and a shark. Just keep walking.",
        end: true,
      },
    },
    drunk_lost: {
      start: {
        text: "Oh no, are you wobbly? I am wobbly! I am holding on to a pillar and we are friends now.",
        choices: [
          { label: "Everything is gold", next: "gold", rapport: 2, egg: "tina_drunk_gold" },
          { label: "I can see two Steves", next: "steve", rapport: 4, egg: "tina_drunk_steve" },
          { label: "Hold my hand", next: "hand", rapport: 3 },
        ],
      },
      gold: {
        text: "It is all gold! Even the bathroom! I took forty photos of a tap.",
        end: true,
      },
      steve: {
        text: "Wave at the left one. If he waves back he is the real one. If they both do, sit down.",
        end: true,
      },
      hand: {
        text: "Holding it. Now we both walk to the big sofa and ask somebody with a name badge for water. Go team.",
        end: true,
      },
    },
  },

  pete_bookie: {
    parlay_therapy: {
      start: {
        text: "Take a seat. This is a safe place. How many teams were on the ticket?",
        choices: [
          { label: "Two", next: "two", rapport: 2 },
          { label: "Eight", next: "eight", rapport: 3, egg: "pete_parlay8" },
          { label: "All from one game", next: "sgp", rapport: 2 },
          { label: "I only bet sure things", next: "locks", rapport: 1, requires: { minRapport: 15 } },
          { label: "I kept betting during the game", next: "live", rapport: 3, requires: { minRapport: 30 } },
        ],
      },
      two: {
        text: "Two is healthy. Two is a person with a plan and a bedtime.",
        choices: [
          { label: "What if I add a third?", next: "third", rapport: 2 },
          { label: "I will stop there", next: "stop", rapport: 1, end: true },
        ],
      },
      third: {
        text: "And there it is. It always starts with a third. Every team you add gives the house another bite.",
        end: true,
      },
      stop: {
        text: "I have done this thirty years and nobody has ever said that to me. I need a minute.",
        end: true,
      },
      eight: {
        text: "Eight. All right. We do not say the word unlucky in here. Seven of them won, didn't they? They always do.",
        end: true,
      },
      sgp: {
        text: "So when the quarterback goes down, the whole ticket goes with him. You did not make a bet, you made a friend.",
        end: true,
      },
      locks: {
        text: "There are none. I have been looking since I was nineteen. If I find one, you will know, because I will be gone.",
        end: true,
      },
      live: {
        text: "You bet on the comeback, then you bet against the comeback. You were in the room for both. Eat something.",
        end: true,
      },
    },
    drunk_parlay: {
      start: {
        text: (ctx) => (ctx.intox.categories.contraband ? "You sound very relaxed. I do not take bets from relaxed people. We can talk, though." : "You sound like a bar. I do not take bets from bars. We can talk, though."),
        choices: [
          { label: "Everybody to win", next: "field", rapport: 3, egg: "pete_drunk_field" },
          { label: "Same bet as last time", next: "again", rapport: 2 },
          { label: "What is a spread?", next: "spread", rapport: 4, egg: "pete_drunk_spread" },
        ],
      },
      field: {
        text: "Everybody. To win. You know what, that is the nicest bet I have heard all week. No.",
        end: true,
      },
      again: {
        text: "The last one lost by thirty. I like you, so I am going to pretend this line went dead.",
        end: true,
      },
      spread: {
        text: "It is a head start for the weaker team. Tonight, that would be you. Go to bed, I will hold your seat.",
        end: true,
      },
    },
  },

  clerk_carmen: {
    front_desk: {
      start: {
        text: "Front desk, this is Carmen. I have your key, your booking and a small bowl of mints. What do you need?",
        choices: [
          { label: "The elevator is lying to me", next: "elevator", rapport: 2 },
          { label: "Is my room ready?", next: "conf", rapport: 2 },
          { label: "Can I stay late?", next: "late", rapport: 3, requires: { minTierIdx: 2 } },
          { label: "Did Alexandra send a note?", next: "host", rapport: 3, requires: { minTierIdx: 3 } },
        ],
      },
      elevator: {
        text: "It does that. It skips thirteen, as they all do, and I think the guilt gets to it.",
        choices: [
          { label: "I will take the stairs", next: "stairs", rapport: 2, end: true },
          { label: "Can I reason with it?", next: "buttons", rapport: 3, egg: "carmen_buttons" },
        ],
      },
      stairs: {
        text: "Please do not. You would be the first, and I would have to send Bruno up with a sandwich.",
        end: true,
      },
      buttons: {
        text: "Press once, then look away as if you do not mind. It cannot stand being ignored.",
        end: true,
      },
      conf: {
        text: (ctx) => (ctx.session.hotel?.checkedIn ? `It is yours, ${ctx.playerName}, and there are fresh towels. Your room number is under Room on this phone.` : `Your booking is under ${ctx.playerName}. Come to the desk, or tap Room on this phone, and the key is yours.`),
        end: true,
      },
      late: {
        text: "Ask at the desk on the day and tell them I said yes. I have never liked a rushed goodbye.",
        end: true,
      },
      host: {
        text: "She did. Three underlines and a drawing of a suite. Ask me at the desk and we will look at the bigger rooms.",
        end: true,
      },
    },
  },

  lifeguard_lou: {
    wave_check: {
      start: {
        text: "Lou, up the tall chair. I have one eye on the waves and one on you. What's up?",
        choices: [
          { label: "How is the water?", next: "status", rapport: 2 },
          { label: "I lost a sandal", next: "sandal", rapport: 3, egg: "lou_sandal" },
          { label: "How do I ride a wave?", next: "tips", rapport: 2 },
          { label: "Is Tina in there?", next: "tina", rapport: 2, requires: { minRapport: 10 } },
        ],
      },
      status: {
        text: "Warm, clear and full of people who said they would only dip a toe. A good wave every ninety seconds.",
        choices: [
          { label: "Thanks, Lou", next: "copy", rapport: 1, end: true },
          { label: "What am I missing over there?", next: "fomo", rapport: 3 },
        ],
      },
      copy: {
        text: "Any time. If you hear a whistle, it is probably not about you. If I am pointing, it is.",
        end: true,
      },
      fomo: {
        text: "The beach party after dark. You can hear it from the deep end. Dry off first, the band has electricity.",
        end: true,
      },
      sandal: {
        text: "Only one? They come out by the filter around closing. I have forty lefts and I am building a wall.",
        end: true,
      },
      tips: {
        text: "Middle of the pool, face the beach, and go when I nod. The edges are where the water gets in your nose.",
        end: true,
      },
      tina: {
        text: "She is on a float, going slowly in a circle. She thinks she is crossing the pool. We are letting her have it.",
        end: true,
      },
    },
  },

  shark_reef_guide: {
    reef_tour: {
      start: {
        text: "Hello from the tunnel. I am whispering, but only out of habit. What would you like to know?",
        choices: [
          { label: "What are the sharks like today?", next: "mood", rapport: 2 },
          { label: "Best place for a photo?", next: "photo", rapport: 2 },
          { label: "Can I come at night?", next: "after", rapport: 3, egg: "reef_sms_afterhours" },
          { label: "Have you seen Tina?", next: "tina", rapport: 2 },
        ],
      },
      mood: {
        text: "Sleepy. They had breakfast at ten. The big one is circling because he likes the light, not because of you.",
        choices: [
          { label: "I will not tap the glass", next: "notap", rapport: 2, end: true },
          { label: "Can I talk to them?", next: "whisper", rapport: 3 },
        ],
      },
      notap: {
        text: "Thank you. They cannot hear it, but I can, and I have been here since eight.",
        end: true,
      },
      whisper: {
        text: "You can. I do. They are excellent listeners and they have never once given me advice.",
        end: true,
      },
      photo: {
        text: "Halfway along, where it curves. Turn off the flash and wait for the ray. It always comes back for a second look.",
        end: true,
      },
      after: {
        text: "We close at night, but the old number still rings somewhere. I have asked who answers. Nobody will tell me.",
        end: true,
      },
      tina: {
        text: "She walked through twice, waved at every fish, and left by the entrance. The fish seemed pleased.",
        end: true,
      },
    },
  },

  beach_dj: {
    beach_set: {
      start: {
        text: "Booth here! I have about one song. What do you need?",
        choices: [
          { label: "What kind of night is it?", next: "vibe", rapport: 2 },
          { label: "Can you play something for me?", next: "request", rapport: 2 },
          { label: "How do I last until morning?", next: "tips", rapport: 3 },
          { label: "When is the sunset set?", next: "sunset", rapport: 3, requires: { minRapport: 15 } },
        ],
      },
      vibe: {
        text: "Bare feet and big drums. Somebody's grandmother is up front and nobody can keep up with her.",
        choices: [
          { label: "I am on my way", next: "way", rapport: 2, end: true },
          { label: "Do you have a casino song?", next: "casino", rapport: 3, egg: "dj_casino_drop" },
        ],
      },
      way: {
        text: "Leave your shoes by the booth. I will play something good when I see you.",
        end: true,
      },
      casino: {
        text: "I made one from slot machine noises. When it hit the jackpot part, four people checked their pockets.",
        end: true,
      },
      request: {
        text: "Always. Write it on a napkin and hand it to me with a smile. If it is about a boat, I will play it before ten.",
        end: true,
      },
      tips: {
        text: "Water, sunscreen, and sit out the slow ones. And pick a place to meet your friends that is not me.",
        end: true,
      },
      sunset: {
        text: "Just before the light goes. No drums, only warm chords. Couples love it. So do the pelicans.",
        end: true,
      },
    },
  },

  pavilion_paula: {
    paddock_wire: {
      start: {
        text: "Paula here, leaning on a horse. Talk quietly, she is nearly asleep.",
        choices: [
          { label: "Any long shots?", next: "long", rapport: 2 },
          { label: "How is the card tonight?", next: "card", rapport: 2 },
          { label: "Do the silks matter?", next: "silk", rapport: 3, requires: { minRapport: 20 } },
          { label: "Is Steve there?", next: "steve", rapport: 2 },
        ],
      },
      long: {
        text: "Gate four has been staring at me all evening. That is not a tip, that is just a horse with a lot of confidence.",
        choices: [
          { label: "I am backing gate four", next: "gate4", rapport: 2, end: true },
          { label: "Who would you leave alone?", next: "anti", rapport: 3 },
        ],
      },
      gate4: {
        text: "Then put on the kind of money you would spend on a good sandwich. Cheer as if it were the house.",
        end: true,
      },
      anti: {
        text: "Anything a stranger tells you about in the bathroom. In thirty years, not one of those has won.",
        end: true,
      },
      card: {
        text: (ctx) => (ctx.playHours >= 3 ? "The late one is the best. The lights are on, the track is cool, and the crowd has stopped pretending to read the form." : "Early and cheerful. Everybody has a system and a sun hat."),
        end: true,
      },
      silk: {
        text: "Not to the horse. But you will want a color you can shout for, so choose one you can pronounce.",
        end: true,
      },
      steve: {
        text: "You cannot hear him? He is calling the race a second ahead of the announcer, and he is wrong about every horse.",
        end: true,
      },
    },
  },
};

/** One-time texts when player first hits heightened intoxication. */
export const INTOX_UNLOCK_MESSAGES = {
  chip_chandler: "I just watched you high five a statue. Text me before you do anything with chips, all right?",
  barkeep_betty: "I can tell from here that you have had a few. I keep another menu under the bar for that. Water comes with it.",
  steve_harvey: "Somebody told me you are doing my catchphrase at the bar. Text me, I want to hear it.",
  attorney_brief: "I am told you are wobbling. Say nothing to anybody except me. Night court is open.",
  tourist_tina: "Are you wobbly? I am wobbly! Text me and we can be wobbly together!",
  pete_bookie: "The book is closed to you until breakfast. My ears are open, though.",
  host_representative: "Alexandra here. I have had water and a slice of toast sent to wherever you are. Text me anything at all, I will not read it back to you.",
};

/** Hidden text/call options only visible when buzzed. */
function intoxTextOptions(contactId, ctx) {
  const buzzed = { buzzed: true };
  const opts = [];

  const push = (opt) => opts.push({ ...opt, intoxHidden: true, requires: { ...buzzed, ...opt.requires } });

  if (contactId === "barkeep_betty") {
    push({ key: "drunk_menu", label: "What is under the bar?", reply: null, startTree: { treeId: "drunk_menu", nodeId: "start" }, rapport: 3 });
    push({ key: "drunk_pour", label: "Betty? Are you there?", reply: "Always. Put the phone in your pocket, both feet on the floor, and come to the end of the bar. I have water.", rapport: 2 });
  }
  if (contactId === "steve_harvey") {
    push({ key: "drunk_survey", label: "Steve! It's me!", reply: null, startTree: { treeId: "drunk_survey", nodeId: "start" }, rapport: 3 });
  }
  if (contactId === "attorney_brief") {
    push({ key: "drunk_court", label: "I need a night court", reply: null, startTree: { treeId: "drunk_court", nodeId: "start" }, rapport: 4 });
    push({ key: "drunk_objection", label: "Objection! Objection!", reply: "One at a time, please. Both sustained. Now give the phone to somebody responsible.", egg: "legal_drunk_objection_quick", rapport: 3 });
  }
  if (contactId === "chip_chandler") {
    push({ key: "drunk_pit", label: "Can you see me?", reply: null, startTree: { treeId: "drunk_pit", nodeId: "start" }, rapport: 3 });
  }
  if (contactId === "tourist_tina") {
    push({ key: "drunk_lost", label: "I am wobbly", reply: null, startTree: { treeId: "drunk_lost", nodeId: "start" }, rapport: 3 });
  }
  if (contactId === "pete_bookie") {
    push({ key: "drunk_parlay", label: "I have a great bet", reply: null, startTree: { treeId: "drunk_parlay", nodeId: "start" }, rapport: 3 });
  }
  if (contactId === "host_representative") {
    push({ key: "drunk_comp", label: "Alexandra, you are the best", reply: null, startTree: { treeId: "drunk_comp", nodeId: "start" }, rapport: 4 });
  }
  if (contactId === "clerk_carmen") {
    push({ key: "drunk_elevator", label: "The elevator knows my name", reply: "It is on your key card, sweetheart. Get in, say thank you, and drink some water when you get there.", egg: "carmen_drunk_elevator", rapport: 3 });
  }
  if (contactId === "meryl_screech") {
    push({ key: "drunk_drama", label: "I can act, you know", reply: "I believe you. Your best scene would be a quiet one, set in a bed, with a glass of water. I would weep.", egg: "meryl_drunk_drama", rapport: 3 });
  }
  if (contactId === "jennifer_lawless") {
    push({ key: "drunk_trip", label: "I fell over a chair", reply: "Which one? Was it the green one? That one gets everybody. Stay down for a minute, I will bring fries.", egg: "jennifer_drunk_trip", rapport: 3 });
  }
  if (contactId === "sofia_volume") {
    push({ key: "drunk_volume", label: "Turn it up!", reply: "No! For once, no! Listen to me being quiet! That is how much I want you to drink some water!", egg: "sofia_drunk_volume", rapport: 3 });
  }
  if (contactId === "octavia_spectacular") {
    push({ key: "drunk_sweet", label: "I am fine, honest", reply: "I know you are, sugar. Do it for me anyway: sit down, big glass of water, and text me when it is gone.", egg: "octavia_drunk_sweet", rapport: 3 });
  }
  if (contactId === "nicole_widechart") {
    push({ key: "drunk_chart", label: "The chart is moving", reply: "The chart is still. I would sit until you both agree.", egg: "nicole_drunk_chart", rapport: 3 });
  }
  if (contactId === "judi_bench") {
    push({ key: "drunk_bond", label: "Shaken, not stirred", reply: "You have been both, by the sound of it. No more hands tonight. That was not a suggestion.", egg: "judi_drunk_bond", rapport: 3 });
  }
  if (contactId === "lifeguard_lou" || contactId === "beach_dj") {
    push({ key: "drunk_pool", label: "Can I swim right now?", reply: "Not after a few, my friend. Feet in the water, that is the deal. I will save you a spot on the edge.", rapport: 2 });
  }
  if (ctx.intox.categories.contraband > 0) {
    push({
      key: "contraband_vibes",
      label: "I feel very relaxed",
      reply: contactId === "pete_bookie"
        ? "You do. You have been telling me about clouds for ten minutes. No bets tonight, but do go on."
        : "I can hear that. Find a soft chair and something to eat, and let somebody bring you a blanket.",
      egg: "intox_contraband_text",
      rapport: 2,
      requires: { intoxCategory: "contraband" },
    });
  }

  return opts.filter((opt) => meetsRequirements(opt.requires, ctx));
}

/** Extra drunk call choices merged when buzzed into the active call hello node. */
export function getIntoxCallChoices(contactId, ctx) {
  if (!ctx.isBuzzed) return [];
  const choices = [];
  if (contactId === "barkeep_betty") {
    choices.push({
      label: "One more, please",
      next: "intox_betty",
      egg: "betty_drunk_call",
      rapport: 3,
      effect: { drink: "welcome_cocktail" },
    });
  }
  if (contactId === "steve_harvey") {
    choices.push({
      label: "I am invincible",
      next: "intox_steve",
      egg: "steve_drunk_call",
      rapport: 3,
    });
  }
  if (contactId === "attorney_brief") {
    choices.push({
      label: "Objection, I think",
      next: "intox_legal",
      egg: "legal_drunk_call",
      rapport: 4,
    });
  }
  if (contactId === "chip_chandler") {
    choices.push({
      label: "Talk me out of it",
      next: "intox_chip",
      rapport: 3,
    });
  }
  return choices.filter((c) => meetsRequirements(c.requires, ctx));
}

/** Terminal intox call replies grafted onto trees at runtime. */
const INTOX_CALL_NODES = {
  intox_betty: {
    text: "One, small, with a big water beside it. You finish them both or I am walking you to the elevator myself.",
    end: true,
  },
  intox_steve: {
    text: "Survey says you are not. A hundred people. Every one of them said sit down.",
    end: true,
  },
  intox_legal: {
    text: "Sustained. I sentence you to eight hours in a very soft bed. The elevator will show you out.",
    end: true,
  },
  intox_chip: {
    text: "All right. Look at your hand. Is there a chip in it? Put it in your pocket. See? You are already doing it.",
    end: true,
  },
};

/**
 * Resolve a call dialogue node (multi-turn voice trees).
 * @param {string} contactId
 * @param {string} treeId
 * @param {string} nodeId
 * @param {object} ctx
 */
export function getCallNode(contactId, treeId, nodeId, ctx) {
  const tree = treeId === "wrong_number"
    ? WRONG_NUMBER_CALL_TREE.voice
    : (CALL_TREES[contactId]?.[treeId] ?? FALLBACK_CALL_TREE[treeId]);
  if (!tree) return null;
  const node = tree[nodeId] ?? INTOX_CALL_NODES[nodeId] ?? null;
  if (!node) return null;
  const text = resolveLine(node.text, ctx);
  let choices = (node.choices ?? [])
    .filter((c) => meetsRequirements(c.requires, ctx))
    .map((c) => ({ ...c, label: resolveLine(c.label, ctx) }));

  // Graft intox secret choices onto the greeting node.
  if (nodeId === "hello" && treeId === "voice") {
    const intox = getIntoxCallChoices(contactId, ctx).map((c) => ({
      ...c,
      label: resolveLine(c.label, ctx),
    }));
    choices = [...choices, ...intox];
  }

  const ended = Boolean(node.end) || choices.length === 0;
  return { text, choices, end: ended };
}

/**
 * Compatibility adapter: flatten the first call node into the legacy script shape
 * used by older smoke tests (`opening` / `lines` / `choices` with `response`).
 * @param {string} contactId
 * @param {object} ctx
 */
export function getDynamicCallScript(contactId, ctx) {
  const node = getCallNode(contactId, "voice", "hello", ctx);
  if (!node) {
    return {
      opening: "Hello, Mandalay Bay. Nobody is at this desk, but the plant is doing well.",
      lines: ["Send a text and somebody will find it."],
      choices: [{ label: "Is this the wrong number?", response: "It might be. You were very polite about it, though. Good night.", egg: "wrong_number" }],
    };
  }
  return {
    opening: node.text,
    lines: ["You are on a call."],
    choices: (node.choices ?? []).map((c) => {
      const nextNode = c.next ? getCallNode(contactId, "voice", c.next, ctx) : null;
      return {
        label: c.label,
        response: nextNode?.text ?? "The call dropped.",
        egg: c.egg ?? null,
        rapport: c.rapport,
        effect: c.effect,
        requires: c.requires,
        next: c.next,
      };
    }),
  };
}

/**
 * @param {string} contactId
 * @param {string} treeId
 * @param {string} nodeId
 * @param {object} ctx
 */
export function getDialogueNode(contactId, treeId, nodeId, ctx) {
  const tree = DIALOGUE_TREES[contactId]?.[treeId];
  if (!tree) return null;
  const node = tree[nodeId];
  if (!node) return null;
  const text = resolveLine(node.text, ctx);
  const choices = (node.choices ?? [])
    .filter((c) => meetsRequirements(c.requires, ctx))
    .map((c) => ({ ...c, label: resolveLine(c.label, ctx) }));
  return { text, choices, end: Boolean(node.end) };
}

/** Tier rank-up congratulation texts per contact subset */
export const TIER_RANKUP_MESSAGES = {
  pearl: {
    barkeep_betty: "Pearl! Look at you. There is ten dollars of slot play waiting under Comps on this phone. Come and tell me how it goes.",
    chip_chandler: "You are Pearl now. I have told the whole pit to learn your name. Two of them already had it.",
  },
  gold: {
    attorney_brief: "Congratulations on Gold. I took the liberty of being your lawyer. Text me and I will explain what you did.",
    barkeep_betty: "Gold, hon! Your next dinner course is on the house. Get the good one, you can go back to soup tomorrow.",
    host_representative: "Gold suits you. I am Alexandra, and I look forward to being properly introduced.",
  },
  platinum: {
    host_representative: "Welcome to Platinum. I am Alexandra, and from now on I am yours. A free night is waiting under Comps. Use it when you need a slow morning.",
    chip_chandler: "Platinum! The high-limit hosts asked me who you were. I said, a friend of mine.",
  },
  noir: {
    host_representative: "Noir. There is a suite upgrade under Comps and a quiet lounge upstairs that is now partly yours. I left a lamp on.",
    attorney_brief: "Noir. I have bought a darker suit for our meetings. Please do not ask what it cost, it is on your bill.",
  },
  chairman: {
    host_representative: "Chairman. There is nothing above it, I checked. The penthouse is ready when you are, and I am so pleased for you.",
    steve_harvey: "Chairman! I am telling a hundred people about this tonight, and I am not even going to ask them anything.",
    chip_chandler: "Chairman. I walked nine thousand laps of this floor and never got that far. Come and take one with me.",
  },
};

/** @param {string} contactId @param {object} ctx */
function baseTextOptions(contactId, ctx) {
  const { band, tier, playHours, isDownBad, isUp } = ctx;
  const opts = [];

  const push = (opt) => {
    if (meetsRequirements(opt.requires, ctx)) opts.push(opt);
  };

  if (contactId === "attorney_brief") {
    push({ key: "objection", label: "Objection!", reply: (band.id === "stranger"
      ? "Sustained! I do not know you yet, but I like how you open a conversation. What are we objecting to?"
      : "Sustained, as always. If they ever let me be the judge, you are going to do very well."),
      egg: "legal_objection", rapport: 2 });
    push({ key: "courtroom", label: "Take me to court", reply: null, startTree: { treeId: "courtroom", nodeId: "start" }, rapport: 3 });
    push({ key: "sue", label: "Can I sue the casino?", reply: (isDownBad
      ? "For taking the bets you handed them? We could try. I would wear the good tie. We would lose by lunch."
      : "You can. They will send eleven lawyers and a fruit basket. I have done it twice for the basket."),
      rapport: 1 });
    push({ key: "nda", label: "Does it really stay in Vegas?", reply: "Mostly. The photos go home with Tina, but she has never once worked out how to send them.", egg: "vegas_nda", rapport: 1 });
    push({ key: "retainer_tree", label: "What do you charge?", reply: null, startTree: { treeId: "retainer", nodeId: "start" },
      requires: { minRapport: 10 }, rapport: 2 });
    push({ key: "tier_legal", label: `What does ${tier.label} get me?`, reply: (tier.id === "chairman"
      ? "In law? Nothing at all. In practice, I have seen them hold an elevator for you, and that is better than most laws."
      : `A better table at dinner and a warmer hello. In the eyes of the law you are still a person in a bathrobe.`),
      requires: { minTierIdx: 2 }, rapport: 2 });
    push({ key: "long_session", label: "I have been here for hours", reply: `${playHours} hours. There is an old rule that if you stay long enough, you own the chair. It is not a real rule. Go and stretch.`,
      requires: { minPlayHours: 3 }, rapport: 3, onceKey: "attorney_long_session" });
  }

  if (contactId === "steve_harvey") {
    push({ key: "survey", label: "Survey says?", reply: (band.id === "confidant"
      ? "Survey says you are family now. That means you help me move furniture."
      : "Survey says you are my favorite person at this table! It is a small table, but you still won."),
      egg: "survey_says", rapport: 2 });
    push({ key: "feud_tree", label: "Play a round with me", reply: null, startTree: { treeId: "feud_board", nodeId: "start" }, rapport: 3 });
    push({ key: "feud", label: "Tell me a story", reply: "I asked a lady to name something you put on a hot dog. She said, a tiny coat. I had to go and stand in the hallway.", rapport: 1 });
    push({ key: "horse", label: "Do you call the races too?", reply: "I do! Yesterday I shouted for the wrong horse for a whole lap. He could hear me, too. He was trying so hard.", egg: "steve_horse", rapport: 1 });
    push({ key: "tier_steve", label: `I am ${tier.label} now`, reply: `${tier.label}! ${tier.id === "chairman" ? "There is nobody above you but the pigeons. I am proud of you." : "Look at you, moving on up. Keep your feet on the floor and your chips in your pocket."}`,
      requires: { minTierIdx: 1 }, rapport: 2 });
    push({ key: "roulette_tip", label: "Give me a roulette number", reply: "Four. That is my shoe size on a good day. It has the same chance as all the others, so at least it comes with a story.", requires: { minRapport: 20 }, rapport: 2 });
  }

  if (contactId === "host_representative") {
    push({ key: "compaint", label: "I have a compaint", reply: "A compaint! I have been waiting years for one of those. I will treat it exactly like a complaint, but with more care.", egg: "host_typo", rapport: 2 });
    push({ key: "escalation", label: "Something went wrong", reply: null, startTree: { treeId: "escalation", nodeId: "start" }, rapport: 3 });
    push({ key: "vip", label: "What can you do for me?", reply: `Ask, and I will tell you honestly. As ${tier.label} you have me, a better room when you want one, and somebody who remembers how you take your coffee.`, rapport: 1 });
    push({ key: "whale", label: "Am I a whale?", reply: (ctx.lifetimeWagered >= 10000
      ? "You are getting there. Personally I have always preferred dolphins. They come back, and they are happy to see you."
      : "Not yet, and please do not hurry. The happiest people here are all medium-sized fish."),
      egg: "whale_status", rapport: 2 });
    push({ key: "session_host", label: "I have been here for hours", reply: `${playHours} hours, I noticed. I have asked the kitchen for something with vegetables in it. Sit down for a while and let us look after you.`,
      requires: { minPlayHours: 4 }, rapport: 4 });
  }

  if (contactId === "barkeep_betty") {
    push({ key: "comp", label: "Could I get a drink?", reply: `On its way, hon. ${tier.id === "sapphire" ? "First one is always on me." : `One of the nice things about being ${tier.label} is that I never have to ask.`}`,
      rapport: 2, effect: { drink: "welcome_cocktail" } });
    push({ key: "gossip_tree", label: "Tell me everything", reply: null, startTree: { treeId: "gossip_chain", nodeId: "start" }, rapport: 3 });
    push({ key: "gossip", label: "Any gossip?", reply: "A whale cried at the penny slots, Steve called a photo finish at roulette, and it is not even dark yet.", egg: "betty_gossip", rapport: 1 });
    push({ key: "drink_rec", label: "What should I drink?", reply: (band.id === "insider"
      ? "For you? The good bottle, the one behind the clock. Do not tell the man two stools down."
      : "Rail whiskey if you are winning, the margarita if you are not. The Long Island if you have already cancelled tomorrow."), requires: { minRapport: 15 }, rapport: 2 });
    push({ key: "down_bad", label: "I am having a rough night", reply: "I thought so, you left your jacket. Come and get it, and sit down while you are here. First one is on me.",
      requires: { minRapport: 5 }, onceKey: "betty_down_bad", rapport: 3 });
  }

  if (contactId === "chip_chandler") {
    push({ key: "pit", label: "Who is working tonight?", reply: "Meryl is on blackjack and has already bowed twice. Steve is on the wheel. Judi is at hold'em and I am staying well away.", rapport: 1 });
    push({ key: "pit_tree", label: "Tell me about the tables", reply: null, startTree: { treeId: "pit_intel", nodeId: "start" }, rapport: 3 });
    push({ key: "tip", label: "Got any tips?", reply: "Two. The odds are printed at every table, so read them. And Betty likes it when you ask about her day.", egg: "chip_tip", rapport: 2 });
    push({ key: "regular", label: "I am here a lot, aren't I?", reply: `${ctx.totalVisits} visits. I know which way you turn at the fountain. I mean that nicely.`,
      requires: { minVisits: 15 }, rapport: 4 });
  }

  if (contactId === "tourist_tina") {
    push({ key: "lost", label: "I am lost", reply: "Me too! What a coincidence! I am by a plant. Are you by a plant? Everybody ends up by the plant.", egg: "tina_lost", rapport: 2 });
    push({ key: "lost_tree", label: "Let us find each other", reply: null, startTree: { treeId: "lost_quest", nodeId: "start" }, rapport: 3 });
    push({ key: "food", label: "Where can I eat?", reply: "There is a place with noodles that I have found three times, never on purpose. Follow the people who look sleepy.", rapport: 1 });
    push({ key: "bff", label: "Are we friends?", reply: (band.id === "confidant"
      ? "Best friends! I put a star next to you. I put a star next to the pool as well, but yours is bigger."
      : "I think so! You text back and you have never once laughed at my map. That is the whole test."),
      requires: { minRapport: 25 }, rapport: 3 });
  }

  if (contactId === "pete_bookie") {
    push({ key: "lock", label: "What is a sure thing today?", reply: "The sun, the check, and a man at my counter telling me about the one that got away. Everything else has odds.", egg: "pete_lock", rapport: 1 });
    push({ key: "parlay_tree", label: "I need to talk about parlays", reply: null, startTree: { treeId: "parlay_therapy", nodeId: "start" }, rapport: 3 });
    push({ key: "help", label: "My parlay lost", reply: "By one team, right? It is always by one team. I am not laughing. That noise was a cough.", rapport: 1 });
    push({ key: "insider_line", label: "Tell me something true", reply: "I have not placed a bet since 1994. Best season of my life. Keep that between us, it is bad for business.",
      requires: { band: "insider" }, rapport: 4 });
  }

  if (contactId === "meryl_screech") {
    push({ key: "oscar", label: "How do I win an award?", reply: "Look at your cards. Now look at them as if they were a letter from your sister. There. That is the whole craft.", egg: "meryl_oscar", rapport: 2 });
    push({ key: "drama_tree", label: "Shall we rehearse?", reply: null, startTree: { treeId: "method_acting", nodeId: "start" }, rapport: 3 });
    push({ key: "drama", label: "How is the crowd tonight?", reply: (band.id === "regular"
      ? "Better now that you are texting. Seat three hums, seat five sighs, and your seat has been empty all evening."
      : "Tense! A man asked for one more card as if he were proposing to it. I nearly wept into the shoe."), rapport: 2 });
    push({ key: "shakespeare", label: "Give me some Shakespeare", reply: "Good night, good night. Parting is such sweet sorrow, that I shall say good night, and then deal one more shoe.", requires: { minRapport: 20 }, rapport: 3 });
  }

  if (contactId === "jennifer_lawless") {
    push({ key: "relatable", label: "Do you have a minute?", reply: null, startTree: { treeId: "relatable", nodeId: "start" }, rapport: 2 });
    push({ key: "trip", label: "Have you ever tripped at work?", reply: "Today? Twice. I am thinking of putting it on my name tag so people can get ready.", egg: "jennifer_trip", rapport: 2 });
    push({ key: "vibes", label: "How is your table?", reply: "Really nice! Everybody is betting small and sharing a plate of fries. Honestly it is more of a picnic.", rapport: 1 });
    push({ key: "pep", label: "Cheer me up", reply: "You are doing so much better than the man who asked me which card was the good one. He was having a great time, too.", requires: { minRapport: 15 }, rapport: 3 });
  }

  if (contactId === "sofia_volume") {
    push({ key: "dale", label: "Hi, Sofia!", reply: null, startTree: { treeId: "dale_roulette", nodeId: "start" }, rapport: 3 });
    push({ key: "roulette", label: "How is the wheel tonight?", reply: "Beautiful! Round! Going in circles! A lady won on her birthday and then she told us it was not her birthday!", egg: "sofia_roulette", rapport: 2 });
    push({ key: "volume", label: "How loud can you go?", reply: (band.id === "confidant"
      ? "They measured it once. The man with the machine asked for a different job. I send him a card every year."
      : "Come and find out! Stand near the pool, that is usually far enough!"), requires: { minRapport: 20 }, rapport: 2 });
  }

  if (contactId === "octavia_spectacular") {
    push({ key: "sweetheart", label: "Hey, Octavia", reply: null, startTree: { treeId: "sweetheart", nodeId: "start" }, rapport: 2 });
    push({ key: "pep", label: "Say something nice", reply: "You make the whole table nicer when you sit down. I have watched it happen. People start saying please.", rapport: 2 });
    push({ key: "game", label: "Blackjack or hold'em?", reply: "Whichever one has me at it, sugar. That is not a strategy, but it has never let anybody down.", rapport: 1 });
    push({ key: "insider", label: "Tell me a secret", reply: "Every dealer hopes you win. It is not our money, honey, and winners tell better jokes.", requires: { band: "insider" }, rapport: 4 });
  }

  if (contactId === "nicole_widechart") {
    push({ key: "widechart", label: "May I see the chart?", reply: null, startTree: { treeId: "widechart", nodeId: "start" }, rapport: 3 });
    push({ key: "whisper", label: "What do the numbers say?", reply: (isUp
      ? "That you are ahead. They do not say it often, so I would enjoy it over dinner."
      : isDownBad ? "That it has been expensive. They have nothing to say about the next hand. They never do." : "Hardly anything. It is a peaceful page."), rapport: 2 });
    push({ key: "poise", label: "How do you stay so calm?", reply: "I count to four before I say anything. You would be amazed how many things solve themselves by three.", rapport: 1 });
    push({ key: "session", label: "How is my evening going?", reply: `${playHours} hours so far. ${isDownBad ? "It has mostly gone one way. I would close the book here and open a menu." : "Steady. I have hardly had to sharpen the pencil."}`, requires: { minPlayHours: 2 }, rapport: 3 });
  }

  if (contactId === "judi_bench") {
    push({ key: "bond_tree", label: "I need your advice", reply: null, startTree: { treeId: "bond_table", nodeId: "start" }, rapport: 3 });
    push({ key: "allin", label: "Should I go all in?", reply: "If your hand is shaking, no. If mine is, certainly. Mine never is.", rapport: 2 });
    push({ key: "tell", label: "Do I have a tell?", reply: (band.id === "insider"
      ? "You used to. You fixed it. I was rather proud, and I folded two pair out of respect."
      : "Several. Watch other people for an hour before you look for your own. It is kinder."), requires: { minRapport: 25 }, rapport: 3 });
  }

  if (contactId === "pavilion_paula") {
    push({ key: "odds", label: "Any long shots today?", reply: "Gate four. He has the ears of a champion. The legs are somebody else's, but the ears are superb.", rapport: 2 });
    push({ key: "paddock_tree", label: "How is the paddock?", reply: null, startTree: { treeId: "paddock_wire", nodeId: "start" }, rapport: 3 });
    push({ key: "mood", label: "Are the horses happy?", reply: (playHours >= 3 ? "They have had their supper and they are gossiping. It is a lovely sound. Come and listen." : "Very. They got new straw this morning and nobody has asked them to do anything yet."), rapport: 1 });
    push({ key: "insider_paula", label: "What do you look for?", reply: "A horse that walks like it is late for something nice. It does not always win, but you will enjoy backing it.",
      requires: { minRapport: 30 }, rapport: 4 });
  }

  if (contactId === "clerk_carmen") {
    push({ key: "conf", label: "The elevator is being strange", reply: "Is it playing the flute? If it is the flute, wait. If it is the harp, take the other one.", rapport: 2 });
    push({ key: "desk_tree", label: "I need the front desk", reply: null, startTree: { treeId: "front_desk", nodeId: "start" }, rapport: 3 });
    push({ key: "room", label: "How is my room?", reply: (["platinum", "noir", "chairman"].includes(tier.id)
      ? `Ready for a ${tier.label} guest, which means I checked the pillows myself. Stop by if you would like to see something bigger.`
      : "Quiet, clean, and facing the right way for the sunset. Hana left a towel shaped like a swan."), rapport: 1 });
  }

  if (contactId === "lifeguard_lou") {
    push({ key: "wave_tree", label: "How are the waves?", reply: null, startTree: { treeId: "wave_check", nodeId: "start" }, rapport: 3 });
    push({ key: "safe", label: "Is it safe to swim?", reply: "Safe as a bathtub. Bigger, though, and with more people called Dave.", rapport: 2 });
    push({ key: "sandal", label: "I lost a sandal", reply: "Tell me the color and I will check the wall. If it is blue, there is a line.", egg: "lou_text_sandal", rapport: 2 });
  }

  if (contactId === "shark_reef_guide") {
    push({ key: "reef_tree", label: "I have a question about sharks", reply: null, startTree: { treeId: "reef_tour", nodeId: "start" }, rapport: 3 });
    push({ key: "sharks", label: "How are the sharks?", reply: "Full and sleepy. One of them has learned to follow the tour. He is on his third today.", rapport: 2 });
    push({ key: "photo", label: "How do I take a good photo?", reply: "No flash, hold still, and let them come to you. It works on fish, and on most people.", rapport: 1 });
  }

  if (contactId === "beach_dj") {
    push({ key: "dj_tree", label: "How is the party?", reply: null, startTree: { treeId: "beach_set", nodeId: "start" }, rapport: 3 });
    push({ key: "vibe", label: "What is playing?", reply: "Something slow with a big heart. A couple are dancing in the shallow end with their shoes on.", rapport: 2 });
    push({ key: "request", label: "Can you play something for me?", reply: "Name it. If I do not have it, I will hum it into the microphone and we will both have to live with that.", rapport: 1 });
  }

  // Dealer / NPC default fallbacks
  if (!opts.length) {
    push({ key: "hey", label: band.id === "stranger" ? "Hello!" : "Good to see you again",
      reply: band.id === "stranger"
        ? "Hello! I am just coming off my break. Stop by and say hi when you pass."
        : (playHours >= 2 ? "You too! You have been here longer than some of the carpet." : "You too! I was hoping you would come back."),
      rapport: 1 });
    push({ key: "tier_note", label: `I am ${tier.label} now`, reply: `${tier.label}! Good for you. I will tell the others to stand up straight.`, requires: { minTierIdx: 1 }, rapport: 1 });
  }

  return opts;
}

/** @param {string} contactId @param {object} ctx */
export function getDynamicTextOptions(contactId, ctx) {
  const opts = [...baseTextOptions(contactId, ctx), ...intoxTextOptions(contactId, ctx)];
  const custom = ctx.custom?.texts ?? [];
  for (const t of custom) {
    opts.unshift({
      key: `custom_${t.key ?? t.label}`,
      label: t.label,
      reply: t.reply,
      rapport: 2,
      custom: true,
    });
  }
  return opts.filter((opt) => {
    if (opt.onceKey && ctx.topicsSeen.has(opt.onceKey)) return false;
    return meetsRequirements(opt.requires, ctx);
  });
}

/** @param {string} contactId @param {object} ctx */
export function getDynamicIntro(contactId, ctx) {
  const custom = ctx.custom?.intro;
  if (custom) return custom;
  const band = ctx.band.id;
  const intros = {
    attorney_brief: band === "stranger"
      ? "Harvey Brief, attorney at law. A mutual friend said the cards were unkind to you. Text me and we will object to it together."
      : "Harvey Brief here. I kept your file open. I also kept the pen, if that was yours.",
    steve_harvey: band === "confidant"
      ? "It's Steve. The wheel is not the same without you. It is exactly the same, but I am bored."
      : "Steve Harvest! You sat at my table, so now you have my number. That is how it works. Text me.",
    meryl_screech: "Meryl, from the blackjack table. You have a wonderful face when you are thinking about hitting. Text me, we should rehearse.",
    judi_bench: "Judi Bench. You play hold'em at my table. I give very few people this number, and I regret most of them.",
    jennifer_lawless: "Hi, it's Jennifer, your dealer! I found this number on a napkin and I hope it is yours. If not, hi anyway!",
    sofia_volume: "It's Sofia! From roulette! I am typing quietly, but I want you to imagine it loud!",
    octavia_spectacular: "Hey, honey, it's Octavia. You were so sweet at my table that I had to look you up. Text me any time.",
    nicole_widechart: "Nicole, from the tables. I started a page for you in my notebook. It is tidy so far.",
    host_representative: `Good evening. I am Alexandra Vale, and as a ${ctx.tier.label} guest you now have a host of your own. If anything is less than lovely, text me first.`,
  };
  return intros[contactId] ?? null;
}

/** Proactive texts after big session wins/losses. */
export const SESSION_SWING_WIN_THRESHOLD = 2000;
export const SESSION_SWING_LOSS_THRESHOLD = 1000;
export const SESSION_SWING_TIER_LOSS_THRESHOLD = 2500;

/** @param {import("./core.js").PlayerSession} session @param {string} activityId @param {number} net @returns {[string, string][]} */
export function getSessionSwingMessages(session, activityId, net) {
  const entries = [];
  const actLabel = activityId.replace(/_/g, " ");
  const ctx = buildDialogueContext(session, "chip_chandler");

  if (net >= SESSION_SWING_WIN_THRESHOLD) {
    entries.push(["chip_chandler", `Up ${net.toLocaleString()} at ${actLabel}! I heard it from two pits away. Put some of it in a pocket you do not open.`]);
    if (ctx.tierIdx >= 3) {
      entries.push(["host_representative", `${net.toLocaleString()} at ${actLabel}. I could not be happier for you. Shall I book you a table for dinner?`]);
    }
    if (activityId === "roulette" || activityId === "horse_racing") {
      entries.push(["steve_harvey", "That was you? I was shouting for you and I did not even know it was you! Buy yourself a nice breakfast."]);
    }
    if (activityId === "blackjack" || activityId === "holdem") {
      entries.push(["meryl_screech", `They are still talking about your ${actLabel}, darling. I have told them I taught you everything.`]);
    }
    entries.push(["barkeep_betty", "I hear you are buying. I am joking, hon, this one is on me. Come and show me your face."]);
  }

  if (net <= -SESSION_SWING_LOSS_THRESHOLD) {
    entries.push(["chip_chandler", `That was a rough run at ${actLabel}. Do me a favor and walk one lap before the next hand. I will walk it with you.`]);
    entries.push(["barkeep_betty", "I heard. There is a stool with your name on it and nobody will ask you anything."]);
    if (ctx.tierIdx >= 2) {
      entries.push(["attorney_brief", `I have been through your ${actLabel} from every angle. Nobody cheated. I am so sorry. I really looked.`]);
    }
    if (net <= -SESSION_SWING_TIER_LOSS_THRESHOLD && ctx.tierIdx >= 4) {
      entries.push(["host_representative", "I saw. Please do not chase it tonight. The spa opens early, and I would love for you to be the first one in."]);
      entries.push(["chip_chandler", "Everybody up here is rooting for you, and by that I mean rooting for you to go and get some sleep."]);
    }
  }

  return entries;
}

/** @param {string} tierId */
export function getTierRankUpMessages(tierId) {
  const messages = TIER_RANKUP_MESSAGES[tierId];
  return messages ? Object.entries(messages) : [];
}
