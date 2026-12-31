import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = net.createServer().once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

/** Starts the production build on a free port with the temporary test database. */
export async function startServer(env, { readyStatus = 200 } = {}) {
  if (!fs.existsSync(".next/BUILD_ID")) throw new Error("No production build found. Run: npm run build");
  if (!/oasms-test-/.test(env.DATABASE_PATH ?? process.env.DATABASE_PATH ?? "")) throw new Error("Refusing to start without a temporary test database.");
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (d) => (output += d));
  child.stderr.on("data", (d) => (output += d));
  const exited = new Promise((r) => child.once("exit", r));
  const stop = async () => {
    child.kill();
    await exited;
  };
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) break;
    if (await fetch(`${base}/login`).then((r) => r.status === readyStatus, () => false)) return { base, stop, output: () => output };
    await new Promise((r) => setTimeout(r, 200));
  }
  await stop();
  throw new Error(`The app did not start:\n${output}`);
}
