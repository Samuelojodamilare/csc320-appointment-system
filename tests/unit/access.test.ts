import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { bookAppointment, cancelAppointment, canView, getAppointment, listAppointments, markAppointment, rescheduleAppointment } from "../../src/lib/appointments";
import { makeProvider, makeService, makeUser, MONDAY, NOW, refused, setNow } from "../helpers/fixtures";

beforeEach(() => setNow(NOW));
function setup() {
  const provider = makeProvider(), client = makeUser("client");
  const id = bookAppointment(client, makeService(provider), MONDAY, "10:00", "Private note");
  return { provider, client, id, otherClient: makeUser("client"), otherProvider: makeProvider(), admin: makeUser("admin") };
}

test("only the client, the assigned provider and admins can view an appointment", () => {
  const s = setup(), a = getAppointment(s.id)!;
  assert.deepEqual([s.client, s.provider, s.admin, s.otherClient, s.otherProvider].map((u) => canView(u, a)), [true, true, true, false, false]);
});
test("unrelated users cannot cancel or reschedule", () => {
  const s = setup();
  for (const u of [s.otherClient, s.otherProvider]) {
    refused(() => cancelAppointment(u, s.id, "x"), /cannot change/);
    refused(() => rescheduleAppointment(u, s.id, MONDAY, "11:00"), /cannot change/);
  }
});
test("clients and other providers cannot close an appointment", () => {
  const s = setup();
  setNow(`${MONDAY}T10:30`);
  for (const u of [s.client, s.otherClient, s.otherProvider]) refused(() => markAppointment(u, s.id, "completed"), /Only the provider or an admin/);
});
test("lists contain only the records each role may see", () => {
  const s = setup(), other = setup();
  const ids = (u: typeof s.client, q = "") => listAppointments(u, "all", "", q).map((a) => a.id);
  assert.deepEqual(ids(s.client), [s.id]);
  assert.deepEqual(ids(s.provider), [s.id]);
  assert.deepEqual(ids(s.otherClient), []);
  assert.ok(ids(s.admin).includes(s.id) && ids(s.admin).includes(other.id));
});
test("searching and filtering cannot widen a client's list", () => {
  const s = setup(), other = setup();
  const ref = getAppointment(other.id)!.reference_code;
  assert.deepEqual(listAppointments(s.client, "all", "", ref), []);
  assert.deepEqual(listAppointments(s.client, "all", "", "' OR 1=1 --"), []);
  assert.deepEqual(listAppointments(s.client, "all", "x' OR '1'='1", "").map((a) => a.id), [s.id]);
});
test("actions on an unknown appointment are refused", () => {
  const u = makeUser("admin");
  refused(() => cancelAppointment(u, 999999, "x"), /not found/);
  refused(() => rescheduleAppointment(u, 999999, MONDAY, "09:00"), /not found/);
  refused(() => markAppointment(u, 999999, "completed"), /not found/);
});
