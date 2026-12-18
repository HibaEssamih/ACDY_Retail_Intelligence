import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { seed } from "./engine.ts";
export function writeStudy(db, s) {
  const { stores, events, ...metadata } = s;
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM studies WHERE id=?").run(s.id);
    db.prepare("INSERT INTO studies VALUES (?,?)").run(
      s.id,
      JSON.stringify(metadata),
    );
    const add = db.prepare("INSERT INTO stores VALUES (?,?,?,?,?,?)"),
      source = db.prepare("INSERT INTO evidence VALUES (?,?,?,?,?,?,?)"),
      entity = db.prepare("INSERT OR IGNORE INTO entities VALUES (?,?,?)");
    for (const { id, brand, zone, mall, ...detail } of stores) {
      for (const [k, v] of Object.entries({ brand, zone, mall }))
        if (v) entity.run(s.id, k, v);
      add.run(s.id, id, brand, zone || "", mall || "", JSON.stringify(detail));
    }
    for (const {
      store,
      source: origin,
      kind,
      date,
      result,
      ...detail
    } of events) {
      entity.run(s.id, "source", origin);
      source.run(
        s.id,
        store,
        origin,
        kind,
        date,
        result,
        JSON.stringify(detail),
      );
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
export function list(db) {
  return db
    .prepare("SELECT * FROM studies ORDER BY id='demo' DESC,id='real' DESC")
    .all()
    .map(({ payload, id }) => ({
      ...JSON.parse(payload),
      stores: db
        .prepare(
          "SELECT id,brand,zone,mall,details FROM stores WHERE study=? ORDER BY rowid",
        )
        .all(id)
        .map(({ details, ...r }) => ({ ...JSON.parse(details), ...r })),
      events: db
        .prepare(
          "SELECT store,source,kind,observed as date,result,details FROM evidence WHERE study=? ORDER BY rowid",
        )
        .all(id)
        .map(({ details, ...r }) => ({ ...JSON.parse(details), ...r })),
    }));
}
export function connect() {
  const db = new DatabaseSync(
  process.env.VERCEL ? "/tmp/acdy.sqlite" : "acdy.sqlite"
);
  db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000");
  db.exec(readFileSync("migration.sql", "utf8"));
  for (const { payload } of db.prepare("SELECT payload FROM studies").all()) {
    const s = JSON.parse(payload);
    if (s.stores) writeStudy(db, s);
  }
  for (const demo of [true, false]) {
    if (
      !db
        .prepare("select id from studies where id=?")
        .get(demo ? "demo" : "real")
    )
      writeStudy(db, seed(demo));
  }
  return db;
}
if (/[\\/]db\.mjs$/.test(process.argv[1] || "")) {
  const db = connect();
  if (process.argv[2] === "reset") writeStudy(db, seed());
  db.close();
}
