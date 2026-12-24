import test from "node:test";
import assert from "node:assert/strict";
import { io, type Socket } from "socket.io-client";
const once = (x: Socket, event: string) =>
  new Promise<any[]>((resolve) => x.once(event, (...args) => resolve(args)));
import { clues } from "./story";
import type { State } from "./game";
test(
  "live two-client case with resume and synchronized ending",
  { skip: !process.env.TEST_URL, timeout: 120000 },
  async (t) => {
    const connect = async () => {
      const x = io(process.env.TEST_URL!, {
        forceNew: true,
        ...(process.env.TEST_VERCEL
          ? {
              path: "/api/game",
              addTrailingSlash: false,
              transports: ["websocket"],
            }
          : {}),
      });
      t.after(() => {
        x.disconnect();
      });
      await once(x, "connect");
      return x;
    };
    const a = await connect(),
      b = await connect();
    const call = async (x: Socket, d: object) =>
      x.timeout(4000).emitWithAck("action", d);
    // The partner's previous broadcast may arrive before our acknowledgement.
    const move = (x: Socket, d: object) =>
      new Promise<State>((resolve, reject) => {
        x.timeout(4000).emit(
          "action",
          d,
          (err: Error | null, reply: { error?: string }) => {
            if (err || reply.error) reject(err || new Error(reply.error));
            else x.once("state", resolve);
          },
        );
      });
    assert(
      (await call(b, { type: "join", code: "!ERROR", name: "Test" })).error,
    );
    const { code, token } = await call(a, {
      type: "create",
      name: "Test A",
      secret: "Afterword",
      friend: "Test B",
    });
    assert.equal(
      (await call(b, { type: "preview", code })).invitation.friend,
      "Test B",
    );
    const bs = await move(b, { type: "join", code, name: "Test B" });
    assert.equal(bs.me, 1);
    const lost = new Promise<State>((resolve) => {
      function observe(s: State) {
        if (!s.players[0].online) {
          b.off("state", observe);
          resolve(s);
        }
      }
      b.on("state", observe);
    });
    a.disconnect();
    assert.equal((await lost).players[0].online, false);
    const c = await connect();
    const resumed = await move(c, { type: "resume", code, token });
    assert.equal(resumed.me, 0);
    assert.notEqual(resumed.reports[0].body, bs.reports[0].body);
    const clients = [c, b];
    for (const [i, x] of clients.entries())
      await move(x, { type: "share", id: -1 - i });
    const note = new Promise<State>((resolve) => {
      function onState(s: State) {
        if (s.chat.length) {
          c.off("state", onState);
          resolve(s);
        }
      }
      c.on("state", onState);
    });
    await move(b, { type: "chat", msg: "hello" });
    assert.equal((await note).chat[0].msg, "hello");
    for (let chapter = 1; chapter <= 5; chapter++) {
      for (const x of clients)
        await move(x, { type: "choose", chapter, choice: 2 });
      for (const [id, o] of clues.entries()) {
        if (o.chapter !== chapter) continue;
        const x = clients[id % 2];
        await move(x, { type: "enter", id: o.room });
        await move(x, { type: "inspect", id, answer: o.puzzle?.[1] });
        await move(x, { type: "share", id });
      }
      if (chapter % 2)
        for (let id = 0; id < 6; id++)
          await move(b, {
            type: "ask",
            id,
            branch: id % 2,
            round: (chapter - 1) / 2,
          });
      if (chapter < 5) await move(c, { type: "next", chapter });
    }
    const link = { type: "link", a: "Clara Finch", b: "Wax cylinder" };
    assert.equal((await move(b, link)).links.length, 1);
    assert.equal((await move(c, link)).links.length, 0);
    const vote = { type: "vote", who: 2, why: 1, proof: [12, 16] };
    assert.equal((await move(c, vote)).result, null);
    const end = new Promise<State>((resolve) => {
      c.on("state", (s) => {
        if (s.result) resolve(s);
      });
    });
    assert.equal((await move(b, vote)).result?.secret, "Afterword");
    assert.deepEqual((await end).result!.scores, [100, 100]);
  },
);
