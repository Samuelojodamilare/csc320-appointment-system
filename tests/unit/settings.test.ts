import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SETTINGS, getNumberSetting, getReminderHours, NUMBER_LIMITS, validateSettings } from "../../src/lib/settings";
import { AppError } from "../../src/lib/types";
import { setSetting } from "../helpers/fixtures";

const check = (changes: Record<string, string>) => validateSettings({ ...DEFAULT_SETTINGS, ...changes });
const friendly = (e: unknown) => e instanceof AppError;

test("the default settings are valid", () => assert.deepEqual(check({}), DEFAULT_SETTINGS));

for (const [key, { min, max }] of Object.entries(NUMBER_LIMITS)) {
  test(`D1: ${key} accepts ${min} to ${max} and refuses anything else`, () => {
    for (const ok of [min, max]) assert.equal(check({ [key]: String(ok) })[key], String(ok));
    for (const bad of [String(min - 1), String(max + 1), "", " ", "1.5", "1e1", "0x10", "abc", "Infinity", "NaN"]) assert.throws(() => check({ [key]: bad }), friendly, `"${bad}"`);
  });
  test(`D1: an unsafe stored ${key} falls back to the default`, () => {
    for (const bad of [String(min - 1), String(max + 1), "", "0.5", "abc"]) {
      setSetting(key, bad);
      assert.equal(getNumberSetting(key), Number(DEFAULT_SETTINGS[key]), `"${bad}"`);
    }
    setSetting(key, String(min));
    assert.equal(getNumberSetting(key), min);
  });
}
test("reminder hours are cleaned, and unsafe lists are refused", () => {
  assert.equal(check({ reminder_hours: " 48, 24 ,1,24" }).reminder_hours, "48,24,1");
  for (const bad of ["", "abc", "24,", "0", "24,0", "1.5", "169", "24;1"]) assert.throws(() => check({ reminder_hours: bad }), friendly, `"${bad}"`);
  setSetting("reminder_hours", "24,1");
  assert.deepEqual(getReminderHours(), [1, 24]);
});
test("the organisation name must have 1 to 80 characters", () => {
  assert.equal(check({ organisation_name: "x".repeat(80) }).organisation_name.length, 80);
  for (const bad of ["", "   ", "x".repeat(81)]) assert.throws(() => check({ organisation_name: bad }), friendly);
});
