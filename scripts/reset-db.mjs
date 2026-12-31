// Deletes the SQLite database so the app recreates it on the next start.
// Stop the app before running this. It uses DATABASE_PATH from the terminal,
// .env.local or .env, and otherwise data/app.db.
import fs from "node:fs";
import path from "node:path";
import "./load-env.mjs";

const dbPath = path.resolve(process.env.DATABASE_PATH || path.join("data", "app.db"));
const files = [dbPath, `${dbPath}-wal`, `${dbPath}-shm`].filter((f) => fs.existsSync(f));
if (files.length === 0) {
  console.log(`Nothing to remove: ${dbPath} does not exist.`);
} else {
  try {
    for (const f of files) fs.rmSync(f);
  } catch (e) {
    console.error(`Could not remove ${dbPath} (${e.code}). Stop the app and try again.`);
    process.exit(1);
  }
  console.log(`Database removed (${dbPath}). Start the app again to recreate it.`);
  console.log(process.env.DEMO_MODE === "true" ? "Demo mode is on, so demo data will be added." : "Demo mode is off, so no demo accounts will be added.");
}
