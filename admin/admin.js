/* SAPROLO operations dashboard (single-page, hash routed). */
(() => {
  const state = { user: null, settings: null, quotes: [], stats: null, quote: null, events: [], roles: [], editUser: null, reportRange: null, filter: { status: "", q: "" } };
  const loginView = document.getElementById("loginView");
  const appView = document.getElementById("appView");
  const view = document.getElementById("view");
  const toastEl = document.getElementById("toast");

  const esc = v => String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const zar = n => n == null ? "–" : "R " + Number(n).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const yes = v => v ? "Yes" : "No";
  const getCookie = name => document.cookie.split("; ").find(row => row.startsWith(name + "="))?.split("=").slice(1).join("=") || "";
  const csrf = () => getCookie("sap_csrf");

  function toast(message, bad = false) {
    toastEl.textContent = message;
    toastEl.className = `pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-card ${bad ? "bg-red-600" : "bg-navy"}`;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toastEl.classList.add("hidden"), 3200);
  }

  async function api(url, options = {}) {
    const res = await fetch(url, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf(), ...(options.headers || {}) },
      ...options
    });
    let data = {};
    try { data = await res.json(); } catch { /* no body */ }
    if (res.status === 401) { showLogin(); throw new Error("Please sign in again."); }
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status}).`);
    return data;
  }

  function showLogin() {
    state.user = null;
    appView.classList.add("hidden");
    loginView.classList.remove("hidden");
  }

  async function showApp() {
    loginView.classList.add("hidden");
    appView.classList.remove("hidden");
    document.getElementById("userLabel").textContent = `${state.user.name} · ${state.user.email}`;
    document.querySelectorAll("[data-admin-only]").forEach(el => { el.hidden = state.user.role !== "admin"; });
    const settings = await api("/api/admin/settings");
    state.settings = settings.settings;
    route();
  }

  const statusLabel = key => state.settings?.statuses?.find(s => s.key === key)?.label || key;
  const OPS_FLOW = ["collection_scheduled", "collected", "received_at_warehouse", "ready_for_dispatch", "in_transit", "at_destination", "out_for_delivery", "delivered"];
  function allowedOps(from) {
    if (from === "on_hold") return OPS_FLOW;
    const index = OPS_FLOW.indexOf(from);
    if (from === "pending" || index === -1) return [OPS_FLOW[0], "received_at_warehouse"];
    return OPS_FLOW.slice(index + 1);
  }

  // ---------------- Router ----------------
  window.addEventListener("hashchange", route);
  async function route() {
    if (!state.user) return;
    const hash = location.hash || "#/dashboard";
    document.querySelectorAll(".admin-nav").forEach(a => a.classList.toggle("active", a.getAttribute("href") === hash || (hash.startsWith("#/quotes/") && a.getAttribute("href") === "#/quotes")));
    view.innerHTML = `<p class="text-sm text-muted">Loading…</p>`;
    try {
      if (hash === "#/quotes") await renderQuotes();
      else if (hash.startsWith("#/quotes/")) await renderQuoteDetail(Number(hash.split("/")[2]));
      else if (hash === "#/customers") await renderCustomers();
      else if (hash.startsWith("#/customers/")) await renderCustomerDetail(Number(hash.split("/")[2]));
      else if (hash === "#/fleet") await renderFleet();
      else if (hash === "#/reports") await renderReports();
      else if (hash === "#/users") await renderUsers();
      else if (hash === "#/audit") await renderAudit();
      else if (hash === "#/settings") await renderSettings();
      else await renderDashboard();
    } catch (err) {
      view.innerHTML = `<div class="card p-5 text-sm text-red-700">${esc(err.message)}</div>`;
    }
  }

  // ---------------- Dashboard ----------------
  async function renderDashboard() {
    const [stats, quotes] = await Promise.all([api("/api/admin/stats"), api("/api/admin/quotes")]);
    state.stats = stats;
    view.innerHTML = `
      <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h1 class="font-head text-2xl font-extrabold text-navy">Dashboard</h1><p class="text-sm text-muted">Quote requests, values and pipeline.</p></div>
        <a href="#/quotes" class="btn-primary !px-5 !py-2.5 text-xs">Open request queue →</a>
      </div>
      <div class="grid gap-3 sm:grid-cols-3">
        <div class="stat-card"><small>Quote requests</small><b>${stats.requests}</b></div>
        <div class="stat-card"><small>Indicative estimate value</small><b>${zar(stats.estimated_value)}</b></div>
        <div class="stat-card"><small>Formal quoted value</small><b>${zar(stats.quoted_value)}</b></div>
      </div>
      <div class="mt-3 grid gap-3 sm:grid-cols-4">
        <div class="stat-card"><small>Collections scheduled</small><b>${stats.operations.collections_scheduled}</b></div>
        <div class="stat-card"><small>In transit</small><b>${stats.operations.in_transit}</b></div>
        <div class="stat-card"><small>Exceptions</small><b>${stats.operations.exceptions}</b></div>
        <div class="stat-card"><small>Delivered</small><b>${stats.operations.delivered}</b></div>
      </div>
      <h2 class="mb-3 mt-6 font-head text-lg font-bold text-navy">Pipeline</h2>
      <div class="flex flex-wrap gap-2">${stats.byStatus.map(s => `<a href="#/quotes" class="badge">${esc(statusLabel(s.status))}: ${s.count}</a>`).join("") || '<span class="text-sm text-muted">No requests yet.</span>'}</div>
      <h2 class="mb-3 mt-6 font-head text-lg font-bold text-navy">Latest requests</h2>
      ${quoteTable(quotes.quotes.slice(0, 6))}`;
    bindTableRows();
  }

  // ---------------- Quote list ----------------
  function quoteTable(quotes) {
    if (!quotes.length) return `<div class="card p-6 text-sm text-muted">No quote requests match.</div>`;
    return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Reference</th><th>Customer</th><th>Service</th><th>Route</th><th>Estimate</th><th>Status</th><th>Date</th></tr></thead><tbody>
      ${quotes.map(q => `<tr data-id="${q.id}">
        <td class="font-mono text-xs font-bold text-navy">${esc(q.reference)}<div class="mt-1 font-sans text-[10px] font-semibold text-muted">${esc(q.assigned_name || "Unassigned")}${q.priority && q.priority !== "normal" ? ` · <span class="text-amber-600">${esc(q.priority)}</span>` : ""}</div></td>
        <td><b>${esc(q.contact_name)}</b><br><span class="text-xs text-muted">${esc(q.company || q.contact_email)}</span></td>
        <td>${q.service_option === "collect" ? "Collect" : "Warehouse drop-off"}<br><span class="text-xs text-muted">${q.shipment_type}</span></td>
        <td class="text-xs">${q.service_option === "collect" ? esc(q.collection_city || "") + " → " : ""}JHB → ${esc(q.destination)}</td>
        <td class="whitespace-nowrap text-xs"><b>${zar(q.quoted_amount ?? q.estimate_total)}</b>${q.quoted_amount == null ? '<br><span class="text-muted">indicative</span>' : ""}</td>
        <td><span class="badge">${esc(statusLabel(q.status))}</span></td>
        <td class="whitespace-nowrap text-xs text-muted">${esc(q.created_at)}</td>
      </tr>`).join("")}
    </tbody></table></div>`;
  }

  function bindTableRows() {
    view.querySelectorAll("tr[data-id]").forEach(row => row.addEventListener("click", () => { location.hash = `#/quotes/${row.dataset.id}`; }));
  }

  async function renderQuotes() {
    const params = new URLSearchParams();
    if (state.filter.status) params.set("status", state.filter.status);
    if (state.filter.q) params.set("q", state.filter.q);
    const data = await api(`/api/admin/quotes?${params}`);
    state.quotes = data.quotes;
    const statuses = state.settings?.statuses || [];
    view.innerHTML = `
      <h1 class="mb-1 font-head text-2xl font-extrabold text-navy">Quote requests</h1>
      <p class="mb-4 text-sm text-muted">Review requests, issue formal quotations and update shipment status.</p>
      <div class="card mb-4 flex flex-wrap gap-3 p-3">
        <input id="quoteSearch" class="field max-w-xs" placeholder="Search reference, name, email…" value="${esc(state.filter.q)}">
        <select id="statusFilter" class="field max-w-[220px]"><option value="">All statuses</option>${statuses.map(s => `<option value="${s.key}" ${state.filter.status === s.key ? "selected" : ""}>${esc(s.label)}</option>`).join("")}</select>
        <button id="applyFilter" class="btn-outline !px-5 !py-2 text-xs">Filter</button>
      </div>
      ${quoteTable(data.quotes)}`;
    bindTableRows();
    document.getElementById("applyFilter").addEventListener("click", () => {
      state.filter.q = document.getElementById("quoteSearch").value.trim();
      state.filter.status = document.getElementById("statusFilter").value;
      renderQuotes();
    });
    document.getElementById("quoteSearch").addEventListener("keydown", e => { if (e.key === "Enter") document.getElementById("applyFilter").click(); });
  }

  // ---------------- Quote detail ----------------
  async function renderQuoteDetail(id) {
    const data = await api(`/api/admin/quotes/${id}`);
    const q = data.quote;
    state.quote = q;
    const statuses = data.statuses || state.settings.statuses;
    const detail = (label, value) => value ? `<div><dt class="text-[11px] font-bold uppercase tracking-wide text-muted">${esc(label)}</dt><dd class="text-sm font-semibold text-ink">${esc(value)}</dd></div>` : "";
    const lineRow = (line = {}) => `<div class="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_90px_120px_120px_auto]" data-quote-line>
      <input data-field="description" class="field" placeholder="Description" value="${esc(line.description || "")}">
      <input data-field="qty" type="number" min="0.01" step="0.01" class="field" placeholder="Qty" value="${line.qty ?? 1}">
      <input data-field="unitPrice" type="number" min="0" step="0.01" class="field" placeholder="Unit R" value="${line.unitPrice ?? ""}">
      <input data-field="cost" type="number" min="0" step="0.01" class="field" placeholder="Cost R" value="${line.cost ?? ""}">
      <button type="button" class="text-xs font-semibold text-red-600" data-remove-line>Remove</button>
    </div>`;
    const shipment = data.shipment || { status: "pending" };
    const vehicleOptions = selected => `<option value="">–</option>` + data.vehicles.map(v => `<option value="${v.id}" ${Number(selected) === v.id ? "selected" : ""}>${esc(v.name)}${v.plate ? ` (${esc(v.plate)})` : ""}</option>`).join("");
    const driverOptions = selected => `<option value="">–</option>` + data.drivers.map(d => `<option value="${d.id}" ${Number(selected) === d.id ? "selected" : ""}>${esc(d.name)}${d.phone ? ` · ${esc(d.phone)}` : ""}</option>`).join("");
    const collectionJobs = data.jobs.filter(job => job.type === "collection");
    view.innerHTML = `
      <a href="#/quotes" class="mb-3 inline-block text-sm font-semibold text-brand">← Back to requests</a>
      <div class="card p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div><p class="text-[11px] font-bold uppercase tracking-wide text-muted">${esc(q.created_at)} · ${esc(q.shipment_type)}</p><h1 class="font-mono text-xl font-extrabold text-navy">${esc(q.reference)}</h1>
          ${data.customer ? `<a href="#/customers/${data.customer.id}" class="text-xs font-semibold text-brand">Customer record #${data.customer.id} →</a>` : ""}</div>
          <div class="flex flex-wrap gap-2"><span class="badge">${esc(statusLabel(q.status))}</span><span class="badge">${esc(q.priority || "normal")}</span><span class="badge">${esc(q.payment_status || "unpaid")}</span></div>
        </div>
        <dl class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          ${detail("Customer", q.contact_name)}${detail("Company", q.company)}${detail("Phone", q.contact_phone)}${detail("Email", q.contact_email)}
          ${detail("Assigned to", data.users.find(u => u.id === q.assigned_to)?.name || "Unassigned")}
          ${detail("Priority", q.priority || "normal")}${detail("Due", q.due_at)}${detail("Quote valid until", q.valid_until)}
          ${detail("Payment", q.payment_status || "unpaid")}${detail("Deposit", q.deposit_amount != null ? zar(q.deposit_amount) : "")}
          ${detail("Service", q.service_option === "collect" ? "Collect from premises" : "Deliver to warehouse")}
          ${detail("Collection address", q.collection_address)}${detail("Collection city", q.collection_city)}${detail("Collection date", q.collection_date)}${detail("Access", q.access_instructions)}
          ${detail("Warehouse", q.warehouse)}${detail("Destination", q.destination)}${detail("Delivery method", q.destination_delivery)}
          ${detail("Delivery address", q.delivery_address ? `${q.delivery_address}, ${q.delivery_city || ""}` : "")}
          ${detail("Recipient", [q.delivery_contact, q.delivery_phone].filter(Boolean).join(" · "))}
          ${detail("Delivery notes", q.delivery_notes)}
          ${detail("Goods", q.goods_description)}
          ${q.shipment_type === "parcel" ? detail("Qty", q.qty) : detail("Tons", q.tons)}
          ${q.shipment_type === "parcel" ? detail("Dimensions", `${q.length_cm} × ${q.width_cm} × ${q.height_cm} cm`) : detail("Load type", q.load_type)}
          ${q.shipment_type === "parcel" ? detail("Weight per item", `${q.weight_kg} kg`) : detail("Special handling", q.special_handling)}
          ${detail("Declared value", zar(q.declared_value))}${detail("Chargeable weight", q.chargeable_weight != null ? `${q.chargeable_weight} kg` : "")}
          ${detail("Extras", [q.express && "Express", q.fragile && "Fragile", q.insurance && "Insurance"].filter(Boolean).join(", ") || "None")}
        </dl>
      </div>

      <div class="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div class="card p-5">
          <h2 class="mb-3 font-head text-lg font-bold text-navy">Update request</h2>
          <form id="quoteUpdate" class="grid gap-3">
            <div><label class="field-label" for="statusSelect">Status</label><select id="statusSelect" class="field">${statuses.map(s => `<option value="${s.key}" ${s.key === q.status ? "selected" : ""}>${esc(s.label)}</option>`).join("")}</select></div>
            <div><label class="field-label" for="quotedAmount">Formal quoted amount (R)</label><input id="quotedAmount" type="number" min="0" step="0.01" class="field" value="${q.quoted_amount ?? ""}" placeholder="Leave blank for indicative only"></div>
            <div class="grid gap-3 sm:grid-cols-2">
              <div><label class="field-label" for="assignedTo">Assigned to</label><select id="assignedTo" class="field"><option value="">Unassigned</option>${data.users.map(u => `<option value="${u.id}" ${u.id === q.assigned_to ? "selected" : ""}>${esc(u.name)} (${esc(u.role)})</option>`).join("")}</select></div>
              <div><label class="field-label" for="priority">Priority</label><select id="priority" class="field">${["low", "normal", "high", "urgent"].map(p => `<option ${p === (q.priority || "normal") ? "selected" : ""}>${p}</option>`).join("")}</select></div>
              <div><label class="field-label" for="paymentStatus">Payment status</label><select id="paymentStatus" class="field">${["unpaid", "deposit_paid", "paid", "refunded"].map(p => `<option ${p === (q.payment_status || "unpaid") ? "selected" : ""}>${p}</option>`).join("")}</select></div>
              <div><label class="field-label" for="depositAmount">Deposit (R)</label><input id="depositAmount" type="number" min="0" step="0.01" class="field" value="${q.deposit_amount ?? ""}"></div>
              <div><label class="field-label" for="dueAt">Follow-up due date</label><input id="dueAt" type="date" class="field" value="${q.due_at || ""}"></div>
              <div><label class="field-label" for="validUntil">Quote valid until</label><input id="validUntil" type="date" class="field" value="${q.valid_until || ""}"></div>
            </div>
            <div><label class="field-label" for="adminNotes">Internal notes</label><textarea id="adminNotes" rows="3" class="field">${esc(q.admin_notes || "")}</textarea></div>
            <div><label class="field-label" for="eventNote">Message for the timeline / customer</label><input id="eventNote" class="field" placeholder="e.g. Rate confirmed with carrier"></div>
            <label class="flex items-center gap-2 text-sm"><input id="notify" type="checkbox" class="accent-green"> Email the customer about this update</label>
            <button class="btn-primary justify-self-start">Save update</button>
          </form>
        </div>
        <div class="card p-5">
          <h2 class="mb-3 font-head text-lg font-bold text-navy">Estimate</h2>
          <dl class="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 text-sm">
            ${(q.estimate_breakdown?.lines || []).map(l => `<dt class="text-muted">${esc(l.label)}${l.detail ? ` <span class="text-xs">(${esc(l.detail)})</span>` : ""}</dt><dd class="text-right font-semibold">${l.amount != null ? zar(l.amount) : "Pending"}</dd>`).join("")}
            <dt class="border-t border-line pt-2 font-bold text-navy">Indicative subtotal</dt><dd class="border-t border-line pt-2 text-right font-bold text-navy">${zar(q.estimate_total)}</dd>
            ${q.quoted_amount != null ? `<dt class="font-bold text-green">Formal quote</dt><dd class="text-right font-bold text-green">${zar(q.quoted_amount)}</dd>` : ""}
          </dl>
          <h2 class="mb-3 mt-6 font-head text-lg font-bold text-navy">Timeline</h2>
          <ol class="space-y-3 border-l-2 border-line pl-4 text-sm">
            ${data.events.map(e => `<li><b class="text-navy">${esc(statusLabel(e.status) || e.status)}</b><div class="text-xs text-muted">${esc(e.note || "")}${e.note ? " · " : ""}${esc(e.created_by || "")} · ${esc(e.created_at)}</div></li>`).join("")}
          </ol>
        </div>
      </div>

      <div class="card mt-4 p-5">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-head text-lg font-bold text-navy">Quote builder</h2>
          <span class="badge">v${q.quote_version || 0}</span>
        </div>
        <div id="quoteLineRows" class="grid gap-2">
          ${(q.quote_lines?.length ? q.quote_lines : [{}]).map(lineRow).join("")}
        </div>
        <button type="button" id="addQuoteLine" class="mt-2 text-xs font-semibold text-brand">+ Add line</button>
        <div class="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div class="min-w-[220px] flex-1"><label class="field-label" for="quoteNote">Version note (internal)</label><input id="quoteNote" class="field" placeholder="e.g. Rate confirmed with carrier"></div>
          <div class="text-right"><small class="text-[11px] font-bold uppercase tracking-wide text-muted">Quote total</small><div id="quoteBuilderTotal" class="font-head text-xl font-extrabold text-navy">R 0.00</div></div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="button" id="saveQuoteVersion" class="btn-primary !px-5 !py-2.5 text-xs">Save version</button>
          <a href="/api/admin/quotes/${q.id}/quote.pdf" class="btn-outline !px-5 !py-2.5 text-xs ${q.quote_lines?.length ? "" : "pointer-events-none opacity-50"}">Download PDF</a>
          <button type="button" id="sendQuote" class="btn-outline !px-5 !py-2.5 text-xs">Send to customer</button>
        </div>
        ${data.acceptUrl ? `<p class="mt-3 break-all text-xs text-muted">Customer link: <a class="font-semibold text-brand" href="${esc(data.acceptUrl)}" target="_blank" rel="noopener">${esc(data.acceptUrl)}</a></p>` : ""}
        <h3 class="mb-2 mt-5 font-head text-base font-bold text-navy">Version history</h3>
        ${data.versions.length ? `<div class="overflow-x-auto"><table class="data-table !min-w-0"><thead><tr><th>Version</th><th>Total</th><th>Note</th><th>By</th><th>Date</th></tr></thead><tbody>${data.versions.map(v => `<tr><td>v${v.version}</td><td>${zar(v.total)}</td><td class="text-xs">${esc(v.note || "")}</td><td class="text-xs">${esc(v.created_by || "")}</td><td class="text-xs text-muted">${esc(v.created_at)}</td></tr>`).join("")}</tbody></table></div>` : '<p class="text-sm text-muted">No saved versions yet.</p>'}
      </div>

      <div class="card mt-4 p-5">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-head text-lg font-bold text-navy">Operations</h2>
          <span class="badge">${esc(statusLabel(shipment.status) || shipment.status)}</span>
        </div>

        <h3 class="mb-2 font-head text-base font-bold text-navy">Milestone</h3>
        <form id="milestoneForm" class="grid gap-3 sm:grid-cols-2">
          <div><label class="field-label" for="milestoneStatus">Next status</label><select id="milestoneStatus" class="field">${[...allowedOps(shipment.status), "on_hold", "cancelled"].filter((v, i, a) => a.indexOf(v) === i).map(s => `<option value="${s}">${esc(statusLabel(s))}</option>`).join("")}</select></div>
          <div><label class="field-label" for="milestoneReason">Reason (for hold / exception)</label><input id="milestoneReason" class="field" placeholder="e.g. Awaiting customs documents"></div>
          <div class="sm:col-span-2"><label class="field-label" for="milestoneNote">Note for the timeline / customer</label><input id="milestoneNote" class="field" placeholder="Optional detail"></div>
          <label class="flex items-center gap-2 text-sm"><input id="milestoneNotify" type="checkbox" class="accent-green" checked> Email the customer</label>
          <button class="btn-primary justify-self-start !px-5 !py-2.5 text-xs">Update milestone</button>
        </form>

        <h3 class="mb-2 mt-6 font-head text-base font-bold text-navy">Collection</h3>
        ${q.service_option === "collect" ? `
        <form id="collectionForm" class="mb-3 grid gap-3 sm:grid-cols-2">
          <div><label class="field-label" for="collectionScheduledDate">Collection date</label><input id="collectionScheduledDate" type="date" class="field"></div>
          <div><label class="field-label" for="collectionWindow">Time window</label><input id="collectionWindow" class="field" placeholder="e.g. 09:00–12:00"></div>
          <div><label class="field-label" for="collectionDriver">Driver</label><select id="collectionDriver" class="field">${driverOptions(q.driver_id)}</select></div>
          <div><label class="field-label" for="collectionVehicle">Vehicle</label><select id="collectionVehicle" class="field">${vehicleOptions(q.vehicle_id)}</select></div>
          <div class="sm:col-span-2"><label class="field-label" for="collectionNotes">Notes</label><input id="collectionNotes" class="field" placeholder="Gate code, contact person…"></div>
          <button class="btn-outline justify-self-start !px-5 !py-2.5 text-xs">Schedule collection</button>
        </form>` : `<p class="mb-3 text-sm text-muted">Customer delivers to the Johannesburg warehouse – no collection job needed.</p>`}
        <div class="grid gap-2">
          ${collectionJobs.length ? collectionJobs.map(job => `<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-sm">
            <span><b class="text-navy">${esc(job.scheduled_date || "No date")}</b> ${esc(job.window || "")} · <span class="badge">${esc(job.status)}</span><br><small class="text-xs text-muted">${esc(data.drivers.find(d => d.id === job.driver_id)?.name || "No driver")} · ${esc(data.vehicles.find(v => v.id === job.vehicle_id)?.name || "No vehicle")}</small></span>
            ${job.status !== "completed" && job.status !== "cancelled" ? `<span class="flex gap-2"><button class="text-xs font-semibold text-green" data-job-id="${job.id}" data-job-status="completed">Complete</button><button class="text-xs font-semibold text-red-600" data-job-id="${job.id}" data-job-status="cancelled">Cancel</button></span>` : ""}
          </div>`).join("") : '<p class="text-sm text-muted">No collection job yet.</p>'}
        </div>

        <h3 class="mb-2 mt-6 font-head text-base font-bold text-navy">Shipment, vehicle &amp; POD</h3>
        <form id="shipmentForm" class="grid gap-3 sm:grid-cols-2">
          <div><label class="field-label" for="shipDriver">Driver</label><select id="shipDriver" class="field">${driverOptions(shipment.driver_id)}</select></div>
          <div><label class="field-label" for="shipVehicle">Vehicle</label><select id="shipVehicle" class="field">${vehicleOptions(shipment.vehicle_id)}</select></div>
          <div><label class="field-label" for="sealNo">Seal number</label><input id="sealNo" class="field" value="${esc(shipment.seal_no || "")}"></div>
          <div><label class="field-label" for="storageLocation">Storage location</label><input id="storageLocation" class="field" value="${esc(shipment.storage_location || "")}"></div>
          <div><label class="field-label" for="receivedWeight">Received weight (kg)</label><input id="receivedWeight" type="number" min="0" step="0.1" class="field" value="${shipment.received_weight_kg ?? ""}"></div>
          <div><label class="field-label" for="receivedDims">Received dimensions</label><input id="receivedDims" class="field" value="${esc(shipment.received_dimensions || "")}" placeholder="e.g. 120×100×80 cm"></div>
          <div class="sm:col-span-2"><label class="field-label" for="discrepancyNote">Discrepancy note</label><input id="discrepancyNote" class="field" value="${esc(shipment.discrepancy_note || "")}" placeholder="Damage, short delivery, different weight…"></div>
          <div><label class="field-label" for="podReceiver">POD receiver</label><input id="podReceiver" class="field" value="${esc(shipment.pod_receiver || "")}"></div>
          <div><label class="field-label" for="podSignature">POD signature / ID</label><input id="podSignature" class="field" value="${esc(shipment.pod_signature || "")}"></div>
          <div class="sm:col-span-2"><label class="field-label" for="podNotes">POD notes</label><input id="podNotes" class="field" value="${esc(shipment.pod_notes || "")}"></div>
          <button class="btn-outline justify-self-start !px-5 !py-2.5 text-xs">Save shipment details</button>
        </form>
        <p class="mt-2 text-xs text-muted">Upload signed POD photos or documents in the Documents section below, then mark the shipment delivered.</p>
      </div>

      <div class="card mt-4 p-5">
        <h2 class="mb-3 font-head text-lg font-bold text-navy">Documents</h2>
        <form id="documentUpload" class="mb-4 flex flex-wrap items-end gap-3">
          <div><label class="field-label" for="docFile">File (max 10 MB)</label><input id="docFile" type="file" name="file" class="text-sm" required></div>
          <div><label class="field-label" for="docKind">Type</label><select id="docKind" class="field">${["quote", "invoice", "customs", "pod", "other"].map(k => `<option>${k}</option>`).join("")}</select></div>
          <div><label class="field-label" for="docVisibility">Visibility</label><select id="docVisibility" class="field"><option value="internal">Internal</option><option value="customer">Customer</option></select></div>
          <button class="btn-outline !px-4 !py-2 text-xs">Upload</button>
        </form>
        <div class="grid gap-2">
          ${data.documents.length ? data.documents.map(d => `<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-sm">
            <span><b class="text-navy">${esc(d.filename)}</b><small class="ml-2 text-xs text-muted">${esc(d.kind)} · ${Math.round((d.size_bytes || 0) / 1024)} KB · ${esc(d.uploaded_by || "")} · ${esc(d.created_at)}</small></span>
            <span class="flex gap-3"><a class="text-xs font-semibold text-brand" href="/api/admin/documents/${d.id}/download">Download</a><button class="text-xs font-semibold text-red-600" data-delete-doc="${d.id}">Delete</button></span>
          </div>`).join("") : '<p class="text-sm text-muted">No documents yet.</p>'}
        </div>
      </div>

      <div class="card mt-4 p-5">
        <h2 class="mb-3 font-head text-lg font-bold text-navy">Notifications</h2>
        <div class="grid gap-2">
          ${data.notifications.length ? data.notifications.map(n => `<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-sm">
            <span><b class="text-navy">${esc(n.subject)}</b><br><small class="text-xs text-muted">${esc(n.template)} · ${esc(n.recipient)} · <span class="badge">${esc(n.status)}</span> · ${esc(n.created_at)}${n.error ? ` · ${esc(n.error)}` : ""}</small></span>
            <button class="text-xs font-semibold text-brand" data-resend="${n.id}">Resend</button>
          </div>`).join("") : '<p class="text-sm text-muted">No notifications yet.</p>'}
        </div>
      </div>`;

    view.querySelectorAll("[data-resend]").forEach(button => button.addEventListener("click", async () => {
      try {
        await api(`/api/admin/notifications/${button.dataset.resend}/resend`, { method: "POST", body: "{}" });
        toast("Notification resent.");
        renderQuoteDetail(id);
      } catch (err) { toast(err.message, true); }
    }));

    const lineRowsEl = document.getElementById("quoteLineRows");
    const updateBuilderTotal = () => {
      const total = [...lineRowsEl.querySelectorAll("[data-quote-line]")].reduce((sum, row) => {
        const qty = Number(row.querySelector('[data-field="qty"]').value) || 0;
        const price = Number(row.querySelector('[data-field="unitPrice"]').value) || 0;
        return sum + qty * price;
      }, 0);
      document.getElementById("quoteBuilderTotal").textContent = zar(total);
    };
    lineRowsEl.addEventListener("input", updateBuilderTotal);
    lineRowsEl.addEventListener("click", event => {
      if (!event.target.matches("[data-remove-line]")) return;
      if (lineRowsEl.querySelectorAll("[data-quote-line]").length > 1) event.target.closest("[data-quote-line]").remove();
      updateBuilderTotal();
    });
    document.getElementById("addQuoteLine").addEventListener("click", () => {
      lineRowsEl.insertAdjacentHTML("beforeend", lineRow());
      updateBuilderTotal();
    });
    updateBuilderTotal();

    document.getElementById("saveQuoteVersion").addEventListener("click", async () => {
      const lines = [...lineRowsEl.querySelectorAll("[data-quote-line]")].map(row => ({
        description: row.querySelector('[data-field="description"]').value,
        qty: row.querySelector('[data-field="qty"]').value,
        unitPrice: row.querySelector('[data-field="unitPrice"]').value,
        cost: row.querySelector('[data-field="cost"]').value
      }));
      try {
        const result = await api(`/api/admin/quotes/${id}/quote`, {
          method: "PATCH",
          body: JSON.stringify({ lines, note: document.getElementById("quoteNote").value, validUntil: document.getElementById("validUntil").value })
        });
        toast(`Version v${result.version} saved.`);
        renderQuoteDetail(id);
      } catch (err) { toast(err.message, true); }
    });

    document.getElementById("sendQuote").addEventListener("click", async () => {
      if (!confirm("Send this quotation to the customer?")) return;
      try {
        const result = await api(`/api/admin/quotes/${id}/send-quote`, {
          method: "POST",
          body: JSON.stringify({ validUntil: document.getElementById("validUntil").value })
        });
        toast(result.mailQueued ? "Quotation emailed." : `Marked sent. ${result.mailNote || ""}`);
        renderQuoteDetail(id);
      } catch (err) { toast(err.message, true); }
    });

    document.getElementById("milestoneForm").addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api(`/api/admin/quotes/${id}/milestone`, {
          method: "POST",
          body: JSON.stringify({
            status: document.getElementById("milestoneStatus").value,
            note: document.getElementById("milestoneNote").value,
            reason: document.getElementById("milestoneReason").value,
            notify: document.getElementById("milestoneNotify").checked
          })
        });
        toast("Milestone updated.");
        renderQuoteDetail(id);
      } catch (err) { toast(err.message, true); }
    });

    document.getElementById("collectionForm")?.addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api(`/api/admin/quotes/${id}/collection`, {
          method: "POST",
          body: JSON.stringify({
            scheduledDate: document.getElementById("collectionScheduledDate").value,
            window: document.getElementById("collectionWindow").value,
            driverId: document.getElementById("collectionDriver").value,
            vehicleId: document.getElementById("collectionVehicle").value,
            notes: document.getElementById("collectionNotes").value,
            notify: true
          })
        });
        toast("Collection scheduled.");
        renderQuoteDetail(id);
      } catch (err) { toast(err.message, true); }
    });

    view.querySelectorAll("[data-job-id]").forEach(button => button.addEventListener("click", async () => {
      try {
        await api(`/api/admin/jobs/${button.dataset.jobId}`, {
          method: "PATCH",
          body: JSON.stringify({ status: button.dataset.jobStatus, notify: true })
        });
        toast(`Collection job ${button.dataset.jobStatus}.`);
        renderQuoteDetail(id);
      } catch (err) { toast(err.message, true); }
    }));

    document.getElementById("shipmentForm").addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api(`/api/admin/quotes/${id}/shipment`, {
          method: "PATCH",
          body: JSON.stringify({
            driverId: document.getElementById("shipDriver").value,
            vehicleId: document.getElementById("shipVehicle").value,
            sealNo: document.getElementById("sealNo").value,
            storageLocation: document.getElementById("storageLocation").value,
            receivedWeightKg: document.getElementById("receivedWeight").value,
            receivedDimensions: document.getElementById("receivedDims").value,
            discrepancyNote: document.getElementById("discrepancyNote").value,
            podReceiver: document.getElementById("podReceiver").value,
            podSignature: document.getElementById("podSignature").value,
            podNotes: document.getElementById("podNotes").value
          })
        });
        toast("Shipment details saved.");
        renderQuoteDetail(id);
      } catch (err) { toast(err.message, true); }
    });

    document.getElementById("documentUpload").addEventListener("submit", async event => {
      event.preventDefault();
      const file = document.getElementById("docFile").files[0];
      if (!file) return;
      const body = new FormData();
      body.append("file", file);
      body.append("kind", document.getElementById("docKind").value);
      body.append("visibility", document.getElementById("docVisibility").value);
      const res = await fetch(`/api/admin/quotes/${id}/documents`, { method: "POST", body, headers: { "X-CSRF-Token": csrf() } });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) return toast(result.error || "Upload failed.", true);
      toast("Document uploaded.");
      renderQuoteDetail(id);
    });
    view.querySelectorAll("[data-delete-doc]").forEach(button => button.addEventListener("click", async () => {
      if (!confirm("Delete this document?")) return;
      try {
        await api(`/api/admin/documents/${button.dataset.deleteDoc}`, { method: "DELETE" });
        toast("Document deleted.");
        renderQuoteDetail(id);
      } catch (err) { toast(err.message, true); }
    }));

    document.getElementById("quoteUpdate").addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api(`/api/admin/quotes/${id}`, {
          method: "PATCH",
          body: JSON.stringify({
            status: document.getElementById("statusSelect").value,
            quotedAmount: document.getElementById("quotedAmount").value,
            assignedTo: document.getElementById("assignedTo").value,
            priority: document.getElementById("priority").value,
            paymentStatus: document.getElementById("paymentStatus").value,
            depositAmount: document.getElementById("depositAmount").value,
            dueAt: document.getElementById("dueAt").value,
            validUntil: document.getElementById("validUntil").value,
            adminNotes: document.getElementById("adminNotes").value,
            note: document.getElementById("eventNote").value,
            notify: document.getElementById("notify").checked
          })
        });
        toast("Request updated.");
        renderQuoteDetail(id);
      } catch (err) { toast(err.message, true); }
    });
  }

  // ---------------- Customers ----------------
  async function renderCustomers() {
    const q = state.customerQuery || "";
    const data = await api(`/api/admin/customers?q=${encodeURIComponent(q)}`);
    view.innerHTML = `
      <h1 class="mb-1 font-head text-2xl font-extrabold text-navy">Customers</h1>
      <p class="mb-4 text-sm text-muted">Created automatically from quote requests; one record per customer.</p>
      <div class="card mb-4 flex flex-wrap gap-3 p-3">
        <input id="customerSearch" class="field max-w-sm" value="${esc(q)}" placeholder="Search name, company, email, phone…">
        <button id="customerSearchBtn" class="btn-outline !px-5 !py-2 text-xs">Search</button>
      </div>
      ${data.customers.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Customer</th><th>Contact</th><th>Requests</th><th>Quoted value</th><th>Updated</th></tr></thead><tbody>
        ${data.customers.map(c => `<tr data-customer-id="${c.id}">
          <td><b>${esc(c.name)}</b><br><span class="text-xs text-muted">${esc(c.company || "")}</span></td>
          <td class="text-xs">${esc(c.email || "")}<br>${esc(c.phone || "")}</td>
          <td>${c.quote_count}</td>
          <td class="whitespace-nowrap">${zar(c.quoted_value)}</td>
          <td class="text-xs text-muted">${esc(c.updated_at)}</td>
        </tr>`).join("")}
      </tbody></table></div>` : `<div class="card p-6 text-sm text-muted">No customers yet.</div>`}`;
    view.querySelectorAll("tr[data-customer-id]").forEach(row => row.addEventListener("click", () => { location.hash = `#/customers/${row.dataset.customerId}`; }));
    const search = () => { state.customerQuery = document.getElementById("customerSearch").value.trim(); renderCustomers(); };
    document.getElementById("customerSearchBtn").addEventListener("click", search);
    document.getElementById("customerSearch").addEventListener("keydown", e => { if (e.key === "Enter") search(); });
  }

  async function renderCustomerDetail(id) {
    const data = await api(`/api/admin/customers/${id}`);
    const c = data.customer;
    view.innerHTML = `
      <a href="#/customers" class="mb-3 inline-block text-sm font-semibold text-brand">← Back to customers</a>
      <div class="card p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div><p class="text-[11px] font-bold uppercase tracking-wide text-muted">Customer #${c.id} · since ${esc(c.created_at)}</p><h1 class="font-head text-xl font-extrabold text-navy">${esc(c.name)}</h1></div>
          <span class="badge">${data.quotes.length} request(s)</span>
        </div>
        <form id="customerForm" class="mt-5 grid gap-3 sm:grid-cols-2">
          <div><label class="field-label" for="custName">Name</label><input id="custName" class="field" value="${esc(c.name || "")}"></div>
          <div><label class="field-label" for="custCompany">Company</label><input id="custCompany" class="field" value="${esc(c.company || "")}"></div>
          <div><label class="field-label" for="custEmail">Email</label><input id="custEmail" type="email" class="field" value="${esc(c.email || "")}"></div>
          <div><label class="field-label" for="custPhone">Phone</label><input id="custPhone" class="field" value="${esc(c.phone || "")}"></div>
          <div><label class="field-label" for="custAddress">Address</label><input id="custAddress" class="field" value="${esc(c.address || "")}"></div>
          <div><label class="field-label" for="custCity">City</label><input id="custCity" class="field" value="${esc(c.city || "")}"></div>
          <div class="sm:col-span-2"><label class="field-label" for="custNotes">Internal notes</label><textarea id="custNotes" rows="3" class="field">${esc(c.notes || "")}</textarea></div>
          <button class="btn-primary justify-self-start">Save customer</button>
        </form>
      </div>
      <h2 class="mb-3 mt-6 font-head text-lg font-bold text-navy">Requests</h2>
      ${data.quotes.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Reference</th><th>Type</th><th>Service</th><th>Estimate</th><th>Quoted</th><th>Status</th><th>Date</th></tr></thead><tbody>
        ${data.quotes.map(q => `<tr data-id="${q.id}"><td class="font-mono text-xs font-bold text-navy">${esc(q.reference)}</td><td>${esc(q.shipment_type)}</td><td>${q.service_option === "collect" ? "Collect" : "Drop-off"}</td><td>${zar(q.estimate_total)}</td><td>${zar(q.quoted_amount)}</td><td><span class="badge">${esc(statusLabel(q.status))}</span></td><td class="text-xs text-muted">${esc(q.created_at)}</td></tr>`).join("")}
      </tbody></table></div>` : `<div class="card p-6 text-sm text-muted">No requests for this customer.</div>`}`;
    bindTableRows();
    document.getElementById("customerForm").addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api(`/api/admin/customers/${id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: document.getElementById("custName").value,
            company: document.getElementById("custCompany").value,
            email: document.getElementById("custEmail").value,
            phone: document.getElementById("custPhone").value,
            address: document.getElementById("custAddress").value,
            city: document.getElementById("custCity").value,
            notes: document.getElementById("custNotes").value
          })
        });
        toast("Customer saved.");
        renderCustomerDetail(id);
      } catch (err) { toast(err.message, true); }
    });
  }

  // ---------------- Fleet ----------------
  async function renderFleet() {
    const data = await api("/api/admin/fleet");
    const canEdit = state.user.role === "admin";
    view.innerHTML = `
      <h1 class="mb-1 font-head text-2xl font-extrabold text-navy">Fleet &amp; drivers</h1>
      <p class="mb-4 text-sm text-muted">Vehicles and drivers used for collections, dispatch and delivery.</p>
      <div class="grid gap-4 lg:grid-cols-2">
        <div class="card p-5">
          <h2 class="font-head text-lg font-bold text-navy">Vehicles</h2>
          <div class="mt-3 grid gap-2">
            ${data.vehicles.length ? data.vehicles.map(v => `<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-sm">
              <span><b class="text-navy">${esc(v.name)}</b> <small class="text-xs text-muted">${esc(v.plate || "")}${v.type ? ` · ${esc(v.type)}` : ""}${v.capacity_tons ? ` · ${v.capacity_tons} t` : ""}</small></span>
              <span class="flex items-center gap-2"><span class="badge">${v.active ? "Active" : "Inactive"}</span>${canEdit ? `<button class="text-xs font-semibold text-brand" data-vehicle="${v.id}" data-active="${v.active}">${v.active ? "Deactivate" : "Activate"}</button>` : ""}</span>
            </div>`).join("") : '<p class="text-sm text-muted">No vehicles yet.</p>'}
          </div>
          ${canEdit ? `<form id="vehicleForm" class="mt-4 grid gap-3 sm:grid-cols-2">
            <div><label class="field-label" for="vehicleName">Name</label><input id="vehicleName" class="field" placeholder="e.g. 34t side tipper"></div>
            <div><label class="field-label" for="vehiclePlate">Plate</label><input id="vehiclePlate" class="field"></div>
            <div><label class="field-label" for="vehicleType">Type</label><input id="vehicleType" class="field" placeholder="Side tipper, flatbed…"></div>
            <div><label class="field-label" for="vehicleCapacity">Capacity (tons)</label><input id="vehicleCapacity" type="number" min="0" step="0.1" class="field"></div>
            <button class="btn-outline justify-self-start !px-4 !py-2 text-xs">Add vehicle</button>
          </form>` : ""}
        </div>
        <div class="card p-5">
          <h2 class="font-head text-lg font-bold text-navy">Drivers</h2>
          <div class="mt-3 grid gap-2">
            ${data.drivers.length ? data.drivers.map(d => `<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-sm">
              <span><b class="text-navy">${esc(d.name)}</b> <small class="text-xs text-muted">${esc(d.phone || "")}${d.license ? ` · ${esc(d.license)}` : ""}</small></span>
              <span class="flex items-center gap-2"><span class="badge">${d.active ? "Active" : "Inactive"}</span>${canEdit ? `<button class="text-xs font-semibold text-brand" data-driver="${d.id}" data-active="${d.active}">${d.active ? "Deactivate" : "Activate"}</button>` : ""}</span>
            </div>`).join("") : '<p class="text-sm text-muted">No drivers yet.</p>'}
          </div>
          ${canEdit ? `<form id="driverForm" class="mt-4 grid gap-3 sm:grid-cols-2">
            <div><label class="field-label" for="driverName">Name</label><input id="driverName" class="field"></div>
            <div><label class="field-label" for="driverPhone">Phone</label><input id="driverPhone" class="field"></div>
            <div class="sm:col-span-2"><label class="field-label" for="driverLicense">License / ID</label><input id="driverLicense" class="field"></div>
            <button class="btn-outline justify-self-start !px-4 !py-2 text-xs">Add driver</button>
          </form>` : ""}
        </div>
      </div>`;

    document.getElementById("vehicleForm")?.addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api("/api/admin/fleet/vehicles", { method: "POST", body: JSON.stringify({
          name: document.getElementById("vehicleName").value,
          plate: document.getElementById("vehiclePlate").value,
          type: document.getElementById("vehicleType").value,
          capacityTons: document.getElementById("vehicleCapacity").value
        }) });
        toast("Vehicle added.");
        renderFleet();
      } catch (err) { toast(err.message, true); }
    });
    document.getElementById("driverForm")?.addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api("/api/admin/fleet/drivers", { method: "POST", body: JSON.stringify({
          name: document.getElementById("driverName").value,
          phone: document.getElementById("driverPhone").value,
          license: document.getElementById("driverLicense").value
        }) });
        toast("Driver added.");
        renderFleet();
      } catch (err) { toast(err.message, true); }
    });
    view.querySelectorAll("[data-vehicle]").forEach(button => button.addEventListener("click", async () => {
      try {
        await api(`/api/admin/fleet/vehicles/${button.dataset.vehicle}`, { method: "PATCH", body: JSON.stringify({ active: button.dataset.active === "1" ? 0 : 1 }) });
        renderFleet();
      } catch (err) { toast(err.message, true); }
    }));
    view.querySelectorAll("[data-driver]").forEach(button => button.addEventListener("click", async () => {
      try {
        await api(`/api/admin/fleet/drivers/${button.dataset.driver}`, { method: "PATCH", body: JSON.stringify({ active: button.dataset.active === "1" ? 0 : 1 }) });
        renderFleet();
      } catch (err) { toast(err.message, true); }
    }));
  }

  // ---------------- Users & roles ----------------
  async function renderUsers() {
    if (!state.roles.length) {
      const data = await api("/api/admin/users");
      state.roles = data.roles;
    }
    const data = await api("/api/admin/users");
    const edit = state.editUser;
    view.innerHTML = `
      <h1 class="mb-1 font-head text-2xl font-extrabold text-navy">Users &amp; roles</h1>
      <p class="mb-4 text-sm text-muted">Staff accounts and what they can access. Admin-only area.</p>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Active</th><th>Last login</th><th></th></tr></thead><tbody>
        ${data.users.map(u => `<tr><td><b>${esc(u.name)}</b></td><td class="text-xs">${esc(u.email)}</td><td><span class="badge">${esc(u.role)}</span></td><td>${yes(u.active)}</td><td class="text-xs text-muted">${esc(u.last_login || "Never")}</td><td><button class="text-xs font-semibold text-brand" data-edit-user="${u.id}">Edit</button></td></tr>`).join("")}
      </tbody></table></div>
      <div class="card mt-4 max-w-2xl p-5">
        <h2 class="mb-3 font-head text-lg font-bold text-navy">${edit ? `Edit user #${edit.id}` : "Create user"}</h2>
        <form id="userForm" class="grid gap-3 sm:grid-cols-2">
          <input type="hidden" id="userId" value="${edit?.id || ""}">
          <div><label class="field-label" for="userName">Name</label><input id="userName" class="field" value="${esc(edit?.name || "")}"></div>
          <div><label class="field-label" for="userEmail">Email</label><input id="userEmail" type="email" class="field" value="${esc(edit?.email || "")}" ${edit ? "readonly" : ""}></div>
          <div><label class="field-label" for="userRole">Role</label><select id="userRole" class="field">${state.roles.map(r => `<option ${r === (edit?.role || "sales") ? "selected" : ""}>${r}</option>`).join("")}</select></div>
          <div><label class="field-label" for="userActive">Account</label><select id="userActive" class="field"><option value="1" ${!edit || edit.active ? "selected" : ""}>Active</option><option value="0" ${edit && !edit.active ? "selected" : ""}>Inactive</option></select></div>
          <div class="sm:col-span-2"><label class="field-label" for="userPassword">${edit ? "New password (leave blank to keep)" : "Password (10+ characters)"}</label><input id="userPassword" type="password" class="field" autocomplete="new-password"></div>
          <div class="flex gap-2"><button class="btn-primary">${edit ? "Save user" : "Create user"}</button>${edit ? '<button type="button" id="cancelUserEdit" class="btn-outline">Cancel</button>' : ""}</div>
        </form>
      </div>`;
    view.querySelectorAll("[data-edit-user]").forEach(btn => btn.addEventListener("click", () => {
      state.editUser = data.users.find(u => u.id === Number(btn.dataset.editUser));
      renderUsers();
    }));
    document.getElementById("cancelUserEdit")?.addEventListener("click", () => { state.editUser = null; renderUsers(); });
    document.getElementById("userForm").addEventListener("submit", async event => {
      event.preventDefault();
      const id = document.getElementById("userId").value;
      const body = {
        name: document.getElementById("userName").value,
        role: document.getElementById("userRole").value,
        active: document.getElementById("userActive").value === "1",
        password: document.getElementById("userPassword").value || undefined
      };
      try {
        if (id) {
          await api(`/api/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(body) });
        } else {
          await api("/api/admin/users", { method: "POST", body: JSON.stringify({ ...body, email: document.getElementById("userEmail").value, password: document.getElementById("userPassword").value }) });
        }
        state.editUser = null;
        toast("User saved.");
        renderUsers();
      } catch (err) { toast(err.message, true); }
    });
  }

  // ---------------- Audit log ----------------
  async function renderAudit() {
    const data = await api("/api/admin/audit?limit=200");
    view.innerHTML = `
      <h1 class="mb-1 font-head text-2xl font-extrabold text-navy">Audit log</h1>
      <p class="mb-4 text-sm text-muted">Recent staff and system actions. Admin-only area.</p>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead><tbody>
        ${data.entries.map(e => `<tr><td class="whitespace-nowrap text-xs text-muted">${esc(e.created_at)}</td><td class="text-xs">${esc(e.actor || "")}</td><td><span class="badge">${esc(e.action)}</span></td><td class="text-xs">${esc(e.entity || "")}${e.entity_id ? ` #${esc(e.entity_id)}` : ""}</td><td class="max-w-[320px] truncate text-xs text-muted" title="${esc(e.details || "")}">${esc(e.details || "")}</td></tr>`).join("") || '<tr><td colspan="5" class="text-sm text-muted">No activity yet.</td></tr>'}
      </tbody></table></div>`;
  }

  // ---------------- Reports ----------------
  async function renderReports() {
    const params = new URLSearchParams();
    if (state.reportRange?.from) params.set("from", state.reportRange.from);
    if (state.reportRange?.to) params.set("to", state.reportRange.to);
    const data = await api(`/api/admin/reports?${params}`);
    state.reportRange = data.range;
    const totals = data.totals;
    const maxMonth = Math.max(1, ...data.byMonth.map(m => m.requests));
    const maxRoute = Math.max(1, ...data.byRoute.map(r => r.requests));
    const exportUrl = `/api/admin/reports/export.csv?from=${encodeURIComponent(data.range.from)}&to=${encodeURIComponent(data.range.to)}`;
    view.innerHTML = `
      <h1 class="mb-1 font-head text-2xl font-extrabold text-navy">Reports</h1>
      <p class="mb-4 text-sm text-muted">Pipeline, conversion and operational performance for the selected period.</p>
      <form id="reportFilter" class="card mb-4 flex flex-wrap items-end gap-3 p-3">
        <div><label class="field-label" for="reportFrom">From</label><input id="reportFrom" type="date" class="field" value="${esc(data.range.from)}"></div>
        <div><label class="field-label" for="reportTo">To</label><input id="reportTo" type="date" class="field" value="${esc(data.range.to)}"></div>
        <button class="btn-outline !px-5 !py-2.5 text-xs">Apply</button>
        <a href="${exportUrl}" class="btn-primary !px-5 !py-2.5 text-xs">Export CSV →</a>
      </form>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="stat-card"><small>Requests</small><b>${totals.requests}</b></div>
        <div class="stat-card"><small>Quoted value</small><b>${zar(totals.quoted_value)}</b></div>
        <div class="stat-card"><small>Accepted value</small><b>${zar(totals.accepted_value)}</b></div>
        <div class="stat-card"><small>Conversion</small><b>${totals.conversion}%</b></div>
        <div class="stat-card"><small>Avg. quote response</small><b>${totals.avg_response_hours != null ? totals.avg_response_hours + " h" : "–"}</b></div>
        <div class="stat-card"><small>Delivered</small><b>${totals.delivered_count}</b></div>
        <div class="stat-card"><small>Exceptions</small><b>${totals.exceptions}</b></div>
        <div class="stat-card"><small>Quoted requests</small><b>${totals.quoted_count}</b></div>
      </div>
      <div class="mt-4 grid gap-4 lg:grid-cols-2">
        <div class="card p-5"><h2 class="mb-3 font-head text-lg font-bold text-navy">Requests by status</h2>
          <div class="grid gap-2">${data.byStatus.length ? data.byStatus.map(s => `<div class="flex items-center justify-between text-sm"><span>${esc(statusLabel(s.status))}</span><b>${s.count}</b></div>`).join("") : '<p class="text-sm text-muted">No requests in this period.</p>'}</div>
        </div>
        <div class="card p-5"><h2 class="mb-3 font-head text-lg font-bold text-navy">Requests by month</h2>
          <div class="grid gap-2">${data.byMonth.length ? data.byMonth.map(m => `<div class="grid grid-cols-[64px_1fr_34px] items-center gap-2 text-xs"><span class="text-muted">${esc(m.month)}</span><div class="h-2 rounded bg-line"><div class="h-2 rounded bg-brand" style="width:${Math.round((m.requests / maxMonth) * 100)}%"></div></div><b class="text-right">${m.requests}</b></div>`).join("") : '<p class="text-sm text-muted">No requests in this period.</p>'}</div>
        </div>
        <div class="card p-5"><h2 class="mb-3 font-head text-lg font-bold text-navy">Top destinations</h2>
          <div class="grid gap-2">${data.byRoute.length ? data.byRoute.map(r => `<div class="grid grid-cols-[110px_1fr_70px] items-center gap-2 text-xs"><span class="truncate text-muted" title="${esc(r.destination)}">${esc(r.destination)}</span><div class="h-2 rounded bg-line"><div class="h-2 rounded bg-green" style="width:${Math.round((r.requests / maxRoute) * 100)}%"></div></div><b class="text-right">${r.requests}</b></div>`).join("") : '<p class="text-sm text-muted">No requests in this period.</p>'}</div>
        </div>
        <div class="card p-5"><h2 class="mb-3 font-head text-lg font-bold text-navy">Service mix</h2>
          <div class="grid gap-2">${data.byService.length ? data.byService.map(s => `<div class="flex items-center justify-between text-sm"><span>${s.service_option === "collect" ? "Collection" : "Warehouse drop-off"} · ${esc(s.shipment_type)}</span><b>${s.requests}</b></div>`).join("") : '<p class="text-sm text-muted">No requests in this period.</p>'}</div>
        </div>
      </div>`;
    document.getElementById("reportFilter").addEventListener("submit", event => {
      event.preventDefault();
      state.reportRange = { from: document.getElementById("reportFrom").value, to: document.getElementById("reportTo").value };
      renderReports();
    });
  }

  // ---------------- Settings ----------------
  async function renderSettings() {
    const data = await api("/api/admin/settings");
    state.settings = data.settings;
    const keys = ["company", "pricing", "collectionZones", "destinations", "statuses"];
    view.innerHTML = `
      <h1 class="mb-1 font-head text-2xl font-extrabold text-navy">Rates &amp; settings</h1>
      <p class="mb-4 text-sm text-muted">These values drive the server-side pricing engine immediately after saving. Keep valid JSON.</p>
      <form id="settingsForm" class="space-y-4">
        ${keys.map(key => `<div class="card p-4">
          <div class="mb-2 flex items-center justify-between"><h2 class="font-head text-base font-bold text-navy">${esc(key)}</h2><span class="text-[11px] text-muted">${esc(data.settings[key] ? "stored" : "default")}</span></div>
          <textarea name="${key}" rows="${key === "statuses" ? 10 : key === "company" ? 8 : 12}" class="field font-mono text-xs leading-relaxed">${esc(JSON.stringify(data.settings[key], null, 2))}</textarea>
        </div>`).join("")}
        <div class="flex items-center gap-3"><button class="btn-primary">Save settings</button><span class="text-xs text-muted">Changes are audited by updated_at in the database.</span></div>
      </form>
      <div class="card mt-4 max-w-md p-4">
        <h2 class="mb-1 font-head text-base font-bold text-navy">Change your password</h2>
        <p class="mb-3 text-xs text-muted">Changing the password signs out every session.</p>
        <form id="passwordForm" class="grid gap-3">
          <div><label class="field-label" for="currentPassword">Current password</label><input id="currentPassword" type="password" class="field" autocomplete="current-password"></div>
          <div><label class="field-label" for="newPassword">New password (10+ characters)</label><input id="newPassword" type="password" class="field" autocomplete="new-password"></div>
          <button class="btn-outline justify-self-start !px-4 !py-2 text-xs">Update password</button>
        </form>
      </div>`;
    const settingsForm = document.getElementById("settingsForm");
    if (state.user.role !== "admin") {
      settingsForm.remove(); // rates are admin-only; password change stays available
    } else {
      settingsForm.addEventListener("submit", async event => {
        event.preventDefault();
        const updates = {};
        try {
          for (const key of keys) updates[key] = JSON.parse(event.target.elements[key].value);
        } catch (err) {
          toast("Invalid JSON: " + err.message, true);
          return;
        }
        try {
          await api("/api/admin/settings", { method: "PUT", body: JSON.stringify({ settings: updates }) });
          toast("Settings saved.");
          renderSettings();
        } catch (err) { toast(err.message, true); }
      });
    }

    document.getElementById("passwordForm").addEventListener("submit", async event => {
      event.preventDefault();
      try {
        const data = await api("/api/admin/password", {
          method: "PATCH",
          body: JSON.stringify({
            currentPassword: document.getElementById("currentPassword").value,
            newPassword: document.getElementById("newPassword").value
          })
        });
        toast(data.message || "Password changed.");
        setTimeout(showLogin, 1200);
      } catch (err) { toast(err.message, true); }
    });
  }

  // ---------------- Login / boot ----------------
  document.getElementById("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    const error = document.getElementById("loginError");
    error.classList.add("hidden");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: document.getElementById("loginEmail").value, password: document.getElementById("loginPassword").value })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed.");
      state.user = data.user;
      location.hash = "#/dashboard";
      showApp();
    } catch (err) {
      error.textContent = err.message;
      error.classList.remove("hidden");
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await fetch("/api/admin/logout", { method: "POST", headers: { "X-CSRF-Token": csrf() } });
    showLogin();
  });

  (async () => {
    try {
      const me = await api("/api/admin/me");
      if (me.user) { state.user = me.user; showApp(); } else showLogin();
    } catch { showLogin(); }
  })();
})();
