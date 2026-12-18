const test = require("node:test");
const assert = require("node:assert/strict");
const { canTransition, nextStatus } = require("../src/shipment");

test("operational status moves forward", () => {
  assert.equal(canTransition("pending", "collection_scheduled"), true);
  assert.equal(canTransition("pending", "received_at_warehouse"), true);
  assert.equal(canTransition("collected", "received_at_warehouse"), true);
  assert.equal(canTransition("in_transit", "delivered"), true);
  assert.equal(nextStatus("collected"), "received_at_warehouse");
  assert.equal(nextStatus("delivered"), null);
});

test("operational status cannot move backwards", () => {
  assert.equal(canTransition("in_transit", "collected"), false);
  assert.equal(canTransition("delivered", "in_transit"), false);
});

test("exceptions can always be set and resumed", () => {
  assert.equal(canTransition("in_transit", "on_hold"), true);
  assert.equal(canTransition("on_hold", "in_transit"), true);
  assert.equal(canTransition("received_at_warehouse", "cancelled"), true);
});
