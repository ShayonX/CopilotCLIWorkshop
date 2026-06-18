const express = require("express");
const path = require("path");
const fs = require("fs");

const { openDb } = require("./db");
const { createNote, listNotes } = require("./notes");
const {
  listSuggestions,
  acceptSuggestion,
  dismissSuggestion,
} = require("./suggestions");

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const db = openDb();
app.locals.db = db;

const CLIENT_DIST = path.join(__dirname, "..", "client", "dist");
const hasBuiltClient = fs.existsSync(path.join(CLIENT_DIST, "index.html"));

app.get("/healthz", (_req, res) => res.json({ ok: true }));

app.get("/notes", (_req, res) => {
  try {
    res.json(listNotes(app.locals.db));
  } catch (err) {
    console.error(err);
    res.status(500).json({ errors: ["Unexpected server error."] });
  }
});

app.post("/notes", (req, res) => {
  try {
    const note = createNote(app.locals.db, req.body);
    res.status(201).json(note);
  } catch (err) {
    if (err.validation) {
      return res.status(400).json({ errors: err.validation });
    }
    console.error(err);
    res.status(500).json({ errors: ["Unexpected server error."] });
  }
});

// --- WorkIQ suggestions (draft notes) ---
// The app only reads suggestions from SQLite; it never calls WorkIQ directly.
// Drafts are populated by the `npm run import:workiq` script.
app.get("/suggestions", (_req, res) => {
  try {
    res.json(listSuggestions(app.locals.db));
  } catch (err) {
    console.error(err);
    res.status(500).json({ errors: ["Unexpected server error."] });
  }
});

app.post("/suggestions/:id/accept", (req, res) => {
  try {
    const note = acceptSuggestion(app.locals.db, Number(req.params.id), req.body);
    if (!note) return res.status(404).json({ errors: ["Suggestion not found."] });
    res.json(note);
  } catch (err) {
    if (err.validation) {
      return res.status(400).json({ errors: err.validation });
    }
    console.error(err);
    res.status(500).json({ errors: ["Unexpected server error."] });
  }
});

app.delete("/suggestions/:id", (req, res) => {
  try {
    const dismissed = dismissSuggestion(app.locals.db, Number(req.params.id));
    if (!dismissed)
      return res.status(404).json({ errors: ["Suggestion not found."] });
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ errors: ["Unexpected server error."] });
  }
});

if (hasBuiltClient) {
  app.use(express.static(CLIENT_DIST));
  app.get("/", (_req, res) => res.sendFile(path.join(CLIENT_DIST, "index.html")));
} else {
  app.get("/", (_req, res) => {
    res.send(`
      <h1>On-Call Handoff Notes</h1>
      <p>API is running, but the React client has not been built yet.</p>
      <p>Run <code>npm run build:client</code> and reload.</p>
    `);
  });
}

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Listening on http://localhost:${PORT}`));
}

module.exports = app;
