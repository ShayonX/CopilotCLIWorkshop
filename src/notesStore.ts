import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import type { CreateNoteInput, PersistedNote, Severity } from "./shared/notes";

type NoteRow = {
  id: number;
  title: string;
  service: string;
  severity: Severity;
  details: string;
  suggested_action: string;
  author: string;
  created_at: string;
  status: "open" | "draft" | "resolved";
  source: "manual" | "workiq";
  resolved_at: string | null;
};

let db: Database.Database | undefined;

export function createNote(input: CreateNoteInput): PersistedNote {
  const createdAt = new Date().toISOString();
  const database = getDatabase();
  const result = database.prepare(`
    INSERT INTO notes (
      title,
      service,
      severity,
      details,
      suggested_action,
      author,
      created_at,
      status,
      source
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, 'open', 'manual')
  `).run(
    input.title,
    input.service,
    input.severity,
    input.details,
    input.suggestedAction,
    input.author,
    createdAt,
  );

  const row = database.prepare("SELECT * FROM notes WHERE id = ?").get(result.lastInsertRowid) as NoteRow;
  return mapRow(row);
}

export function listNotes(): PersistedNote[] {
  return getDatabase()
    .prepare("SELECT * FROM notes ORDER BY created_at DESC, id DESC")
    .all()
    .map((row) => mapRow(row as NoteRow));
}

export function resetNotesStoreForTests(): void {
  db?.close();
  db = undefined;
}

function getDatabase(): Database.Database {
  if (db) {
    return db;
  }

  const dbPath = process.env.NOTES_DB_PATH || path.join(process.cwd(), "data", "oncall-handoff-notes.sqlite");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      service TEXT NOT NULL,
      severity TEXT NOT NULL CHECK (severity IN ('info', 'watch', 'urgent')),
      details TEXT NOT NULL,
      suggested_action TEXT NOT NULL DEFAULT '',
      author TEXT NOT NULL,
      created_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('draft', 'open', 'resolved')),
      source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'workiq')),
      resolved_at TEXT
    )
  `);

  return db;
}

function mapRow(row: NoteRow): PersistedNote {
  return {
    id: row.id,
    title: row.title,
    service: row.service,
    severity: row.severity,
    details: row.details,
    suggestedAction: row.suggested_action,
    author: row.author,
    createdAt: row.created_at,
    status: row.status,
    source: row.source,
    resolvedAt: row.resolved_at,
  };
}
