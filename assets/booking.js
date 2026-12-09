/* SAPROLO booking wizard + live estimate. */
(() => {
  const form = document.getElementById("bookingForm");
  if (!form) return;

  const $ = sel => form.querySelector(sel);
  const steps = [...form.querySelectorAll(".wizard-step")];
  const indicators = [...document.querySelectorAll("#progress .indicator")];
  const estimateLines = document.getElementById("estimateLines");
  const estimateTotal = document.getElementById("estimateTotal");
  const estimateTransit = document.getElementById("estimateTransit");
  const estimateDistance = document.getElementById("estimateDistance");
  const collectionFields = document.getElementById("collectionFields");
  const parcelFields = document.getElementById("parcelFields");
  const bulkFields = document.getElementById("bulkFields");
  const reviewBox = document.getElementById("reviewBox");
  const confirmation = document.getElementById("bookingConfirmation");
  let current = 1;
  let config = null;
  let estimateTimer = null;
  let estimateSeq = 0;
  let lastEstimate = null;

  const val = name => form.elements[name]?.value ?? "";
  const checked = name => Boolean(form.elements[name]?.checked);
  const radio = name => form.querySelector(`[name="${name}"]:checked`)?.value || "";

  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const zar = n => "R " + Number(n || 0).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  async function loadConfig() {
    const res = await fetch("/api/config");
    config = await res.json();

    const destination = $("#destination");
    destination.innerHTML = config.destinations.map(d => `<option value="${esc(d.city)}">${esc(d.label)}</option>`).join("");
    destination.value = "Maputo, MZ";

    const city = $("#collectionCity");
    city.innerHTML = config.collectionZones.map(z => `<option value="${esc(z.city)}">${esc(z.label)}</option>`).join("");
    city.value = "Johannesburg, SA";

    const delivery = $("#destinationDelivery");
    const options = config.destinations[0]?.deliveryOptions || ["Door delivery"];
    delivery.innerHTML = options.map(o => `<option>${esc(o)}</option>`).join("");

    const date = $("#collectionDate");
    const today = new Date();
    date.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    prefillFromCalculator();
  }

  // The home-page calculator stores its last result here.
  function prefillFromCalculator() {
    let data;
    try { data = JSON.parse(sessionStorage.getItem("saprolo_booking_prefill") || "null"); } catch { data = null; }
    if (!data) return;
    sessionStorage.removeItem("saprolo_booking_prefill");
    const setRadio = (name, value) => {
      const input = form.querySelector(`[name="${name}"][value="${value}"]`);
      if (input) input.checked = true;
    };
    setRadio("shipmentType", data.ctype === "bulk" ? "bulk" : "parcel");
    setRadio("serviceOption", data.mode === "collect" ? "collect" : "dropoff");
    const mapping = {
      qty: "qty", l: "lengthCm", w: "widthCm", h: "heightCm", kg: "weightKg", value: "declaredValue",
      tons: "tons", collection_address: "collectionAddress", collection_city: "collectionCity"
    };
    for (const [source, name] of Object.entries(mapping)) {
      const el = form.elements[name];
      if (data[source] != null && el && !el.options) el.value = data[source];
      if (data[source] != null && el?.options) {
        const option = [...el.options].find(o => o.value === data[source]);
        if (option) el.value = option.value;
      }
    }
    if (data.cargo_label) form.elements.goodsDescription.value = data.cargo_label;
    for (const [source, name] of [["express", "express"], ["fragile", "fragile"], ["insure", "insurance"]]) {
      if (form.elements[name]) form.elements[name].checked = Boolean(data[source]);
    }
  }

  function showStep(n, scroll = true) {
    current = n;
    steps.forEach(s => { s.hidden = Number(s.dataset.step) !== n; });
    indicators.forEach(li => {
      const step = Number(li.dataset.indicator);
      li.classList.toggle("active", step === n);
      li.classList.toggle("done", step < n);
      if (step === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    if (n === 5) renderReview();
    if (scroll) form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function updateType() {
    const bulk = radio("shipmentType") === "bulk";
    parcelFields.hidden = bulk;
    bulkFields.hidden = !bulk;
    parcelFields.querySelectorAll("input,select,textarea").forEach(el => { el.disabled = bulk; });
    bulkFields.querySelectorAll("input,select,textarea").forEach(el => { el.disabled = !bulk; });
    updateWeight();
    scheduleEstimate();
  }

  function updateService() {
    const collect = radio("serviceOption") === "collect";
    collectionFields.hidden = !collect;
    collectionFields.querySelectorAll("input,select").forEach(el => { el.disabled = !collect; });
    updateRouteSummary();
    scheduleEstimate();
  }

  function updateRouteSummary() {
    const collect = radio("serviceOption") === "collect";
    const city = val("collectionCity") || "Your address";
    const destination = val("destination") || "Maputo, Mozambique";
    $("#routeSummary").textContent = collect
      ? `${city.replace(", SA", "")} → SAPROLO Johannesburg warehouse → ${destination}`
      : `SAPROLO Johannesburg warehouse → ${destination}`;
  }

  function updateWeight() {
    const qty = Math.max(0, Number(val("qty")) || 0);
    const each = Math.max(0, Number(val("weightKg")) || 0);
    $("#totalWeight").textContent = `${(qty * each).toLocaleString()} kg`;
  }

  function payload() {
    return {
      shipmentType: radio("shipmentType") || "parcel",
      serviceOption: radio("serviceOption") || "dropoff",
      destination: val("destination"),
      destinationDelivery: val("destinationDelivery"),
      collectionCity: val("collectionCity"),
      collectionAddress: val("collectionAddress"),
      collectionDate: val("collectionDate"),
      accessInstructions: val("accessInstructions"),
      company: val("company"),
      contactName: val("contactName"),
      contactPhone: val("contactPhone"),
      contactEmail: val("contactEmail"),
      goodsDescription: val("goodsDescription"),
      qty: Number(val("qty")) || 1,
      lengthCm: Number(val("lengthCm")) || 0,
      widthCm: Number(val("widthCm")) || 0,
      heightCm: Number(val("heightCm")) || 0,
      weightKg: Number(val("weightKg")) || 0,
      declaredValue: Number(radio("shipmentType") === "bulk" ? val("declaredValueBulk") : val("declaredValue")) || 0,
      tons: Number(val("tons")) || 0,
      loadType: val("loadType"),
      cargoType: val("cargoType"),
      clientSuppliesDiesel: checked("clientSuppliesDiesel"),
      backhaul: checked("backhaul"),
      loadingRequired: checked("loadingRequired"),
      offloadingRequired: checked("offloadingRequired"),
      specialHandling: val("specialHandling"),
      express: checked("express"),
      fragile: checked("fragile"),
      insurance: checked("insurance")
    };
  }

  function scheduleEstimate() {
    clearTimeout(estimateTimer);
    estimateTimer = setTimeout(fetchEstimate, 250);
  }

  async function fetchEstimate() {
    const seq = ++estimateSeq;
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload())
      });
      if (!res.ok) return;
      const estimate = (await res.json()).estimate;
      if (seq !== estimateSeq) return; // a newer request already started
      lastEstimate = estimate;
      renderEstimate();
    } catch { /* keep last estimate */ }
  }

  function renderEstimate() {
    if (!lastEstimate) return;
    estimateLines.innerHTML = lastEstimate.lines.map(line => {
      const value = line.amount != null ? zar(line.amount) : (line.pending ? "Subject to confirmation" : esc(line.detail || ""));
      return `<dt class="${line.pending ? "text-blue-300" : ""}">${esc(line.label)}${line.detail && line.amount != null ? ` <span class="text-blue-300">(${esc(line.detail)})</span>` : ""}</dt><dd class="text-right font-semibold ${line.amount != null ? "text-white" : "text-blue-300"}">${value}</dd>`;
    }).join("");
    estimateTotal.textContent = zar(lastEstimate.subtotal);
    estimateTransit.textContent = `${lastEstimate.transitDays.min}–${lastEstimate.transitDays.max} days transit`;
    estimateDistance.textContent = `${lastEstimate.routeKm.toLocaleString()} km road`;
  }

  function validateStep(n) {
    const section = steps.find(s => Number(s.dataset.step) === n);
    if (!section) return true;
    let bad = null;
    if (n === 3) {
      if (radio("serviceOption") === "collect") {
        if (!val("collectionAddress").trim()) bad = $("#collectionAddress");
        else if (!val("collectionDate")) bad = $("#collectionDate");
      }
      if (!bad && !val("destination")) bad = $("#destination");
    } else if (n === 4) {
      if (!val("goodsDescription").trim()) bad = $("#goodsDescription");
      else if (radio("shipmentType") === "bulk") {
        if (!(Number(val("tons")) > 0)) bad = $("#tons");
        else if (!val("loadType")) bad = $("#loadType");
      } else {
        for (const id of ["qty", "lengthCm", "widthCm", "heightCm", "weightKg"]) {
          if (!(Number(val(id)) > 0)) { bad = document.getElementById(id); break; }
        }
      }
    } else if (n === 5) {
      if (!val("contactName").trim()) bad = $("#contactName");
      else if (!val("contactPhone").trim()) bad = $("#contactPhone");
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val("contactEmail"))) bad = $("#contactEmail");
      else if (!checked("cargoDeclaration")) {
        alert("Please confirm the goods declaration before sending.");
        return false;
      }
    }
    if (!bad) return true;
    bad.reportValidity ? bad.reportValidity() : null;
    bad.focus();
    return false;
  }

  function renderReview() {
    const f = payload();
    const row = (label, value) => value ? `<dt class="text-muted">${esc(label)}</dt><dd class="font-semibold">${esc(value)}</dd>` : "";
    const service = f.serviceOption === "collect" ? "Collection from my address" : "I deliver to the SAPROLO warehouse";
    const cargo = f.shipmentType === "bulk"
      ? `${f.tons} t · ${f.loadType || "vehicle to advise"} · ${f.cargoType}`
      : `${f.qty} pcs · ${f.lengthCm}×${f.widthCm}×${f.heightCm} cm · ${f.weightKg} kg each`;
    const extras = [f.express && "Express", f.fragile && "Fragile", f.insurance && "Insurance"].filter(Boolean).join(", ") || "None";
    reviewBox.innerHTML = `
      <h3 class="mb-2 font-head text-base font-bold text-navy">Your request</h3>
      <dl class="grid grid-cols-[minmax(110px,.6fr)_1.4fr] gap-x-3 gap-y-1.5">
        ${row("Route", f.serviceOption === "collect" ? `${f.collectionCity} → Johannesburg warehouse → ${f.destination}` : `Johannesburg warehouse → ${f.destination}`)}
        ${row("Service", service)}
        ${row("Delivery method", f.destinationDelivery)}
        ${row("Cargo", cargo)}
        ${row("Goods", f.goodsDescription)}
        ${row("Extras", extras)}
        ${f.serviceOption === "collect" ? row("Collection", `${f.collectionAddress}${f.collectionDate ? ` · ${f.collectionDate}` : ""}`) : ""}
        ${row("Indicative estimate", lastEstimate ? `${zar(lastEstimate.subtotal)} (subject to confirmation)` : "")}
      </dl>`;
  }

  async function submit() {
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    button.textContent = "Sending...";
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload())
      });
      const data = await res.json();
      if (!res.ok) {
        const details = data.errors ? Object.values(data.errors).join("\n") : data.error;
        alert(details || "Something went wrong. Please try again.");
        return;
      }
      steps.forEach(s => { s.hidden = true; });
      document.getElementById("progress").hidden = true;
      confirmation.innerHTML = `
        <h2 class="font-head text-2xl font-bold text-navy">Request received</h2>
        <p class="mt-2 text-sm text-muted">Thank you. SAPROLO will review your shipment and send a formal quotation.</p>
        <p class="mt-3 text-sm"><b>Reference:</b> <span class="font-mono text-navy">${esc(data.reference)}</span></p>
        <p class="mt-1 text-sm"><b>Indicative estimate:</b> ${zar(data.estimate.subtotal)} <span class="text-muted">(subject to confirmation)</span></p>
        <p class="mt-3 text-xs text-muted">Keep your reference. You can check progress on the tracking page with your email address.</p>
        <a class="btn-primary mt-4" href="tracking.html?reference=${encodeURIComponent(data.reference)}">Track this request →</a>`;
      confirmation.classList.remove("hidden");
      confirmation.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      alert("Network error. Please check your connection and try again.");
    } finally {
      button.disabled = false;
      button.textContent = "Send quote request →";
    }
  }

  form.addEventListener("change", event => {
    const target = event.target;
    if (target.name === "shipmentType") updateType();
    if (target.name === "serviceOption") updateService();
    if (target.name === "collectionCity" || target.name === "destination") updateRouteSummary();
    if (["express", "fragile", "insurance", "clientSuppliesDiesel", "backhaul", "cargoType"].includes(target.name)) scheduleEstimate();
  });
  form.addEventListener("input", event => {
    if (["qty", "weightKg"].includes(event.target.name)) updateWeight();
    if (["qty", "lengthCm", "widthCm", "heightCm", "weightKg", "declaredValue", "tons"].includes(event.target.name)) scheduleEstimate();
  });
  form.querySelectorAll("[data-next]").forEach(b => b.addEventListener("click", () => {
    if (validateStep(current)) showStep(Math.min(5, current + 1));
  }));
  form.querySelectorAll("[data-back]").forEach(b => b.addEventListener("click", () => showStep(Math.max(1, current - 1))));
  form.addEventListener("submit", event => {
    event.preventDefault();
    for (let n = 1; n <= 5; n++) if (!validateStep(n)) { showStep(n); return; }
    submit();
  });

  loadConfig().then(() => {
    updateType();
    updateService();
    showStep(1, false);
    fetchEstimate();
  });
})();
