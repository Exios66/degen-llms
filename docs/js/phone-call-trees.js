/**
 * Multi-turn voice call trees for MGM Connect.
 * Same node shape as SMS DIALOGUE_TREES: { text, choices?, end? }.
 */

/** @typedef {{ label: string|Function, next?: string, rapport?: number, egg?: string, requires?: object, effect?: object, end?: boolean }} CallChoice */
/** @typedef {{ text: string|Function, choices?: CallChoice[], end?: boolean }} CallNode */

/**
 * Call trees keyed by contact → treeId → nodeId → node.
 * Entry node is always `hello` under treeId `voice`.
 * @type {Record<string, Record<string, Record<string, CallNode>>>}
 */
export const CALL_TREES = {
  attorney_brief: {
    voice: {
      hello: {
        text: (ctx) => (ctx.playHours >= 4 ? `Harvey Brief. ${ctx.playHours} hours in this building? Legally, you may be furniture. How can I help?` : "Harvey Brief, attorney at law. The first minute is free, and I talk fast. What happened?"),
        choices: [
          { label: "The casino took my chips", next: "chips", rapport: 2 },
          { label: "Objection!", next: "objection", rapport: 3, egg: "call_objection" },
          { label: "Can we do the courtroom?", next: "courtroom", rapport: 3, egg: "call_courtroom" },
          { label: "What do you charge?", next: "retainer", rapport: 2, egg: "call_retainer" },
          { label: "I just called to say hello", next: "checkin", rapport: 2, requires: { minRapport: 25 } },
        ],
      },
      chips: {
        text: (ctx) => (ctx.isDownBad ? "And you put them on the table yourself, one at a time, in front of witnesses. I am sorry. That sounds like a rotten night." : "Did they take them, or did you slide them over and say good luck? The law does see a difference."),
        choices: [
          { label: "Could I sue?", next: "sue", rapport: 2 },
          { label: "At least I was polite about it", next: "wrap_dignity", rapport: 2 },
          { label: "I need Betty", next: "betty_referral", rapport: 3, effect: { drink: "welcome_cocktail" } },
        ],
      },
      sue: {
        text: "You can sue anybody. I sued a vending machine once. It settled for two bags of chips, which is where I got the taste for it.",
        choices: [
          { label: "Thank you, Harvey", next: "wrap", rapport: 1, end: true },
          { label: "File it anyway", next: "motion", rapport: 3, requires: { minRapport: 20 } },
        ],
      },
      motion: {
        text: "Filed. It says you were brave and the cards were rude. The judge will not read it, but I feel better.",
        end: true,
      },
      betty_referral: {
        text: "Excellent choice of counsel. She has poured you one already. Tell her it is on my tab, she likes a joke.",
        end: true,
      },
      wrap_dignity: {
        text: "And that is why I like you. Most people throw a shoe. Go and have a nice evening.",
        end: true,
      },
      objection: {
        text: "Sustained! I have no idea what we are objecting to, but that was wonderful. Anything else?",
        choices: [
          { label: "Question the dealer", next: "cross", rapport: 3, requires: { minRapport: 15 } },
          { label: "That was all I needed", next: "wrap", rapport: 1, end: true },
        ],
      },
      cross: {
        text: "Where were you on the night of the four of clubs? Behind the table, he says. A likely story.",
        choices: [
          { label: "No more questions", next: "wrap", rapport: 2, end: true },
          { label: "Ask for damages", next: "comp_motion", rapport: 3, effect: { buffetCredit: 1 }, requires: { minTierIdx: 2 } },
        ],
      },
      comp_motion: {
        text: "Damages awarded: one course at dinner, on the house. I argued for dessert as well. They have good lawyers.",
        end: true,
      },
      courtroom: {
        text: "Not on the phone, the acoustics are dreadful. Text me and we will do it properly, with witnesses.",
        choices: [
          { label: "I will text you", next: "wrap", rapport: 2, end: true },
          { label: "Just the opening, please", next: "opening", rapport: 4, requires: { minRapport: 25 } },
        ],
      },
      opening: {
        text: (ctx) => `Members of the jury, look at ${ctx.playerName}. An honest face. A modest bet. And then, a dealer with a nine.`,
        choices: [
          { label: "And then the big finish", next: "closing", rapport: 3 },
          { label: "Hang up while he is talking", next: "wrap", rapport: 1, end: true },
        ],
      },
      closing: {
        text: "You must find for my client! Or at least find my client a sandwich! Thank you. I have waited years to say that.",
        end: true,
      },
      retainer: {
        text: "Five hundred, and you may shout objection at me day or night. I will not lie to you, that is all it gets you.",
        choices: [
          { label: "Pay $500", next: "paid", rapport: 2, effect: { chips: -500, chipReason: "Harvey Brief call retainer" } },
          { label: "Maybe later", next: "wrap", rapport: 1, end: true },
        ],
      },
      paid: {
        text: "Paid, and thank you. You have a lawyer now. Try to need one, I get lonely.",
        end: true,
      },
      checkin: {
        text: "Nobody calls just to say hello. I have cleared my whole afternoon. It was empty, but I have cleared it.",
        choices: [
          { label: "I am glad you are around", next: "wrap", rapport: 3, end: true },
          { label: "Any real advice?", next: "insider", rapport: 4, requires: { band: "insider" } },
        ],
      },
      insider: {
        text: "Decide what you can afford to lose before you sit down, and never argue with a man holding a survey. That one is free.",
        end: true,
      },
      wrap: {
        text: "Good night, then. None of that was legal advice, and I would like that on the record.",
        end: true,
      },
    },
  },

  steve_harvey: {
    voice: {
      hello: {
        text: "Steve Harvest! I was in the middle of a spin, so this had better be good. What have you got for me?",
        choices: [
          { label: "Tell me a story from the show", next: "feud", rapport: 2, egg: "call_feud" },
          { label: "Who wins the next race?", next: "horse", rapport: 2, egg: "call_horse" },
          { label: "I need a pep talk", next: "pep", rapport: 3 },
          { label: "I made Chairman!", next: "chairman", rapport: 4, requires: { minTierIdx: 5 } },
          { label: "I just wanted to say hi", next: "hi", rapport: 2, requires: { minRapport: 20 } },
        ],
      },
      feud: {
        text: "I asked a man to name something you find in a kitchen. He looked me dead in the eye and said, my wife's boss. We had to stop the tape.",
        choices: [
          { label: "Play a round with me", next: "round", rapport: 3 },
          { label: "I have to sit down", next: "wrap", rapport: 1, end: true },
        ],
      },
      round: {
        text: "We asked a hundred people: name something you lose in Las Vegas. Quick, the clock is running!",
        choices: [
          { label: "My chips", next: "correct", rapport: 3 },
          { label: "Tina", next: "tina", rapport: 4, egg: "steve_call_tina" },
        ],
      },
      correct: {
        text: "Number one answer! And number two was the ticket for the coat check. Go and get your coat.",
        end: true,
      },
      tina: {
        text: "Number three answer! And the hundred people were standing next to her the whole time.",
        end: true,
      },
      horse: {
        text: "I do the talking down there, not the picking. The last horse I picked is still on his way.",
        choices: [
          { label: "Fair enough", next: "wrap", rapport: 1, end: true },
          { label: "Just give me a number", next: "number", rapport: 2 },
        ],
      },
      number: {
        text: "Four. No, seventeen. Listen, I own a lot of suits and I bought every one with a job. Do not bet my numbers.",
        end: true,
      },
      pep: {
        text: "Stand up straight. Now look at your chips, big pile or small, and say: I run this, it does not run me.",
        choices: [
          { label: "Thank you, Steve", next: "wrap", rapport: 2, end: true },
          { label: "I am chasing my losses", next: "tilt", rapport: 3, requires: { minRapport: 15 } },
        ],
      },
      tilt: {
        text: "Then you call it a night right now, and you call me back from the breakfast buffet. I am serious. I will wait.",
        end: true,
      },
      chairman: {
        text: "Chairman! I am taking my hat off, and I do not do that, it is structural. Congratulations. Do not let it change your shoes.",
        end: true,
      },
      hi: {
        text: (ctx) => (["regular", "insider", "confidant"].includes(ctx.band.id) ? "You called to say hi? I have cousins who do not do that. Come by the wheel, I will embarrass you in front of everybody." : "Well, hi! That is the nicest thing on this phone all day. Come and see me at the wheel."),
        end: true,
      },
      wrap: {
        text: "All right now. Go and have a good time, and tip somebody.",
        end: true,
      },
    },
  },

  host_representative: {
    voice: {
      hello: {
        text: (ctx) => `Alexandra speaking. I have your ${ctx.tier.label} file open and nothing else to do. What would you like?`,
        choices: [
          { label: "A better room", next: "upgrade", rapport: 2, effect: { upgradeRoom: "suite" } },
          { label: "I have had a bad night", next: "upset", rapport: 2, egg: "host_upset" },
          { label: "Anything special for me?", next: "secret", rapport: 4, egg: "chairman_secret", requires: { minTierIdx: 4 } },
          { label: "Your staff are lovely", next: "compliment", rapport: 5 },
          { label: "I have been here for hours", next: "wellness", rapport: 3, requires: { minPlayHours: 3 } },
        ],
      },
      upgrade: {
        text: "I asked Carmen while we were talking. Her answer should be on your screen now. If it is not today, keep asking me.",
        choices: [
          { label: "Thank you", next: "wrap", rapport: 2, end: true },
          { label: "Anything else I should know?", next: "tips", rapport: 3, requires: { minRapport: 20 } },
        ],
      },
      tips: {
        text: "The spa is quietest in the morning, the Strip is prettiest at dusk, and Carmen can be bribed with pastries.",
        end: true,
      },
      upset: {
        text: "Then I am glad you called. How bad, from one to ten, where ten is Steve Harvest through a microphone?",
        choices: [
          { label: "A ten", next: "loud", rapport: 3, effect: { chips: 25, chipReason: "Host apology marker" } },
          { label: "A quiet, sad four", next: "quiet", rapport: 2, effect: { chips: 15, chipReason: "Host soft apology" } },
        ],
      },
      loud: {
        text: "A ten. Goodness. I have put a little something with your chips. Please be gentle with yourself tonight.",
        end: true,
      },
      quiet: {
        text: "Those are the worst ones. I have put a little something with your chips. Go and look at the water for a while.",
        end: true,
      },
      secret: {
        text: "There is a drawer I am not supposed to mention. It has your name on it. Shall I open it?",
        choices: [
          { label: "Yes, and I never saw it", next: "secret_done", rapport: 4, effect: { chips: 100, chipReason: "Chairman whisper perk" } },
        ],
      },
      secret_done: {
        text: "There, with your chips. If anyone asks, you found it in a coat.",
        end: true,
      },
      compliment: {
        text: "I am writing that down word for word. The night team reads these out loud at the start of a shift. Anything else?",
        choices: [
          { label: "That was all", next: "wrap", rapport: 2, end: true },
          { label: "One tiny complaint", next: "escalate", rapport: 3 },
        ],
      },
      escalate: {
        text: "Tiny is my favorite size. I have written it on a card and put it at the very top. Consider it handled by morning.",
        end: true,
      },
      wellness: {
        text: (ctx) => `${ctx.playHours} hours. I am going to be your aunt for a moment. Drink some water, eat something green, and look at the sky. It is still there.`,
        end: true,
      },
      wrap: {
        text: "Any time at all. I mean that. I sleep very little.",
        end: true,
      },
    },
  },

  chip_chandler: {
    voice: {
      hello: {
        text: (ctx) => (ctx.band.id === "insider" ? "It's you! Give me a second to look busy. All right, what do you need?" : "Chip here, on the floor. If you hear bells, that is somebody else's good luck. What can I do for you?"),
        choices: [
          { label: "Where should I play?", next: "best", rapport: 2 },
          { label: "Where do the regulars go?", next: "insider", rapport: 4, egg: "chip_insider_call", requires: { band: "insider" } },
          { label: "Who is working tonight?", next: "pit", rapport: 2 },
          { label: "Nothing, just checking", next: "thanks", rapport: 1 },
          { label: "I have been here a while", next: "long", rapport: 3, requires: { minPlayHours: 2 } },
        ],
      },
      best: {
        text: "Wherever you can hear people laughing. The odds are printed at every table, so check those and then pick the company.",
        choices: [
          { label: "Blackjack", next: "bj", rapport: 2 },
          { label: "Roulette", next: "roulette", rapport: 2 },
          { label: "I will look around", next: "wrap", rapport: 1, end: true },
        ],
      },
      bj: {
        text: "Sit with Jennifer if you are new. She will tell you what the card says to do and never make you feel slow.",
        end: true,
      },
      roulette: {
        text: "Sofia if you want a party, Nicole if you want peace. It is the same wheel, just at different volumes.",
        end: true,
      },
      insider: {
        text: "The high-limit salon, after midnight. Low lamps, good chairs. You do not have to bet big to stand there and enjoy it.",
        choices: [
          { label: "Got it", next: "wrap", rapport: 2, end: true },
          { label: "What else do you know?", next: "more", rapport: 3, requires: { minRapport: 40 } },
        ],
      },
      more: {
        text: "Betty pours a bigger drink if you ask about her day. That is not a trick. Nobody ever asks.",
        end: true,
      },
      pit: {
        text: (ctx) => `A good crew. Steve is loud, Judi is terrifying, and Tina asked me for the exit from the exit.${ctx.playHours >= 2 ? " And you, still here. I respect that." : ""}`,
        choices: [
          { label: "Thank you", next: "wrap", rapport: 2, end: true },
          { label: "Where is she now?", next: "tina", rapport: 2 },
        ],
      },
      tina: {
        text: "By the big plant, last I looked. I drew her a map. She is using it as a fan.",
        end: true,
      },
      thanks: {
        text: "I like that. Most people only call when something is on fire. Come and say hello.",
        end: true,
      },
      long: {
        text: "Take a lap with me sometime. Ten minutes, no chips in your hand. You will come back smarter, or you will find the pool.",
        end: true,
      },
      wrap: {
        text: "See you out there. I am the one walking.",
        end: true,
      },
    },
  },

  barkeep_betty: {
    voice: {
      hello: {
        text: (ctx) => (["regular", "insider", "confidant"].includes(ctx.band.id) ? "It's you. I have had your glass out for ten minutes. Talk to me, hon." : "Betty's Bar. If you can hear me over the slots, you have good ears. What'll it be?"),
        choices: [
          { label: "What is your strongest drink?", next: "strong", rapport: 2, egg: "betty_drink", effect: { drink: "welcome_cocktail" } },
          { label: "Any gossip?", next: "gossip", rapport: 2 },
          { label: "It has been a rough night", next: "rough", rapport: 3, requires: { minRapport: 10 }, effect: { drink: "welcome_cocktail" } },
          { label: "What do I get free?", next: "comp", rapport: 2 },
          { label: "Anything off the menu?", next: "offmenu", rapport: 4, requires: { band: "insider" } },
        ],
      },
      strong: {
        text: "The Long Island. Five spirits, and they do not get along. I have sent a gentler one over to start you off. All right?",
        choices: [
          { label: "That will do nicely", next: "wrap", rapport: 1, end: true },
          { label: "Better make it two", next: "double", rapport: 2, effect: { drink: "welcome_cocktail" } },
        ],
      },
      double: {
        text: "Two it is, and a glass of water between them. That part is not up for discussion.",
        end: true,
      },
      gossip: {
        text: "Steve called a photo finish at the roulette wheel, and Meryl died at the blackjack table. In character. She was fine by the next shoe.",
        choices: [
          { label: "Tell me more", next: "gossip2", rapport: 3, requires: { minRapport: 20 } },
          { label: "I have to go and see", next: "wrap", rapport: 1, end: true },
        ],
      },
      gossip2: {
        text: "Pete lent Tina a map. She folded it into a hat. Best hat in the building, and Pete still cannot find the book.",
        end: true,
      },
      rough: {
        text: "Then the first one is on me. Sit where I can see you. You do not have to say anything, but I will look over a lot.",
        end: true,
      },
      comp: {
        text: (ctx) => `You are ${ctx.tier.label}, so there is always one here with your name on it. Do you want it now?`,
        choices: [
          { label: "Yes, please", next: "poured", rapport: 2, effect: { drink: "welcome_cocktail" } },
          { label: "Just checking", next: "wrap", rapport: 1, end: true },
        ],
      },
      poured: {
        text: "There you go. Drink it sitting down, and tell me how your mother is.",
        end: true,
      },
      offmenu: {
        text: "There is a bottle behind the bottles. It was here when I started. I will open it the night you do something worth telling.",
        end: true,
      },
      wrap: {
        text: "All right, hon. Tip your dealer and drink your water.",
        end: true,
      },
    },
  },

  pete_bookie: {
    voice: {
      hello: {
        text: "Pete. Hold on, I am moving to a quieter corner. There are no quiet corners. Go ahead.",
        choices: [
          { label: "Who is a sure thing today?", next: "lock", rapport: 2, egg: "pete_call_lock" },
          { label: "Can you save my parlay?", next: "parlay", rapport: 1, effect: { chips: 15, chipReason: "Pete parlay sympathy" } },
          { label: "I need to talk about parlays", next: "therapy", rapport: 3 },
          { label: "Tell me something true", next: "insider", rapport: 4, requires: { band: "insider" } },
        ],
      },
      lock: {
        text: "This building. It will be here tomorrow. I have offered odds on it for thirty years and never had one taker.",
        choices: [
          { label: "I will take it", next: "wrap", rapport: 1, end: true },
          { label: "No, on the sports", next: "sports", rapport: 2 },
        ],
      },
      sports: {
        text: "Two good teams, one ball, and a man in stripes with a whistle. If anybody says they know, hold on to your wallet.",
        end: true,
      },
      parlay: {
        text: "I cannot un-lose it for you, kid. But I felt bad, so I have slipped a little something in with your chips.",
        choices: [
          { label: "That is kind of you", next: "wrap", rapport: 1, end: true },
          { label: "How many teams is too many?", next: "legs", rapport: 2 },
        ],
      },
      legs: {
        text: "However many you just did. Two is fun. After that you are buying a lottery ticket with helmets on.",
        end: true,
      },
      therapy: {
        text: "Not out loud, I have a reputation. Text me and we will go through it, one team at a time.",
        end: true,
      },
      insider: {
        text: "The book is built so the house wins a little on everything. So bet a little, on a game you were going to watch anyway.",
        end: true,
      },
      wrap: {
        text: "Right. Go enjoy the game. Remember, they cannot hear you through the screen.",
        end: true,
      },
    },
  },

  tourist_tina: {
    voice: {
      hello: {
        text: (ctx) => (ctx.band.id === "confidant" ? "It's you! I was about to call you! I am lost, but I found a really good chair." : "Hi! It's Tina! I am a bit lost, but in a nice part. How are you?"),
        choices: [
          { label: "Where am I?", next: "where", rapport: 2, egg: "tina_call_lost" },
          { label: "Are we friends?", next: "friend", rapport: 3, requires: { minRapport: 20 } },
          { label: "Where can I eat?", next: "food", rapport: 2 },
          { label: "Help me find Chip", next: "chip", rapport: 2 },
        ],
      },
      where: {
        text: "Ooh, me too! Okay, tell me, can you hear water, or slots, or a man shouting about horses?",
        choices: [
          { label: "Slots. I will follow them", next: "wrap", rapport: 2, end: true },
          { label: "All three", next: "more_lost", rapport: 3 },
        ],
      },
      more_lost: {
        text: "All three? You have found the middle! I have been looking for the middle since Tuesday! Do not move!",
        end: true,
      },
      friend: {
        text: "Are you kidding? You are in my phone with a star. My sister does not have a star.",
        choices: [
          { label: "You have one from me too", next: "wrap_friend", rapport: 4 },
          { label: "We will see", next: "wrap", rapport: 1, end: true },
        ],
      },
      wrap_friend: {
        text: "Oh, now I am crying next to a slot machine, and people think I lost. I have never been happier. Bye!",
        end: true,
      },
      food: {
        text: "Follow anybody who looks sleepy and pleased. They have just come from there. That is how I found the noodles.",
        end: true,
      },
      chip: {
        text: "He finds you. You just stand still and look confused. It works every time. I am very good at it.",
        end: true,
      },
      wrap: {
        text: "Okay, love you, bye! I am going to go through this door! Oh. It is a closet. Bye!",
        end: true,
      },
    },
  },

  pavilion_paula: {
    voice: {
      hello: {
        text: "Paula, at the paddock. There is a horse eating my schedule, so tell me quickly.",
        choices: [
          { label: "Any long shots?", next: "longshot", rapport: 2, egg: "paula_longshot" },
          { label: "Is there a late card?", next: "card", rapport: 2 },
          { label: "How are the horses?", next: "mood", rapport: 2 },
          { label: "What do you look for?", next: "insider", rapport: 4, requires: { minRapport: 30 } },
        ],
      },
      longshot: {
        text: "Gate four. Big ears, no patience. He may win by six, or stop to look at a balloon.",
        choices: [
          { label: "I am in", next: "wrap", rapport: 2, end: true },
          { label: "Something more serious?", next: "real", rapport: 2 },
        ],
      },
      real: {
        text: "Then read the odds and believe them. The crowd is right more often than I am, and it never had to feed one.",
        end: true,
      },
      card: {
        text: (ctx) => (ctx.playHours >= 3 ? "It is on now. Cool track, bright lights, and they all think they are movie stars." : "Later on. Come early anyway, and you can watch them being brushed. It is better than the spa."),
        end: true,
      },
      mood: {
        text: "One is singing, one is sulking, and one has my pen. So, a normal night.",
        end: true,
      },
      insider: {
        text: "How they walk, not how they stand. A loose, easy walk. It does not always win, but it is always worth watching.",
        end: true,
      },
      wrap: {
        text: "I have to go, he has started on the program. See you at the rail.",
        end: true,
      },
    },
  },

  meryl_screech: {
    voice: {
      hello: {
        text: "Darling. You have caught me in my dressing room. It is a broom closet, but the light is divine. What is it?",
        choices: [
          { label: "How do I win an award?", next: "oscar", rapport: 2, egg: "meryl_call_oscar" },
          { label: "Give me some Shakespeare", next: "shake", rapport: 3 },
          { label: "How is the crowd tonight?", next: "drama", rapport: 2 },
          { label: "I am trying to stay in character", next: "method", rapport: 3, requires: { minRapport: 20 } },
        ],
      },
      oscar: {
        text: "Lose a very small hand very beautifully. Look at the ceiling. Exhale. Then tip me, because I am in the scene too.",
        choices: [
          { label: "Again, with tears", next: "encore", rapport: 3 },
          { label: "And exit", next: "wrap", rapport: 1, end: true },
        ],
      },
      encore: {
        text: "Oh, that was good. The man in seat three has put his sandwich down. That never happens.",
        end: true,
      },
      shake: {
        text: "Once more unto the shoe, dear friends, once more. Then a queen, then a ten, and everybody dies. Bravo.",
        end: true,
      },
      drama: {
        text: (ctx) => (ctx.playHours >= 3 ? "Third act. Loosened ties, big feelings, one man in sunglasses. This is what I trained for." : "Still finding their seats. Come early and I will learn your name and use it dramatically."),
        end: true,
      },
      method: {
        text: "Good. Then hold your cards like a letter from the war, and play them like the strategy card says.",
        end: true,
      },
      wrap: {
        text: "I must go, I can hear them shuffling. Farewell. It is only until ten, but farewell.",
        end: true,
      },
    },
  },

  judi_bench: {
    voice: {
      hello: {
        text: "Judi Bench. I have a glass of water, a deck of cards, and very little patience. Do go on.",
        choices: [
          { label: "I lost on the last card", next: "river", rapport: 2 },
          { label: "Do I have a tell?", next: "tell", rapport: 3, requires: { minRapport: 20 } },
          { label: "Should I go all in?", next: "allin", rapport: 2 },
          { label: "Teach me to look calm", next: "bond", rapport: 3, requires: { minRapport: 15 } },
        ],
      },
      river: {
        text: "Of course you did. Everyone does. The ones you remember are the ones that hurt. Was it a good call?",
        choices: [
          { label: "I think it was", next: "wrap", rapport: 1, end: true },
          { label: "It was a terrible call", next: "always", rapport: 2 },
        ],
      },
      always: {
        text: "Then well done for saying so. Most of my table have never made a terrible call in their lives, to hear them tell it.",
        end: true,
      },
      tell: {
        text: (ctx) => (ctx.isDownBad ? "You go quiet when you are frightened. So go quiet every time, and let them wonder." : "Only when you are bluffing, dear, and only to me. I shall keep it to myself."),
        end: true,
      },
      allin: {
        text: "If you have to ask me, no. If you have already pushed them in and want company, then yes, magnificent.",
        end: true,
      },
      bond: {
        text: "Slow hands, soft shoulders, and think about your grocery list. It terrifies people.",
        end: true,
      },
      wrap: {
        text: "Good. Sit up straight. Good night.",
        end: true,
      },
    },
  },

  jennifer_lawless: {
    voice: {
      hello: {
        text: "Hi! Sorry, I dropped the phone in a cup of ice. It is fine. I am fine. What's up?",
        choices: [
          { label: "Cheer me up", next: "pep", rapport: 2 },
          { label: "Which table is hot?", next: "hot", rapport: 2 },
          { label: "What is your worst fall?", next: "trip", rapport: 3, egg: "jennifer_call_trip" },
          { label: "I am being weird tonight", next: "spiral", rapport: 3, requires: { minRapport: 15 } },
        ],
      },
      pep: {
        text: "You called a blackjack dealer for comfort, and I think that is a really good instinct. You are doing fine. Better?",
        choices: [
          { label: "Much better", next: "wrap", rapport: 2, end: true },
          { label: "I am still nervous", next: "nervous", rapport: 3 },
        ],
      },
      nervous: {
        text: "So sit at mine, bet the minimum, and say you are new. The whole table will help. It is the nicest secret in this place.",
        end: true,
      },
      hot: {
        text: "None of them, and all of them. It is just cards. But Octavia has mints, so I would start there.",
        end: true,
      },
      trip: {
        text: "I once waved at a high roller, fell over a stool, and dealt myself a chair. He tipped me two hundred. Best night ever.",
        choices: [
          { label: "That helps, thank you", next: "wrap", rapport: 1, end: true },
          { label: "How did you get up again?", next: "recover", rapport: 3 },
        ],
      },
      recover: {
        text: "You take a bow. If you bow, it was a show. If you do not bow, it was an accident.",
        end: true,
      },
      spiral: {
        text: "Everybody here is being weird tonight. A man just thanked an ATM. You will fit right in.",
        end: true,
      },
      wrap: {
        text: "Okay, bye! I am hanging up now. How do you hang up with wet hands? Oh, there.",
        end: true,
      },
    },
  },

  sofia_volume: {
    voice: {
      hello: {
        text: "Hello! Can you hear me? I am whispering! This is my whisper!",
        choices: [
          { label: "Give me a number", next: "number", rapport: 2, egg: "sofia_call_number" },
          { label: "Louder!", next: "volume", rapport: 3, egg: "sofia_call_volume" },
          { label: "How do I play roulette?", next: "tip", rapport: 2 },
          { label: "Can you really whisper?", next: "quiet", rapport: 2, requires: { minRapport: 25 } },
        ],
      },
      number: {
        text: "Seventeen! It is not luckier than the others, but it is fun to shout. Try it. Seventeen!",
        choices: [
          { label: "Seventeen!", next: "wrap", rapport: 2, end: true },
          { label: "Only one? I need two", next: "one", rapport: 2 },
        ],
      },
      one: {
        text: "Then four! Seventeen and four! Now if you lose, at least you lost with friends.",
        end: true,
      },
      volume: {
        text: "You want louder? Three people here have just clapped! They do not know why! Are you happy?",
        choices: [
          { label: "Very", next: "wrap", rapport: 3, end: true },
          { label: "My poor ears", next: "break", rapport: 1 },
        ],
      },
      break: {
        text: "Then I will talk to you from over here. Is this better? I have walked to the other pit.",
        end: true,
      },
      tip: {
        text: "Put a chip on what you like, then watch the ball. The house keeps less than three in every hundred, so you are mostly paying for the show.",
        end: true,
      },
      quiet: {
        text: (ctx) => (ctx.band.id === "confidant" ? "Yes. Like this. I do it for my daughter at bedtime. If you tell anybody on the floor, I will be ruined." : "No. My mother says I came out with an echo."),
        end: true,
      },
      wrap: {
        text: "Goodbye! Goodbye! That was me hanging up quietly!",
        end: true,
      },
    },
  },

  octavia_spectacular: {
    voice: {
      hello: {
        text: "Hey, honey. Let me take one shoe off. There. Now, tell me what is going on.",
        choices: [
          { label: "I could use a kind word", next: "pep", rapport: 2 },
          { label: "Tell me a secret", next: "secret", rapport: 4, egg: "octavia_call_secret", requires: { band: "insider" } },
          { label: "Blackjack or hold'em?", next: "game", rapport: 2 },
          { label: "I like hearing your voice", next: "voice", rapport: 3, requires: { minRapport: 20 } },
        ],
      },
      pep: {
        text: "You are exactly where you should be, and those shoes are wonderful. I cannot see them. I just know. More?",
        choices: [
          { label: "That did it, thank you", next: "wrap", rapport: 2, end: true },
          { label: "A little more, please", next: "sugar", rapport: 3 },
        ],
      },
      sugar: {
        text: "Somebody is going to be so happy you walked in tonight. It might be me. Come and find out.",
        end: true,
      },
      secret: {
        text: "The dealers have a favorite guest every night. We vote. You have won it twice and nobody was allowed to tell you.",
        end: true,
      },
      game: {
        text: "Blackjack is a chat, hold'em is a dinner party. How long have you got, and are you hungry?",
        end: true,
      },
      voice: {
        text: "Well, now I have to sit down. You keep that up and I will have to send your picture to my mother.",
        end: true,
      },
      wrap: {
        text: "Bye, honey. Drink some water for me.",
        end: true,
      },
    },
  },

  nicole_widechart: {
    voice: {
      hello: {
        text: "Nicole speaking. I am looking at your line now. It has a nice shape. What would you like to know?",
        choices: [
          { label: "How am I doing?", next: "chart", rapport: 2 },
          { label: "How do I lose gracefully?", next: "poise", rapport: 2 },
          { label: "How long have I been here?", next: "session", rapport: 3, requires: { minPlayHours: 2 } },
          { label: "What do the numbers say?", next: "whisper", rapport: 3, requires: { minRapport: 15 } },
        ],
      },
      chart: {
        text: (ctx) => (ctx.isUp ? "You are ahead tonight. It is the rarest line I draw, and it looks best when somebody stops there." : ctx.isDownBad ? "You are well down. Nothing on the chart says it has to come back. Would it help to stop for a while?" : "Close to level. Most people are not. I would call that a good evening."),
        choices: [
          { label: "Thank you", next: "wrap", rapport: 2, end: true },
          { label: "Is there a pattern?", next: "deeper", rapport: 3, requires: { minRapport: 25 } },
        ],
      },
      deeper: {
        text: "No. I have looked for years. Each hand forgets the last one. I find that comforting, once the shock wears off.",
        end: true,
      },
      poise: {
        text: "Decide the number before you sit down. When you reach it, stand, push in your chair, and thank the dealer. That is all style is.",
        end: true,
      },
      session: {
        text: (ctx) => `${ctx.playHours} hours on the floor. ${ctx.isDownBad ? "The best thing you could do for the chart now is have dinner." : "Steady all the way. Stand up and stretch, and it will stay that way."}`,
        end: true,
      },
      whisper: {
        text: (ctx) => (ctx.isUp ? "That you are ahead, and that dinner is cheaper than another hour." : ctx.isDownBad ? "That tonight was expensive, and tomorrow starts from zero." : "Very little. When numbers are quiet, somebody is playing well."),
        end: true,
      },
      wrap: {
        text: "I will keep your page open. Good night.",
        end: true,
      },
    },
  },

  clerk_carmen: {
    voice: {
      hello: {
        text: "Front desk, Carmen speaking. If this is about the elevator, I know. How can I help?",
        choices: [
          { label: "It is about the elevator", next: "elevator", rapport: 2 },
          { label: "Is my room ready?", next: "room", rapport: 2 },
          { label: "Where is my key?", next: "keys", rapport: 2 },
          { label: "Alexandra told me to call", next: "host", rapport: 3, requires: { minTierIdx: 3 } },
        ],
      },
      elevator: {
        text: "Of course it is. Did it stop between floors to think, or did it just play the flute music at you?",
        choices: [
          { label: "It played the flute", next: "wrap", rapport: 1, end: true },
          { label: "How do I get it to move?", next: "charm", rapport: 3 },
        ],
      },
      charm: {
        text: "Press the button once and compliment the carpet. I know how that sounds. I have worked here for eleven years.",
        end: true,
      },
      room: {
        text: (ctx) => (ctx.session.hotel?.checkedIn ? "Turned down, with the lamp on. Hana does a thing with the towels. Tell her you noticed." : "Your booking is right here. Come and see me at the desk, or tap Room on your phone, and it is yours."),
        end: true,
      },
      keys: {
        text: (ctx) => (ctx.session.hotel?.checkedIn ? "On your phone, under Room. If you mean the card, it is in the pocket you have already checked." : "Safe with me until you check in. It takes a minute, and there are mints."),
        end: true,
      },
      host: {
        text: "Then you must be somebody. Come to the desk and we will see which of the big rooms is free, and what it would cost.",
        end: true,
      },
      wrap: {
        text: "Sleep well. If the elevator asks, I said it was doing a great job.",
        end: true,
      },
    },
  },

  lifeguard_lou: {
    voice: {
      hello: {
        text: "Lou, wave pool. If you are calling from in the water, please put the phone down and swim.",
        choices: [
          { label: "Is it safe to swim?", next: "safe", rapport: 2 },
          { label: "How do I catch a wave?", next: "waves", rapport: 2 },
          { label: "I lost a sandal", next: "sandal", rapport: 3 },
          { label: "Pool or Shark Reef?", next: "reef", rapport: 2 },
        ],
      },
      safe: {
        text: "Very. I have watched this pool for twelve summers, and the worst thing in it was a birthday cake.",
        choices: [
          { label: "See you there", next: "wrap", rapport: 1, end: true },
          { label: "What about the deep end?", next: "currents", rapport: 3, requires: { minRapport: 15 } },
        ],
      },
      currents: {
        text: "It pulls a little to the left after a big wave, toward the snack bar. Most people let it.",
        end: true,
      },
      waves: {
        text: "Wait for the one after the big one. It is smoother, and everybody else will be busy coughing.",
        end: true,
      },
      sandal: {
        text: "Left or right? If it is a left, I am sorry, it is part of the wall now. If it is a right, I can do you a deal.",
        end: true,
      },
      reef: {
        text: "Pool to be in the water, reef to look at it. Do not mix them up. We had one man try.",
        end: true,
      },
      wrap: {
        text: "Good talk. Put sunscreen on your ears. Nobody ever does their ears.",
        end: true,
      },
    },
  },

  shark_reef_guide: {
    voice: {
      hello: {
        text: "Shark Reef, good morning. It is always morning in the tunnel, the lights are on a timer. How can I help?",
        choices: [
          { label: "Are the sharks awake?", next: "sharks", rapport: 2 },
          { label: "What should I not miss?", next: "tunnel", rapport: 2 },
          { label: "I think I called you by mistake", next: "wrong", rapport: 3, egg: "reef_call_wrong_vibes" },
          { label: "Where do I take a photo?", next: "photo", rapport: 2 },
        ],
      },
      sharks: {
        text: "Two are. The third is asleep on the bottom, with his eyes open, which upsets the children. Would you like to visit?",
        choices: [
          { label: "I will come by", next: "wrap", rapport: 1, end: true },
          { label: "Do they have names?", next: "name", rapport: 3 },
        ],
      },
      name: {
        text: "On paper they are numbers. Between us, they are Gerald, Big Gerald, and Susan. Susan is the one to watch.",
        end: true,
      },
      tunnel: {
        text: "Stop halfway and look straight up. A turtle crosses about every ten minutes. He is never in a hurry and neither should you be.",
        end: true,
      },
      wrong: {
        text: "You did not! You called an aquarium during the day, on purpose. It is the other number that should worry you.",
        end: true,
      },
      photo: {
        text: "The curve in the middle. Flash off, elbows in, and wait. The ray likes to be asked twice.",
        end: true,
      },
      wrap: {
        text: "Come and see us. Say hello to Susan. Not too loudly.",
        end: true,
      },
    },
  },

  beach_dj: {
    voice: {
      hello: {
        text: "Hey! Hold on, let me turn it down. That is as down as it goes. What's up?",
        choices: [
          { label: "What are you playing?", next: "playing", rapport: 2 },
          { label: "Can I ask for a song?", next: "request", rapport: 2 },
          { label: "Any tips for tonight?", next: "tips", rapport: 2 },
          { label: "Do you ever play quietly?", next: "quiet", rapport: 3, requires: { minRapport: 20 } },
        ],
      },
      playing: {
        text: "Drums, a steel guitar and a wave machine. The wave machine is not mine, but it is on the beat.",
        choices: [
          { label: "I am coming down", next: "wrap", rapport: 2, end: true },
          { label: "Play something for the casino", next: "casino", rapport: 3 },
        ],
      },
      casino: {
        text: "This one is for everybody who said they would leave at ten! Listen to that. They are all still here.",
        end: true,
      },
      request: {
        text: "Tell me and I will slip it in. If it is the chicken dance, I need three of you to come up and own it.",
        end: true,
      },
      tips: {
        text: "Shoes off, water in hand, and start near the side. The front will find you when it is ready.",
        end: true,
      },
      quiet: {
        text: "At sunset. Half an hour, nothing but slow chords. I have seen poker players hold hands.",
        end: true,
      },
      wrap: {
        text: "This is the good part, I have to go! Come down!",
        end: true,
      },
    },
  },

  rideshare_driver: {
    voice: {
      hello: {
        text: "Strip rides, this is Dez. The car is clean, the air is cold, and I know every light on this road. Where to?",
        choices: [
          { label: "Up the Strip, please", next: "strip", rapport: 2 },
          { label: "What does it cost?", next: "fare", rapport: 1 },
          { label: "Send a car", next: "dispatch", rapport: 3, effect: { unlockRideshare: true, openStripDispatch: true } },
        ],
      },
      strip: {
        text: "Luxor, Excalibur, the Bellagio fountains or downtown to Circa. Every stop shows its fare before you say yes. Shall I pull around?",
        choices: [
          { label: "Yes, come and get me", next: "dispatch", rapport: 2, effect: { unlockRideshare: true, openStripDispatch: true } },
          { label: "Not just now", next: "later", rapport: 1, effect: { unlockRideshare: true } },
        ],
      },
      fare: {
        text: "Anywhere from a short hop to a small dinner. The fare is beside every stop, and it comes out of your chips. The ride home is always free.",
        choices: [
          { label: "Send the car", next: "dispatch", rapport: 2, effect: { unlockRideshare: true, openStripDispatch: true } },
          { label: "Good to know", next: "later", rapport: 1, effect: { unlockRideshare: true } },
        ],
      },
      dispatch: {
        text: "On my way. Pick your stop on the next screen. I will be the one holding the door.",
        end: true,
      },
      later: {
        text: "No rush. The car is on your phone whenever you want it. I will keep the air on.",
        end: true,
      },
    },
  },
};

/** Fallback voice tree when a contact has no CALL_TREES entry. */
export const FALLBACK_CALL_TREE = {
  voice: {
    hello: {
      text: "Hello, Mandalay Bay. Nobody is at this desk, but the plant is doing well.",
      choices: [
        { label: "Is this the wrong number?", next: "wrong", rapport: 1, egg: "wrong_number" },
        { label: "Can I leave a message?", next: "message", rapport: 1 },
      ],
    },
    wrong: {
      text: "It might be. You were very polite about it, though. Good night.",
      end: true,
    },
    message: {
      text: "Of course. I have written it on a card and leaned it against the plant.",
      end: true,
    },
  },
};

/** The stranger who answers 555-0199. */
export const WRONG_NUMBER_CALL_TREE = {
  voice: {
    hello: {
      text: "Shark Reef, night line. If this is about the humming, we know about the humming.",
      choices: [
        { label: "What humming?", next: "sharks", rapport: 1 },
        { label: "Sorry, wrong number", next: "sorry", rapport: 1 },
        { label: "Is this Carmen?", next: "carmen", rapport: 1 },
      ],
    },
    sharks: {
      text: "It is Susan. She only does it after closing. We think she is happy. Please do not hum back.",
      end: true,
    },
    sorry: {
      text: "That is all right. Nobody ever calls this number on purpose. It was nice to hear a voice. Good night.",
      end: true,
    },
    carmen: {
      text: "No, but she calls here too. She likes to listen to the water. Come and see us in the daytime.",
      end: true,
    },
  },
};
