const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeLines } = require("../src/quote-lines");

test("quote lines calculate amounts, subtotal and margin", () => {
  const result = normalizeLines([
    { description: "Freight JHB-Maputo", qty: 1, unitPrice: 12500, cost: 9000 },
    { description: "Warehouse handling", qty: 3, unitPrice: 250.5, cost: 100 }
  ]);
  assert.equal(result.lines[0].amount, 12500);
  assert.equal(result.lines[1].amount, 751.5);
  assert.equal(result.subtotal, 13251.5);
  assert.equal(result.costTotal, 9300);
  assert.equal(result.margin, Math.round(((13251.5 - 9300) / 13251.5) * 10000) / 100);
});

test("quote lines reject empty or invalid input", () => {
  assert.throws(() => normalizeLines([]), /at least one line/);
  assert.throws(() => normalizeLines([{ description: "", qty: 1, unitPrice: 10 }]), /description is required/);
  assert.throws(() => normalizeLines([{ description: "X", qty: 0, unitPrice: 10 }]), /quantity/);
  assert.throws(() => normalizeLines([{ description: "X", qty: 1, unitPrice: -1 }]), /unit price/);
});
