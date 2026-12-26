import {
  chapters,
  rooms,
  unlock,
  confidential,
  suspects,
  questions,
  clues,
  motives,
  challenges,
  admissions,
  echoes,
} from "./story.js";
import { gardenLead, chapterScene, epilogue, newDecisions } from "./romance.js";
import { randomUUID } from "node:crypto";
export function check(
  ok: unknown,
  msg = "That action is unavailable.",
): asserts ok {
  if (!ok) throw Error(msg);
}
export const clean = (x: unknown, n = 300) =>
  typeof x === "string" ? x.trim().slice(0, n) : "";
type Vote = { who: number; why: number; proof: number[] };
export function player(d: any) {
  const name = clean(d.name, 24);
  check(name, "Choose a detective name.");
  return {
    name,
    token: randomUUID(),
    avatar: [0, 1, 2, 3, 4, 5].includes(d.avatar) ? d.avatar : 0,
    bag: [] as number[],
    ratings: Array(6).fill(0) as number[],
    vote: null as Vote | null,
    room: -1,
  };
}
export function create(code: string, d: any) {
  const solo = d.solo === true;
  const lead = player(d);
  const players = [lead];
  if (solo)
    players.push(
      player({
        name: lead.name.toLowerCase() === "rowan" ? "Ellis" : "Rowan",
        avatar: lead.avatar === 0 ? 1 : 0,
      }),
    );
  return {
    code,
    solo,
    players,
    gift: {
      friend: clean(d.friend, 40),
      welcome: clean(d.welcome),
      nickname: clean(d.nickname, 24),
      secret: clean(d.secret),
      end: clean(d.end),
    },
    decisions: newDecisions(),
    chapter: 1,
    start: solo ? Date.now() : 0,
    finish: 0,
    shared: solo ? [-1, -2] : ([] as number[]),
    hints: [] as number[],
    interviews: suspects.map(() => [] as number[]),
    links: [] as string[][],
    chat: [] as { by: number; msg: string }[],
  };
}
export type Game = ReturnType<typeof create>;
export function invitation(g: Game) {
  check(!g.solo, "This is a solo investigation.");
  const { friend, welcome, nickname } = g.gift;
  return { friend, welcome, nickname, host: g.players[0].name };
}
function progress(g: Game) {
  const found = new Set(g.players.flatMap((p) => p.bag));
  const needed = clues.flatMap((c, i) =>
    c.chapter === g.chapter && !c.optional && !found.has(i)
      ? [
          c.room === 8 && !found.has(13)
            ? "Hidden chamber exhibit " + (i - 13)
            : c.title,
        ]
      : [],
  );
  const missingClues = needed.length;
  const round = [0, 0, 1, 1, 2][g.chapter - 1],
    interviews = [2, 6, 3, 6, 1][g.chapter - 1],
    left = interviews - g.interviews.filter((a) => a.length > round).length;
  if (left > 0)
    needed.push(
      left +
        " more " +
        ["alibi", "follow-up", "final"][round] +
        " interview(s)",
    );
  if (g.shared.filter((i) => i < 0).length < 2)
    needed.push("Share both reports");
  if (g.decisions?.[g.chapter - 1].includes(null))
    needed.unshift(g.solo ? "Finish the scene" : "Finish the scene together");
  const total =
    clues.filter((c) => c.chapter === g.chapter && !c.optional).length +
    interviews +
    (g.chapter === 1 && !g.solo ? 2 : 0);
  const reportsLeft = 2 - g.shared.filter((i) => i < 0).length;
  return {
    remaining: needed,
    tasks: {
      total,
      done: total - missingClues - Math.max(left, 0) - reportsLeft,
      round,
      interviewsLeft: Math.max(left, 0),
    },
  };
}
function result(g: Game) {
  const votes = (g.solo ? g.players.slice(0, 1) : g.players).map(
    (p) => p.vote!,
  );
  const points = votes.map(
    (v) =>
      Number(v.who === 2) * 25 +
      Number(v.why === 1) * 15 +
      v.proof.filter((i) => [11, 12, 15, 16, 17, 18].includes(i)).length * 5,
  );
  const minutes = Math.ceil((g.finish - g.start) / 60000);
  const discovery = new Set(g.players.flatMap((p) => p.bag));
  const bonus =
    Math.min(discovery.size, clues.length) +
    3 * [...discovery].filter((i) => clues[i]?.puzzle).length +
    Math.max(0, 14 - Math.max(0, minutes - 45)) -
    g.hints.length * 3;
  const title = points.every((p) => p === 50)
    ? "Justice at dawn"
    : votes.every((v) => v.who === 2)
      ? "A fragile warrant"
      : !g.solo && votes[0].who !== votes[1].who
        ? "A divided house"
        : "The empty berth";
  const ending =
    title === "Justice at dawn"
      ? "Clara surrenders her ticket. By spring the mill families have their money back."
      : title === "A fragile warrant"
        ? "You detain Clara, but gaps in the case give her counsel a chance to bury the ledger."
        : title === "A divided house"
          ? "While you argue, a grey figure slips into the first car."
          : "The wrong guest leaves in handcuffs. In Lisbon, a woman burns a silver-grey suit.";
  return {
    romance: epilogue(
      g,
      votes.every((v) => v.who === 2),
    ),
    title,
    ending,
    minutes,
    scores: points.map((x) => x + bonus),
    votes,
    truth:
      "Clara Finch stole from the mill relief fund. Facing a dawn audit, she set the automatic typewriter running, collected the silver cup through the accounts hatch and poisoned Victor’s nightcap. The swallow pin ties her to the cup. The cylinder places her beside him at 11:41, and the ledger and bank dispatch prove why. Tom cut the line to protect Julian, unwittingly buying Clara time.",
    secret: g.gift.secret,
    end: g.gift.end,
  };
}
export function view(g: Game, me: number, online: boolean[]) {
  const p = g.players[me],
    visible = [...new Set([...p.bag, ...g.shared, -1 - me])];
  return {
    inviteOrigin: process.env.PUBLIC_URL || "",
    code: g.code,
    solo: !!g.solo,
    me,
    start: g.start,
    chapter: g.chapter,
    scene: chapterScene(g, me),
    story: chapters[g.chapter - 1],
    ...progress(g),
    chat: g.chat,
    links: g.links,
    ratings: p.ratings,
    shared: g.shared,
    motives,
    rooms: rooms.map((name, i) => ({
      name,
      open:
        unlock[i] <= g.chapter &&
        (i !== 8 || g.players.some((x) => x.bag.includes(13))),
    })),
    players: g.players.map(({ name, avatar, room, vote }, i) => ({
      name,
      avatar,
      room,
      voted: !!vote,
      online: online[i],
    })),
    reports: visible
      .filter((i) => i < 0)
      .map((id) => ({ id, body: confidential[-1 - id] })),
    objects: [...clues, ...gardenLead(g)].flatMap(
      ({ chapter, title, room, puzzle, body, optional }, id) =>
        chapter <= g.chapter &&
        (room !== 8 || g.players.some((x) => x.bag.includes(13)))
          ? [
              {
                id,
                title,
                required: chapter === g.chapter && !optional,
                room,
                body: visible.includes(id) ? body : null,
                lock: puzzle?.[0],
                hint: g.hints.includes(id) ? puzzle?.[2] : null,
                found: g.players.some((x) => x.bag.includes(id)),
              },
            ]
          : [],
    ),
    guests: suspects.map(([name, role, ...answers], i) => ({
      name,
      role,
      lines: g.interviews[i].map((branch, j) => {
        if (!branch) return [questions[j], answers[j]];
        if (j === 0) return challenges[i];
        if (j === 1)
          return ["Confront with evidence", admissions[i] + " " + answers[j]];
        return ["Play the recording", echoes[i]];
      }),
      ask:
        [1, 2, 5][g.interviews[i].length] <= g.chapter
          ? [
              questions[g.interviews[i].length],
              [
                challenges[i][0],
                "Confront with evidence",
                "Play the recording",
              ][g.interviews[i].length],
            ]
          : [],
    })),
    result: g.finish ? result(g) : null,
  };
}
export type State = ReturnType<typeof view>;
export function act(g: Game, me: number, d: any) {
  const p = g.players[me],
    id = d.id,
    s = view(g, me, []);
  check(g.start && !g.finish);
  if (d.id !== undefined) check(Number.isInteger(id));
  if (d.type === "vote")
    check(Number.isInteger(d.who) && Number.isInteger(d.why));
  const obj = s.objects.find((x) => x.id === id);
  switch (d.type) {
    case "choose": {
      const row = g.decisions?.[g.chapter - 1];
      check(
        row &&
          d.chapter === g.chapter &&
          row[me] === null &&
          [0, 1, 2].includes(d.choice),
        "Your decision is already sealed.",
      );
      row[me] = d.choice;
      // Rowan follows the lead, but gets Nell out if the detective saves the letters.
      if (g.solo) row[1] = g.chapter === 3 && d.choice === 1 ? 2 : d.choice;
      break;
    }
    case "enter":
      check(id === -1 || s.rooms[id]?.open);
      p.room = id;
      break;
    case "inspect":
    case "hint": {
      check(obj && obj.room === p.room);
      const lock = clues[id]?.puzzle;
      if (d.type === "hint") {
        check(lock && !obj.found);
        if (!g.hints.includes(id)) g.hints.push(id);
        break;
      }
      if (lock && !obj.found)
        check(
          clean(d.answer).toLowerCase() === lock[1],
          "The lock holds. Try another answer.",
        );
      if (!p.bag.includes(id)) p.bag.push(id);
      if (g.solo && !g.shared.includes(id)) g.shared.push(id);
      break;
    }
    case "share":
      check(id === -1 - me || p.bag.includes(id));
      if (!g.shared.includes(id)) g.shared.push(id);
      break;
    case "ask":
      check(
        s.guests[id]?.ask.length && d.round === g.interviews[id].length,
        "Review the latest statement.",
      );
      g.interviews[id].push(d.branch ? 1 : 0);
      break;
    case "rate":
      check(
        s.guests[id] &&
          Number.isInteger(d.value) &&
          d.value >= 0 &&
          d.value <= 100,
      );
      p.ratings[id] = d.value;
      break;
    case "link": {
      const names = [
        ...suspects.map((x) => x[0]),
        ...motives,
        ...s.objects.filter((x) => g.shared.includes(x.id)).map((x) => x.title),
        "11:30",
        "11:41",
        "11:42",
        "Midnight",
      ];
      check(names.includes(d.a) && names.includes(d.b) && d.a !== d.b);
      const idx = g.links.findIndex((l) => l.includes(d.a) && l.includes(d.b));
      if (idx < 0) g.links.push([d.a, d.b]);
      else g.links.splice(idx, 1);
      break;
    }
    case "chat": {
      const msg = clean(d.msg, 500);
      check(msg);
      g.chat.push({ by: me, msg });
      g.chat = g.chat.slice(-200);
      break;
    }
    case "next":
      check(!s.remaining.length && g.chapter < 5 && d.chapter === g.chapter);
      g.chapter++;
      break;
    case "vote":
      check(
        g.chapter === 5 &&
          !s.remaining.length &&
          !p.vote &&
          s.guests[d.who] &&
          motives[d.why] &&
          Array.isArray(d.proof) &&
          d.proof.length === 2 &&
          new Set(d.proof).size === 2 &&
          d.proof.every((i: number) =>
            s.objects.some((x) => x.id === i && x.body),
          ),
      );
      p.vote = { who: d.who, why: d.why, proof: d.proof };
      if (g.solo || g.players.every((x) => x.vote)) g.finish = Date.now();
      break;
    default:
      check(false);
  }
}
