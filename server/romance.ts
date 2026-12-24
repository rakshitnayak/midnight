import type { Clue } from "./story.js";
import type { Game } from "./game.js";

// Each row is a simultaneous choice. A missing row denotes a pre-update case.
export type Decisions = (number | null)[][];
export function newDecisions(): Decisions {
  return Array.from({ length: 5 }, () => [null, null]);
}
const same = (row: (number | null)[], i: number) => row.every((v) => v === i);
const complete = (row: (number | null)[]) => row.every((v) => v !== null);
const scenes = [
  {
    location: "The last motorcar",
    title: "A year of silence",
    lines: [
      "A year ago, you waited at a station with two tickets to the coast. Your partner never came. Tonight, in the last car to Blackwood Manor, you find yourselves sharing the back seat.",
      "“I nearly took another car. Then I saw you still wear that ridiculous coat.”",
      "A rose slips from a letter on the seat. It bears your handwriting. You posted it a year ago. Someone has pressed Victor Blackwood’s seal over the broken wax.",
    ],
    prompt: "The car stops. Neither of you reaches for the door.",
    choices: [
      "“I missed you. Every single day.”",
      "“Tell me where you were that morning.”",
      "“Let’s leave the past in this car.”",
    ],
  },
  {
    location: "The empty ballroom",
    title: "The dance we missed",
    lines: [
      "The piano starts by itself. Beneath its keys, a roll of punched paper turns slowly. It’s the waltz you used to practise in the office, stepping round stacks of unsolved cases.",
      "“I remember how it ends. You spin too fast, I catch you, and we both pretend it was an accident.”",
      "Behind the mirrored wall, someone shifts their weight. A white glove slips away through a gap in the velvet curtains.",
    ],
    prompt: "There’s time for one turn of the music.",
    choices: [
      "“Dance with me. Let them watch.”",
      "“Cover the door. I’ll check the mirror.”",
      "“Let’s follow that glove.”",
    ],
  },
  {
    location: "The glasshouse",
    title: "What the fire takes",
    lines: [
      "The trail ends in the glasshouse. Someone is feeding your missing letters to a brazier. A maid in a single white glove backs away, clutching a dispatch book. Her name is stitched on the cuff. Nell.",
      "“Those are our letters. Look at the dates. He kept every one.”",
      "Glass shatters overhead. A beam comes down between you. The maid bolts for the side gate, the book still under her arm.",
    ],
    prompt: "The roof is giving way. What do you reach for?",
    choices: [
      "“Give me your hand!”",
      "“I’ll get the letters!”",
      "“Wait! You’re safe with us.”",
    ],
  },
  {
    location: "The listening wall",
    title: "The price of a voice",
    lines: [
      "A brass speaking tube runs behind the library shelves. A voice scratches through the plaster. It’s Victor, dictating orders a year ago. “Separate the detectives. Together they’ll find out what I did at the mill.”",
      "“We spent a year blaming each other. He only had to pay for a few stamps.”",
      "The machine is winding an old recording onto a fresh spool. A second track holds a private confession, whispered into a telephone the night before the train. A lever will cut that track. A bell will summon the press at the gate.",
    ],
    prompt: "The old spool will be filed with the mill inquiry.",
    choices: [
      "“Our confession stays between us.”",
      "“Keep it intact for the inquest.”",
      "“Let the whole county hear him.”",
    ],
  },
  {
    location: "The front steps",
    title: "The first train out",
    lines: [
      "The rain stops. Two train tickets lie on the hall table, dry inside a folded newspaper. The departure is circled in pencil. It’s the journey you never took.",
      "“When we walk down those steps, I need to know if I should wait for you.”",
      "Outside, a driver starts his engine. The warrant is still unsigned. For the first time tonight, the next words are entirely yours.",
    ],
    prompt: "After the warrant, what do you want?",
    choices: [
      "“Kiss me when this is over.”",
      "“Take the train with me. Let’s go slowly.”",
      "“I want you as my partner on the next case.”",
    ],
  },
];
const soloReplies = [
  [
    "“I still look for you every time I get off a train.”",
    "“Waterloo. I kept the ticket. Look.”",
    "“All right. From here on, just the case.”",
  ],
  [
    "“Only if you promise to lead this time.”",
    "“Go. Nobody gets past me.”",
    "“There, by the stairs. I’ll take the other side.”",
  ],
  [
    "“Hold tight. On three!”",
    "“I’ve got Nell. Meet us outside!”",
    "“Nell, follow my voice. The door’s here.”",
  ],
  [
    "“Pass me the blade. Just those few seconds.”",
    "“Then we seal it together.”",
    "“Even the part about us? All right. Ring twice.”",
  ],
  [
    "“Yes. Under the clock, where I meant to meet you.”",
    "“One stop at a time. I’d like that.”",
    "“Partners. I’ll bring the coffee.”",
  ],
];

function consequences(rows: Decisions) {
  const [car, dance, fire, record, last] = rows;
  const letters = fire.includes(1),
    witness = fire.includes(2);
  const privateTrack = record.includes(0),
    press = same(record, 2);
  const candid = car.includes(1) || same(car, 0);
  const close = same(car, 0) || same(dance, 0) || fire.includes(0);
  const trust = [
    candid,
    !dance.includes(2) || same(dance, 2),
    fire.includes(0) || (letters && witness),
    privateTrack || same(record, 1),
    !last.includes(2) || same(last, 2),
  ];
  const answers = [
    same(car, 0)
      ? "For a moment your foreheads touch. You feel the catch in each other’s breathing. Then the front doors fly open. Someone screams from the study."
      : car.includes(1)
        ? "You compare tickets by the dashboard light. One says Victoria. The other, Waterloo. You both waited until dark. Somebody changed the station."
        : same(car, 2)
          ? "Two strangers step out into the rain. The chauffeur pockets the envelope as soon as you turn your backs."
          : "One of you keeps the rose. The other takes the envelope. You walk up to the house with a careful inch of air between you.",
    same(dance, 0)
      ? "This time you catch each other. In the mirror, just above your partner’s shoulder, you see a maid slide a stack of envelopes into her apron. She flees towards the glasshouse."
      : dance.includes(1)
        ? "A little silvered glass comes loose. Through the spyhole you see a maid hurrying to the garden. Folded into the frame is a receipt for redirecting two detectives’ post."
        : same(dance, 2)
          ? "You corner the maid at the stairs. “Nell,” she whispers. “My name is Nell. Please don’t let him burn the book.” She runs towards the glasshouse."
          : "The hand offered for a dance falls back to its side. You follow a trail of wet footprints instead. At the garden door lies one white glove.",
    letters && witness
      ? "One of you pulls the letters clear while the other gets Nell outside. She opens her book. Victor paid her to switch the stations in your notes. Two initials sign every payment."
      : witness
        ? "Nell makes it out with the dispatch book. “I switched the stations,” she admits. “He said I’d lose my job.” Through the glass you watch a year of letters turn to ash."
        : letters
          ? "You rescue one scorched letter. “I’ll wait at Victoria, even if I have to buy the station.” Someone has crossed out the name in different ink. Nell disappears with the book."
          : "You pull each other through the doorway and fall together into the wet grass. A hand stays at your cheek until your breathing slows. The letters burn. Nell is gone.",
    privateTrack
      ? "The blade clicks. You save the orders against Victor and cut away the whispered confession. Your partner puts the sliver of wax in your palm. “That part I can tell you myself.”"
      : press
        ? "You ring the bell twice. A reporter takes down every word, including the confession. Out on the drive, a passenger quietly asks for the first car."
        : "The old recording goes into an evidence bag, sealed with both your signatures. Only a magistrate can open it now. A second machine behind the shelves is still turning.",
    same(last, 0)
      ? "“Then come back to me.” The promise hangs between you as you turn towards the study. There is one last name to put on paper."
      : last.includes(2)
        ? "The tickets stay on the table. You straighten each other’s collars, an old ritual before a difficult arrest. “One more case, then.”"
        : "Neither ticket goes back on the table. You each tuck one inside your coat. “Same platform this time,” your partner says.",
  ];
  return {
    letters,
    witness,
    privateTrack,
    press,
    candid,
    close,
    trust,
    answers,
  };
}
export function chapterScene(g: Game, me: number) {
  if (!g.decisions || !g.start) return null;
  const i = g.chapter - 1,
    rows = g.decisions,
    row = rows[i],
    base = scenes[i];
  const c = consequences(rows),
    partner = g.players[1 - me];
  const lines = [...base.lines];
  if (me === 1) {
    lines[1] = [
      "“I put this coat on because you once said it made me look like trouble. Apparently I still care what you think.”",
      "“I used to miss that last step on purpose. Did you know?”",
      "“That blue envelope. I wrote it the morning I thought you’d left me.”",
      "“Do you know how many times I walked past your door, trying to work up the nerve to knock?”",
      "“There are two places I could go this morning. I only want the one where you’ll be.”",
    ][i];
    if (i === 0)
      lines[2] =
        "A rose slips from the envelope between you. You recognise the handwriting you searched for in the morning post. Victor Blackwood’s seal covers a tear in the flap.";
  }
  if (i === 1) {
    if (rows[0].includes(1))
      lines[0] =
        "Victoria. Waterloo. Those two station names follow you into the ballroom. " +
        lines[0];
    if (same(rows[0], 2))
      lines[1] =
        "“No questions about last year. Understood. But that envelope has gone missing, and so has the chauffeur.”";
  }
  if (i === 2)
    lines[0] =
      (same(rows[1], 0)
        ? "Your pulse is still keeping time with the waltz. "
        : rows[1].includes(1)
          ? "The receipt leads to a delivery entrance. "
          : "A trail of mud crosses the terrace. ") + lines[0];
  if (i === 3)
    lines[0] =
      (c.witness
        ? "Nell shows you where to put your ear. "
        : c.letters
          ? "On the back of the letter, a sketch marks a loose brick. "
          : "A draught stirs the ashes on your cuffs. ") + lines[0];
  if (i === 4) {
    lines[0] =
      (c.witness
        ? "Nell has left you a gift. "
        : c.letters
          ? "You recognise the scorched handwriting on the note. "
          : "The chauffeur nods, ashamed. “I owed you these.” ") + lines[0];
    if (c.press)
      lines[2] =
        "The morning press is already outside. Someone is trying to leave early. You have one conversation left before you sign the warrant.";
    if (c.privateTrack && !me)
      lines[1] =
        "“Here’s what I said on that telephone. I would have gone anywhere with you. I still would, if you asked.”";
  }
  if (i === 4 && c.privateTrack && me === 1)
    lines[1] =
      "“I kept your number beside the telephone for a year. Tonight I finally get to ask you in person.”";
  const history = rows.flatMap((r, j) =>
    complete(r)
      ? [
          {
            title: scenes[j].title,
            chapter: j + 1,
            outcome: c.answers[j],
            lines: r.map((n, seat) =>
              g.solo && seat === 1
                ? soloReplies[j][r[0]!]
                : scenes[j].choices[n!],
            ),
            trust: c.trust[j],
          },
        ]
      : [],
  );
  return {
    ...base,
    lines,
    history,
    partner: partner.name,
    choice: row[me],
    ready: row[1 - me] !== null,
    resolved: complete(row),
    trust: history.filter((h) => h.trust).length,
  };
}
export function epilogue(g: Game, solved: boolean) {
  if (!g.decisions) return null;
  const c = consequences(g.decisions),
    last = g.decisions[4];
  const united = c.trust.filter(Boolean).length >= 3;
  const names = g.players.map((p) => p.name).join(" & ");
  const [title, text] = same(last, 0)
    ? c.close && united
      ? [
          "The long way home",
          "At the station you kiss, slowly at first, then with a year’s worth of impatience. The train leaves without you. Neither of you notices until the porter starts laughing.",
        ]
      : [
          "The first kiss",
          "You meet under the station clock. “Still yes?” Two nods, a brief kiss, a nervous laugh. You buy breakfast and start with the questions you were afraid to ask.",
        ]
    : last.includes(2)
      ? united
        ? [
            "Two names on the door",
            "Six weeks later, a sign goes up above a little office on the Strand. Inside are two desks, a terrible kettle and an agreement that no letter will ever go unanswered.",
          ]
        : [
            "Separate platforms",
            "You agree to stay colleagues. For now the assignments come separately. In December a postcard arrives asking if you still remember the steps to that waltz.",
          ]
      : c.letters
        ? [
            "The letters we kept",
            "On the train you take turns reading the rescued pages. At the last stop you start a new letter together, dated today. It begins, “Dear us, a year from now…”",
          ]
        : [
            "A second first date",
            "The train carries you to the sea. You trade a year of imagined conversations for a single real one over hot coffee. By the time the cups are empty, a second date is in the diary.",
          ];
  const inquiry = c.witness
    ? c.press
      ? "Nell steps forward in front of the cameras. Her dispatch book forces a public inquiry into the mill fire."
      : "Nell testifies in private. Her book clears both your names and reopens the mill inquiry."
    : c.letters
      ? "The postmarks win you a hearing. Without Nell, the search for the mill’s missing witnesses continues."
      : "With the letters gone and Nell missing, the mill inquiry is shelved. A single white glove arrives at your office in November.";
  return {
    title,
    text,
    names,
    inquiry,
    twist:
      !solved && c.witness && !c.press
        ? "Nell spots the fugitive’s name on a passenger list and alerts the harbour police. Your failed warrant gets a second chance."
        : null,
  };
}

// Optional corroboration left behind by the glasshouse rescue.
export function gardenLead(g: Game): Clue[] {
  const fire = g.decisions?.[2];
  if (!fire || !complete(fire)) return [];
  const witness = fire.includes(2);
  if (!witness && !fire.includes(1)) return [];
  return [
    {
      chapter: 3,
      room: 7,
      optional: true,
      title: witness ? "Nell’s dispatch book" : "Scorched envelope",
      body: witness
        ? "Between Victor’s payments, a hurried entry in Nell’s hand. “11:39. Miss Finch sent me to collect the post from the hatch. Saw her turn a little blue bottle upside down over the silver cup.”"
        : "Your letter was hidden in a second envelope. On its back, in the secretary’s hand, a list of relief payments and the fare for a one-way passage to Lisbon. The two totals match exactly.",
    },
  ];
}
