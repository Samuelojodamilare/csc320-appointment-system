import assert from "node:assert/strict";
import { test } from "node:test";
import { initials } from "../../src/lib/initials";

test("avatar initials use the first and last names and leave out titles", () => {
  assert.equal(initials("Chidi Eze"), "CE");
  assert.equal(initials("Dr. Amaka Obi"), "AO");
  assert.equal(initials("mrs halima bello yusuf"), "HY");
  assert.equal(initials("Ọlá"), "Ọ");
  assert.equal(initials("Dr."), "D");
  assert.equal(initials("  "), "?");
});
