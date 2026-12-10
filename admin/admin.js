/* SAPROLO operations dashboard (single-page, hash routed). */
(() => {
  const state = { user: null, settings: null, quotes: [], stats: null, quote: null, events: [], filter: { status: "", q: "" } };
  const loginView = document.getElementById("loginView");
  const appView = document.getElementById("appView");
  const view = document.getElementById("view");
  const toastEl = document.getElementById("toast");

  const esc = v => String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const zar = n => n == null ? "–" : "R " + Number(n).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const yes = v => v ? "Yes" : "No";

  function toast(message, bad = false) {
    toastEl.textContent = message;
    toastEl.className = `pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-card ${bad ? "bg-red-600" : "bg-navy"}`;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toastEl.classList.add("hidden"), 3200);
  }

  async function api(url, options = {}) {
    const res = await fetch(url, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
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
    const settings = await api("/api/admin/settings");
    state.settings = settings.settings;
    route();
  }

  const statusLabel = key => state.settings?.statuses?.find(s => s.key === key)?.label || key;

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
        <td class="font-mono text-xs font-bold text-navy">${esc(q.reference)}</td>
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
    view.innerHTML = `
      <a href="#/quotes" class="mb-3 inline-block text-sm font-semibold text-brand">← Back to requests</a>
      <div class="card p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div><p class="text-[11px] font-bold uppercase tracking-wide text-muted">${esc(q.created_at)} · ${esc(q.shipment_type)}</p><h1 class="font-mono text-xl font-extrabold text-navy">${esc(q.reference)}</h1></div>
          <span class="badge">${esc(statusLabel(q.status))}</span>
        </div>
        <dl class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          ${detail("Customer", q.contact_name)}${detail("Company", q.company)}${detail("Phone", q.contact_phone)}${detail("Email", q.contact_email)}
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
      </div>`;

    document.getElementById("quoteUpdate").addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api(`/api/admin/quotes/${id}`, {
          method: "PATCH",
          body: JSON.stringify({
            status: document.getElementById("statusSelect").value,
            quotedAmount: document.getElementById("quotedAmount").value,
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
    document.getElementById("settingsForm").addEventListener("submit", async event => {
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
    await fetch("/api/admin/logout", { method: "POST" });
    showLogin();
  });

  (async () => {
    try {
      const me = await api("/api/admin/me");
      if (me.user) { state.user = me.user; showApp(); } else showLogin();
    } catch { showLogin(); }
  })();
})();
