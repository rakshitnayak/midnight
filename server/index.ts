import express from "express";
import { createServer } from "node:http";
import { randomInt } from "node:crypto";
import { Server } from "socket.io";
import { openStore } from "./storage";
import { MongoError } from "mongodb";
import {
  create,
  act,
  player,
  view,
  check,
  clean,
  invitation,
  type Game,
} from "./game";
const cases = await openStore().catch((error) => {
  if (process.env.MONGODB_URI)
    throw Error(
      "MongoDB connection failed. Check MONGODB_URI, database credentials and network access.",
    );
  throw error;
});
console.log(
  "Case storage:",
  process.env.MONGODB_URI ? "MongoDB" : "PostgreSQL",
);
const app = express(),
  http = createServer(app),
  io = new Server(http, { maxHttpBufferSize: 8192 });
if (process.argv.includes("--dev")) {
  const vite = await import("vite");
  app.use(
    (
      await vite.createServer({
        server: { middlewareMode: true, hmr: { server: http } },
      })
    ).middlewares,
  );
} else app.use(express.static("dist"));
const peers = new Map<string, { code: string; me: number }>();
function broadcast(g: Game) {
  const members = [...peers].filter(([, v]) => v.code === g.code);
  const online = g.players.map((_, i) => members.some(([, v]) => v.me === i));
  for (const [id, v] of members) io.to(id).emit("state", view(g, v.me, online));
}
async function load(code: string) {
  const g = await cases.get(code);
  check(g, "No investigation found. Check your room code.");
  return g;
}
let queue = Promise.resolve();
io.on("connection", (socket) => {
  let count = 0,
    last = Date.now();
  socket.on("action", (d, ack) => {
    if (typeof ack !== "function") return;
    if (Date.now() - last > 5000) {
      last = Date.now();
      count = 0;
    }
    if (++count > 90) return ack({ error: "Slow down for a moment." });
    queue = queue
      .then(async () => {
        const current = peers.get(socket.id);
        let code = current?.code || clean(d.code, 6).toUpperCase(),
          me = current?.me ?? 0,
          g: Game;
        if (d.type === "create" && !current) {
          code = Array.from(
            { length: 6 },
            () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)],
          ).join("");
          g = create(code, d);
          await cases.insert(g);
        } else {
          g = await load(code);
          if (!current) {
            if (d.type === "preview")
              return void ack({ invitation: invitation(g) });
            if (d.type === "join") {
              check(g.players.length === 1, "Both detective seats are taken.");
              me = 1;
              g.players.push(player(d));
              g.start = Date.now();
            } else {
              me = g.players.findIndex((p) => p.token === d.token);
              check(d.type === "resume" && me >= 0, "Session unavailable.");
            }
          } else act(g, me, d);
          await cases.save(g);
        }
        if (socket.connected) peers.set(socket.id, { code, me });
        ack({ code, token: g.players[me].token });
        broadcast(g);
      })
      .catch((e) => {
        if (e instanceof MongoError)
          return ack({ error: "Case storage is unavailable. Please retry." });
        if (e.code || e instanceof TypeError) console.error(e);
        ack({
          error:
            e.code || e instanceof TypeError
              ? "Unable to process request. Try again."
              : e.message,
        });
      });
  });
  socket.on("disconnect", () => {
    queue = queue
      .then(async () => {
        const cur = peers.get(socket.id);
        peers.delete(socket.id);
        if (cur) broadcast(await load(cur.code));
      })
      .catch(console.error);
  });
});
const port = Number(process.env.PORT || 5173);
http.listen(port, process.env.HOST || "0.0.0.0", () => {
  const address = http.address();
  if (address && typeof address !== "string")
    console.log("Local: http://localhost:" + address.port);
});
