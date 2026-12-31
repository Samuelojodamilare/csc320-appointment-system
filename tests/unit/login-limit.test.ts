import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { clearLoginFailures, LOCK_MS, loginPausedMinutes, MAX_FAILURES, MAX_TRACKED, recordLoginFailure, WINDOW_MS } from "../../src/lib/login-limit";

beforeEach(() => globalThis.__oasmsLoginFailures?.clear());
const T = 1_000_000;
const fail = (email: string, times: number, now = T) => {
  for (let i = 0; i < times; i++) recordLoginFailure(email, now);
};

test("D6: the fifth failure pauses the address, the fourth does not", () => {
  fail("a@x.test", MAX_FAILURES - 1);
  assert.equal(loginPausedMinutes("a@x.test", T), 0);
  fail("a@x.test", 1);
  assert.equal(loginPausedMinutes("a@x.test", T), 15);
  assert.equal(loginPausedMinutes("b@x.test", T), 0);
});
test("D6: the pause ends exactly on time and the count starts again", () => {
  fail("a@x.test", MAX_FAILURES);
  assert.equal(loginPausedMinutes("a@x.test", T + LOCK_MS - 1), 1);
  assert.equal(loginPausedMinutes("a@x.test", T + LOCK_MS), 0);
  fail("a@x.test", MAX_FAILURES - 1, T + LOCK_MS);
  assert.equal(loginPausedMinutes("a@x.test", T + LOCK_MS), 0);
});
test("D6: more attempts during the pause do not extend it", () => {
  fail("a@x.test", MAX_FAILURES);
  fail("a@x.test", 20, T + LOCK_MS - 1000);
  assert.equal(loginPausedMinutes("a@x.test", T + LOCK_MS), 0);
});
test("D6: old failures are forgotten after the counting window", () => {
  fail("a@x.test", MAX_FAILURES - 1);
  fail("a@x.test", 1, T + WINDOW_MS);
  assert.equal(loginPausedMinutes("a@x.test", T + WINDOW_MS), 0);
});
test("D6: a successful login clears the count", () => {
  fail("a@x.test", MAX_FAILURES - 1);
  clearLoginFailures("A@x.test");
  fail("a@x.test", MAX_FAILURES - 1);
  assert.equal(loginPausedMinutes("a@x.test", T), 0);
});
test("D6: letter case and spaces count as the same address", () => {
  for (const e of ["a@x.test", "A@X.TEST", " a@x.test", "a@x.test ", "A@x.test"]) recordLoginFailure(e, T);
  assert.equal(loginPausedMinutes("a@x.test", T), 15);
});
test("D6: memory stays bounded and a flood does not release a paused address", () => {
  fail("target@x.test", MAX_FAILURES);
  for (let i = 0; i < MAX_TRACKED + 500; i++) recordLoginFailure(`flood${i}@x.test`, T);
  assert.ok(globalThis.__oasmsLoginFailures!.size <= MAX_TRACKED);
  assert.equal(loginPausedMinutes("target@x.test", T), 15);
});
