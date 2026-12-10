// Pure pricing engine. No database or DOM access so it can be unit tested.
// All rates come from the admin-controlled configuration passed in.
const { roadKm, WAREHOUSE } = require("./locations");

const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

function estimateQuote(input, pricing) {
  const p = pricing;
  const shipmentType = input.shipmentType === "bulk" ? "bulk" : "parcel";
  const collect = input.serviceOption === "collect";
  const destination = input.destination || "Maputo, MZ";
  const collectionCity = input.collectionCity || WAREHOUSE;
  const routeKm = roadKm(WAREHOUSE, destination);
  const collectionKm = collect ? roadKm(collectionCity, WAREHOUSE) : 0;
  const crossBorder = destination.slice(-2) !== WAREHOUSE.slice(-2);
  const lines = [];
  const assumptions = [
    "Indicative estimate only. SAPROLO confirms availability, route and final pricing.",
    "VAT, import duties and customs charges are excluded unless shown.",
    "Border and customs handling is an allowance, not a customs clearance."
  ];

  let freight = 0;
  let collectionLeg = 0;
  let chargeableWeight = null;
  let loads = null;

  if (shipmentType === "parcel") {
    const qty = Math.max(1, num(input.qty, 1));
    const divisor = Math.max(1, num(p.volumetricDivisor, 5000));
    const volEach = (num(input.lengthCm) * num(input.widthCm) * num(input.heightCm)) / divisor;
    const actualTotal = num(input.weightKg) * qty;
    const volumetricTotal = volEach * qty;
    const chargeEach = Math.max(num(input.weightKg), volEach);
    chargeableWeight = round2(chargeEach * qty);
    assumptions.push(`Chargeable weight is the higher of actual weight and volumetric weight (L × W × H ÷ ${divisor}).`);
    const cfg = p.parcel;
    const perKg = num(cfg.perKgBase) + (routeKm / Math.max(1, num(cfg.refKm, 825))) * num(cfg.perKgSlope);
    freight = Math.max(num(cfg.minCharge), num(cfg.base) + routeKm * num(cfg.perKm) + chargeableWeight * perKg);
    if (collect) {
      const c = p.collection;
      collectionLeg = num(c.base) + collectionKm * num(c.perKm) + chargeableWeight * num(c.perKg);
    }
    lines.push({ code: "freight", label: "Cross-border freight", amount: round2(freight), data: { amount: round2(freight) } });
    lines.push({
      code: "chargeable",
      label: "Chargeable weight",
      amount: null,
      detail: `${chargeableWeight.toFixed(1)} kg (actual ${actualTotal.toFixed(1)} kg · volumetric ${volumetricTotal.toFixed(1)} kg)`,
      data: { chargeable: chargeableWeight, actual: round2(actualTotal), volumetric: round2(volumetricTotal) }
    });
  } else {
    const tons = Math.max(0.1, num(input.tons, 1));
    const cfg = p.bulk;
    const isBackhaul = Boolean(input.backhaul) || input.cargoType === "agri";
    const anchor = isBackhaul ? num(cfg.backhaulPerTonAtRef) : num(cfg.outboundPerTonAtRef);
    const floor = num(cfg.distanceFloorFactor, 0.12);
    const factor = routeKm === num(cfg.refKm, 825) ? 1 : floor + (1 - floor) * (routeKm / Math.max(1, num(cfg.refKm, 825)));
    const clientDiesel = input.clientSuppliesDiesel !== false;
    const dieselPerTon = clientDiesel ? 0 : routeKm * num(cfg.dieselPerKmPerTon);
    const ratePerTon = Math.round(anchor * factor) + dieselPerTon;
    freight = ratePerTon * tons;
    loads = Math.ceil(tons / Math.max(1, num(cfg.truckTons, 34)));
    if (collect) {
      const c = p.collection;
      collectionLeg = num(c.bulkBase) + collectionKm * num(c.bulkPerKm);
    }
    lines.push({ code: "freight", label: "Cross-border freight", amount: round2(freight), data: { amount: round2(freight) } });
    lines.push({ code: "rate_per_ton", label: "Rate per ton", amount: null, detail: `R ${ratePerTon.toLocaleString("en-ZA")} / t`, data: { rate: ratePerTon } });
    lines.push({ code: "loads", label: `${num(cfg.truckTons, 34)}t truck loads`, amount: null, detail: `${loads} load(s) for ${tons.toLocaleString()} t`, data: { loads, tons, truckTons: num(cfg.truckTons, 34) } });
    if (!clientDiesel) lines.push({ code: "diesel", label: "Diesel (client does not supply)", amount: round2(dieselPerTon * tons), data: { amount: round2(dieselPerTon * tons) } });
  }

  // Collection is always a separate first-mile line, never folded into freight.
  if (collect) {
    lines.push({
      code: "collection",
      label: `Collection from ${collectionCity.replace(", SA", "")}`,
      amount: round2(collectionLeg),
      detail: `${collectionKm.toLocaleString()} km to warehouse`,
      data: { city: collectionCity.replace(", SA", ""), km: collectionKm }
    });
  }

  const border = crossBorder ? round2(p.borderFee) : 0;
  if (crossBorder) lines.push({ code: "border", label: "Border & customs allowance", amount: border, data: { amount: border } });

  let extras = 0;
  if (input.express) extras += freight * num(p.extras.expressPct);
  if (input.fragile) extras += freight * num(p.extras.fragilePct);
  if (extras) lines.push({ code: "extras", label: "Express / fragile handling", amount: round2(extras), data: { amount: round2(extras) } });

  const insurance = input.insurance
    ? Math.max(num(p.insurance.min), num(input.declaredValue) * num(p.insurance.pct))
    : 0;
  if (insurance) lines.push({ code: "insurance", label: "Insurance allowance", amount: round2(insurance), data: { amount: round2(insurance) } });

  const handling = shipmentType === "parcel"
    ? num(p.warehouseHandling.parcel)
    : num(p.warehouseHandling.bulkPerTon) * num(input.tons, 0);
  if (handling) lines.push({ code: "handling", label: "Warehouse handling", amount: round2(handling), data: { amount: round2(handling) } });

  lines.push({
    code: "destination_delivery",
    label: "Destination delivery / handling",
    amount: null,
    pending: true,
    detail: "Subject to confirmation"
  });

  const subtotal = round2(lines.reduce((sum, line) => sum + (line.amount || 0), 0));
  const baseDays = Math.max(1, Math.ceil(routeKm / (shipmentType === "bulk" ? 500 : 550))) + (crossBorder ? 1 : 0);
  const transitDays = {
    min: Math.max(1, baseDays - (input.express ? 1 : 0)),
    max: Math.max(2, baseDays + 1)
  };

  return {
    currency: "ZAR",
    routeKm,
    collectionKm,
    chargeableWeight,
    loads,
    lines,
    subtotal,
    transitDays,
    assumptions
  };
}

module.exports = { estimateQuote, round2 };
