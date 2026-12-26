import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(
  new URL("../src/components/orders/product-pagination.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext },
});
const { nextProductPage } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);
const page = {
  content: [{ id: 1 }],
  page: 0,
  size: 20,
  totalElements: 45,
  totalPages: 3,
  last: false,
};

test("requests subsequent pages and stops at the reported total", () => {
  assert.equal(nextProductPage(page, 0), 1);
  assert.equal(nextProductPage(page, 1), 2);
  assert.equal(nextProductPage(page, 2), undefined);
});

test("uses the requested page index even if the server repeats its page field", () => {
  assert.equal(nextProductPage({ ...page, page: 0 }, 1), 2);
});

test("stops on an explicit final page or empty response", () => {
  assert.equal(nextProductPage({ ...page, last: true }, 0), undefined);
  assert.equal(nextProductPage({ ...page, content: [] }, 0), undefined);
});

test("treats an unpaginated array as complete", () => {
  assert.equal(nextProductPage([{ id: 1 }], 0), undefined);
  assert.equal(nextProductPage([], 0), undefined);
});
