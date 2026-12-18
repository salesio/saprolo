// Normalises admin-entered quote lines and calculates totals.
const round2 = n => Math.round((Number(n) || 0) * 100) / 100;

function normalizeLines(input) {
  if (!Array.isArray(input)) throw new Error("Quote lines must be an array.");
  if (input.length === 0) throw new Error("Add at least one line.");
  if (input.length > 50) throw new Error("Too many lines (maximum 50).");

  const lines = input.map((line, index) => {
    const description = String(line?.description ?? "").trim().slice(0, 300);
    const qty = Number(line?.qty ?? 1);
    const unitPrice = Number(line?.unitPrice ?? 0);
    const cost = line?.cost === "" || line?.cost == null ? null : Number(line.cost);
    if (!description) throw new Error(`Line ${index + 1}: description is required.`);
    if (!(qty > 0)) throw new Error(`Line ${index + 1}: quantity must be greater than zero.`);
    if (!(unitPrice >= 0)) throw new Error(`Line ${index + 1}: unit price must be zero or more.`);
    if (cost != null && !(cost >= 0)) throw new Error(`Line ${index + 1}: cost must be zero or more.`);
    return {
      description,
      qty,
      unitPrice: round2(unitPrice),
      cost: cost == null ? null : round2(cost),
      amount: round2(qty * unitPrice)
    };
  });

  const subtotal = round2(lines.reduce((sum, line) => sum + line.amount, 0));
  const costTotal = round2(lines.reduce((sum, line) => sum + (line.cost != null ? line.cost * line.qty : 0), 0));
  const margin = costTotal > 0 ? round2(((subtotal - costTotal) / subtotal) * 100) : null;
  return { lines, subtotal, costTotal, margin };
}

module.exports = { normalizeLines, round2 };
