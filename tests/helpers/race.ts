import { fork } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const worker = fileURLToPath(new URL("./worker.ts", import.meta.url));
const register = pathToFileURL(fileURLToPath(new URL("./register.mjs", import.meta.url))).href;
export type Reply = { ok: boolean; value: unknown };

/**
 * Starts one process per job, waits until all are ready, releases them at the
 * same moment and collects the replies. A process that hangs is stopped.
 */
export async function race(jobs: object[], opts: { sharedDb?: string; timeout?: number } = {}): Promise<Reply[]> {
  const env: NodeJS.ProcessEnv = { ...process.env, OASMS_SHARED_TEST_DB: opts.sharedDb ?? "" };
  const kids = jobs.map((job) =>
    fork(worker, [JSON.stringify(job)], { env, execArgv: ["--experimental-strip-types", "--disable-warning=ExperimentalWarning", "--import", register] }),
  );
  try {
    await Promise.all(
      kids.map((k) => new Promise<void>((resolve, reject) => {
        k.once("message", () => resolve());
        k.once("exit", (code) => reject(new Error(`worker stopped early (${code})`)));
      })),
    );
    const replies = kids.map(
      (k) =>
        new Promise<Reply>((resolve) => {
          const timer = setTimeout(() => {
            k.kill();
            resolve({ ok: false, value: "timed out" });
          }, opts.timeout ?? 20_000);
          k.once("message", (m) => {
            clearTimeout(timer);
            resolve(m as Reply);
          });
        }),
    );
    for (const k of kids) k.send("go");
    return await Promise.all(replies);
  } finally {
    await Promise.all(kids.map((k) => (k.exitCode !== null || k.signalCode ? null : new Promise((r) => { k.once("exit", r); setTimeout(() => k.kill(), 3000).unref(); }))));
  }
}
