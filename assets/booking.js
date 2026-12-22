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
  const deliveryFields = document.getElementById("deliveryFields");
  const parcelFields = document.getElementById("parcelFields");
  const bulkFields = document.getElementById("bulkFields");
  const reviewBox = document.getElementById("reviewBox");
  const confirmation = document.getElementById("bookingConfirmation");
  let current = 1;
  let config = null;
  let volumetricDivisor = 5000;
  let estimateTimer = null;
  let estimateSeq = 0;
  let estimateReady = false;
  let lastEstimate = null;

  const val = name => form.elements[name]?.value ?? "";
  const checked = name => Boolean(form.elements[name]?.checked);
  const radio = name => form.querySelector(`[name="${name}"]:checked`)?.value || "";

  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const zar = n => "R " + Number(n || 0).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt1 = n => Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 1 });
  const tr = (key, fallback, vars) => {
    let value = typeof t === "function" ? t(key) : key;
    if (value === key) value = fallback ?? key;
    if (vars) value = String(value).replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "");
    return value;
  };
  const citySlug = city => String(city).split(",")[0].toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const cityLabel = city => city ? tr(`city_${citySlug(city)}`, String(city).replace(/, (SA|MZ|BW)$/, "")) : "";

  function destinationLabel(d) {
    if (String(d.city).startsWith("Maputo")) return tr("city_maputo", d.label);
    return String(d.label)
      .replace("Mozambique", tr("country_mz", "Mozambique"))
      .replace("South Africa", tr("country_za", "South Africa"));
  }

  function deliveryLabel(option) {
    if (/^door/i.test(option)) return tr("delivery_door", option);
    if (/collection/i.test(option)) return tr("delivery_point", option);
    return option;
  }

  const destinationDisplay = value => {
    const match = config?.destinations.find(d => d.city === value);
    return match ? destinationLabel(match) : value;
  };

  function populateDestinations() {
    const destination = $("#destination");
    const previous = destination.value;
    destination.innerHTML = config.destinations.map(d => `<option value="${esc(d.city)}">${esc(destinationLabel(d))}</option>`).join("");
    if (previous && [...destination.options].some(o => o.value === previous)) destination.value = previous;
    else if (config.destinations[0]) destination.value = config.destinations[0].city;
  }

  function populateCollectionCities() {
    const city = $("#collectionCity");
    const previous = city.value;
    city.innerHTML = config.collectionZones.map(z => `<option value="${esc(z.city)}">${esc(cityLabel(z.city))}</option>`).join("");
    if (previous && [...city.options].some(o => o.value === previous)) city.value = previous;
    else city.value = "Johannesburg, SA";
  }

  function populateDelivery() {
    const delivery = $("#destinationDelivery");
    const previous = delivery.value;
    const destination = config.destinations.find(d => d.city === $("#destination").value) || config.destinations[0];
    const options = destination?.deliveryOptions || ["Door delivery"];
    delivery.innerHTML = options.map(o => `<option value="${esc(o)}">${esc(deliveryLabel(o))}</option>`).join("");
    if (previous && [...delivery.options].some(o => o.value === previous)) delivery.value = previous;
  }

  async function loadConfig() {
    const res = await fetch("/api/config");
    config = await res.json();
    volumetricDivisor = Number(config.rules?.volumetricDivisor) || 5000;

    populateDestinations();
    populateCollectionCities();
    populateDelivery();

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
    if (["qty", "l", "w", "h", "kg", "tons"].some(key => data[key] != null)) estimateReady = true;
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

  function collectionLabel() {
    const city = val("collectionCity");
    return !city || city === "Johannesburg, SA" ? tr("book_route_your_address", "Your address") : cityLabel(city);
  }

  function updateRouteSummary() {
    const collect = radio("serviceOption") === "collect";
    const warehouse = tr("book_route_warehouse", "SAPROLO Johannesburg warehouse");
    const destination = destinationDisplay(val("destination")) || tr("book_route_maputo", "Maputo");
    $("#routeSummary").textContent = collect
      ? `${collectionLabel()} → ${warehouse} → ${destination}`
      : `${warehouse} → ${destination}`;
  }

  function updateWeight() {
    const qty = Math.max(0, Number(val("qty")) || 0);
    const each = Math.max(0, Number(val("weightKg")) || 0);
    const volumetricEach = (Math.max(0, Number(val("lengthCm")) || 0) * Math.max(0, Number(val("widthCm")) || 0) * Math.max(0, Number(val("heightCm")) || 0)) / volumetricDivisor;
    $("#totalWeight").textContent = `${(qty * each).toLocaleString()} kg`;
    const volEl = document.getElementById("volumetricWeight");
    if (volEl) volEl.textContent = `${(volumetricEach * qty).toLocaleString(undefined, { maximumFractionDigits: 1 })} kg`;
    const divisorEl = document.getElementById("volumeDivisor");
    if (divisorEl) divisorEl.textContent = volumetricDivisor.toLocaleString();
  }

  function requiresDeliveryAddress() {
    return /door/i.test(val("destinationDelivery"));
  }

  function updateDelivery() {
    if (!deliveryFields) return;
    const needsAddress = requiresDeliveryAddress();
    deliveryFields.hidden = !needsAddress;
    deliveryFields.querySelectorAll("input,textarea,select").forEach(el => { el.disabled = !needsAddress; });
    const address = document.getElementById("deliveryAddress");
    const city = document.getElementById("deliveryCity");
    if (address) address.required = needsAddress;
    if (city) city.required = needsAddress;
    scheduleEstimate();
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
      deliveryAddress: requiresDeliveryAddress() ? val("deliveryAddress") : "",
      deliveryCity: requiresDeliveryAddress() ? val("deliveryCity") : "",
      deliveryContact: requiresDeliveryAddress() ? val("deliveryContact") : "",
      deliveryPhone: requiresDeliveryAddress() ? val("deliveryPhone") : "",
      deliveryNotes: requiresDeliveryAddress() ? val("deliveryNotes") : "",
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
    if (!estimateReady) return;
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
      if (current === 5) renderReview();
    } catch { /* keep last estimate */ }
  }

  function renderEstimatePlaceholder() {
    estimateLines.innerHTML = `<dt class="text-blue-200">${esc(tr("est_empty", "Add your package details to see an estimate."))}</dt><dd></dd>`;
    estimateTotal.textContent = "R –";
    const mobileTotal = document.getElementById("estimateTotalMobile");
    if (mobileTotal) mobileTotal.textContent = "R –";
    estimateTransit.textContent = "–";
    estimateDistance.textContent = "–";
  }

  function lineLabel(line) {
    switch (line.code) {
      case "freight": return tr("line_freight", "Cross-border freight");
      case "chargeable": return tr("line_chargeable", "Chargeable weight");
      case "collection": return tr("line_collection", "Collection", { city: line.data?.city || "" });
      case "border": return tr("line_border", "Border & customs allowance");
      case "extras": return tr("line_extras", "Express / fragile handling");
      case "insurance": return tr("line_insurance", "Insurance allowance");
      case "handling": return tr("line_handling", "Warehouse handling");
      case "destination_delivery": return tr("line_destination", "Destination delivery / handling");
      case "rate_per_ton": return tr("line_rate_per_ton", "Rate per ton");
      case "loads": return tr("line_loads", "Truck loads", { truck: line.data?.truckTons || 34 });
      case "diesel": return tr("line_diesel", "Diesel");
      default: return line.label;
    }
  }

  function lineDetail(line) {
    switch (line.code) {
      case "collection": return line.data ? tr("line_km", "{km} km", { km: Number(line.data.km).toLocaleString() }) : line.detail;
      case "chargeable": return line.data ? tr("line_weight", "", { chargeable: fmt1(line.data.chargeable), actual: fmt1(line.data.actual), volumetric: fmt1(line.data.volumetric) }) : line.detail;
      case "rate_per_ton": return line.data ? tr("line_rate", "", { rate: Number(line.data.rate).toLocaleString("en-ZA") }) : line.detail;
      case "loads": return line.data ? tr("line_loads_detail", "", { loads: line.data.loads, tons: Number(line.data.tons).toLocaleString() }) : line.detail;
      default: return line.detail || "";
    }
  }

  function renderEstimate() {
    if (!lastEstimate) return;
    estimateLines.innerHTML = lastEstimate.lines.map(line => {
      const label = lineLabel(line);
      const detail = lineDetail(line);
      const value = line.amount != null ? zar(line.amount) : (line.pending ? tr("line_pending", "Subject to confirmation") : esc(detail));
      return `<dt class="${line.pending ? "text-blue-300" : ""}">${esc(label)}${detail && line.amount != null ? ` <span class="text-blue-300">(${esc(detail)})</span>` : ""}</dt><dd class="text-right font-semibold ${line.amount != null ? "text-white" : "text-blue-300"}">${value}</dd>`;
    }).join("");
    estimateTotal.textContent = zar(lastEstimate.subtotal);
    const mobileTotal = document.getElementById("estimateTotalMobile");
    if (mobileTotal) mobileTotal.textContent = zar(lastEstimate.subtotal);
    estimateTransit.textContent = tr("est_transit", "", { min: lastEstimate.transitDays.min, max: lastEstimate.transitDays.max });
    estimateDistance.textContent = tr("est_distance", "", { km: lastEstimate.routeKm.toLocaleString() });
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
      if (!bad && requiresDeliveryAddress()) {
        if (!val("deliveryAddress").trim()) bad = $("#deliveryAddress");
        else if (!val("deliveryCity").trim()) bad = $("#deliveryCity");
      }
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
        alert(tr("book_declaration_alert", "Please confirm the goods declaration before sending."));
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
    const service = f.serviceOption === "collect" ? tr("bk_collect_label", "Collection from my address") : tr("calc_drop", "I deliver to the SAPROLO warehouse");
    const commodity = { coal: tr("cg_coal", "Minerals"), agri: tr("cg_agri", "Agriculture"), const: tr("cg_const", "Construction") }[f.cargoType] || f.cargoType;
    const cargo = f.shipmentType === "bulk"
      ? `${f.tons} t · ${f.loadType || tr("book_other_advise", "Other / advise")} · ${commodity}`
      : `${f.qty} × ${f.lengthCm}×${f.widthCm}×${f.heightCm} cm · ${f.weightKg} kg`;
    const extras = [f.express && tr("calc_exp", "Express"), f.fragile && tr("calc_frag", "Fragile"), f.insurance && tr("calc_ins", "Insurance")].filter(Boolean).join(", ") || "–";
    const destination = destinationDisplay(f.destination);
    const route = f.serviceOption === "collect"
      ? `${collectionLabel()} → ${tr("book_route_warehouse", "Johannesburg warehouse")} → ${destination}`
      : `${tr("book_route_warehouse", "Johannesburg warehouse")} → ${destination}`;
    reviewBox.innerHTML = `
      <h3 class="mb-2 font-head text-base font-bold text-navy">${esc(tr("book_your_request", "Your request"))}</h3>
      <dl class="grid grid-cols-[minmax(110px,.6fr)_1.4fr] gap-x-3 gap-y-1.5">
        ${row(tr("book_route", "Route"), route)}
        ${row(tr("book_service", "Service"), service)}
        ${row(tr("book_delivery", "Delivery method"), deliveryLabel(f.destinationDelivery))}
        ${row(tr("book_cargo", "Cargo"), cargo)}
        ${row(tr("book_goods_short", "Goods"), f.goodsDescription)}
        ${row(tr("book_extras", "Extras"), extras)}
        ${f.serviceOption === "collect" ? row(tr("book_collection", "Collection"), `${f.collectionAddress}${f.collectionDate ? ` · ${f.collectionDate}` : ""}`) : ""}
        ${requiresDeliveryAddress() ? row(tr("book_delivery_address_label", "Delivery address"), `${f.deliveryAddress}, ${f.deliveryCity}${f.deliveryNotes ? ` · ${f.deliveryNotes}` : ""}`) : ""}
        ${row(tr("book_estimate_label", "Indicative estimate"), lastEstimate ? `${zar(lastEstimate.subtotal)} ${tr("book_subject_confirm", "")}` : "")}
      </dl>`;
  }

  async function submit() {
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    button.textContent = tr("book_sending", "Sending…");
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload())
      });
      const data = await res.json();
      if (!res.ok) {
        const details = data.errors ? Object.values(data.errors).join("\n") : data.error;
        alert(details || tr("book_network_error", "Something went wrong. Please try again."));
        return;
      }
      steps.forEach(s => { s.hidden = true; });
      document.getElementById("progress").hidden = true;
      confirmation.innerHTML = `
        <h2 class="font-head text-2xl font-bold text-navy">${esc(tr("book_received_title", "Request received"))}</h2>
        <p class="mt-2 text-sm text-muted">${esc(tr("book_received_text", "Thank you. SAPROLO will review your shipment and send a formal quotation."))}</p>
        <p class="mt-3 text-sm"><b>${esc(tr("bk_reference", "Reference"))}:</b> <span class="font-mono text-navy">${esc(data.reference)}</span></p>
        <p class="mt-1 text-sm"><b>${esc(tr("book_estimate_label", "Indicative estimate"))}:</b> ${zar(data.estimate.subtotal)} <span class="text-muted">${esc(tr("book_subject_confirm", ""))}</span></p>
        <p class="mt-3 text-xs text-muted">${esc(tr("book_keep_reference", "Keep your reference. We will send tracking and quote updates directly to your email."))}</p>
        <a class="btn-primary mt-4" href="https://wa.me/27717629659?text=${encodeURIComponent(`Hi SAPROLO, I submitted freight quote ${data.reference}.`)}" target="_blank" rel="noopener">${esc(tr("cta_b2", "WhatsApp us"))}</a>`;
      confirmation.classList.remove("hidden");
      confirmation.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      alert(tr("book_network_error", "Network error. Please check your connection and try again."));
    } finally {
      button.disabled = false;
      button.textContent = tr("book_send", "Send quote request →");
    }
  }

  form.addEventListener("change", event => {
    const target = event.target;
    if (target.name === "shipmentType") updateType();
    if (target.name === "serviceOption") updateService();
    if (target.name === "destinationDelivery") updateDelivery();
    if (target.name === "destination") { populateDelivery(); updateDelivery(); updateRouteSummary(); }
    if (target.name === "collectionCity") updateRouteSummary();
    if (["express", "fragile", "insurance", "clientSuppliesDiesel", "backhaul", "cargoType", "loadType"].includes(target.name)) {
      estimateReady = true;
      scheduleEstimate();
    }
  });
  form.addEventListener("input", event => {
    if (["qty", "weightKg", "lengthCm", "widthCm", "heightCm"].includes(event.target.name)) updateWeight();
    if (["qty", "lengthCm", "widthCm", "heightCm", "weightKg", "declaredValue", "tons"].includes(event.target.name)) {
      estimateReady = true;
      scheduleEstimate();
    }
  });
  form.querySelectorAll("[data-next]").forEach(b => b.addEventListener("click", () => {
    if (!validateStep(current)) return;
    if (current === 4) {
      estimateReady = true;
      fetchEstimate();
    }
    showStep(Math.min(5, current + 1));
  }));
  form.querySelectorAll("[data-back]").forEach(b => b.addEventListener("click", () => showStep(Math.max(1, current - 1))));
  form.addEventListener("submit", event => {
    event.preventDefault();
    for (let n = 1; n <= 5; n++) if (!validateStep(n)) { showStep(n); return; }
    submit();
  });

  function refreshBookingApp() {
    if (!config) return;
    populateDestinations();
    populateCollectionCities();
    populateDelivery();
    updateRouteSummary();
    updateWeight();
    updateDelivery();
    if (estimateReady && lastEstimate) renderEstimate();
    else if (!estimateReady) renderEstimatePlaceholder();
    if (current === 5) renderReview();
  }
  window.refreshBookingApp = refreshBookingApp;

  loadConfig().then(() => {
    updateType();
    updateService();
    updateDelivery();
    showStep(1, false);
    if (estimateReady) fetchEstimate();
    else renderEstimatePlaceholder();
  });
})();
