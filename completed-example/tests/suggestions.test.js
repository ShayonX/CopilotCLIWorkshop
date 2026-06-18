const request = require("supertest");

process.env.DB_PATH = ":memory:";
const app = require("../src/server");
const { getSuggestions } = require("../scripts/import-workiq");
const {
  createSuggestion,
  listSuggestions,
} = require("../src/suggestions");

const db = app.locals.db;

function seedSuggestion(overrides = {}) {
  return createSuggestion(db, {
    title: "Flaky replica in West US 2",
    service: "AuthService",
    severity: "watch",
    details: "One replica shows intermittent timeouts after the rollback.",
    suggested_action: "Confirm stability by 09:00.",
    author: "WorkIQ",
    source_detail: "From Teams chat with @alice, 2 days ago",
    ...overrides,
  });
}

describe("import:workiq script", () => {
  it("falls back to at least one mock suggestion when WorkIQ is unavailable", () => {
    const previous = process.env.WORKIQ_LIVE;
    delete process.env.WORKIQ_LIVE;
    const suggestions = getSuggestions();
    if (previous !== undefined) process.env.WORKIQ_LIVE = previous;

    expect(Array.isArray(suggestions)).toBe(true);
    expect(suggestions.length).toBeGreaterThanOrEqual(1);
    suggestions.forEach((s) => {
      expect(s.title).toEqual(expect.any(String));
      expect(["info", "watch", "urgent"]).toContain(s.severity);
    });
  });
});

describe("createSuggestion", () => {
  it("stores drafts with status='draft' and source='workiq'", () => {
    const draft = seedSuggestion({ title: "Draft default check" });
    expect(draft.status).toBe("draft");
    expect(draft.source).toBe("workiq");
    expect(draft.source_detail).toContain("Teams chat");
  });
});

describe("GET /suggestions and GET /notes separation", () => {
  it("drafts appear under /suggestions and not under /notes", async () => {
    const draft = seedSuggestion({ title: "Separation check" });

    const sug = await request(app).get("/suggestions");
    expect(sug.status).toBe(200);
    expect(sug.body.map((s) => s.id)).toContain(draft.id);

    const notes = await request(app).get("/notes");
    expect(notes.body.map((n) => n.id)).not.toContain(draft.id);

    const row = sug.body.find((s) => s.id === draft.id);
    expect(row.source_detail).toEqual(expect.any(String));
  });
});

describe("POST /suggestions/:id/accept", () => {
  it("promotes a draft to an open note and removes it from suggestions", async () => {
    const draft = seedSuggestion({ title: "Accept me" });

    const res = await request(app)
      .post(`/suggestions/${draft.id}/accept`)
      .send({});
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("open");

    expect(listSuggestions(db).map((s) => s.id)).not.toContain(draft.id);

    const notes = await request(app).get("/notes");
    expect(notes.body.map((n) => n.id)).toContain(draft.id);
  });

  it("applies edits when accepting (edit-then-accept)", async () => {
    const draft = seedSuggestion({ title: "Original title" });

    const res = await request(app)
      .post(`/suggestions/${draft.id}/accept`)
      .send({ title: "Edited title", severity: "urgent" });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Edited title");
    expect(res.body.severity).toBe("urgent");
    expect(res.body.status).toBe("open");
  });

  it("returns 404 for an unknown suggestion id", async () => {
    const res = await request(app).post("/suggestions/999999/accept").send({});
    expect(res.status).toBe(404);
  });
});

describe("DELETE /suggestions/:id", () => {
  it("dismisses a draft and removes it from the DB", async () => {
    const draft = seedSuggestion({ title: "Dismiss me" });

    const res = await request(app).delete(`/suggestions/${draft.id}`);
    expect(res.status).toBe(204);

    expect(listSuggestions(db).map((s) => s.id)).not.toContain(draft.id);

    const notes = await request(app).get("/notes");
    expect(notes.body.map((n) => n.id)).not.toContain(draft.id);
  });

  it("returns 404 when dismissing an unknown id", async () => {
    const res = await request(app).delete("/suggestions/999999");
    expect(res.status).toBe(404);
  });
});
