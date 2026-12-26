import test from "node:test";
import assert from "node:assert/strict";
import { act, create, player, view } from "./game";
import { clues } from "./story";
function pair() {
  const g = create("ABCDEF", { name: "A", secret: "private dedication" });
  g.players.push(player({ name: "B" }));
  g.start = Date.now();
  return g;
}
test("private reports, future clues and gift are withheld", () => {
  const g = pair();
  const a = view(g, 0, []),
    b = view(g, 1, []);
  assert.notEqual(a.reports[0].body, b.reports[0].body);
  assert.equal(a.objects.length, 4);
  for (const hidden of [
    g.players[1].token,
    "private dedication",
    clues[3].body,
    clues[12].title,
    b.reports[0].body,
  ])
    assert(!JSON.stringify(a).includes(hidden));
  assert.throws(() => act(g, 1, { type: "share", id: -1 }));
  assert.throws(() => act(g, 1, { type: "enter", id: 8 }));
  assert.throws(() => act(g, 0, { type: "next", chapter: 1 }));
});
test("a wrong answer cannot collect evidence, hints charge once", () => {
  const g = pair();
  act(g, 0, { type: "enter", id: 1 });
  assert.throws(() => act(g, 0, { type: "inspect", id: 3, answer: "1149" }));
  assert.deepEqual(g.players[0].bag, []);
  for (let i = 0; i < 2; i++) act(g, 0, { type: "hint", id: 3 });
  assert.deepEqual(g.hints, [3]);
});
test("all chapters, disagreement and perfect ending", () => {
  const g = pair();
  for (let i = 0; i < 2; i++) act(g, i, { type: "share", id: -1 - i });
  for (let chapter = 1; chapter <= 5; chapter++) {
    for (let i = 0; i < 2; i++)
      act(g, i, { type: "choose", chapter, choice: 0 });
    clues.forEach((c, id) => {
      if (c.chapter !== chapter) return;
      const me = id % 2;
      act(g, me, { type: "enter", id: c.room });
      act(g, me, { type: "inspect", id, answer: c.puzzle?.[1] });
      act(g, me, { type: "share", id });
    });
    if ([1, 3, 5].includes(chapter))
      for (let id = 0; id < 6; id++)
        act(g, 0, { type: "ask", id, round: (chapter - 1) / 2 });
    if (chapter < 5) act(g, 1, { type: "next", chapter });
  }
  const vote = { type: "vote", who: 2, why: 1, proof: [12, 16] };
  act(g, 0, vote);
  assert.equal(view(g, 1, []).result, null);
  assert.throws(() => act(g, 0, vote));
  const split = structuredClone(g);
  act(split, 1, { ...vote, who: 4 });
  assert.equal(view(split, 0, []).result?.title, "A divided house");
  act(g, 1, vote);
  assert.deepEqual(view(g, 1, []).result?.scores, [100, 100]);
});
test("choices stay private until both detectives lock in, survive reload and cannot be changed", () => {
  const g = pair();
  act(g, 0, { type: "choose", chapter: 1, choice: 1 });
  assert.equal(view(g, 1, []).scene?.choice, null);
  assert.equal(view(g, 1, []).scene?.history.length, 0);
  assert.equal(view(JSON.parse(JSON.stringify(g)), 0, []).scene?.choice, 1);
  for (const choice of [0, 1, 2])
    assert.throws(() => act(g, 0, { type: "choose", chapter: 1, choice }));
  assert.throws(() => act(g, 1, { type: "choose", chapter: 2, choice: 1 }));
  act(g, 1, { type: "choose", chapter: 1, choice: 2 });
  assert.match(view(g, 0, []).scene!.history[0].outcome, /Waterloo/);
  g.chapter = 2;
  assert.match(view(g, 0, []).scene!.lines[0], /Victoria/);
});
test("past choices affect the inquiry and mutual consent controls the romantic ending", () => {
  const g = pair();
  g.chapter = 5;
  g.finish = Date.now();
  for (const p of g.players) p.vote = { who: 0, why: 0, proof: [1, 2] };
  g.decisions = [
    [0, 0],
    [0, 0],
    [1, 2],
    [0, 1],
    [0, 0],
  ];
  const end = () => view(g, 1, []).result!.romance!;
  assert.equal(end().title, "The long way home");
  assert.ok(end().twist);
  g.decisions[4] = [0, 2];
  assert(!end().text.includes("kiss"));
  g.decisions[2] = [1, 1];
  assert.equal(end().twist, null);
  g.decisions[4] = [1, 1];
  assert.equal(end().title, "The letters we kept");
  g.decisions[2] = [0, 0];
  assert.equal(end().title, "A second first date");
});
test("existing pre-romance cases can continue without a new gate", () => {
  const g = pair();
  Reflect.deleteProperty(g, "decisions");
  assert.equal(view(g, 0, []).scene, null);
  assert(!view(g, 0, []).remaining.includes("Finish the scene together"));
});
test("glasshouse choices change the evidence available to both detectives", () => {
  const g = pair();
  g.chapter = 3;
  act(g, 0, { type: "choose", chapter: 3, choice: 2 });
  assert(!view(g, 1, []).objects.some((x) => x.id === 18));
  act(g, 1, { type: "choose", chapter: 3, choice: 1 });
  act(g, 0, { type: "enter", id: 7 });
  act(g, 0, { type: "inspect", id: 18 });
  assert.match(view(g, 0, []).objects.at(-1)!.body!, /11:39/);
  assert.equal(view(g, 1, []).objects.at(-1)!.body, null);
  act(g, 0, { type: "share", id: 18 });
  assert.match(view(g, 1, []).objects.at(-1)!.body!, /11:39/);
});

import { epilogue } from "./romance";
test("all 59,049 choice paths respect the final mutual decision", () => {
  const g = pair();
  const endings = new Set<string>();
  for (let index = 0; index < 3 ** 10; index++) {
    let value = index;
    for (const row of g.decisions) {
      row[0] = value % 3;
      row[1] = Math.floor(value / 3) % 3;
      value = Math.floor(value / 9);
    }
    const last = g.decisions[4];
    const ending = epilogue(g, true)!;
    endings.add(ending.title);
    assert.equal(
      /\bkiss\b/i.test(ending.text),
      last.every((v) => v === 0),
    );
    assert.equal(
      ["Two names on the door", "Separate platforms"].includes(ending.title),
      last.includes(2),
    );
    assert.equal(
      ["The letters we kept", "A second first date"].includes(ending.title),
      last.includes(1) && !last.includes(2),
    );
    assert.equal(
      !!epilogue(g, false)?.twist,
      g.decisions[2].includes(2) && !g.decisions[3].every((v) => v === 2),
    );
  }
  assert.equal(endings.size, 6);
});

for (const [path, ending] of [
  ["00000", "The long way home"],
  ["22220", "The first kiss"],
  ["11111", "The letters we kept"],
  ["00001", "A second first date"],
  ["00002", "Two names on the door"],
  ["22222", "Separate platforms"],
]) {
  test("solo case through " + ending, () => {
    let g = create("ABCDEF", { solo: true, name: "Rowan" });
    const state = () => view(g, 0, [true, false]);
    assert.equal(state().reports.length, 2);
    assert.notEqual(state().players[1].name, "Rowan");
    for (let chapter = 1; chapter <= 5; chapter++) {
      const choose = {
        type: "choose",
        chapter,
        choice: Number(path[chapter - 1]),
      };
      act(g, 0, choose);
      g = JSON.parse(JSON.stringify(g));
      assert.ok(state().scene?.resolved);
      assert.throws(() => act(g, 0, choose));
      for (const [id, c] of clues.entries()) {
        if (c.chapter !== chapter) continue;
        act(g, 0, { type: "enter", id: c.room });
        act(g, 0, { type: "inspect", id, answer: c.puzzle?.[1] });
        assert.ok(state().shared.includes(id));
      }
      if (chapter % 2)
        for (let id = 0; id < 6; id++)
          act(g, 0, { type: "ask", id, round: (chapter - 1) / 2 });
      if (chapter < 5) act(g, 0, { type: "next", chapter });
    }
    const wrong = path === "22222";
    act(g, 0, { type: "vote", who: wrong ? 0 : 2, why: 1, proof: [12, 16] });
    const result = state().result!;
    assert.equal(result.romance?.title, ending);
    assert.equal(result.title, wrong ? "The empty berth" : "Justice at dawn");
    assert.equal(result.votes.length, 1);
    assert.deepEqual(result.scores, [wrong ? 75 : 100]);
  });
}

test("guide follows shared objectives and excludes optional clues", () => {
  const g = pair();
  const guide = () => view(g, 1, []);
  assert.equal(guide().tasks.total, 8);
  for (const i of [0, 1]) act(g, i, { type: "share", id: -1 - i });
  act(g, 0, { type: "enter", id: 0 });
  act(g, 0, { type: "inspect", id: 0 });
  act(g, 0, { type: "ask", id: 0, round: 0 });
  assert.equal(guide().tasks.done, 4);
  assert.equal(guide().tasks.interviewsLeft, 1);
  assert.equal(guide().objects.find((x) => x.required && !x.found)?.id, 1);
  g.chapter = 2;
  assert.equal(guide().objects.find((x) => x.id === 6)?.required, false);
  assert.equal(guide().tasks.interviewsLeft, 5);
});
