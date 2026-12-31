import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";

// The scripts run inside a temporary folder with its own .env.local, never in the project.
const script = (name: string) => fileURLToPath(new URL(`../../scripts/${name}`, import.meta.url));
const base = path.dirname(process.env.DATABASE_PATH!);

function folder(t: TestContext, files: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(base, "scripts-"));
  assert.match(dir, /oasms-test-/);
  fs.mkdirSync(path.join(dir, "data"));
  for (const [f, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, f), text);
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return { dir, has: (f: string) => fs.existsSync(path.join(dir, f)) };
}
function runScript(name: string, cwd: string, extra: Record<string, string> = {}): Promise<{ code: number | null; output: string }> {
  const env: NodeJS.ProcessEnv = { ...process.env, ...extra };
  for (const k of ["DATABASE_PATH", "CRON_SECRET", "APP_URL"]) if (!(k in extra)) delete env[k];
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [script(name)], { cwd, env });
    let output = "";
    p.stdout.on("data", (d) => (output += d));
    p.stderr.on("data", (d) => (output += d));
    p.on("close", (code) => resolve({ code, output }));
  });
}
async function fakeApp(t: TestContext, status = 200) {
  const seen: (string | undefined)[] = [];
  const s = http.createServer((req, res) => {
    seen.push(req.headers.authorization);
    res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(status === 200 ? { ok: true, sent: 3 } : { error: "Unauthorised" }));
  });
  await new Promise<void>((r) => s.listen(0, "127.0.0.1", r));
  t.after(() => s.close());
  return { seen, url: `http://127.0.0.1:${(s.address() as AddressInfo).port}` };
}
const SECRET = "a-test-secret-of-good-length";

test("D8: reset-db deletes the database named in .env.local and leaves the default one", async (t) => {
  const f = folder(t, { ".env.local": "DATABASE_PATH=./data/custom.db\n", "data/custom.db": "x", "data/custom.db-wal": "x", "data/custom.db-shm": "x", "data/app.db": "keep" });
  const r = await runScript("reset-db.mjs", f.dir);
  assert.equal(r.code, 0, r.output);
  assert.deepEqual(["data/custom.db", "data/custom.db-wal", "data/custom.db-shm", "data/app.db"].map(f.has), [false, false, false, true]);
});
test("D8: a value set in the terminal wins over .env.local, which wins over .env", async (t) => {
  const f = folder(t, { ".env": "DATABASE_PATH=./data/env.db\n", ".env.local": "DATABASE_PATH=./data/local.db\n", "data/env.db": "x", "data/local.db": "x", "data/shell.db": "x" });
  await runScript("reset-db.mjs", f.dir, { DATABASE_PATH: "./data/shell.db" });
  assert.deepEqual(["data/shell.db", "data/local.db", "data/env.db"].map(f.has), [false, true, true]);
  await runScript("reset-db.mjs", f.dir);
  assert.deepEqual(["data/local.db", "data/env.db"].map(f.has), [false, true]);
});
test("reset-db uses data/app.db without configuration and copes with a missing file", async (t) => {
  const f = folder(t, { "data/app.db": "x" });
  assert.equal((await runScript("reset-db.mjs", f.dir)).code, 0);
  assert.equal(f.has("data/app.db"), false);
  const again = await runScript("reset-db.mjs", f.dir);
  assert.equal(again.code, 0);
  assert.match(again.output, /nothing to remove/i);
});
test("D8: run-reminders uses the secret and address from .env.local", async (t) => {
  const app = await fakeApp(t);
  const f = folder(t, { ".env.local": `CRON_SECRET=${SECRET}\nAPP_URL=${app.url}\n` });
  const r = await runScript("run-reminders.mjs", f.dir);
  assert.equal(r.code, 0, r.output);
  assert.deepEqual(app.seen, [`Bearer ${SECRET}`]);
  assert.match(r.output, /3 reminder/);
});
test("D7: run-reminders sends nothing without a safe secret", async (t) => {
  const app = await fakeApp(t);
  for (const secret of ["", "change-me", "short"]) {
    const f = folder(t, { ".env.local": `CRON_SECRET=${secret}\nAPP_URL=${app.url}\n` });
    const r = await runScript("run-reminders.mjs", f.dir);
    assert.equal(r.code, 1, `"${secret}"`);
    assert.match(r.output, /CRON_SECRET/);
  }
  assert.deepEqual(app.seen, []);
});
test("run-reminders reports a refused or unreachable app without printing the secret", async (t) => {
  const app = await fakeApp(t, 401);
  for (const url of [app.url, "http://127.0.0.1:1"]) {
    const r = await runScript("run-reminders.mjs", folder(t, {}).dir, { CRON_SECRET: SECRET, APP_URL: url });
    assert.equal(r.code, 1);
    assert.match(r.output, /failed/i);
    assert.ok(!r.output.includes(SECRET));
  }
});
