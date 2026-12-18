// Operational shipment status rules (pure, unit tested).
const OPERATIONAL_FLOW = [
  "collection_scheduled",
  "collected",
  "received_at_warehouse",
  "ready_for_dispatch",
  "in_transit",
  "at_destination",
  "out_for_delivery",
  "delivered"
];
const EXCEPTION_STATUSES = ["on_hold", "cancelled"];

function canTransition(from, to) {
  if (!to) return false;
  if (to === from) return true;
  if (EXCEPTION_STATUSES.includes(to)) return true; // can always hold/cancel
  if (!OPERATIONAL_FLOW.includes(to)) return false;
  if (from === "on_hold") return true; // resume anywhere
  // Drop-off shipments skip the collection step and start at the warehouse.
  if (from === "pending" || !from) return to === OPERATIONAL_FLOW[0] || to === "received_at_warehouse";
  const fromIndex = OPERATIONAL_FLOW.indexOf(from);
  const toIndex = OPERATIONAL_FLOW.indexOf(to);
  return fromIndex > -1 && toIndex > fromIndex;
}

function nextStatus(current) {
  const index = OPERATIONAL_FLOW.indexOf(current);
  return OPERATIONAL_FLOW[index + 1] || null;
}

module.exports = { OPERATIONAL_FLOW, EXCEPTION_STATUSES, canTransition, nextStatus };
