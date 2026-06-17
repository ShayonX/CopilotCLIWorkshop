const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  service TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('info', 'watch', 'urgent')),
  details TEXT NOT NULL,
  suggested_action TEXT,
  author TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('draft', 'open', 'resolved')),
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'workiq')),
  source_detail TEXT,
  created_at TEXT NOT NULL
);
`;

function resolveDbPath() {
  const configured = process.env.DB_PATH;
  if (configured) return configured;
  return path.join(__dirname, "..", "data", "notes.db");
}

function migrate(db) {
  const cols = db.prepare("PRAGMA table_info(notes)").all();
  const hasSourceDetail = cols.some((c) => c.name === "source_detail");
  if (!hasSourceDetail) {
    db.exec("ALTER TABLE notes ADD COLUMN source_detail TEXT");
  }
}

function openDb() {
  const dbPath = resolveDbPath();
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.exec(SCHEMA);
  migrate(db);
  return db;
}

module.exports = { openDb, resolveDbPath, SCHEMA };
