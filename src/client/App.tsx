import { FormEvent, useState } from "react";
import { NOTE_SEVERITIES, type CreateNoteInput, type PersistedNote } from "../shared/notes";

const initialForm: CreateNoteInput = {
  title: "",
  service: "",
  severity: "info",
  details: "",
  suggestedAction: "",
  author: "",
};

export default function App() {
  const [form, setForm] = useState<CreateNoteInput>(initialForm);
  const [errors, setErrors] = useState<string[]>([]);
  const [savedNote, setSavedNote] = useState<PersistedNote | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrors([]);
    setSavedNote(null);

    const response = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const payload = await response.json();
    setIsSubmitting(false);

    if (!response.ok) {
      setErrors(Array.isArray(payload.errors) ? payload.errors : ["Unable to create note."]);
      return;
    }

    setSavedNote(payload.note);
    setForm(initialForm);
  }

  return (
    <div className="viewport-frame">
      <main className="app-shell">
      <section className="hero">
        <p className="eyebrow">On-Call Handoff Notes</p>
        <h1>Create a handoff note</h1>
        <p>Capture what the incoming on-call needs to know before context gets lost.</p>
      </section>

      {errors.length > 0 && (
        <div role="alert" className="alert error">
          <strong>Fix these fields:</strong>
          <ul>
            {errors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        </div>
      )}

      {savedNote && (
        <div role="status" className="alert success">
          Created <strong>{savedNote.title}</strong> for {savedNote.service}.
        </div>
      )}

      <form className="note-form" onSubmit={handleSubmit}>
        <label>
          Title
          <input
            name="title"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            required
          />
        </label>

        <label>
          Service / area
          <input
            name="service"
            value={form.service}
            onChange={(event) => setForm({ ...form, service: event.target.value })}
            required
          />
        </label>

        <label>
          Severity
          <select
            name="severity"
            value={form.severity}
            onChange={(event) => setForm({ ...form, severity: event.target.value as CreateNoteInput["severity"] })}
            required
          >
            {NOTE_SEVERITIES.map((severity) => (
              <option key={severity} value={severity}>{severity}</option>
            ))}
          </select>
        </label>

        <label>
          Details
          <textarea
            name="details"
            value={form.details}
            onChange={(event) => setForm({ ...form, details: event.target.value })}
            required
          />
        </label>

        <label>
          Suggested action
          <textarea
            name="suggestedAction"
            value={form.suggestedAction}
            onChange={(event) => setForm({ ...form, suggestedAction: event.target.value })}
          />
        </label>

        <label>
          Author
          <input
            name="author"
            value={form.author}
            onChange={(event) => setForm({ ...form, author: event.target.value })}
            required
          />
        </label>

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating..." : "Create note"}
        </button>
      </form>
      </main>
    </div>
  );
}
