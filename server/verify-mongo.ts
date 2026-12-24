import { MongoMemoryServer } from "mongodb-memory-server-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { openStore } from "./storage";
import { create } from "./game";

const mongo = await MongoMemoryServer.create();
const env = {
  ...process.env,
  MONGODB_URI: mongo.getUri(),
  MONGODB_DB: "midnight_test",
  PORT: "0",
  HOST: "127.0.0.1",
};
try {
  const game = create("ABCDEF", { name: "Detective" });
  const store = await openStore(env);
  try {
    await store.insert(game);
    await assert.rejects(store.insert(game), { code: 11000 });
    game.chat.push({ by: 0, msg: "A clue" });
    await store.save(game);
  } finally {
    await store.close();
  }
  const reopened = await openStore(env);
  try {
    assert.deepEqual(await reopened.get(game.code), game);
    assert.equal(await reopened.get("ABSENT"), undefined);
  } finally {
    await reopened.close();
  }
  console.log(
    "MongoDB duplicate protection and persistence across connections passed.",
  );
  const server = spawn(
    process.execPath,
    [
      "--import",
      "tsx",
      process.env.TEST_VERCEL
        ? "server/serve-vercel-test.ts"
        : "server/index.ts",
    ],
    { env, stdio: ["ignore", "pipe", "inherit"] },
  );
  try {
    const url = await new Promise<string>((resolve, reject) => {
      server.stdout.on("data", (chunk) => {
        const port = chunk
          .toString()
          .match(/Local: http:\/\/localhost:(\d+)/)?.[1];
        if (port) resolve("http://127.0.0.1:" + port);
      });
      server.once("exit", () => reject(Error("Test server stopped")));
    });
    const tests = spawn(
      process.execPath,
      [
        "--import",
        "tsx",
        "--test",
        "server/game.test.ts",
        "server/socket.test.ts",
      ],
      { env: { ...env, TEST_URL: url }, stdio: "inherit" },
    );
    assert.equal((await once(tests, "exit"))[0], 0);
  } finally {
    if (server.exitCode === null) {
      server.kill();
      await once(server, "exit");
    }
  }
} finally {
  await mongo.stop();
}
