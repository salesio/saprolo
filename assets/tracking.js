/* Public shipment tracking. */
(() => {
  const form = document.getElementById("trackForm");
  if (!form) return;
  const result = document.getElementById("trackResult");
  const error = document.getElementById("trackError");
  const params = new URLSearchParams(location.search);
  if (params.get("reference")) document.getElementById("reference").value = params.get("reference");
  let lastData = null;

  const esc = v => String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const zar = n => "R " + Number(n || 0).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const tr = (key, fallback, vars) => {
    let value = typeof t === "function" ? t(key) : key;
    if (value === key) value = fallback ?? key;
    if (vars) value = String(value).replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "");
    return value;
  };
  const statusLabel = (key, fallback) => tr(`status_${key}`, fallback || key);
  const citySlug = city => String(city).split(",")[0].toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const cityLabel = city => city ? tr(`city_${citySlug(city)}`, String(city).replace(/, (SA|MZ|BW)$/, "")) : "";
  const destinationLabel = value => String(value || "").startsWith("Maputo") ? tr("city_maputo", value) : value;

  form.addEventListener("submit", async event => {
    event.preventDefault();
    error.classList.add("hidden");
    const reference = document.getElementById("reference").value.trim();
    const email = document.getElementById("email").value.trim();
    if (!reference || !email) {
      error.textContent = tr("trk_required", "Please enter both your reference number and email.");
      error.classList.remove("hidden");
      return;
    }
    try {
      const res = await fetch(`/api/track?reference=${encodeURIComponent(reference)}&email=${encodeURIComponent(email)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(res.status === 404 ? tr("trk_notfound", data.error) : data.error);
      render(data);
    } catch (err) {
      result.classList.add("hidden");
      error.textContent = err.message;
      error.classList.remove("hidden");
    }
  });

  function render(data) {
    lastData = data;
    document.getElementById("resultRef").textContent = data.reference;
    document.getElementById("resultStatus").textContent = statusLabel(data.status, data.statusLabel);
    document.getElementById("resultRoute").textContent =
      `${data.serviceOption === "collect" && data.collectionCity ? cityLabel(data.collectionCity) + " → " : ""}${tr("book_route_warehouse", "Johannesburg warehouse")} → ${destinationLabel(data.destination)}`;
    document.getElementById("resultGoods").textContent = data.goods;
    document.getElementById("resultAmount").textContent =
      `${zar(data.estimateTotal)} ${data.estimateIsFormal ? tr("trk_quoted", "(quoted)") : tr("trk_indicative", "(indicative estimate)")}`;
    document.getElementById("resultUpdated").textContent = data.updatedAt;

    const stages = data.stages || [];
    const shipmentIndex = stages.findIndex(stage => stage.key === data.shipmentStatus);
    const quoteIndex = stages.findIndex(stage => stage.key === data.status);
    const activeIndex = shipmentIndex >= 0 ? shipmentIndex : quoteIndex;
    const percent = activeIndex >= 0 ? Math.round(((activeIndex + 1) / stages.length) * 100) : 0;
    document.getElementById("trackStepper").innerHTML = `
      <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-muted"><span>${esc(tr("trk_progress", "Progress"))}</span><span>${activeIndex >= 0 ? `${activeIndex + 1} / ${stages.length}` : ""}</span></div>
      <div class="mt-2 h-2 overflow-hidden rounded-full bg-line"><div class="h-full rounded-full bg-gradient-to-r from-brand to-green transition-all" style="width:${percent}%"></div></div>
      <div class="mt-2 flex justify-between">${stages.map((stage, index) => `<span class="h-2.5 w-2.5 rounded-full ${index <= activeIndex ? "bg-green" : "bg-line"}" title="${esc(tr(`status_${stage.key}`, stage.label))}"></span>`).join("")}</div>
      <p class="mt-2 text-sm font-semibold text-navy">${esc(activeIndex >= 0 ? tr(`status_${stages[activeIndex].key}`, stages[activeIndex].label) : data.statusLabel)}</p>
      ${data.shipmentStatus === "on_hold" ? `<p class="mt-1 text-xs font-semibold text-amber-600">${esc(tr("status_on_hold", "On hold"))}</p>` : ""}
      ${data.podReceiver ? `<p class="mt-2 text-xs text-muted">${esc(tr("trk_pod", "Received by"))}: <b>${esc(data.podReceiver)}</b>${data.deliveredAt ? ` · ${esc(data.deliveredAt)}` : ""}</p>` : ""}`;

    document.getElementById("timeline").innerHTML = data.timeline.slice().reverse().map((event, index) => `
      <li class="relative">
        <span class="absolute -left-[30px] top-1 grid h-4 w-4 place-items-center rounded-full ${index === 0 ? "bg-green ring-4 ring-green/20" : "bg-line"}"></span>
        <p class="text-sm font-bold text-navy">${esc(statusLabel(event.status, event.label))}</p>
        ${event.note ? `<p class="text-xs text-muted">${esc(event.note)}</p>` : ""}
        <p class="text-[11px] text-muted">${esc(event.at)}</p>
      </li>`).join("");
    result.classList.remove("hidden");
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  window.refreshTrackingApp = () => {
    if (!lastData) return;
    const wasHidden = result.classList.contains("hidden");
    render(lastData);
    if (wasHidden) result.classList.add("hidden");
  };
})();
