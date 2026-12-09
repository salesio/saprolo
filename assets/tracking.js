/* Public shipment tracking. */
(() => {
  const form = document.getElementById("trackForm");
  if (!form) return;
  const result = document.getElementById("trackResult");
  const error = document.getElementById("trackError");
  const params = new URLSearchParams(location.search);
  if (params.get("reference")) document.getElementById("reference").value = params.get("reference");

  const esc = v => String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const zar = n => "R " + Number(n || 0).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    error.classList.add("hidden");
    const reference = document.getElementById("reference").value.trim();
    const email = document.getElementById("email").value.trim();
    if (!reference || !email) {
      error.textContent = "Please enter both your reference number and email.";
      error.classList.remove("hidden");
      return;
    }
    try {
      const res = await fetch(`/api/track?reference=${encodeURIComponent(reference)}&email=${encodeURIComponent(email)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Shipment not found.");
      render(data);
    } catch (err) {
      result.classList.add("hidden");
      error.textContent = err.message;
      error.classList.remove("hidden");
    }
  });

  function render(data) {
    document.getElementById("resultRef").textContent = data.reference;
    document.getElementById("resultStatus").textContent = data.statusLabel;
    document.getElementById("resultRoute").textContent =
      `${data.serviceOption === "collect" && data.collectionCity ? data.collectionCity + " → " : ""}Johannesburg warehouse → ${data.destination}`;
    document.getElementById("resultGoods").textContent = data.goods;
    document.getElementById("resultAmount").textContent =
      `${zar(data.estimateTotal)} ${data.estimateIsFormal ? "(quoted)" : "(indicative estimate)"}`;
    document.getElementById("resultUpdated").textContent = data.updatedAt;
    document.getElementById("timeline").innerHTML = data.timeline.slice().reverse().map((event, index) => `
      <li class="relative">
        <span class="absolute -left-[30px] top-1 grid h-4 w-4 place-items-center rounded-full ${index === 0 ? "bg-green ring-4 ring-green/20" : "bg-line"}"></span>
        <p class="text-sm font-bold text-navy">${esc(event.label || event.status)}</p>
        ${event.note ? `<p class="text-xs text-muted">${esc(event.note)}</p>` : ""}
        <p class="text-[11px] text-muted">${esc(event.at)}</p>
      </li>`).join("");
    result.classList.remove("hidden");
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  }
})();
