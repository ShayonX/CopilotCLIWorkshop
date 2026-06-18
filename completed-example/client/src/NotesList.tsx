import { useEffect, useState, useCallback } from "react";
import type { Note } from "./types";
import SuggestionsInbox from "./SuggestionsInbox";

interface Props {
  reloadKey: number;
  onCreateNew: () => void;
}

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotesList({ reloadKey, onCreateNew }: Props) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [suggestions, setSuggestions] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [notesRes, sugRes] = await Promise.all([
        fetch("/notes"),
        fetch("/suggestions"),
      ]);
      if (!notesRes.ok || !sugRes.ok) throw new Error("load failed");
      setNotes((await notesRes.json()) as Note[]);
      setSuggestions((await sugRes.json()) as Note[]);
    } catch {
      setError("Could not load notes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  return (
    <section className="card card--wide">
      <div className="list__head">
        <h2 className="card__title">
          All handoff notes{" "}
          {!loading && <span className="count">({notes.length})</span>}
        </h2>
        <button type="button" className="btn btn--sm" onClick={onCreateNew}>
          + New note
        </button>
      </div>

      {!loading && !error && (
        <SuggestionsInbox suggestions={suggestions} onChanged={load} />
      )}

      {loading && <p className="muted">Loading…</p>}
      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && notes.length === 0 && (
        <p className="muted">
          No notes yet.{" "}
          <button type="button" className="linkbtn" onClick={onCreateNew}>
            Create the first one →
          </button>
        </p>
      )}

      {!loading && !error && notes.length > 0 && (
        <ul className="notes">
          {notes.map((note) => (
            <li
              key={note.id}
              className={
                "note" + (note.status === "resolved" ? " note--resolved" : "")
              }
            >
              <div className="note__top">
                <span className={`sev sev--${note.severity}`}>
                  {note.severity}
                </span>
                <span className="note__service">{note.service}</span>
                {note.status === "resolved" && (
                  <span className="badge badge--resolved">resolved</span>
                )}
                <span className="note__time">
                  {formatTimestamp(note.created_at)}
                </span>
              </div>
              <h3 className="note__title">{note.title}</h3>
              <p className="note__details">{note.details}</p>
              {note.suggested_action && (
                <p className="note__action">
                  <strong>Suggested action:</strong> {note.suggested_action}
                </p>
              )}
              <div className="note__meta">by {note.author}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
