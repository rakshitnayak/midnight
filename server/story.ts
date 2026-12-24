export const chapters = [
  [
    "The Discovery",
    "At midnight, the study door gave way. Victor Blackwood lay across his desk, one hand curled around a broken watch. The storm has cut off the road and the telephone wire is down. At first light the causeway opens, and six guests will be free to leave.",
    "Exchange your confidential reports. Search the entrance, study and library. Open the drawer and question two guests.",
  ],
  [
    "Everyone Has a Secret",
    "A second will. A familiar signature. Somewhere above you, a woman starts to laugh, then stops abruptly. Dinner is still laid for seven.",
    "Search upstairs and the dining hall. Read the diary, then complete the first round of interviews with all six.",
  ],
  [
    "The Missing Evidence",
    "The cook swears she sent up a full tray. One glass is missing. Through the kitchen door you can see a line of muddy prints dissolving in the rain.",
    "Search the kitchen, cellar and garden. Open the safe and press three guests about their secrets.",
  ],
  [
    "The Betrayal",
    "Victor had ears in every room. Behind the library shelves a motor is turning, winding the last hour of his life onto wax.",
    "Enter the secret chamber through the library. Recover the recording and press the remaining guests.",
  ],
  [
    "The Final Accusation",
    "Headlamps sweep the windows. The first car is waiting. Before you sign a warrant, check the last dispatch and take a final statement.",
    "Decode the dispatch in the study and ask at least one guest about the recording. Each detective must file a verdict.",
  ],
];
export const rooms = [
  "Grand entrance",
  "Private study",
  "Library",
  "Dining hall",
  "Guest bedrooms",
  "Kitchen",
  "Wine cellar",
  "Garden",
  "Secret chamber",
];
export const unlock = [1, 1, 1, 2, 2, 3, 3, 3, 4];
export const confidential = [
  "Constable’s notebook • Victor always set his watch seven minutes FAST. His drawer combination is the actual time the watch broke, in four figures on a 12-hour clock.",
  "Coroner’s telegram • The watch broke at the moment of collapse. The minute hand is missing, but its imprint on Victor’s palm reads 11:49. The blue around his lips suggests a fast poison.",
];
export const motives = [
  "Inherit the estate",
  "Conceal theft from the relief fund",
  "Avenge a brother’s death",
  "Hide an affair",
  "Prevent eviction",
  "Silence a malpractice claim",
];
export const suspects = [
  [
    "Evelyn Blackwood",
    "The widow",
    "“I was playing Chopin in the drawing room from half past eleven. Ask anyone. I never missed a bar.”",
    "“Yes, it was a player piano. I slipped upstairs with Arthur. Victor meant to divorce me. We were photographing his new will when the flash blew.”",
    "“That clink? Victor never drank from crystal. A silver cup, even for water. An old superstition.”",
  ],
  [
    "Julian Blackwood",
    "The heir",
    "“Out smoking in the garden. Alone. Father cut off my allowance last week, if that’s what you’re asking.”",
    "“I pawned his watch last month. The one you found is a cheap copy. Tom caught me climbing back in at twenty to twelve. We argued until the bell.”",
    "“That voice counting? I used to hear it every payday, through the wall of the accounts office.”",
  ],
  [
    "Clara Finch",
    "The secretary",
    "“I took dictation until eleven thirty. Then I typed in the library until midnight. The keys carry beautifully down that corridor.”",
    "“Those transfers bear my initials because I filed them. Victor signed every one. I never went near the drinks trolley.”",
    "“I said ‘balance’, not ‘bell’. …You didn’t say which part you played, did you?”",
  ],
  [
    "Arthur Vale",
    "The physician",
    "“I was in the blue bedroom, attending a migraine. Victor threatened to report me over a prescription. Perfectly routine.”",
    "“Evelyn and I intend to marry. We used my timed camera to copy the will. Look at the mirror. Both of us are in it.”",
    "“The first gasp follows the sip by seconds. Whoever served that cup knew just when he would drink.”",
  ],
  [
    "Agnes Reed",
    "The housekeeper",
    "“I was polishing silver in the kitchen. He gave me notice this morning. Thirty years, and I get a week to pack.”",
    "“Tom is my son. I hid his muddy coat. I left a clean silver cup on the hatch at 11:37 and watched someone in grey collect it.”",
    "“I know the sound of that hatch. The spring squeals twice when it opens from the accounts side.”",
  ],
  [
    "Tom Reed",
    "The groundskeeper",
    "“I tended the generator all night. Victor let my brother die in the mill fire. Don’t mistake grief for guilt.”",
    "“I cut the phone line to stop Victor calling the police on Julian. We were fighting by the fountain when the study bell rang.”",
    "“That ticking isn’t a clock. It’s the automatic carriage on the secretary’s new machine.”",
  ],
];
export const questions = [
  "Where were you before midnight?",
  "What have you kept from us?",
  "What did you hear on the cylinder?",
];
export type Clue = {
  optional?: boolean;
  room: number;
  chapter: number;
  title: string;
  body: string;
  puzzle?: [string, string, string];
};
export const clues: Clue[] = [
  {
    room: 0,
    chapter: 1,
    title: "Guest register",
    body: "Six signatures. Beside Clara Finch, in the porter’s neat hand, “Grey wool suit, silver swallow pin.” A smear of mud covers the last arrival.",
  },
  {
    room: 1,
    chapter: 1,
    title: "Broken watch",
    body: "The hour hand leans towards twelve. A shard of glass is embedded in the desk. The back is stamped BRASS under a flake of gold paint.",
  },
  {
    room: 2,
    chapter: 1,
    title: "Blotting paper",
    body: "Read in the window glass, the impression spells “Audit at dawn. Bring the mill accounts.” Below it, the outline of a tiny bird.",
  },
  {
    room: 1,
    chapter: 1,
    title: "Locked drawer",
    puzzle: [
      "Four brass wheels. An inscription reads “When my heart stops, set me right.” Compare both confidential reports.",
      "1142",
      "Subtract seven minutes from the imprint time. Keep the hour in 12-hour format.",
    ],
    body: "A new will leaves the estate to the survivors of the mill fire. A pencilled note reads “Evelyn knows. The relief money is gone.”",
  },
  {
    room: 3,
    chapter: 2,
    title: "Place cards",
    body: "Victor’s card is folded around a scrap. “To open the diary, read the beginnings of the four lines on my letter.”",
  },
  {
    room: 4,
    chapter: 2,
    title: "Handwritten letter",
    body: "Even now I see you in the glass.\nVery soon he will know.\nEvery photograph has two sides.\nNever let him see the other.\n— A.",
  },
  {
    room: 4,
    chapter: 2,
    optional: true,
    title: "Flash photograph",
    body: "The blue bedroom mirror catches Evelyn kissing Arthur. Behind them the luminous bedside clock reads 11:41. A sheet of legal paper fills the foreground.",
  },
  {
    room: 4,
    chapter: 2,
    title: "Secret diary",
    puzzle: [
      "The clasp takes four letters. Look for a message in the letter and the place cards.",
      "even",
      "Read the first letter of each line, ignoring the signature.",
    ],
    body: "Evelyn writes “Arthur’s poison case is missing a vial. Victor has a safe below the wine racks. He sets the wheels to the vintages, oldest first, last digits only.”",
  },
  {
    room: 5,
    chapter: 3,
    optional: true,
    title: "Serving hatch",
    body: "Two doors face the kitchen. One leads to the study, the other to accounts. The spring on the accounts door squeals twice. A grey thread is caught in it.",
  },
  {
    room: 7,
    chapter: 3,
    optional: true,
    title: "Muddy coat",
    body: "A pair of wire cutters and Julian’s pawn ticket. Inside the lining is a birth certificate for Thomas Reed, mother Agnes. Neither pocket smells of spirits.",
  },
  {
    room: 6,
    chapter: 3,
    title: "Wine racks",
    body: "Four marked bottles remain. Claret 1918, Madeira 1893, port 1906, champagne 1921. A fifth slot contains a syringe for drawing cork samples.",
  },
  {
    room: 5,
    chapter: 3,
    title: "Silver cup",
    body: "Under the sink, a silver cup with Victor’s crest. A bitter residue matches the missing vial’s label. The decanter is clean. A silver swallow is wedged beneath the rim.",
  },
  {
    room: 6,
    chapter: 3,
    title: "Cellar safe",
    puzzle: [
      "Four digits. The racks hold the numbers. Evelyn knew their order.",
      "3681",
      "Arrange the four years in ascending order and take the units digits.",
    ],
    body: "The relief ledger lists twelve payments to C. Finch’s personal account. Victor has circled them in red. In the margin “Library shelves • shift each letter BACK three. D becomes A.”",
  },
  {
    room: 2,
    chapter: 4,
    title: "Moving bookcase",
    puzzle: [
      "Five letter keys under a brass plate engraved QRUWK. Consult the ledger.",
      "north",
      "Move Q to N, R to O, and continue. Wrap around the alphabet if needed.",
    ],
    body: "The north shelves glide apart. A narrow stair descends to a listening chamber.",
  },
  {
    room: 8,
    chapter: 4,
    title: "Engineer’s card",
    body: "Three switches must be thrown once each. Amber cannot go first. Blue comes immediately before red. Mark them by their initials.",
  },
  {
    room: 8,
    chapter: 4,
    optional: true,
    title: "Automatic typewriter",
    body: "A perforated roll repeats the same paragraph for half an hour, beginning at 11:30. The library keys were playing to an empty chair.",
  },
  {
    room: 8,
    chapter: 4,
    title: "Wax cylinder",
    puzzle: [
      "Enter the three switch initials in playback order. The engineer left instructions.",
      "bra",
      "Blue and red form a pair. Amber cannot precede them.",
    ],
    body: "11:41. Two squeaks. “Your nightcap, sir.” Victor replies “You’ll explain the balance to the police, Miss Finch.” A sip, a gasp, a crash. The bell sounds at 11:42.",
  },
  {
    room: 1,
    chapter: 5,
    title: "Bank dispatch",
    puzzle: [
      "A telegram in reverse. “Account holder HCNIF. Confirm surname to release.”",
      "finch",
      "Read HCNIF from right to left.",
    ],
    body: "The bank confirms Clara alone withdrew the missing funds. The last withdrawal paid for a single passage to Lisbon on tomorrow’s steamer.",
  },
];
export const challenges = [
  [
    "Who turned the pages?",
    "“No one. The music runs on a roll. You may wish to ask Arthur who needed him upstairs.”",
  ],
  [
    "Why were you at the fountain?",
    "“I dropped something. A ticket with the pawnbroker’s address. Tom picked it up before I could.”",
  ],
  [
    "Who heard you typing?",
    "“Agnes did. Ask her. Although I suppose she couldn’t have seen my hands from the kitchen.”",
  ],
  [
    "Whose migraine was it?",
    "“Mine, if you must know. Though the flash from that camera hardly helped.”",
  ],
  [
    "Did you polish all seven cups?",
    "“Only one was silver. I laid it on the hatch. I never saw what went into it.”",
  ],
  [
    "Who cut the line?",
    "“Look at my hands. Yes, those are copper scratches. I was trying to help a fool, not a murderer.”",
  ],
];
export const admissions = [
  "“I found the draft will under his pillow. I knew before dinner I was getting nothing.”",
  "“The ticket was in Tom’s pocket when we parted. The porters can tell you what my debts amount to.”",
  "“The audit was my idea. Or it would have been, if he’d let me settle the books first.”",
  "“That vial was in my bag when I left it in accounts this afternoon. Anyone could have taken it.”",
  "“I saw a glint at the lapel. Silver on grey. I thought it was a brooch.”",
  "“The generator never failed. Listen to the steady hum on any recording of the house.”",
];
export const echoes = [
  "“The piano is still playing when the bell rings. It proves nothing about where I was.”",
  "“Hear the two voices outside? Tom and me. We stopped shouting when we heard that crash.”",
  "“He used my name every day. It doesn’t mean I handed him anything.”",
  "“There is no second glass being poured. Only Victor was meant to drink.”",
  "“That is the accounts spring. I’ve been asking Tom to oil it for weeks.”",
  "“The generator is running steadily. Someone wanted you to think the storm cut that line.”",
];
