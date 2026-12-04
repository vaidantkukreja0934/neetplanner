"use strict";
// End-to-end API tests against a disposable SQLite database. No production
// paths, accounts or uploads are touched.
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");

const BACKEND = path.resolve(__dirname, "..");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function tempDir() { return fs.mkdtempSync(path.join(os.tmpdir(), "neetplanner-test-")); }
function port() { return 40000 + Math.floor(Math.random() * 15000); }

async function startServer() {
  const dir = tempDir();
  const env = {
    ...process.env,
    PORT: String(port()),
    HOST: "127.0.0.1",
    DATA_DIR: path.join(dir, "data"),
    UPLOAD_DIR: path.join(dir, "uploads"),
    COOKIE_SECURE: "false"
  };
  const logs = [];
  const proc = spawn(process.execPath, ["index.js"], { cwd: BACKEND, env, stdio: ["ignore", "pipe", "pipe"] });
  proc.stdout.on("data", (chunk) => logs.push(chunk.toString()));
  proc.stderr.on("data", (chunk) => logs.push(chunk.toString()));
  const base = `http://127.0.0.1:${env.PORT}`;
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(base + "/api/health");
      if (r.ok) return { dir, env, proc, logs, base, stop: () => proc.kill("SIGTERM") };
    } catch { /* not ready yet */ }
    await wait(100);
  }
  proc.kill("SIGTERM");
  throw new Error("Server did not become ready: " + logs.join(""));
}

async function request(ctx, url, opts = {}, cookie = "") {
  const headers = { ...(opts.headers || {}) };
  if (cookie) headers.cookie = cookie;
  const res = await fetch(ctx.base + url, { ...opts, headers, redirect: "manual" });
  const text = await res.text();
  let body = text;
  try { body = JSON.parse(text); } catch { /* plain text */ }
  return { res, body, text, setCookie: res.headers.get("set-cookie") || "" };
}

function createFirstUser(ctx) {
  const result = spawnSync(process.execPath, ["scripts/create-user.js"], {
    cwd: BACKEND,
    env: ctx.env,
    encoding: "utf8",
    input: "demo\nDemo Student\ncorrect-horse\ncorrect-horse\n"
  });
  assert.equal(result.status, 0, result.stderr);
}

async function login(ctx, password = "correct-horse") {
  const r = await request(ctx, "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "demo", password })
  });
  return r;
}

function cookieFrom(setCookie) {
  const match = /neet_planner_session=([^;]+)/.exec(setCookie);
  assert.ok(match, "expected neet_planner_session cookie");
  return `neet_planner_session=${match[1]}`;
}

const todayIST = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
}).format(new Date());
const futureDate = (days) => {
  const base = new Date(todayIST() + "T00:00:00Z");
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
};

describe("NeetPlanner API", () => {
  let ctx;
  let cookie;

  before(async () => {
    ctx = await startServer();
    createFirstUser(ctx);
    const r = await login(ctx);
    assert.equal(r.res.status, 200);
    cookie = cookieFrom(r.setCookie);
  });

  after(() => { if (ctx) ctx.stop(); });

  it("keeps health public and protects study endpoints", async () => {
    assert.equal((await request(ctx, "/api/health")).res.status, 200);
    assert.equal((await request(ctx, "/api/time")).res.status, 200);
    assert.equal((await request(ctx, "/api/chapters")).res.status, 401);
    assert.equal((await request(ctx, "/api/auth/status")).body.setup, true);
  });

  it("rejects bad passwords and missing users without leaking details", async () => {
    const bad = await login(ctx, "wrong-password");
    assert.equal(bad.res.status, 401);
    assert.equal(bad.body.error, "Incorrect username or password");
    const missing = await request(ctx, "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "nobody", password: "whatever" })
    });
    assert.equal(missing.res.status, 401);
  });

  it("issues an HttpOnly, SameSite cookie without Secure on HTTP", async () => {
    const r = await login(ctx);
    assert.match(r.setCookie, /neet_planner_session=/);
    assert.match(r.setCookie, /HttpOnly/);
    assert.match(r.setCookie, /SameSite=Lax/);
    assert.doesNotMatch(r.setCookie, /Secure/);
    assert.equal((await request(ctx, "/api/auth/me", {}, cookieFrom(r.setCookie))).body.username, "demo");
  });

  it("blocks cross-origin state changes and returns JSON 404 for unknown APIs", async () => {
    const csrf = await request(ctx, "/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Origin: "http://evil.example" },
      body: JSON.stringify({ theme: "dark" })
    }, cookie);
    assert.equal(csrf.res.status, 403);
    const missing = await request(ctx, "/api/does-not-exist", {}, cookie);
    assert.equal(missing.res.status, 404);
    assert.equal(missing.body.error, "Not found");
  });

  it("initializes exactly 89 active NEET chapters in the expected divisions", async () => {
    const chapters = (await request(ctx, "/api/chapters", {}, cookie)).body;
    assert.equal(chapters.length, 89);
    const counts = {};
    for (const c of chapters) counts[c.unit] = (counts[c.unit] || 0) + 1;
    assert.deepEqual(counts, {
      Physics: 31,
      "Physical Chemistry": 10,
      "Inorganic Chemistry": 6,
      "Organic Chemistry": 10,
      Botany: 17,
      Zoology: 15
    });
    assert.equal(new Set(chapters.map((c) => c.subject + "/" + c.unit + "/" + c.name)).size, 89);
  });

  it("creates weeks, tasks and weekly targets, and keeps dashboard counts consistent", async () => {
    const chapters = (await request(ctx, "/api/chapters?subject=Physics", {}, cookie)).body;
    const chapterId = chapters[0].id;
    const start = futureDate(10), end = futureDate(16);
    const week = await request(ctx, "/api/weeks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ start_date: start, end_date: end, title: "Test week" })
    }, cookie);
    assert.equal(week.res.status, 200);

    const task = await request(ctx, "/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: start, subject: "Physics", chapter_id: chapterId,
        title: "Read chapter 1", task_type: "NCERT", quantity: 2
      })
    }, cookie);
    assert.equal(task.res.status, 200);

    const dash = (await request(ctx, `/api/dashboard?date=${start}`, {}, cookie)).body;
    assert.equal(dash.total, 2);
    assert.equal(dash.completed, 0);

    const done = await request(ctx, `/api/tasks/${task.body.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: true, completed_quantity: 2 })
    }, cookie);
    assert.equal(done.res.status, 200);
    const dash2 = (await request(ctx, `/api/dashboard?date=${start}`, {}, cookie)).body;
    assert.equal(dash2.completed, 2);
    assert.equal(dash2.percent, 100);

    const target = await request(ctx, "/api/weekly-targets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        week_start: start, week_end: end, subject: "Physics", chapter_id: chapterId,
        target_amount: 5, dates: [start, end], task_type: "DPP"
      })
    }, cookie);
    assert.equal(target.res.status, 200);
    assert.equal(target.body.tasks.length, 2);
    assert.deepEqual(target.body.tasks.map((t) => t.quantity).sort(), [2, 3]);

    const badTarget = await request(ctx, "/api/weekly-targets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        week_start: start, week_end: end, subject: "Physics", chapter_id: chapterId,
        target_amount: 1, dates: ["not-a-date"]
      })
    }, cookie);
    assert.equal(badTarget.res.status, 400);

    const progress = (await request(ctx, "/api/progress", {}, cookie)).body;
    const row = progress.chapter.find((c) => c.id === chapterId);
    assert.equal(row.quantity, 7);
    assert.equal(row.done, 2);
  });

  it("validates dates and rejects javascript: links in resources", async () => {
    const chapters = (await request(ctx, "/api/chapters?subject=Chemistry", {}, cookie)).body;
    const chapterId = chapters[0].id;
    const badDate = await request(ctx, "/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: "not-a-date", subject: "Chemistry", title: "Bad" })
    }, cookie);
    assert.equal(badDate.res.status, 400);

    const impossibleDate = await request(ctx, "/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: "2026-02-31", subject: "Chemistry", title: "Bad calendar date" })
    }, cookie);
    assert.equal(impossibleDate.res.status, 400);

    const badUrl = await request(ctx, "/api/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chapter_id: chapterId, title: "Bad link", url: "javascript:alert(1)" })
    }, cookie);
    assert.equal(badUrl.res.status, 400);

    const good = await request(ctx, "/api/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chapter_id: chapterId, title: "Lecture notes", url: "https://example.test/notes" })
    }, cookie);
    assert.equal(good.res.status, 200);
    assert.equal(good.body.url, "https://example.test/notes");
  });

  it("records revisions, tests, notes and notes deletion", async () => {
    const chapters = (await request(ctx, "/api/chapters?subject=Biology", {}, cookie)).body;
    const due = futureDate(1);
    const rev = await request(ctx, "/api/revisions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chapter_id: chapters[0].id, due_date: due, interval_days: 7 })
    }, cookie);
    assert.equal(rev.res.status, 200);
    const patched = await request(ctx, `/api/revisions/${rev.body.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "done" })
    }, cookie);
    assert.equal(patched.body.status, "done");

    const test = await request(ctx, "/api/tests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Mock 1", date: due, total_questions: 200, correct: 150, score: 300 })
    }, cookie);
    assert.equal(test.res.status, 200);
    assert.equal((await request(ctx, "/api/progress", {}, cookie)).body.tests.count, 1);

    const note = await request(ctx, "/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Formula sheet", body: "Plain text formula" })
    }, cookie);
    assert.equal(note.res.status, 200);
    assert.equal((await request(ctx, `/api/notes/${note.body.id}`, { method: "DELETE" }, cookie)).res.status, 200);
    assert.equal((await request(ctx, `/api/notes/${note.body.id}`, { method: "DELETE" }, cookie)).res.status, 404);
  });

  it("exports and restores planner data without touching the account", async () => {
    const before = (await request(ctx, "/api/backup/export", {}, cookie)).body;
    assert.ok(before.tables.chapters.length === 89);
    assert.ok(!before.tables.auth_users);

    const note = await request(ctx, "/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Saved note", body: "restore me" })
    }, cookie);
    assert.equal(note.res.status, 200);
    await request(ctx, `/api/notes/${note.body.id}`, { method: "DELETE" }, cookie);
    assert.equal((await request(ctx, "/api/notes", {}, cookie)).body.length, 0);

    const imported = await request(ctx, "/api/backup/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(before)
    }, cookie);
    assert.equal(imported.res.status, 200, ctx.logs.join(""));
    assert.equal((await request(ctx, "/api/notes", {}, cookie)).body.length, 0);
    assert.equal((await request(ctx, "/api/chapters", {}, cookie)).body.length, 89);
    assert.equal((await request(ctx, "/api/auth/me", {}, cookie)).body.username, "demo");
  });

  it("serves uploaded files only to signed-in users", async () => {
    const form = new FormData();
    form.append("file", new Blob(["test"], { type: "application/pdf" }), "sample.pdf");
    form.append("chapter_id", "1");
    form.append("title", "Uploaded PDF");
    const r = await request(ctx, "/api/resources", { method: "POST", body: form }, cookie);
    assert.equal(r.res.status, 200);
    const uploaded = await request(ctx, r.body.path, {}, cookie);
    assert.equal(uploaded.res.status, 200);
    assert.equal((await request(ctx, r.body.path)).res.status, 401);
  });
});

describe("Chapter upgrade migration", () => {
  it("renames legacy chapter rows in place and preserves linked tasks", async () => {
    const ctx = await startServer();
    try {
      const Database = require("better-sqlite3");
      ctx.stop();
      await wait(300);
      const db = new Database(path.join(ctx.env.DATA_DIR, "neet-planner.db"));
      const chapter = db.prepare("SELECT id FROM chapters WHERE name=?").get("Some Basic Concepts of Chemistry");
      assert.ok(chapter, "seed chapter should exist");
      db.prepare("UPDATE chapters SET name=? WHERE id=?").run("Some Basic Concept of Chemistry", chapter.id);
      db.prepare("INSERT INTO tasks(date,title,subject,chapter_id,quantity) VALUES(?,?,?,?,?)")
        .run(futureDate(2), "Legacy link", "Chemistry", chapter.id, 1);
      db.close();

      // Restart against the same database: the startup migration must fix the name.
      let freshPort = port();
      while (freshPort === Number(ctx.env.PORT)) freshPort = port();
      const env = { ...ctx.env, PORT: String(freshPort) };
      const proc = spawn(process.execPath, ["index.js"], { cwd: BACKEND, env, stdio: ["ignore", "pipe", "pipe"] });
      const base = `http://127.0.0.1:${env.PORT}`;
      let ready = false;
      for (let i = 0; i < 120; i++) {
        try { if ((await fetch(base + "/api/health")).ok) { ready = true; break; } } catch { /* retry */ }
        await wait(100);
      }
      assert.ok(ready, "upgraded server should start");
      proc.kill("SIGTERM");

      const check = new Database(path.join(ctx.env.DATA_DIR, "neet-planner.db"), { readonly: true });
      const renamed = check.prepare("SELECT name FROM chapters WHERE id=?").get(chapter.id);
      const task = check.prepare("SELECT chapter_id FROM tasks WHERE title=?").get("Legacy link");
      check.close();
      assert.equal(renamed.name, "Some Basic Concepts of Chemistry");
      assert.equal(task.chapter_id, chapter.id);
    } finally {
      ctx.stop();
    }
  });

  it("migrates legacy tests and notes schemas, preserving data", async () => {
    const ctx = await startServer();
    try {
      const Database = require("better-sqlite3");
      ctx.stop();
      await wait(300);
      const db = new Database(path.join(ctx.env.DATA_DIR, "neet-planner.db"));
      db.exec(`
        DROP TABLE tests;
        CREATE TABLE tests (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          date TEXT,
          total_questions INTEGER,
          attempted INTEGER,
          correct INTEGER,
          score REAL,
          physics_score REAL,
          chemistry_score REAL,
          biology_score REAL,
          notes TEXT
        );
        DROP TABLE notes;
        CREATE TABLE notes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          body TEXT DEFAULT '',
          created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
      `);
      db.prepare("INSERT INTO tests(name,date,total_questions,attempted,correct,score,physics_score,chemistry_score,biology_score,notes) VALUES(?,?,?,?,?,?,?,?,?,?)")
        .run("Legacy mock", "2026-12-01", 180, 170, 120, 480, 160, 160, 160, "legacy analysis");
      db.prepare("INSERT INTO notes(title,body) VALUES(?,?)").run("Legacy note", "body");
      db.close();

      let freshPort = port();
      while (freshPort === Number(ctx.env.PORT)) freshPort = port();
      const env = { ...ctx.env, PORT: String(freshPort) };
      const proc = spawn(process.execPath, ["index.js"], { cwd: BACKEND, env, stdio: ["ignore", "pipe", "pipe"] });
      const base = `http://127.0.0.1:${env.PORT}`;
      let ready = false;
      for (let i = 0; i < 120; i++) {
        try { if ((await fetch(base + "/api/health")).ok) { ready = true; break; } } catch { /* retry */ }
        await wait(100);
      }
      assert.ok(ready, "upgraded server should start");
      proc.kill("SIGTERM");

      const check = new Database(path.join(ctx.env.DATA_DIR, "neet-planner.db"), { readonly: true });
      const test = check.prepare("SELECT physics,chemistry,biology,pdf_path,analysis,created_at FROM tests WHERE name=?").get("Legacy mock");
      const note = check.prepare("SELECT title,body,chapter_id FROM notes WHERE title=?").get("Legacy note");
      const testCols = check.prepare("PRAGMA table_info(tests)").all().map(x => x.name);
      check.close();
      assert.equal(test.physics, 160);
      assert.equal(test.chemistry, 160);
      assert.equal(test.biology, 160);
      assert.equal(test.pdf_path, "");
      assert.equal(test.analysis, "legacy analysis");
      assert.ok(test.created_at, "created_at should be backfilled");
      assert.ok(testCols.includes("created_at"));
      assert.equal(note.chapter_id, null);
      assert.equal(note.body, "body");
    } finally {
      ctx.stop();
    }
  });
});
