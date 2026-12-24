import type { Game } from "./game";

interface CaseStore {
  get(code: string): Promise<Game | undefined>;
  insert(game: Game): Promise<void>;
  save(game: Game): Promise<void>;
  close(): Promise<void>;
}

export async function openStore(
  env: NodeJS.ProcessEnv = process.env,
): Promise<CaseStore> {
  if (env.MONGODB_URI) {
    const { MongoClient } = await import("mongodb");
    const client = new MongoClient(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 6000,
    });
    const db = client.db(env.MONGODB_DB || "midnight_mystery");
    const cases = db.collection<{ _id: string; data: Game }>("cases");
    try {
      await db.command({ ping: 1 });
    } catch (error) {
      await client.close();
      throw error;
    }
    return {
      async get(code) {
        return (await cases.findOne({ _id: code }))?.data;
      },
      async insert(game) {
        await cases.insertOne({ _id: game.code, data: game });
      },
      async save(game) {
        const result = await cases.updateOne(
          { _id: game.code },
          { $set: { data: game } },
        );
        if (!result.matchedCount) throw Error("Case unavailable.");
      },
      close: () => client.close(),
    };
  }
  const db = env.DATABASE_URL
    ? new (await import("pg")).default.Pool({
        connectionString: env.DATABASE_URL,
      })
    : new (await import("@electric-sql/pglite")).PGlite(
        env.DATA_DIR || "./.cases",
      );
  async function query(sql: string, args: unknown[] = []) {
    return ("end" in db ? await db.query(sql, args) : await db.query(sql, args))
      .rows as { data: Game }[];
  }
  await query(
    "CREATE TABLE IF NOT EXISTS cases (code text PRIMARY KEY, data jsonb NOT NULL)",
  );
  return {
    async get(code) {
      return (await query("SELECT data FROM cases WHERE code=$1", [code]))[0]
        ?.data;
    },
    async insert(game) {
      await query("INSERT INTO cases VALUES ($1,$2)", [
        game.code,
        JSON.stringify(game),
      ]);
    },
    async save(game) {
      await query("UPDATE cases SET data=$2 WHERE code=$1", [
        game.code,
        JSON.stringify(game),
      ]);
    },
    async close() {
      if ("end" in db) await db.end();
      else await db.close();
    },
  };
}
