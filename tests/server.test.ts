import fs from "fs";
import os from "os";
import path from "path";
import request from "supertest";
import app from "../src/server";
import { listNotes, resetNotesStoreForTests } from "../src/notesStore";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "handoff-notes-test-"));
process.env.NOTES_DB_PATH = path.join(tempDir, "notes.sqlite");

afterEach(() => {
  resetNotesStoreForTests();
  if (fs.existsSync(process.env.NOTES_DB_PATH as string)) {
    fs.rmSync(process.env.NOTES_DB_PATH as string, { force: true });
  }
});

afterAll(() => {
  resetNotesStoreForTests();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe("smoke", () => {
  it("GET / returns 200", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.text).toContain("On-Call Handoff Notes");
  });

  it("GET /healthz returns ok", async () => {
    const res = await request(app).get("/healthz");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});

describe("create note", () => {
  it("GET /notes/new renders the create form", async () => {
    const res = await request(app).get("/notes/new");

    expect(res.status).toBe(200);
    expect(res.text).toContain("Create a handoff note");
    expect(res.text).toContain("Service / area");
    expect(res.text).toContain("Suggested action");
  });

  it("POST /api/notes rejects missing required fields", async () => {
    const res = await request(app)
      .post("/api/notes")
      .send({ title: "Auth is noisy", severity: "watch" });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual(expect.arrayContaining([
      "Service / area is required.",
      "Details are required.",
      "Author is required.",
    ]));
    expect(listNotes()).toHaveLength(0);
  });

  it("POST /api/notes saves a valid handoff note", async () => {
    const res = await request(app)
      .post("/api/notes")
      .send({
        title: "Auth retries spiking",
        service: "AuthService",
        severity: "urgent",
        details: "Retry rate is above baseline after the latest deployment.",
        suggestedAction: "Watch dashboards and roll back if errors continue.",
        author: "Many",
      });

    expect(res.status).toBe(201);
    expect(res.body.note).toMatchObject({
      title: "Auth retries spiking",
      service: "AuthService",
      severity: "urgent",
      details: "Retry rate is above baseline after the latest deployment.",
      suggestedAction: "Watch dashboards and roll back if errors continue.",
      author: "Many",
      status: "open",
      source: "manual",
      resolvedAt: null,
    });
    expect(Date.parse(res.body.note.createdAt)).not.toBeNaN();

    const notes = listNotes();
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({
      title: "Auth retries spiking",
      status: "open",
      source: "manual",
    });
  });
});
