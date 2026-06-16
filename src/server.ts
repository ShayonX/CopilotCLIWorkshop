import express from "express";
import fs from "fs";
import path from "path";
import { createNote } from "./notesStore";
import { NOTE_SEVERITIES, type CreateNoteInput, type Severity } from "./shared/notes";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const clientDistPath = path.join(__dirname, "client");

if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
}

app.get("/healthz", (_req, res) => res.json({ ok: true }));

app.post("/api/notes", (req, res) => {
  const validation = parseCreateNoteInput(req.body);

  if (!validation.ok) {
    res.status(400).json({ errors: validation.errors });
    return;
  }

  const note = createNote(validation.input);
  res.status(201).json({ note });
});

app.get("/", (_req, res) => {
  const indexPath = path.join(clientDistPath, "index.html");

  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
    return;
  }

  res.send(`
    <h1>On-Call Handoff Notes</h1>
    <p>Starter app is running. Time to build!</p>
    <p><a href="/notes/new">Create a handoff note</a></p>
  `);
});

app.get("/notes/new", (_req, res) => {
  const indexPath = path.join(clientDistPath, "index.html");

  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
    return;
  }

  res.send(`
    <h1>Create a handoff note</h1>
    <form method="post" action="/api/notes">
      <label>Title <input name="title" required /></label>
      <label>Service / area <input name="service" required /></label>
      <label>Severity
        <select name="severity" required>
          <option value="info">info</option>
          <option value="watch">watch</option>
          <option value="urgent">urgent</option>
        </select>
      </label>
      <label>Details <textarea name="details" required></textarea></label>
      <label>Suggested action <textarea name="suggestedAction"></textarea></label>
      <label>Author <input name="author" required /></label>
      <button type="submit">Create note</button>
    </form>
  `);
});

app.get("*", (_req, res) => {
  const indexPath = path.join(clientDistPath, "index.html");

  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
    return;
  }

  res.redirect("/");
});

function parseCreateNoteInput(body: unknown):
  | { ok: true; input: CreateNoteInput }
  | { ok: false; errors: string[] } {
  const values = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const title = readString(values.title);
  const service = readString(values.service);
  const severity = readString(values.severity);
  const details = readString(values.details);
  const suggestedAction = readString(values.suggestedAction);
  const author = readString(values.author);
  const errors: string[] = [];

  if (!title) errors.push("Title is required.");
  if (!service) errors.push("Service / area is required.");
  if (!severity) errors.push("Severity is required.");
  if (severity && !NOTE_SEVERITIES.includes(severity as Severity)) {
    errors.push("Severity must be info, watch, or urgent.");
  }
  if (!details) errors.push("Details are required.");
  if (!author) errors.push("Author is required.");

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    input: {
      title,
      service,
      severity: severity as Severity,
      details,
      suggestedAction,
      author,
    },
  };
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Listening on http://localhost:${PORT}`));
}

export default app;
