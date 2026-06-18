import { useState } from "react";
import type { Note, Severity } from "./types";

interface Props {
  suggestions: Note[];
  onChanged: () => void;
}

interface EditState {
  title: string;
  service: string;
  severity: Severity;
  details: string;
  suggested_action: string;
  author: string;
}

const SEVERITIES: Severity[] = ["info", "watch", "urgent"];

function toEditState(n: Note): EditState {
  return {
    title: n.title,
    service: n.service,
    severity: n.severity,
    details: n.details,
    suggested_action: n.suggested_action ?? "",
    author: n.author,
  };
}

export default function SuggestionsInbox({ suggestions, onChanged }: Props) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<EditState | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (suggestions.length === 0) return null;

  function startEdit(n: Note) {
    setEditingId(n.id);
    setDraft(toEditState(n));
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(null);
  }

  async function accept(id: number, edits?: EditState) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/suggestions/${id}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(edits ?? {}),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError((data.errors ?? ["Could not accept suggestion."]).join(" "));
        return;
      }
      cancelEdit();
      onChanged();
    } catch {
      setError("Network error — could not accept suggestion.");
    } finally {
      setBusyId(null);
    }
  }

  async function dismiss(id: number) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/suggestions/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        setError("Could not dismiss suggestion.");
        return;
      }
      onChanged();
    } catch {
      setError("Network error — could not dismiss suggestion.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="inbox">
      <div className="inbox__head">
        <h3 className="inbox__title">
          <span className="inbox__spark">✨</span> Suggested{" "}
          <span className="count">({suggestions.length})</span>
        </h3>
        <span className="inbox__hint">Surfaced by WorkIQ · review before adding</span>
      </div>

      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}

      <ul className="notes">
        {suggestions.map((s) => {
          const isEditing = editingId === s.id && draft;
          const busy = busyId === s.id;
          return (
            <li key={s.id} className="note note--suggestion">
              <div className="note__top">
                <span className={`sev sev--${s.severity}`}>{s.severity}</span>
                <span className="note__service">{s.service}</span>
                <span className="badge badge--source">workiq</span>
                {s.source_detail && (
                  <span className="note__time">{s.source_detail}</span>
                )}
              </div>

              {!isEditing ? (
                <>
                  <h3 className="note__title">{s.title}</h3>
                  <p className="note__details">{s.details}</p>
                  {s.suggested_action && (
                    <p className="note__action">
                      <strong>Suggested action:</strong> {s.suggested_action}
                    </p>
                  )}
                  <div className="note__actions">
                    <button
                      type="button"
                      className="btn btn--sm"
                      disabled={busy}
                      onClick={() => accept(s.id)}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={busy}
                      onClick={() => startEdit(s)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      disabled={busy}
                      onClick={() => dismiss(s.id)}
                    >
                      Dismiss
                    </button>
                  </div>
                </>
              ) : (
                <div className="edit">
                  <div className="field">
                    <label>Title</label>
                    <input
                      value={draft!.title}
                      onChange={(e) =>
                        setDraft({ ...draft!, title: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid-2">
                    <div className="field">
                      <label>Service</label>
                      <input
                        value={draft!.service}
                        onChange={(e) =>
                          setDraft({ ...draft!, service: e.target.value })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Severity</label>
                      <select
                        value={draft!.severity}
                        onChange={(e) =>
                          setDraft({
                            ...draft!,
                            severity: e.target.value as Severity,
                          })
                        }
                      >
                        {SEVERITIES.map((sv) => (
                          <option key={sv} value={sv}>
                            {sv}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <label>Details</label>
                    <textarea
                      rows={3}
                      value={draft!.details}
                      onChange={(e) =>
                        setDraft({ ...draft!, details: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label>Suggested action</label>
                    <textarea
                      rows={2}
                      value={draft!.suggested_action}
                      onChange={(e) =>
                        setDraft({
                          ...draft!,
                          suggested_action: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="field">
                    <label>Author</label>
                    <input
                      value={draft!.author}
                      onChange={(e) =>
                        setDraft({ ...draft!, author: e.target.value })
                      }
                    />
                  </div>
                  <div className="note__actions">
                    <button
                      type="button"
                      className="btn btn--sm"
                      disabled={busy}
                      onClick={() => accept(s.id, draft!)}
                    >
                      Save &amp; accept
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={busy}
                      onClick={cancelEdit}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
