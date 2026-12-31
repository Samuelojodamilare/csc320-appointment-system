import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import ts from "typescript";

// Node cannot run TSX, so the component is compiled here first.
const require = createRequire(import.meta.url);
const source = fs.readFileSync("src/components/SectionBoundary.tsx", "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } });
const compiled: { default?: { getDerivedStateFromError: (e: unknown) => { failed: boolean } } } = {};
new Function("require", "exports", outputText)(require, compiled);
const whenThrown = compiled.default!.getDerivedStateFromError;
const { redirect, notFound } = require("next/navigation");

const thrownBy = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return assert.fail("expected an error");
};

test("D20: a section passes redirects and not-found on instead of reporting a failure", () => {
  for (const signal of [thrownBy(() => redirect("/provider/services")), thrownBy(() => notFound())]) {
    assert.equal(thrownBy(() => whenThrown(signal)), signal);
  }
});

test("a section still reports a real failure", () => {
  assert.deepEqual(whenThrown(new Error("no such column")), { failed: true });
});
