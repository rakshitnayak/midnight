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
