const request = require("supertest");

process.env.DB_PATH = ":memory:";
const app = require("../src/server");
const { validateNoteInput } = require("../src/notes");

const validNote = {
  title: "AuthService throwing 503s",
  service: "AuthService",
  severity: "urgent",
  details: "Intermittent 503s since 14:00 UTC. Restarting pods helps temporarily.",
  suggested_action: "Watch error rate; escalate if > 5%.",
  author: "Jordan Lee",
};

describe("smoke", () => {
  it("GET /healthz returns ok", async () => {
    const res = await request(app).get("/healthz");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});

describe("validateNoteInput", () => {
  it("returns no errors for a valid note", () => {
    expect(validateNoteInput(validNote)).toEqual([]);
  });

  it("flags every missing required field", () => {
    const errors = validateNoteInput({});
    expect(errors).toEqual(
      expect.arrayContaining([
        "Title is required.",
        "Service is required.",
        "Severity is required.",
        "Details is required.",
        "Author is required.",
      ])
    );
  });

  it("rejects an invalid severity value", () => {
    const errors = validateNoteInput({ ...validNote, severity: "critical" });
    expect(errors).toEqual(
      expect.arrayContaining(["Severity must be one of: info, watch, urgent."])
    );
  });
});

describe("POST /notes", () => {
  it("creates a note with timestamp, author, and manual/open defaults", async () => {
    const res = await request(app).post("/notes").send(validNote);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: validNote.title,
      service: validNote.service,
      severity: "urgent",
      author: "Jordan Lee",
      status: "open",
      source: "manual",
    });
    expect(res.body.id).toEqual(expect.any(Number));
    expect(typeof res.body.created_at).toBe("string");
    expect(Number.isNaN(Date.parse(res.body.created_at))).toBe(false);
  });

  it("rejects a note missing required fields with 400 and errors", async () => {
    const res = await request(app)
      .post("/notes")
      .send({ title: "", service: "", severity: "", details: "", author: "" });
    expect(res.status).toBe(400);
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it("treats suggested_action as optional", async () => {
    const { suggested_action, ...withoutAction } = validNote;
    void suggested_action;
    const res = await request(app).post("/notes").send(withoutAction);
    expect(res.status).toBe(201);
    expect(res.body.suggested_action).toBeNull();
  });
});

describe("GET /notes", () => {
  it("returns notes newest first with the expected row fields", async () => {
    const first = await request(app)
      .post("/notes")
      .send({ ...validNote, title: "Older note" });
    const second = await request(app)
      .post("/notes")
      .send({ ...validNote, title: "Newer note" });

    const res = await request(app).get("/notes");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const ids = res.body.map((n) => n.id);
    // Newer (higher id) must appear before older.
    expect(ids.indexOf(second.body.id)).toBeLessThan(ids.indexOf(first.body.id));

    const row = res.body[0];
    expect(row).toEqual(
      expect.objectContaining({
        created_at: expect.any(String),
        author: expect.any(String),
        service: expect.any(String),
        severity: expect.any(String),
        title: expect.any(String),
        status: expect.any(String),
      })
    );
  });
});
