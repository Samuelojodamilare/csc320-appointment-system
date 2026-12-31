import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { one, run } from "../../src/lib/db";
import { firstName } from "../../src/lib/initials";
import { hashPassword, verifyPassword } from "../../src/lib/password";
import { changeName, changePassword } from "../../src/lib/profile";
import { AppError, type User } from "../../src/lib/types";
import { makeUser } from "../helpers/fixtures";

let user: User;
const saved = (id = user.id) => one<{ full_name: string; email: string; role: string; password_hash: string }>("SELECT * FROM users WHERE id = ?", id)!;
const sessions = (id: number) => one<{ n: number }>("SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?", id)!.n;
const addSession = (id: number, token: string) => run("INSERT INTO sessions(token, user_id, expires_at) VALUES (?, ?, '2999-01-01')", token, id);
const refuses = (change: { current?: string; password?: string; confirm?: string }, message: RegExp) => {
  const before = saved().password_hash;
  assert.throws(
    () => changePassword(user, { current: "old password", password: "new password", confirm: change.password ?? "new password", ...change }),
    (e: unknown) => e instanceof AppError && message.test(e.message),
  );
  assert.equal(saved().password_hash, before);
};

beforeEach(() => {
  user = makeUser("client");
  run("UPDATE users SET password_hash = ? WHERE id = ?", hashPassword("old password"), user.id);
});

test("a name change is trimmed, checked and touches nobody else", () => {
  const other = makeUser("client");
  changeName(user, "  Ada Obi  ");
  assert.equal(saved().full_name, "Ada Obi");
  assert.equal(saved(other.id).full_name, other.full_name);
  assert.equal(saved().role, "client");
  for (const bad of ["", "Al", "x".repeat(101)]) assert.throws(() => changeName(user, bad), AppError);
  assert.equal(saved().full_name, "Ada Obi");
});

test("a password change needs the current password and follows the password rules", () => {
  refuses({ current: "wrong" }, /current password is not correct/);
  refuses({ password: "short" }, /at least 8/);
  refuses({ confirm: "different one" }, /do not match/);
  refuses({ password: "old password" }, /different from the current/);
  changePassword(user, { current: "old password", password: "new password", confirm: "new password" });
  assert.ok(verifyPassword("new password", saved().password_hash));
});

test("a password change ends every session of that user only", () => {
  const other = makeUser("client");
  addSession(user.id, `a${user.id}`);
  addSession(user.id, `b${user.id}`);
  addSession(other.id, `c${other.id}`);
  refuses({ current: "wrong" }, /not correct/);
  assert.equal(sessions(user.id), 2, "a refused change leaves sessions alone");
  changePassword(user, { current: "old password", password: "new password", confirm: "new password" });
  assert.equal(sessions(user.id), 0);
  assert.equal(sessions(other.id), 1);
});

test("guessing the current password is paused after five tries, for that user only", () => {
  for (let i = 0; i < 5; i++) refuses({ current: "wrong" }, /not correct/);
  refuses({}, /Too many wrong passwords/);
  user = makeUser("client");
  run("UPDATE users SET password_hash = ? WHERE id = ?", hashPassword("old password"), user.id);
  changePassword(user, { current: "old password", password: "new password", confirm: "new password" });
});

test("greetings leave out titles", () => {
  assert.equal(firstName("Chidi Eze"), "Chidi");
  assert.equal(firstName("Dr. Amaka Obi"), "Amaka");
  assert.equal(firstName("Prof."), "Prof.");
});
