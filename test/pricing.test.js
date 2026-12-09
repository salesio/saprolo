const test = require("node:test");
const assert = require("node:assert/strict");
const { estimateQuote } = require("../src/pricing");
const { DEFAULTS } = require("../src/defaults");
const { roadKm } = require("../src/locations");

const pricing = DEFAULTS.pricing;
const base = {
  shipmentType: "parcel",
  serviceOption: "dropoff",
  destination: "Maputo, MZ",
  collectionCity: "Johannesburg, SA",
  qty: 1, lengthCm: 50, widthCm: 40, heightCm: 40, weightKg: 20,
  declaredValue: 5000, insurance: false
};

test("corridor distance uses the Matola benchmark", () => {
  assert.equal(roadKm("Matola, MZ", "Morupule (Palapye), BW"), 825);
  assert.equal(roadKm("Maputo, MZ", "Morupule (Palapye), BW"), 825);
});

test("parcel estimate uses chargeable weight = max(actual, volumetric) x qty", () => {
  const est = estimateQuote({ ...base, qty: 2 }, pricing);
  // 50x40x40/5000 = 16 kg volumetric; 20 kg actual wins; x2 = 40 kg.
  assert.equal(est.chargeableWeight, 40);
  const freight = est.lines.find(l => l.code === "freight");
  const expectedPerKg = pricing.parcel.perKgBase + (est.routeKm / pricing.parcel.refKm) * pricing.parcel.perKgSlope;
  const expected = pricing.parcel.base + est.routeKm * pricing.parcel.perKm + 40 * expectedPerKg;
  assert.equal(freight.amount, Math.round(expected * 100) / 100);
});

test("collection leg is a separate line only for Option B", () => {
  const dropoff = estimateQuote({ ...base, serviceOption: "dropoff" }, pricing);
  const collect = estimateQuote({ ...base, serviceOption: "collect", collectionCity: "Pretoria, SA" }, pricing);
  assert.equal(dropoff.lines.some(l => l.code === "collection"), false);
  const line = collect.lines.find(l => l.code === "collection");
  assert.ok(line);
  assert.ok(line.amount > 0);
  assert.ok(collect.subtotal > dropoff.subtotal);
  // Cross-border freight itself must not change when collection is added.
  assert.equal(collect.lines.find(l => l.code === "freight").amount, dropoff.lines.find(l => l.code === "freight").amount);
});

test("border allowance applies to cross-border routes", () => {
  const est = estimateQuote(base, pricing);
  assert.equal(est.lines.find(l => l.code === "border").amount, pricing.borderFee);
});

test("bulk outbound rate is anchored at R 1,050/t on the 825 km benchmark curve", () => {
  const est = estimateQuote({ shipmentType: "bulk", serviceOption: "dropoff", destination: "Maputo, MZ", tons: 34, clientSuppliesDiesel: true, cargoType: "coal" }, pricing);
  const rate = est.lines.find(l => l.code === "rate_per_ton").detail;
  const factor = 0.12 + 0.88 * (est.routeKm / 825);
  assert.equal(rate, `R ${Math.round(1050 * factor).toLocaleString("en-ZA")} / t`);
});

test("bulk backhaul is cheaper than outbound", () => {
  const out = estimateQuote({ shipmentType: "bulk", serviceOption: "dropoff", destination: "Maputo, MZ", tons: 34, clientSuppliesDiesel: true, cargoType: "coal" }, pricing);
  const back = estimateQuote({ shipmentType: "bulk", serviceOption: "dropoff", destination: "Maputo, MZ", tons: 34, clientSuppliesDiesel: true, cargoType: "agri" }, pricing);
  assert.ok(back.subtotal < out.subtotal);
});

test("insurance respects the configured minimum", () => {
  const est = estimateQuote({ ...base, insurance: true, declaredValue: 100 }, pricing);
  assert.equal(est.lines.find(l => l.code === "insurance").amount, pricing.insurance.min);
  const big = estimateQuote({ ...base, insurance: true, declaredValue: 100000 }, pricing);
  assert.equal(big.lines.find(l => l.code === "insurance").amount, 1500);
});

test("destination delivery is pending, never silently priced", () => {
  const est = estimateQuote(base, pricing);
  const line = est.lines.find(l => l.code === "destination_delivery");
  assert.equal(line.amount, null);
  assert.equal(line.pending, true);
});
