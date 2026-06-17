const { validateNoteInput } = require("./notes");

// Canned WorkIQ suggestions used when WorkIQ / Copilot CLI is unavailable, so
// the import script and demo always work offline. These mirror the kind of
// handoff-worthy context WorkIQ would surface from Teams chats, emails, IcMs.
const MOCK_SUGGESTIONS = [
  {
    title: "AuthService SEV-2: token-validation latency (watch overnight)",
    service: "AuthService",
    severity: "urgent",
    details:
      "SEV-2 around 14:20 UTC. Token-validation p95 spiked to ~3s, elevated 5xx on Billing API downstream. Rolled back to build 8819 and bumped pool 50->100; p95 back under 400ms. One replica in West US 2 still shows intermittent timeouts.",
    suggested_action:
      "Confirm the West US 2 replica is stable by 09:00; make the pool-size change permanent.",
    author: "WorkIQ",
    source_detail: "From IcM 0123456 email, 1 day ago",
  },
  {
    title: "Contoso escalation (#44781) awaiting update",
    service: "AuthService",
    severity: "watch",
    details:
      "Customer Contoso saw failed logins during the AuthService incident window and are owed an update on resolution and impact.",
    suggested_action: "Send Contoso a status update before end of shift.",
    author: "WorkIQ",
    source_detail: "From Teams chat with @alice, 2 days ago",
  },
  {
    title: "Billing API retries masking upstream auth timeouts",
    service: "Billing API",
    severity: "info",
    details:
      "Meeting notes flag that Billing API aggressive retries hid the auth timeouts for ~10 min, delaying detection. Consider tightening retry budget / adding a circuit breaker.",
    suggested_action: "File a repair item to review Billing API retry policy.",
    author: "WorkIQ",
    source_detail: "From meeting 'Reliability sync', 3 days ago",
  },
];

function getMockSuggestions() {
  return MOCK_SUGGESTIONS.map((s) => ({ ...s }));
}

function createSuggestion(db, input) {
  const data = input || {};
  const errors = validateNoteInput(data);
  if (errors.length > 0) {
    const err = new Error("Invalid suggestion input");
    err.validation = errors;
    throw err;
  }

  const row = {
    title: String(data.title).trim(),
    service: String(data.service).trim(),
    severity: String(data.severity).trim(),
    details: String(data.details).trim(),
    suggested_action: data.suggested_action
      ? String(data.suggested_action).trim()
      : null,
    author: String(data.author).trim(),
    status: "draft",
    source: "workiq",
    source_detail: data.source_detail ? String(data.source_detail).trim() : null,
    created_at: new Date().toISOString(),
  };

  const stmt = db.prepare(
    `INSERT INTO notes (title, service, severity, details, suggested_action, author, status, source, source_detail, created_at)
     VALUES (@title, @service, @severity, @details, @suggested_action, @author, @status, @source, @source_detail, @created_at)`
  );
  const result = stmt.run(row);
  return db.prepare("SELECT * FROM notes WHERE id = ?").get(result.lastInsertRowid);
}

function listSuggestions(db) {
  return db
    .prepare(
      "SELECT * FROM notes WHERE status = 'draft' AND source = 'workiq' ORDER BY datetime(created_at) DESC, id DESC"
    )
    .all();
}

function getSuggestion(db, id) {
  return db
    .prepare("SELECT * FROM notes WHERE id = ? AND status = 'draft'")
    .get(id);
}

const EDITABLE_FIELDS = [
  "title",
  "service",
  "severity",
  "details",
  "suggested_action",
  "author",
];

// Promote a draft suggestion to a real (open) note, optionally applying edits.
function acceptSuggestion(db, id, edits) {
  const existing = getSuggestion(db, id);
  if (!existing) return null;

  const merged = { ...existing };
  if (edits) {
    for (const key of EDITABLE_FIELDS) {
      if (edits[key] !== undefined && edits[key] !== null) {
        merged[key] = String(edits[key]).trim();
      }
    }
  }

  const errors = validateNoteInput(merged);
  if (errors.length > 0) {
    const err = new Error("Invalid note input");
    err.validation = errors;
    throw err;
  }

  db.prepare(
    `UPDATE notes
       SET title = @title, service = @service, severity = @severity,
           details = @details, suggested_action = @suggested_action,
           author = @author, status = 'open'
     WHERE id = @id`
  ).run({
    id,
    title: merged.title,
    service: merged.service,
    severity: merged.severity,
    details: merged.details,
    suggested_action: merged.suggested_action || null,
    author: merged.author,
  });

  return db.prepare("SELECT * FROM notes WHERE id = ?").get(id);
}

function dismissSuggestion(db, id) {
  const info = db
    .prepare("DELETE FROM notes WHERE id = ? AND status = 'draft'")
    .run(id);
  return info.changes > 0;
}

module.exports = {
  MOCK_SUGGESTIONS,
  getMockSuggestions,
  createSuggestion,
  listSuggestions,
  getSuggestion,
  acceptSuggestion,
  dismissSuggestion,
};
