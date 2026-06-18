#!/usr/bin/env node
/*
 * import:workiq — populate "Suggested notes" (draft, source=workiq) in SQLite.
 *
 * The APP never calls WorkIQ. This standalone script is the only thing that
 * talks to WorkIQ — via Copilot CLI — and it writes results into the same
 * SQLite DB the app reads from.
 *
 * Modes:
 *   - Live  : set WORKIQ_LIVE=1 to shell out to Copilot CLI with a
 *             WorkIQ-flavored prompt and parse JSON suggestions.
 *   - Mock  : default / fallback. Uses canned suggestions so the demo always
 *             works offline. Any failure in live mode falls back to mock.
 */
const { execFileSync } = require("child_process");

const { openDb, resolveDbPath } = require("../src/db");
const { createSuggestion, getMockSuggestions } = require("../src/suggestions");

const WORKIQ_PROMPT = `Using WorkIQ, scan my Teams chats, emails, meetings, and IcMs from the past 7 days
for on-call handoff-worthy items (open incidents, flaky services, applied workarounds,
customer escalations, follow-ups). Return ONLY a JSON array. Each element must have:
title, service, severity (one of info|watch|urgent), details, suggested_action (optional),
author, source_detail (where it came from, e.g. "From Teams chat with @alice, 2 days ago").`;

function tryLiveImport() {
  // Best-effort: invoke Copilot CLI. Any failure throws and we fall back to mock.
  const out = execFileSync("copilot", ["-p", WORKIQ_PROMPT], {
    encoding: "utf8",
    timeout: 120000,
    stdio: ["ignore", "pipe", "ignore"],
  });
  const match = out.match(/\[[\s\S]*\]/);
  if (!match) throw new Error("No JSON array found in Copilot CLI output.");
  const parsed = JSON.parse(match[0]);
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("Copilot CLI returned no suggestions.");
  }
  return parsed;
}

function getSuggestions() {
  if (process.env.WORKIQ_LIVE === "1") {
    try {
      const live = tryLiveImport();
      console.log(`WorkIQ (live): received ${live.length} suggestion(s).`);
      return live;
    } catch (err) {
      console.warn(
        `WorkIQ live import unavailable (${err.message}). Falling back to mock data.`
      );
    }
  } else {
    console.log("WorkIQ mock mode (set WORKIQ_LIVE=1 to use Copilot CLI).");
  }
  return getMockSuggestions();
}

function main() {
  const db = openDb();
  const suggestions = getSuggestions();

  let written = 0;
  const skipped = [];
  for (const s of suggestions) {
    try {
      const note = createSuggestion(db, s);
      written += 1;
      console.log(`  + draft #${note.id}  [${note.severity}] ${note.title}`);
    } catch (err) {
      skipped.push(`${s.title || "(untitled)"}: ${err.message}`);
    }
  }

  console.log(
    `\nimport:workiq complete — ${written} draft suggestion(s) written` +
      (skipped.length ? `, ${skipped.length} skipped` : "") +
      `. DB: ${resolveDbPath()}`
  );
  if (skipped.length) skipped.forEach((m) => console.warn(`  ! skipped ${m}`));

  if (written === 0) {
    console.error("No suggestions were written. Something is wrong.");
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main();
}

module.exports = { getSuggestions, WORKIQ_PROMPT };
