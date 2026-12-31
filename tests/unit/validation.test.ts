import assert from "node:assert/strict";
import { test } from "node:test";
import { bookAppointment, cancelAppointment } from "../../src/lib/appointments";
import { AppError } from "../../src/lib/types";
import { LIMITS, limitText, validateAccount, validateService } from "../../src/lib/validation";
import { makeProvider, makeService, makeUser, MONDAY, NOW, refused, row, setNow } from "../helpers/fixtures";

const good = { fullName: "Ada Obi", email: "ada@example.test", phone: "", password: "12345678" };
const check = (changes: Partial<typeof good>) => validateAccount({ ...good, ...changes });
const bad = (changes: Partial<typeof good>, message: RegExp) => assert.throws(() => check(changes), (e: unknown) => e instanceof AppError && message.test(e.message));

test("valid details are cleaned", () => {
  assert.deepEqual(check({ fullName: "  Ada Obi ", email: " ADA@Example.test ", phone: " +234 801 000 " }), { ...good, phone: "+234 801 000" });
});
test("D9: passwords need 8 characters, and spaces around them do not count", () => {
  assert.equal(check({ password: "12345678" }).password, "12345678");
  for (const password of ["1234567", "", "1234567   "]) bad({ password }, /at least 8 characters/);
});
test("D15: account limits are exact", () => {
  const email = (n: number) => "x".repeat(n - "@example.test".length) + "@example.test";
  assert.ok(check({ fullName: "x".repeat(100), email: email(254), password: "x".repeat(200) }));
  bad({ fullName: "x".repeat(101) }, /100 characters/);
  bad({ email: email(255) }, /254 characters/);
  bad({ password: "x".repeat(201) }, /200 characters/);
  bad({ fullName: "Al" }, /full name/);
});
test("malformed emails and phone numbers are refused", () => {
  for (const email of ["", "ada", "ada@", "@example.test", "a b@example.test", "ada@example"]) bad({ email }, /valid email/);
  for (const phone of ["123456", "1".repeat(16), "0801-000-000", "<script>"]) bad({ phone }, /valid phone/);
});
test("limitText counts a browser line break once", () => {
  assert.equal(limitText("a\r\nb", 3, "it"), "a\nb");
  assert.throws(() => limitText("a\r\nbc", 3, "it"), AppError);
});
test("D15: a cancellation reason may have 500 characters but not 501", () => {
  setNow(NOW);
  const c = makeUser("client");
  const id = bookAppointment(c, makeService(makeProvider()), MONDAY, "09:00", "");
  refused(() => cancelAppointment(c, id, "x".repeat(LIMITS.cancelReason + 1)), /500 characters/);
  assert.equal(row(id).status, "booked");
  cancelAppointment(c, id, "x".repeat(LIMITS.cancelReason));
  assert.equal(row(id).cancel_reason!.length, 500);
});

test("D17: services are checked in one place, for adding and editing", () => {
  const service = { name: "  Consultation ", description: "", minutes: 30 };
  assert.deepEqual(validateService(service), { name: "Consultation", description: "", minutes: 30 });
  const bad: [Partial<typeof service>, RegExp][] = [
    [{ name: "ab" }, /service name/],
    [{ name: "x".repeat(LIMITS.serviceName + 1) }, /100 characters/],
    [{ description: "x".repeat(LIMITS.serviceDescription + 1) }, /500 characters/],
    ...[9, 241, 30.5, NaN].map((minutes): [Partial<typeof service>, RegExp] => [{ minutes }, /between 10 and 240/]),
  ];
  for (const [change, message] of bad) assert.throws(() => validateService({ ...service, ...change }), message);
  assert.equal(validateService({ name: "x".repeat(LIMITS.serviceName), description: "y".repeat(LIMITS.serviceDescription), minutes: 240 }).minutes, 240);
});
