import { clues } from "./story";
import type { State } from "./game";
import test from "node:test";
import { io } from "socket.io-client";
import { MongoClient } from "mongodb";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const routes = [
  ["romance", "00000", "00000", "The long way home", 5, "Justice at dawn"],
  ["partners", "22222", "22222", "Separate platforms", 2, "The empty berth"],
  ["first", "22220", "22220", "The first kiss", 2, "A fragile warrant"],
  ["mixed", "00000", "00002", "Two names on the door", 4, "A divided house"],
  ["letters", "11111", "11111", "The letters we kept", 4, "Justice at dawn"],
  ["date", "00001", "00000", "A second first date", 5, "Justice at dawn"],
] as const;
for (const [route, left, right, ending, trust, verdict] of routes.filter(
  ([id]) =>
    process.env.TEST_ROUTE === "all" ||
    id === (process.env.TEST_ROUTE || "romance"),
))
  test(
    "hosted two-player investigation " + route,
    { skip: !process.env.HOSTED_TEST_URL, timeout: 240000 },
    async (t) => {
      const client = new MongoClient(process.env.MONGODB_URI!);
      const cases = client
        .db(process.env.MONGODB_DB || "midnight_mystery")
        .collection<{ _id: string; data: { gift: { secret: string } } }>(
          "cases",
        );
      const marker = randomUUID();

      const connect = async () => {
        const x = io(process.env.HOSTED_TEST_URL!, {
          forceNew: true,
          path: "/api/game",
          addTrailingSlash: false,
          transports: ["websocket"],
          reconnection: false,
          timeout: 15000,
        });
        t.after(() => {
          x.close();
        });
        await new Promise<void>((resolve, reject) => {
          x.once("connect", resolve);
          x.once("connect_error", (e) =>
            reject(
              new Error(e.message + " " + (e as any).description?.message),
            ),
          );
        });
        return x;
      };
      let code = "";
      try {
        const a = await connect(),
          b = await connect();
        console.log("Two live WebSocket connections");
        const action = async (x: typeof a, d: object) => {
          const r = await x.timeout(15000).emitWithAck("action", d);
          if (r.error) throw Error(r.error);
          return r;
        };
        const room = await action(a, {
          type: "create",
          name: "Smoke A",
          secret: marker,
        });
        code = room.code;
        assert.equal(
          (await action(b, { type: "preview", code })).invitation.host,
          "Smoke A",
        );
        await action(b, { type: "join", name: "Smoke B", code });
        const synced = new Promise<void>((resolve) =>
          a.on("state", (s) => {
            if (s.chat.length === 2) resolve();
          }),
        );
        await Promise.all([
          action(a, { type: "chat", msg: "A" }),
          action(b, { type: "chat", msg: "B" }),
        ]);
        await synced;
        console.log("Concurrent chat synchronized");
        a.close();
        const c = await connect();
        const state = new Promise<any>((resolve) => c.once("state", resolve));
        await action(c, { type: "resume", code, token: room.token });
        const s = await state;
        assert.equal(s.chat.length, 2);
        assert.equal(s.players.length, 2);
        assert.equal(s.me, 0);
        console.log("Game resumed");
        const states = new Map<typeof a, State>([[c, s]]);
        for (const x of [c, b]) x.on("state", (state) => states.set(x, state));
        const until = async (
          x: typeof a,
          condition: (state: State) => boolean,
        ) => {
          for (let i = 0; i < 150; i++) {
            const current = states.get(x);
            if (current && condition(current)) return current;
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
          throw Error("Missing synchronized state");
        };
        const clients = [c, b];
        const extra = await connect();
        await assert.rejects(
          action(extra, { type: "join", code, name: "Third" }),
          /taken/,
        );
        extra.disconnect();
        await assert.rejects(action(c, { type: "enter", id: 8 }));
        await assert.rejects(action(c, { type: "next", chapter: 1 }));
        await action(b, { type: "rate", id: 0, value: 85 });
        await until(b, (s) => s.ratings[0] === 85);
        assert.equal(states.get(c)!.ratings[0], 0);
        assert.notEqual(s.reports[0].body, states.get(b)!.reports[0].body);
        assert(!JSON.stringify(s).includes(marker));
        await Promise.all(
          clients.map((x, i) => action(x, { type: "share", id: -1 - i })),
        );
        for (let chapter = 1; chapter <= 5; chapter++) {
          await action(c, {
            type: "choose",
            chapter,
            choice: Number(left[chapter - 1]),
          });
          await until(b, (s) => s.chapter === chapter && !!s.scene?.ready);
          const privateScene = states.get(b)!.scene!;
          assert.equal(privateScene.choice, null);
          assert.equal(privateScene.history.length, chapter - 1);
          await action(b, {
            type: "choose",
            chapter,
            choice: Number(right[chapter - 1]),
          });
          await Promise.all(
            clients.map((x) =>
              until(x, (s) => s.chapter === chapter && !!s.scene?.resolved),
            ),
          );
          const scene = states.get(c)!.scene!;
          assert.deepEqual(scene.history, states.get(b)!.scene!.history);
          assert.deepEqual(
            scene.history.at(-1)!.lines,
            [left, right].map(
              (path) => scene.choices[Number(path[chapter - 1])],
            ),
          );
          await assert.rejects(
            action(c, { type: "choose", chapter, choice: 0 }),
            /sealed/,
          );
          await Promise.all(
            clients.map(async (x, i) => {
              for (const [id, o] of clues.entries()) {
                if (o.chapter !== chapter || id % 2 !== i || o.room === 8)
                  continue;
                await action(x, { type: "enter", id: o.room });
                if (id === 3) {
                  await assert.rejects(
                    action(x, { type: "inspect", id, answer: "0000" }),
                    /lock holds/,
                  );
                  await action(x, { type: "hint", id });
                  await action(x, { type: "hint", id });
                }
                await action(x, { type: "inspect", id, answer: o.puzzle?.[1] });
                if (id === 0) {
                  await until(
                    x,
                    (s) => !!s.objects.find((o) => o.id === 0)?.body,
                  );
                  const partner = await until(
                    b,
                    (s) => !!s.objects.find((o) => o.id === 0)?.found,
                  );
                  assert.equal(partner.objects[0].body, null);
                }
                await action(x, { type: "share", id });
              }
            }),
          );
          if (chapter === 4) {
            for (const [id, o] of clues.entries())
              if (o.room === 8) {
                const x = clients[id % 2];
                await action(x, { type: "enter", id: 8 });
                await action(x, { type: "inspect", id, answer: o.puzzle?.[1] });
                await action(x, { type: "share", id });
              }
          }
          if (chapter % 2)
            await Promise.all(
              clients.map(async (x, i) => {
                for (let id = i; id < 6; id += 2)
                  await action(x, {
                    type: "ask",
                    id,
                    branch: id % 2,
                    round: (chapter - 1) / 2,
                  });
              }),
            );
          await Promise.all(
            clients.map((x) =>
              until(x, (s) => s.chapter === chapter && !s.remaining.length),
            ),
          );
          console.log("Both players finished chapter", chapter);
          if (chapter < 5)
            await action(clients[chapter % 2], { type: "next", chapter });
        }
        const link = { type: "link", a: "Clara Finch", b: "Wax cylinder" };
        await action(c, link);
        await until(b, (s) => s.links.length === 1);
        await action(b, link);
        await until(c, (s) => s.links.length === 0);
        const vote = { type: "vote", who: 2, why: 1, proof: [12, 16] };
        const bad = { ...vote, who: 1 };
        if (route === "first") vote.why = 0;
        await action(c, route === "partners" ? bad : vote);
        const before = await until(b, (s) => s.players[0].voted);
        assert.equal(before.result, null);
        assert(!JSON.stringify(before).includes(marker));
        await assert.rejects(action(c, vote));
        await action(b, ["partners", "mixed"].includes(route) ? bad : vote);
        for (const x of clients) {
          const final = await until(x, (s) => !!s.result);
          assert.equal(final.result!.secret, marker);
          assert.equal(final.result!.romance?.title, ending);
          assert.equal(final.scene!.trust, trust);
          assert.equal(final.result!.title, verdict);
          assert.equal(
            final.objects.some((o) => o.id === 18),
            left[2] !== "0",
          );
          assert.deepEqual(
            final.result!.scores,
            route === "partners"
              ? [72, 72]
              : route === "mixed"
                ? [97, 72]
                : route === "first"
                  ? [82, 82]
                  : [97, 97],
          );
          assert.equal(final.shared.length, 20);
        }
        assert.deepEqual(states.get(c)!.result, states.get(b)!.result);
        console.log(route, ending, verdict, trust);
      } finally {
        if (code)
          assert.equal(
            (await cases.deleteOne({ _id: code, "data.gift.secret": marker }))
              .deletedCount,
            1,
          );
        await client.close();
      }
    },
  );
