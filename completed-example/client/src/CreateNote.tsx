import { useState, FormEvent } from "react";
import type { Note, Severity } from "./types";

interface FormState {
  title: string;
  service: string;
  severity: Severity;
  details: string;
  suggested_action: string;
  author: string;
}

const EMPTY_FORM: FormState = {
  title: "",
  service: "",
  severity: "watch",
  details: "",
  suggested_action: "",
  author: "",
};

const SEVERITIES: { value: Severity; label: string }[] = [
  { value: "info", label: "Info" },
  { value: "watch", label: "Watch" },
  { value: "urgent", label: "Urgent" },
];

interface Props {
  onCreated: (note: Note) => void;
  onViewList: () => void;
}

export default function CreateNote({ onCreated, onViewList }: Props) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState<Note | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setErrors([]);
    setSaved(null);

    try {
      const res = await fetch("/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrors(data.errors ?? ["Failed to save note."]);
        return;
      }

      const note = data as Note;
      setSaved(note);
      setForm(EMPTY_FORM);
      onCreated(note);
    } catch {
      setErrors(["Network error — could not reach the server."]);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="layout">
      <section className="card">
        <h2 className="card__title">Create a handoff note</h2>

        {errors.length > 0 && (
          <div className="alert alert--error" role="alert">
            <strong>Please fix the following:</strong>
            <ul>
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        {saved && (
          <div className="alert alert--success" role="status">
            Saved note <strong>#{saved.id}</strong> — “{saved.title}” for{" "}
            {saved.service}.{" "}
            <button type="button" className="linkbtn" onClick={onViewList}>
              View all notes →
            </button>
          </div>
        )}

        <form className="form" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="title">
              Title <span className="req">*</span>
            </label>
            <input
              id="title"
              type="text"
              placeholder="AuthService throwing 503s"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="service">
                Service / area <span className="req">*</span>
              </label>
              <input
                id="service"
                type="text"
                placeholder="AuthService"
                value={form.service}
                onChange={(e) => update("service", e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="severity">
                Severity <span className="req">*</span>
              </label>
              <select
                id="severity"
                value={form.severity}
                onChange={(e) => update("severity", e.target.value as Severity)}
              >
                {SEVERITIES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="details">
              Details <span className="req">*</span>
            </label>
            <textarea
              id="details"
              rows={4}
              placeholder="What's happening, what you've tried, current state…"
              value={form.details}
              onChange={(e) => update("details", e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="suggested_action">Suggested action</label>
            <textarea
              id="suggested_action"
              rows={2}
              placeholder="Optional — what the next on-call should do"
              value={form.suggested_action}
              onChange={(e) => update("suggested_action", e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="author">
              Your name <span className="req">*</span>
            </label>
            <input
              id="author"
              type="text"
              placeholder="Jordan Lee"
              value={form.author}
              onChange={(e) => update("author", e.target.value)}
            />
          </div>

          <div className="actions actions--split">
            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? "Saving…" : "Save handoff note"}
            </button>
            <button type="button" className="linkbtn" onClick={onViewList}>
              View all notes →
            </button>
          </div>
        </form>
      </section>

      <aside className="sidecard">
        <h3>Why this matters</h3>
        <p>
          Capture handoff context in under 2 minutes so the incoming on-call
          isn't blind to open incidents, flaky services, and applied workarounds.
        </p>
        <ul className="hint-list">
          <li>
            <span className="sev sev--urgent">urgent</span> needs attention now
          </li>
          <li>
            <span className="sev sev--watch">watch</span> keep an eye on it
          </li>
          <li>
            <span className="sev sev--info">info</span> good to know
          </li>
        </ul>
      </aside>
    </div>
  );
}
