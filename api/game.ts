import { createServer } from "node:http";
import { randomInt } from "node:crypto";
import { MongoClient, MongoError } from "mongodb";
import { Server } from "socket.io";
import {
  act,
  check,
  clean,
  create,
  invitation,
  player,
  view,
  type Game,
} from "../server/game.js";

type CaseRecord = {
  _id: string;
  data: Game;
  revision?: number;
  seen?: Record<string, number>;
};
const server = createServer((_, res) => {
  res.writeHead(404);
  res.end();
});
const io = new Server(server, {
  path: "/api/game",
  addTrailingSlash: false,
  transports: ["websocket"],
  maxHttpBufferSize: 8192,
});
let client: MongoClient | undefined;
function collection() {
  if (!process.env.MONGODB_URI) throw Error("Case storage unavailable.");
  client ??= new MongoClient(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 6000,
    maxPoolSize: 8,
  });
  return client
    .db(process.env.MONGODB_DB || "midnight_mystery")
    .collection<CaseRecord>("cases");
}
type Seat = { code: string; token: string };
async function action(d: any, seat?: Seat) {
  check(d && typeof d.type === "string");
  const cases = collection();
  if (!seat && d.type === "create") {
    const code = Array.from(
      { length: 6 },
      () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)],
    ).join("");
    const record: CaseRecord = {
      _id: code,
      data: create(code, d),
      revision: 1,
      seen: { 0: Date.now() },
    };
    await cases.insertOne(record);
    return { record, me: 0 };
  }
  const code = seat?.code || clean(d.code, 6).toUpperCase();
  check(/^[A-Z2-9]{6}$/.test(code), "Check the room code.");
  // Both players can reach different instances. Retry against the latest revision
  // if another action was committed during this read/modify/write cycle.
  for (let attempt = 0; attempt < 8; attempt++) {
    const record = await cases.findOne({ _id: code });
    check(record, "No investigation found. Check your room code.");
    const g = record.data;
    if (!seat && d.type === "preview") return { invitation: invitation(g) };
    let me: number;
    if (!seat && d.type === "join") {
      check(g.players.length === 1, "Both detective seats are taken.");
      me = 1;
      g.players.push(player(d));
      g.start = Date.now();
    } else {
      me = g.players.findIndex((p) => p.token === (seat?.token || d.token));
      check(me >= 0 && (seat || d.type === "resume"), "Session unavailable.");
      if (seat) act(g, me, d);
    }
    const updated = await cases.findOneAndUpdate(
      { _id: code, revision: record.revision ?? { $exists: false } },
      { $set: { data: g, ["seen." + me]: Date.now() }, $inc: { revision: 1 } },
      { returnDocument: "after" },
    );
    if (updated) return { record: updated, me };
  }
  throw Error("The investigation changed. Please retry.");
}
io.on("connection", (socket) => {
  let seat: Seat | undefined,
    me = 0,
    revision = -1,
    lastOnline = "",
    lastBeat = 0,
    busy = false,
    queue = Promise.resolve(),
    count = 0,
    windowStart = Date.now();
  function deliver(record: CaseRecord, force = false) {
    const seq = record.revision ?? 0;
    if (seq < revision) return;
    const online = record.data.players.map(
      (_, i) => i === me || Date.now() - (record.seen?.[i] ?? 0) < 35000,
    );
    if (!force && seq === revision && lastOnline === online.join()) return;
    revision = seq;
    lastOnline = online.join();
    socket.emit("state", view(record.data, me, online));
  }
  // Reconcile remote actions and expire presence after an instance goes away.
  const timer = setInterval(async () => {
    if (!seat || busy) return;
    busy = true;
    try {
      const now = Date.now();
      const cases = collection();
      const record =
        now - lastBeat > 12000
          ? await cases.findOneAndUpdate(
              { _id: seat.code },
              { $set: { ["seen." + me]: now } },
              { returnDocument: "after" },
            )
          : await cases.findOne({ _id: seat.code });
      if (now - lastBeat > 12000) lastBeat = now;
      if (record && socket.connected) deliver(record);
    } catch {
      socket.conn.close();
    } finally {
      busy = false;
    }
  }, 1100);
  socket.on("action", (d, ack) => {
    if (typeof ack !== "function") return;
    if (Date.now() - windowStart > 5000) {
      count = 0;
      windowStart = Date.now();
    }
    if (++count > 90) return ack({ error: "Slow down for a moment." });
    queue = queue
      .then(async () => {
        if (!socket.connected) return;
        const result = await action(d, seat);
        if (result.invitation) {
          ack({ invitation: result.invitation });
          return;
        }
        const { record } = result;
        me = result.me;
        seat = { code: record._id, token: record.data.players[me].token };
        lastBeat = Date.now();
        ack(seat);
        deliver(record, true);
      })
      .catch((e) => {
        const internal = e instanceof MongoError || e instanceof TypeError;
        if (internal)
          console.error(
            "Case operation failed",
            e.name,
            e instanceof MongoError ? e.code : undefined,
          );
        ack({
          error: internal
            ? "Case storage unavailable. Please retry."
            : e.message,
        });
      });
  });
  socket.on("disconnect", () => {
    clearInterval(timer);
    if (seat)
      void collection()
        .updateOne(
          { _id: seat.code, ["seen." + me]: { $lte: lastBeat } },
          { $unset: { ["seen." + me]: 1 } },
        )
        .catch(() => {});
  });
});
export default server;
