// Loads the same settings files as the app. Values already set in the terminal
// win over .env.local, which wins over .env.
import fs from "node:fs";

for (const file of [".env.local", ".env"]) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}
