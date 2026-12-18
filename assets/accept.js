/* Public quotation acceptance page. */
(() => {
  const token = new URLSearchParams(location.search).get("token");
  const loading = document.getElementById("acceptLoading");
  const errorBox = document.getElementById("acceptError");
  const content = document.getElementById("acceptContent");
  let data = null;
  let answer = null;

  const tr = (key, fallback, vars) => {
    let value = typeof t === "function" ? t(key) : key;
    if (value === key) value = fallback ?? key;
    if (vars) value = String(value).replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "");
    return value;
  };
  const esc = v => String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const zar = n => "R " + Number(n || 0).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  async function load() {
    if (!token) {
      loading.classList.add("hidden");
      errorBox.textContent = tr("accept_notfound", "Quotation not found.");
      errorBox.classList.remove("hidden");
      return;
    }
    try {
      const res = await fetch(`/api/public/quotes/${encodeURIComponent(token)}`);
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Quotation not found.");
      data = result;
      loading.classList.add("hidden");
      render();
    } catch (err) {
      loading.classList.add("hidden");
      errorBox.textContent = err.message;
      errorBox.classList.remove("hidden");
    }
  }

  function render() {
    const q = data.quote;
    const answered = q.accepted_at || q.declined_at || answer;
    const stateLabel = q.accepted_at || answer === "accept" ? tr("accept_accepted", "Quotation accepted")
      : q.declined_at || answer === "decline" ? tr("accept_declined", "Quotation declined") : null;
    content.innerHTML = `
      <div class="card overflow-hidden shadow-card">
        <div class="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wide text-muted">${esc(tr("accept_reference", "Reference"))}</p>
            <h2 class="font-mono text-lg font-bold text-navy">${esc(q.reference)}</h2>
            <p class="text-xs text-muted">${esc(data.customer?.company || q.company || "")} · ${esc(data.customer?.name || q.contact_name)}</p>
          </div>
          <div class="text-right">
            <p class="text-[11px] font-bold uppercase tracking-wide text-muted">${esc(tr("accept_valid", "Valid until"))}</p>
            <p class="text-sm font-semibold text-navy">${esc(q.valid_until || "–")}</p>
          </div>
        </div>
        <div class="px-5 py-4">
          <table class="w-full text-sm">
            <thead><tr class="border-b border-line text-left text-[11px] uppercase tracking-wide text-muted">
              <th class="py-2">${esc(tr("accept_desc", "Description"))}</th><th class="py-2 text-right">${esc(tr("accept_qty", "Qty"))}</th><th class="py-2 text-right">${esc(tr("accept_unit", "Unit"))}</th><th class="py-2 text-right">${esc(tr("accept_amount", "Amount"))}</th>
            </tr></thead>
            <tbody>${data.lines.map(line => `<tr class="border-b border-line/70">
              <td class="py-2 pr-2">${esc(line.description)}</td><td class="py-2 text-right">${esc(line.qty)}</td><td class="py-2 text-right whitespace-nowrap">${zar(line.unitPrice)}</td><td class="py-2 text-right whitespace-nowrap font-semibold">${zar(line.amount)}</td>
            </tr>`).join("")}</tbody>
          </table>
          <div class="mt-4 flex items-center justify-between rounded-xl bg-navy px-4 py-3 text-white">
            <span class="text-sm font-semibold">${esc(tr("accept_total", "Total (excl. VAT)"))}</span>
            <b class="font-head text-xl text-lime">${zar(data.subtotal)}</b>
          </div>
          <p class="mt-3 text-xs text-muted">${esc(tr("accept_note", "VAT, import duties and customs charges are excluded unless stated. SAPROLO confirms the final charges after reviewing the shipment."))}</p>
        </div>
        <div class="border-t border-line bg-soft px-5 py-5">
          ${answered ? `
            <div class="rounded-xl border border-green/30 bg-green/10 p-4">
              <h3 class="font-head text-lg font-bold text-navy">${esc(stateLabel)}</h3>
              <p class="mt-1 text-sm text-muted">${esc(answer === "decline" || q.declined_at ? tr("accept_decline_thanks", "Your response has been recorded. SAPROLO will contact you.") : tr("accept_thanks", "Thank you. SAPROLO will contact you to confirm the next steps."))}</p>
            </div>` : `
            <div class="grid gap-3 sm:grid-cols-2">
              <div><label class="field-label" for="acceptName">${esc(tr("accept_name", "Your name"))}</label><input id="acceptName" class="field" value="${esc(q.contact_name || "")}"></div>
              <div><label class="field-label" for="acceptMessage">${esc(tr("accept_message", "Message (optional)"))}</label><input id="acceptMessage" class="field"></div>
            </div>
            <div class="mt-4 flex flex-wrap gap-3">
              <button id="acceptBtn" class="btn-primary">${esc(tr("accept_btn", "Accept quotation"))}</button>
              <button id="declineBtn" class="btn-outline">${esc(tr("accept_decline", "Decline"))}</button>
            </div>`}
        </div>
      </div>`;
    content.classList.remove("hidden");

    document.getElementById("acceptBtn")?.addEventListener("click", () => respond("accept"));
    document.getElementById("declineBtn")?.addEventListener("click", () => respond("decline"));
  }

  async function respond(decision) {
    const question = decision === "accept" ? tr("accept_confirm_accept", "Accept this quotation?") : tr("accept_confirm_decline", "Decline this quotation?");
    if (!confirm(question)) return;
    try {
      const res = await fetch(`/api/public/quotes/${encodeURIComponent(token)}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          name: document.getElementById("acceptName")?.value || "",
          message: document.getElementById("acceptMessage")?.value || ""
        })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || tr("accept_err", "Please try again."));
      answer = decision;
      render();
    } catch (err) {
      alert(err.message);
    }
  }

  window.refreshAcceptApp = () => { if (data) render(); };
  load();
})();
