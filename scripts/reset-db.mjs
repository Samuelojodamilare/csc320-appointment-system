// Deletes the SQLite database so the app recreates it with fresh demo data
// on the next start. Stop the app before running this.
import fs from "node:fs";
import path from "node:path";

const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "app.db");
for (const f of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) {
  if (fs.existsSync(f)) fs.rmSync(f);
}
console.log(`Database removed (${dbPath}). Start the app again to recreate it with demo data.`);
