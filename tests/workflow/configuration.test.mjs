// How the running app behaves with different environment settings.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { Browser } from "../helpers/browser.mjs";
import { startServer } from "../helpers/server.mjs";

const dir = path.dirname(process.env.DATABASE_PATH);
const cron = (base, secret) => fetch(`${base}/api/cron/reminders`, { method: "POST", headers: secret === undefined ? {} : { authorization: `Bearer ${secret}` } });

test("outside demo mode", { timeout: 60_000 }, async (t) => {
  const DATABASE_PATH = path.join(dir, "live.db");
  const admin = { INITIAL_ADMIN_EMAIL: "Owner@Example.test", INITIAL_ADMIN_PASSWORD: "a-long-password" };
  const server = await startServer({ DATABASE_PATH, DEMO_MODE: "false", CRON_SECRET: "change-me", ...admin });
  t.after(server.stop);
  const b = new Browser(server.base);
  await b.get("/");
  await t.test("landing page works with no services", () => assert.ok(b.status === 200 && b.text.includes("No services are open") && b.text.includes("No free times just now")));
  await b.get("/login");
  await t.test("D11: the login page shows no demo credentials", () => assert.doesNotMatch(b.text, /demo|password123/i));
  await b.login("admin@demo.test");
  await t.test("D11: demo accounts do not exist", () => assert.ok(!b.cookie && b.text.includes("Wrong email or password")));
  await b.login("owner@example.test", "a-long-password");
  await t.test("D11: the configured first admin can sign in", () => assert.ok(b.url.startsWith("/admin"), b.url));
  await t.test("D11: no demo users or appointments are created", () => {
    const d = new DatabaseSync(DATABASE_PATH, { readOnly: true });
    const n = (table) => d.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
    const counts = [n("users"), n("appointments"), n("services")];
    d.close();
    assert.deepEqual(counts, [1, 0, 0]);
  });
  await t.test("D11: the initial password is never written to the log", () => assert.ok(!server.output().includes("a-long-password")));
  for (const secret of ["change-me", "", undefined]) {
    const res = await cron(server.base, secret);
    await t.test(`D7: with the placeholder secret configured, "${secret}" is rejected`, () => assert.equal(res.status, 503));
  }
});

test("reminder endpoint with no secret configured", { timeout: 60_000 }, async (t) => {
  const server = await startServer({ DATABASE_PATH: path.join(dir, "nosecret.db"), CRON_SECRET: "" });
  t.after(server.stop);
  for (const secret of ["change-me", "", "undefined"]) {
    const res = await cron(server.base, secret);
    await t.test(`D7: "${secret}" is rejected`, () => assert.equal(res.status, 503));
  }
});

test("when the database cannot be read", { timeout: 60_000 }, async (t) => {
  const DATABASE_PATH = path.join(dir, "broken.db");
  fs.writeFileSync(DATABASE_PATH, "this is not a database ".repeat(100));
  const server = await startServer({ DATABASE_PATH }, { readyStatus: 500 });
  t.after(server.stop);
  const res = await fetch(`${server.base}/login`);
  const html = await res.text();
  await t.test("D14: the response is an error that reveals no internal details", () => {
    assert.equal(res.status, 500);
    assert.doesNotMatch(html, /not a database|SQLITE|node:sqlite|broken\.db|at getDb/i);
  });
});
