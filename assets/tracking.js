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
