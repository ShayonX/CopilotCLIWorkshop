const SEVERITIES = ["info", "watch", "urgent"];

const REQUIRED_FIELDS = [
  ["title", "Title"],
  ["service", "Service"],
  ["severity", "Severity"],
  ["details", "Details"],
  ["author", "Author"],
];

function asTrimmedString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validateNoteInput(input) {
  const data = input || {};
  const errors = [];

  for (const [key, label] of REQUIRED_FIELDS) {
    if (!asTrimmedString(data[key])) {
      errors.push(`${label} is required.`);
    }
  }

  const severity = asTrimmedString(data.severity);
  if (severity && !SEVERITIES.includes(severity)) {
    errors.push(`Severity must be one of: ${SEVERITIES.join(", ")}.`);
  }

  return errors;
}

function createNote(db, input) {
  const errors = validateNoteInput(input);
  if (errors.length > 0) {
    const err = new Error("Invalid note input");
    err.validation = errors;
    throw err;
  }

  const note = {
    title: asTrimmedString(input.title),
    service: asTrimmedString(input.service),
    severity: asTrimmedString(input.severity),
    details: asTrimmedString(input.details),
    suggested_action: asTrimmedString(input.suggested_action) || null,
    author: asTrimmedString(input.author),
    status: "open",
    source: "manual",
    created_at: new Date().toISOString(),
  };

  const stmt = db.prepare(
    `INSERT INTO notes (title, service, severity, details, suggested_action, author, status, source, created_at)
     VALUES (@title, @service, @severity, @details, @suggested_action, @author, @status, @source, @created_at)`
  );
  const result = stmt.run(note);

  return db.prepare("SELECT * FROM notes WHERE id = ?").get(result.lastInsertRowid);
}

function listNotes(db) {
  return db
    .prepare(
      "SELECT * FROM notes WHERE status != 'draft' ORDER BY datetime(created_at) DESC, id DESC"
    )
    .all();
}

module.exports = { validateNoteInput, createNote, listNotes, SEVERITIES };
