// Loaded before every test process (see the "test" scripts in package.json).
// 1. Lets Node resolve the project's extensionless TypeScript imports.
// 2. Points the app at a temporary database, so tests can never open data/app.db.
import fs from "node:fs";
import { registerHooks } from "node:module";
import os from "node:os";
import path from "node:path";

registerHooks({
  resolve(specifier, context, next) {
    if (/^\.{1,2}\//.test(specifier) && !path.extname(specifier) && !context.parentURL?.includes("/node_modules/")) specifier += ".ts";
    return next(specifier, context);
  },
});

process.env.APP_TIMEZONE = "Africa/Lagos";
// Set explicitly so a developer's own .env.local can never change test results.
Object.assign(process.env, { DEMO_MODE: "true", INITIAL_ADMIN_EMAIL: "", INITIAL_ADMIN_PASSWORD: "", CRON_SECRET: "", COOKIE_SECURE: "false" });

if (process.env.OASMS_SHARED_TEST_DB) {
  // A helper process that must share its parent's temporary database.
  process.env.DATABASE_PATH = process.env.OASMS_SHARED_TEST_DB;
} else {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "oasms-test-"));
  process.env.DATABASE_PATH = path.join(dir, "test.db");
  process.on("exit", () => {
    globalThis.__oasmsDb?.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
}
