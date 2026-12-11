import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { datasets } from "../benchmarks/datasets.mjs";

test("historical SDK configuration remains available as a benchmark fixture", () => {
  const fixture = JSON.parse(readFileSync(new URL("../benchmarks/fixtures/tsconfig.json", import.meta.url), "utf8"));
  assert.deepEqual(datasets["real-tsconfig.json"], fixture);
  assert.equal(fixture.compilerOptions.target, "ES2022");
  assert.deepEqual(fixture.include, ["src/**/*.ts"]);
});
