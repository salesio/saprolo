/* SAPROLO Operations Command Center (single-page, hash routed). */
(() => {
  const state = { user: null, settings: null, quotes: [], stats: null, quote: null, events: [], roles: [], editUser: null, reportRange: null, filter: { status: "", q: "" } };
  const loginView = document.getElementById("loginView");
  const appView = document.getElementById("appView");
  const view = document.getElementById("view");
  const toastEl = document.getElementById("toast");
  const sidebar = document.getElementById("sidebar");
  const sidebarScrim = document.getElementById("sidebarScrim");
  const menuToggle = document.getElementById("menuToggle");
  const loginYear = document.getElementById("loginYear");
  if (loginYear) loginYear.textContent = new Date().getFullYear();

  const esc = v => String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const zar = n => n == null ? "–" : "R " + Number(n).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const yes = v => v ? "Yes" : "No";
  const getCookie = name => document.cookie.split("; ").find(row => row.startsWith(name + "="))?.split("=").slice(1).join("=") || "";
  const csrf = () => getCookie("sap_csrf");
  const initials = name => String(name || "?").trim().split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join("").toUpperCase() || "?";

  const parseDate = value => {
    if (!value) return null;
    const d = new Date(String(value).replace(" ", "T"));
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const shortDate = value => {
    const d = parseDate(value);
    return d ? new Intl.DateTimeFormat("en-ZA", { day: "2-digit", month: "short", year: "numeric" }).format(d) : (value ? String(value) : "—");
  };
  const shortTime = value => {
    const d = parseDate(value);
    return d ? new Intl.DateTimeFormat("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false }).format(d) : "";
  };
  const shortDateTime = value => {
    const d = parseDate(value);
    return d ? `${shortDate(value)} · ${shortTime(value)}` : (value ? String(value) : "—");
  };
  const monthLabel = value => {
    const d = parseDate(`${value}-01T00:00:00`);
    return d ? new Intl.DateTimeFormat("en-ZA", { month: "short", year: "numeric" }).format(d) : String(value || "");
  };
  const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  const ICONS = {
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    chart: '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>',
    wallet: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
    trend: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-7"/><path d="M16 7h4v4"/>',
    calculator: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
    alert: '<path d="M10.3 3.6 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    truck: '<path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    route: '<path d="M3 11 22 2l-9 19-2-8-8-2z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M8 12h8M8 16h5"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-10 6L2 7"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/>',
    trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    "arrow-right": '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    "arrow-left": '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
    "map-pin": '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    navigation: '<path d="M3 11 22 2l-9 19-2-8-8-2z"/>',
    layers: '<path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    "user-check": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
    package: '<path d="m21 8-9-5-9 5v8l9 5 9-5V8z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>'
  };
  const icon = (name, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;

  function toast(message, bad = false) {
    toastEl.textContent = message;
    toastEl.className = `toast is-visible${bad ? " is-error" : ""}`;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toastEl.classList.remove("is-visible"), 3400);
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

  function setSidebar(open) {
    if (!sidebar) return;
    sidebar.classList.toggle("open", open);
    sidebarScrim.classList.toggle("open", open);
    menuToggle?.setAttribute("aria-expanded", String(open));
  }

  function showLogin() {
    state.user = null;
    setSidebar(false);
    appView.classList.add("hidden");
    loginView.classList.remove("hidden");
    const error = document.getElementById("loginError");
    if (error) { error.textContent = ""; error.classList.add("hidden"); }
    const password = document.getElementById("loginPassword");
    if (password) password.value = "";
  }

  async function showApp() {
    loginView.classList.add("hidden");
    appView.classList.remove("hidden");
    setSidebar(false);
    document.getElementById("userName").textContent = state.user.name;
    document.getElementById("userLabel").textContent = state.user.email;
    document.getElementById("userRole").textContent = state.user.role;
    document.getElementById("topUserName").textContent = state.user.name;
    document.getElementById("topUserAvatar").textContent = initials(state.user.name);
    document.getElementById("userAvatar").textContent = initials(state.user.name);
    document.getElementById("topDate").textContent = new Intl.DateTimeFormat("en-ZA", { weekday: "short", day: "numeric", month: "short" }).format(new Date());
    document.querySelectorAll("[data-admin-only]").forEach(el => { el.hidden = state.user.role !== "admin"; });
    const settings = await api("/api/admin/settings");
    state.settings = settings.settings;
    await route();
  }

  const statusLabel = key => state.settings?.statuses?.find(s => s.key === key)?.label || key;
  const statusTone = status => ({
    received: "amber", pending: "amber", under_review: "violet", quote_sent: "blue", awaiting_confirmation: "gold",
    collection_scheduled: "violet", collected: "cyan", received_at_warehouse: "cyan", ready_for_dispatch: "cyan",
    in_transit: "blue", at_destination: "blue", out_for_delivery: "blue", delivered: "green",
    accepted: "green", quote_accepted: "green", declined: "red", cancelled: "red", on_hold: "red"
  }[status] || "slate");

  const badge = (label, tone = "blue", dot = true) => `<span class="badge tone-${tone}">${dot ? "<i></i>" : ""}${esc(label)}</span>`;
  const statusBadge = status => badge(statusLabel(status), statusTone(status));
  const priorityBadge = priority => {
    const value = priority || "normal";
    return badge(value, value === "urgent" ? "red" : value === "high" ? "amber" : value === "low" ? "slate" : "blue", false);
  };
  const paymentBadge = payment => {
    const value = payment || "unpaid";
    return badge(value.replaceAll("_", " "), value === "paid" ? "green" : value === "deposit_paid" ? "cyan" : value === "refunded" ? "violet" : "amber", false);
  };
  const jobTone = status => status === "completed" ? "green" : status === "cancelled" ? "red" : "blue";
  const actionTone = action => {
    const value = String(action || "").toLowerCase();
    if (value.includes("delete") || value.includes("fail")) return "red";
    if (value.includes("create") || value.includes("add") || value.includes("accept")) return "green";
    if (value.includes("login") || value.includes("logout")) return "slate";
    if (value.includes("upload") || value.includes("quote")) return "violet";
    if (value.includes("send") || value.includes("notif")) return "cyan";
    if (value.includes("update") || value.includes("save") || value.includes("patch") || value.includes("setting")) return "blue";
    return "slate";
  };

  function pageHead(eyebrow, title, subtitle, actions = "") {
    return `<div class="page-head">
      <div class="page-head-copy">
        <span class="eyebrow">${esc(eyebrow)}</span>
        <h1>${esc(title)}</h1>
        <p>${esc(subtitle)}</p>
      </div>
      ${actions ? `<div class="page-head-actions">${actions}</div>` : ""}
    </div>`;
  }

  function panelHead(iconName, title, subtitle, tone = "blue", right = "") {
    return `<div class="panel-head">
      <div class="panel-title-wrap">
        <span class="panel-icon tone-${tone}">${icon(iconName)}</span>
        <div><h2>${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div>
      </div>
      ${right || ""}
    </div>`;
  }

  function kpiCard({ tone, ic, label, value, foot = "", trend = "", trendTone = "" }) {
    return `<article class="kpi-card tone-${tone}">
      <div class="kpi-top"><span class="kpi-icon">${icon(ic)}</span></div>
      <span class="kpi-label">${esc(label)}</span>
      <b class="kpi-value">${value}</b>
      <div class="kpi-foot">${trend ? `<span class="kpi-trend ${trendTone ? `is-${trendTone}` : ""}">${esc(trend)}</span>` : ""}<span>${esc(foot)}</span></div>
    </article>`;
  }

  function miniStat({ tone, ic, label, value }) {
    return `<div class="mini-stat">
      <span class="mini-stat-icon tone-${tone}">${icon(ic)}</span>
      <div class="mini-stat-meta"><small>${esc(label)}</small><b>${value}</b></div>
    </div>`;
  }

  function emptyState(iconName, title, note, cls = "") {
    return `<div class="empty-state ${cls}">${icon(iconName)}<div>${title ? `<b>${esc(title)}</b>` : ""}${note ? `<span>${esc(note)}</span>` : ""}</div></div>`;
  }

  function chartBars(months, max, titleFn = () => "") {
    return `<div class="chart-wrap">
      <div class="chart-grid-lines"><span></span><span></span><span></span><span></span></div>
      <div class="chart-bars">
        ${months.map(m => {
          const pct = m.value > 0 ? Math.max(7, Math.round((m.value / max) * 100)) : 3;
          return `<div class="chart-col ${m.current ? "is-current" : ""}" title="${esc(titleFn(m))}">
            <span class="chart-value">${m.value}</span>
            <div class="chart-bar-track"><div class="chart-bar" style="height:${pct}%"></div></div>
            <span class="chart-month">${esc(m.label)}</span>
          </div>`;
        }).join("")}
      </div>
    </div>`;
  }

  const OPS_FLOW = ["collection_scheduled", "collected", "received_at_warehouse", "ready_for_dispatch", "in_transit", "at_destination", "out_for_delivery", "delivered"];
  function allowedOps(from) {
    if (from === "on_hold") return OPS_FLOW;
    const index = OPS_FLOW.indexOf(from);
    if (from === "pending" || index === -1) return [OPS_FLOW[0], OPS_FLOW[1]];
    return OPS_FLOW.slice(index + 1);
  }

  // ---------------- Router ----------------
  const ROUTE_META = {
    "#/dashboard": { nav: "#/dashboard", crumb: "Dashboard" },
    "#/quotes": { nav: "#/quotes", crumb: "Quote requests" },
    "#/reports": { nav: "#/reports", crumb: "Reports" },
    "#/customers": { nav: "#/customers", crumb: "Customers" },
    "#/fleet": { nav: "#/fleet", crumb: "Fleet & drivers" },
    "#/users": { nav: "#/users", crumb: "Users & roles" },
    "#/audit": { nav: "#/audit", crumb: "Audit log" },
    "#/settings": { nav: "#/settings", crumb: "Rates & settings" }
  };

  function routeMeta(hash) {
    if (hash.startsWith("#/quotes/")) return { nav: "#/quotes", crumb: "Quote workspace" };
    if (hash.startsWith("#/customers/")) return { nav: "#/customers", crumb: "Customer profile" };
    return ROUTE_META[hash] || ROUTE_META["#/dashboard"];
  }

  window.addEventListener("hashchange", route);
  async function route() {
    if (!state.user) return;
    const hash = location.hash || "#/dashboard";
    const meta = routeMeta(hash);
    setSidebar(false);
    document.querySelectorAll(".admin-nav").forEach(a => a.classList.toggle("active", a.getAttribute("href") === meta.nav));
    document.getElementById("topCrumb").textContent = meta.crumb;
    view.innerHTML = `<div class="loading-state"><span class="spinner"></span> Loading workspace…</div>`;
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
      view.innerHTML = `<div class="panel">${emptyState("alert", "Something went wrong", err.message)}</div>`;
    }
  }

  menuToggle?.addEventListener("click", () => setSidebar(!sidebar.classList.contains("open")));
  sidebarScrim?.addEventListener("click", () => setSidebar(false));
  document.querySelectorAll(".admin-nav").forEach(link => link.addEventListener("click", () => setSidebar(false)));
  document.addEventListener("keydown", event => { if (event.key === "Escape") setSidebar(false); });
  window.addEventListener("resize", () => { if (window.innerWidth > 1080) setSidebar(false); });

  // ---------------- Dashboard ----------------
  async function renderDashboard() {
    const today = new Date();
    const fromDate = new Date(today.getFullYear(), today.getMonth() - 5, 1);
    const [stats, quotesRes, reports] = await Promise.all([
      api("/api/admin/stats"),
      api("/api/admin/quotes"),
      api(`/api/admin/reports?from=${isoDay(fromDate)}&to=${isoDay(today)}`)
    ]);
    state.stats = stats;
    const quotes = quotesRes.quotes;
    const waiting = stats.byStatus.filter(s => ["received", "pending", "under_review"].includes(s.status)).reduce((sum, s) => sum + s.count, 0);
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    const firstName = String(state.user.name || "team").trim().split(/\s+/)[0] || "team";
    const longDate = new Intl.DateTimeFormat("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const row = reports.byMonth.find(m => m.month === key);
      months.push({
        key,
        label: new Intl.DateTimeFormat("en-ZA", { month: "short" }).format(d),
        value: row ? row.requests : 0,
        quoted: row ? row.quoted : 0,
        current: i === 0
      });
    }
    const maxMonth = Math.max(1, ...months.map(m => m.value));
    const periodRequests = months.reduce((sum, m) => sum + m.value, 0);
    const periodQuoted = months.reduce((sum, m) => sum + m.quoted, 0);

    const statusRows = stats.byStatus.filter(s => s.count > 0);
    const statusTotal = statusRows.reduce((sum, s) => sum + s.count, 0);
    const palette = ["#1560d4", "#2fa4ff", "#1fa855", "#f0a11b", "#7c5ce0", "#e05252", "#0f9cc4", "#8bdb3e", "#64748b", "#d4ae6a", "#c026d3"];
    let cursor = 0;
    const stops = statusRows.map((s, index) => {
      const start = statusTotal ? (cursor / statusTotal) * 100 : 0;
      cursor += s.count;
      const end = statusTotal ? (cursor / statusTotal) * 100 : 0;
      return `${palette[index % palette.length]} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
    }).join(", ");

    const operations = [
      { label: "Collections scheduled", value: stats.operations.collections_scheduled, ic: "truck", tone: "violet" },
      { label: "In transit", value: stats.operations.in_transit, ic: "route", tone: "blue" },
      { label: "Delivered", value: stats.operations.delivered, ic: "check-circle", tone: "green" },
      { label: "Exceptions", value: stats.operations.exceptions, ic: "alert", tone: stats.operations.exceptions ? "red" : "amber" }
    ];

    view.innerHTML = `
      <section class="hero-panel">
        <svg class="hero-route-deco" viewBox="0 0 420 220" fill="none" aria-hidden="true">
          <path d="M20 170 C 120 40, 240 200, 400 50" stroke="rgba(255,255,255,.30)" stroke-width="1.5" stroke-dasharray="5 7"/>
          <path d="M20 170 C 120 40, 240 200, 400 50" stroke="url(#heroGrad)" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="130 420"/>
          <circle cx="20" cy="170" r="7" fill="#8ce2ff"/><circle cx="20" cy="170" r="14" stroke="rgba(140,226,255,.35)" stroke-width="1.5"/>
          <circle cx="400" cy="50" r="7" fill="#a9ef5b"/><circle cx="400" cy="50" r="14" stroke="rgba(169,239,91,.35)" stroke-width="1.5"/>
          <circle cx="214" cy="126" r="4" fill="#fff"/>
          <defs><linearGradient id="heroGrad" x1="20" y1="170" x2="400" y2="50" gradientUnits="userSpaceOnUse"><stop stop-color="#8ce2ff"/><stop offset="1" stop-color="#a9ef5b"/></linearGradient></defs>
        </svg>
        <div class="hero-copy">
          <span class="hero-pill"><span class="live-dot"></span> Live operations · JHB ⇄ Maputo</span>
          <h1>${esc(greeting)}, ${esc(firstName)}.</h1>
          <p>${esc(longDate)} · ${waiting ? `${waiting} request${waiting === 1 ? "" : "s"} waiting for triage.` : "Your queue is clear. Here is the latest across the corridor."}</p>
        </div>
        <div class="hero-actions">
          <a class="hero-btn hero-btn-primary" href="#/quotes">${icon("inbox")} Open request queue ${icon("arrow-right")}</a>
          <a class="hero-btn hero-btn-ghost" href="#/reports">${icon("chart")} View reports</a>
        </div>
      </section>

      <section class="kpi-grid">
        ${kpiCard({ tone: "blue", ic: "inbox", label: "Quote requests", value: stats.requests, foot: waiting ? `${waiting} waiting for triage` : "Queue is clear", trend: `${reports.totals.requests} in 6 mo`, trendTone: "neutral" })}
        ${kpiCard({ tone: "violet", ic: "calculator", label: "Indicative estimate value", value: zar(stats.estimated_value), foot: "Across all requests" })}
        ${kpiCard({ tone: "green", ic: "wallet", label: "Formal quoted value", value: zar(stats.quoted_value), foot: "Quotations issued" })}
        ${kpiCard({ tone: "amber", ic: "trend", label: "Conversion · 6 months", value: `${reports.totals.conversion}%`, foot: `${zar(reports.totals.accepted_value)} accepted`, trend: `${reports.totals.accepted_count}/${reports.totals.quoted_count} quotes`, trendTone: reports.totals.accepted_count ? "up" : "neutral" })}
      </section>

      <div class="dash-grid">
        <div class="stack">
          <section class="panel">
            <div class="panel-head">
              <div class="panel-title-wrap">
                <span class="panel-icon tone-blue">${icon("chart")}</span>
                <div><h2>Request volume</h2><p>Six-month trend of incoming quote requests and quoted value.</p></div>
              </div>
              <div class="chart-head-stats">
                <span class="chart-stat"><span>Requests</span><b>${periodRequests}</b></span>
                <span class="chart-stat"><span>Quoted</span><b>${zar(periodQuoted)}</b></span>
              </div>
            </div>
            ${chartBars(months, maxMonth, m => `${m.label}: ${m.value} request${m.value === 1 ? "" : "s"} · ${zar(m.quoted)} quoted`)}
            <div class="chart-footer">
              <span class="legend-key"><i></i> Requests per month</span>
              <span class="legend-key is-green"><i></i> Current month</span>
              <span class="ml-auto">Hover a bar for quoted value</span>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <div class="panel-title-wrap">
                <span class="panel-icon tone-violet">${icon("inbox")}</span>
                <div><h2>Latest requests</h2><p>Newest quote requests across the corridor.</p></div>
              </div>
              <a class="panel-link" href="#/quotes">View all ${icon("arrow-right")}</a>
            </div>
            ${quotes.length ? `<div class="recent-list">${quotes.slice(0, 6).map(q => `<a class="recent-row" href="#/quotes/${q.id}">
              <span class="avatar soft">${initials(q.contact_name)}</span>
              <div class="recent-main"><b>${esc(q.contact_name || "Unnamed customer")}</b><span>${esc(q.reference)} · ${esc(q.company || q.contact_email || "—")}</span></div>
              <div class="recent-route"><b>${q.service_option === "collect" ? `${esc(q.collection_city || "Collection")} → ` : "JHB → "}${esc(q.destination || "—")}</b><small>${q.service_option === "collect" ? "Door collection" : "Warehouse drop-off"} · ${esc(q.shipment_type)} · ${esc(shortDate(q.created_at))}</small></div>
              <div class="recent-end"><b>${zar(q.quoted_amount ?? q.estimate_total)}</b>${statusBadge(q.status)}</div>
            </a>`).join("")}</div>` : emptyState("inbox", "No requests yet", "New quote requests will appear here as soon as customers submit them.")}
          </section>
        </div>

        <aside class="stack">
          <section class="panel">
            <div class="panel-head">
              <div class="panel-title-wrap">
                <span class="panel-icon tone-green">${icon("activity")}</span>
                <div><h2>Live operations</h2><p>Shipments currently moving on the corridor.</p></div>
              </div>
              <span class="badge tone-green"><i></i>Live</span>
            </div>
            <div class="ops-list">
              ${operations.map(item => `<a class="ops-item" href="#/quotes">
                <span class="ops-icon tone-${item.tone}">${icon(item.ic)}</span>
                <span class="ops-label">${esc(item.label)}</span>
                <b>${item.value}</b>
              </a>`).join("")}
            </div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <div class="panel-title-wrap">
                <span class="panel-icon tone-violet">${icon("layers")}</span>
                <div><h2>Pipeline mix</h2><p>Requests by current status.</p></div>
              </div>
            </div>
            ${statusRows.length ? `<div class="donut-wrap">
              <div class="donut" style="background:${statusTotal ? `conic-gradient(${stops})` : "#e8eef7"}">
                <div class="donut-center"><b>${statusTotal}</b><span>Requests</span></div>
              </div>
              <div class="pipeline-legend">
                ${statusRows.map((s, index) => `<div class="legend-row">
                  <i class="legend-dot" style="background:${palette[index % palette.length]}"></i>
                  <span class="legend-label">${esc(statusLabel(s.status))}</span>
                  <b>${s.count}</b>
                  <small>${Math.round((s.count / statusTotal) * 100)}%</small>
                </div>`).join("")}
              </div>
            </div>` : emptyState("chart", "No pipeline data yet", "Status distribution will show as requests arrive.")}
          </section>
        </aside>
      </div>`;
  }

  // ---------------- Quote list ----------------
  function quoteTable(quotes) {
    if (!quotes.length) return `<div class="table-card">${emptyState("search", "No quote requests match", "Try a different reference, customer or status filter.")}</div>`;
    return `<div class="table-card">
      <div class="table-top">
        <div><h3>Request queue</h3><p>Select a request to open the full quotation and operations workspace.</p></div>
        <span class="table-count">${quotes.length} request${quotes.length === 1 ? "" : "s"}</span>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Reference</th><th>Customer</th><th>Service</th><th>Route</th><th>Value</th><th>Status</th><th>Received</th></tr></thead>
          <tbody>
            ${quotes.map(q => {
              const value = q.quoted_amount ?? q.estimate_total;
              return `<tr data-id="${q.id}">
                <td>
                  <span class="ref-code">${esc(q.reference)}</span>
                  <span class="cell-sub">${esc(q.assigned_name || "Unassigned")}${q.priority && q.priority !== "normal" ? ` · <span class="priority-flag is-${esc(q.priority)}">${esc(q.priority)}</span>` : ""}</span>
                </td>
                <td>
                  <div class="customer-cell">
                    <span class="avatar soft sm">${initials(q.contact_name)}</span>
                    <div><span class="cell-title">${esc(q.contact_name)}</span><span class="cell-sub">${esc(q.company || q.contact_email || "—")}</span></div>
                  </div>
                </td>
                <td>
                  <span class="cell-title">${q.service_option === "collect" ? "Collection" : "Warehouse drop-off"}</span>
                  <span class="cell-sub cell-capitalize">${esc(q.shipment_type)}</span>
                </td>
                <td>
                  <span class="cell-title route-text">${q.service_option === "collect" ? `${esc(q.collection_city || "Collection")} <span class="text-arrow">→</span> ` : "JHB <span class='text-arrow'>→</span> "}${esc(q.destination || "—")}</span>
                  <span class="cell-sub">${q.service_option === "collect" ? "Door collection" : "Johannesburg hub"}</span>
                </td>
                <td>
                  <span class="amount ${q.quoted_amount == null ? "is-muted" : ""}">${zar(value)}</span>
                  <span class="amount-note">${q.quoted_amount == null ? "Indicative estimate" : "Formal quote"}</span>
                </td>
                <td>${statusBadge(q.status)}</td>
                <td>
                  <span class="cell-title is-small">${esc(shortDate(q.created_at))}</span>
                  <span class="cell-sub">${esc(shortTime(q.created_at))}</span>
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>`;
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
    const hasFilter = Boolean(state.filter.q || state.filter.status);
    view.innerHTML = `
      ${pageHead("Pipeline", "Quote requests", "Review incoming requests, issue formal quotations and keep every shipment moving.", `<a href="/quote.html" target="_blank" rel="noopener" class="btn-outline">${icon("plus")} New request</a><a href="#/reports" class="btn-primary">${icon("chart")} View reports</a>`)}
      <div class="filter-bar">
        <div class="search-field filter-grow">${icon("search")}<input id="quoteSearch" class="field" placeholder="Search reference, name, email…" value="${esc(state.filter.q)}"></div>
        <div class="filter-select"><select id="statusFilter" class="field"><option value="">All statuses</option>${statuses.map(s => `<option value="${s.key}" ${state.filter.status === s.key ? "selected" : ""}>${esc(s.label)}</option>`).join("")}</select></div>
        <button id="applyFilter" class="btn-primary">${icon("filter")} Apply filters</button>
        ${hasFilter ? `<button id="clearFilter" class="btn-outline">${icon("x")} Clear</button>` : ""}
      </div>
      ${quoteTable(data.quotes)}`;
    bindTableRows();
    document.getElementById("applyFilter").addEventListener("click", () => {
      state.filter.q = document.getElementById("quoteSearch").value.trim();
      state.filter.status = document.getElementById("statusFilter").value;
      renderQuotes();
    });
    document.getElementById("clearFilter")?.addEventListener("click", () => {
      state.filter = { status: "", q: "" };
      renderQuotes();
    });
    document.getElementById("quoteSearch").addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        document.getElementById("applyFilter").click();
      }
    });
  }

  // ---------------- Quote workspace ----------------
  async function renderQuoteDetail(id) {
    const data = await api(`/api/admin/quotes/${id}`);
    const q = data.quote;
    state.quote = q;
    const statuses = data.statuses || state.settings.statuses;
    const shipment = data.shipment || { status: "pending" };
    const scope = id;
    const detail = (label, value) => value ? `<div class="info-item"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>` : "";
    const lineRow = (line = {}) => `<div class="line-row" data-quote-line>
      <input data-field="description" class="field" placeholder="Description" aria-label="Description" value="${esc(line.description || "")}">
      <input data-field="qty" type="number" min="0.01" step="0.01" class="field" placeholder="Qty" aria-label="Quantity" value="${line.qty ?? 1}">
      <input data-field="unitPrice" type="number" min="0" step="0.01" class="field" placeholder="Unit R" aria-label="Unit price in rand" value="${line.unitPrice ?? ""}">
      <input data-field="cost" type="number" min="0" step="0.01" class="field" placeholder="Cost R" aria-label="Cost in rand" value="${line.cost ?? ""}">
      <button type="button" class="row-remove" data-remove-line aria-label="Remove line item" title="Remove line">${icon("trash")}</button>
    </div>`;
    const vehicleOptions = selected => `<option value="">–</option>` + data.vehicles.map(v => `<option value="${v.id}" ${Number(selected) === v.id ? "selected" : ""}>${esc(v.name)}${v.plate ? ` (${esc(v.plate)})` : ""}</option>`).join("");
    const driverOptions = selected => `<option value="">–</option>` + data.drivers.map(d => `<option value="${d.id}" ${Number(selected) === d.id ? "selected" : ""}>${esc(d.name)}${d.phone ? ` · ${esc(d.phone)}` : ""}</option>`).join("");
    const collectionJobs = data.jobs.filter(job => job.type === "collection");
    const assignedName = data.users.find(u => u.id === q.assigned_to)?.name || "Unassigned";
    const routeStart = q.service_option === "collect" ? (q.collection_city || q.collection_address || "Collection") : (q.warehouse || "Johannesburg warehouse");

    view.innerHTML = `
      <a href="#/quotes" class="back-link">${icon("arrow-left")} Back to requests</a>

      <section class="detail-hero">
        <div class="detail-hero-top">
          <div class="detail-ref">
            <div class="detail-kicker">
              <span>${esc(shortDate(q.created_at))}</span><i></i>
              <span>${esc(q.shipment_type)}</span><i></i>
              <span>${q.service_option === "collect" ? "Door collection" : "Warehouse drop-off"}</span>
            </div>
            <h1>${esc(q.reference)}</h1>
            <div class="detail-route">
              <span class="route-chip">${icon("map-pin")} ${esc(routeStart)}</span>
              <span class="route-arrow">→</span>
              <span class="route-chip">${icon("navigation")} ${esc(q.destination || "Destination TBC")}</span>
              ${data.customer ? `<a href="#/customers/${data.customer.id}" class="panel-link">Customer record ${icon("arrow-right")}</a>` : ""}
            </div>
          </div>
          <div class="detail-badges">
            ${statusBadge(q.status)}
            ${priorityBadge(q.priority)}
            ${paymentBadge(q.payment_status)}
          </div>
        </div>
        <div class="detail-stats">
          <div class="detail-stat"><small>Indicative estimate</small><b>${zar(q.estimate_total)}</b></div>
          <div class="detail-stat ${q.quoted_amount != null ? "is-green" : ""}"><small>Formal quote</small><b>${q.quoted_amount != null ? zar(q.quoted_amount) : "Not issued"}</b></div>
          <div class="detail-stat"><small>Assigned to</small><b>${esc(assignedName)}</b></div>
          <div class="detail-stat ${q.valid_until ? "" : "is-amber"}"><small>Valid until</small><b>${q.valid_until ? esc(shortDate(q.valid_until)) : "Not set"}</b></div>
        </div>
      </section>

      <div class="detail-grid">
        <section class="panel">
          ${panelHead("edit", "Update request", "Status, ownership, payment and follow-up terms.", "blue")}
          <form id="quoteUpdate" class="form-grid">
            <div class="form-grid cols-2">
              <div><label class="field-label" for="statusSelect">Status</label><select id="statusSelect" class="field">${statuses.map(s => `<option value="${s.key}" ${s.key === q.status ? "selected" : ""}>${esc(s.label)}</option>`).join("")}</select></div>
              <div><label class="field-label" for="quotedAmount">Formal quoted amount (R)</label><input id="quotedAmount" type="number" min="0" step="0.01" class="field" value="${q.quoted_amount ?? ""}" placeholder="Blank for indicative only"></div>
            </div>
            <div class="form-section-label">Assignment &amp; terms</div>
            <div class="form-grid cols-2">
              <div><label class="field-label" for="assignedTo">Assigned to</label><select id="assignedTo" class="field"><option value="">Unassigned</option>${data.users.map(u => `<option value="${u.id}" ${u.id === q.assigned_to ? "selected" : ""}>${esc(u.name)} (${esc(u.role)})</option>`).join("")}</select></div>
              <div><label class="field-label" for="priority">Priority</label><select id="priority" class="field">${["low", "normal", "high", "urgent"].map(p => `<option ${p === (q.priority || "normal") ? "selected" : ""}>${p}</option>`).join("")}</select></div>
              <div><label class="field-label" for="paymentStatus">Payment status</label><select id="paymentStatus" class="field">${["unpaid", "deposit_paid", "paid", "refunded"].map(p => `<option value="${p}" ${p === (q.payment_status || "unpaid") ? "selected" : ""}>${p.replaceAll("_", " ")}</option>`).join("")}</select></div>
              <div><label class="field-label" for="depositAmount">Deposit (R)</label><input id="depositAmount" type="number" min="0" step="0.01" class="field" value="${q.deposit_amount ?? ""}"></div>
              <div><label class="field-label" for="dueAt">Follow-up due date</label><input id="dueAt" type="date" class="field" value="${q.due_at || ""}"></div>
              <div><label class="field-label" for="validUntil">Quote valid until</label><input id="validUntil" type="date" class="field" value="${q.valid_until || ""}"></div>
            </div>
            <div class="form-grid">
              <div><label class="field-label" for="adminNotes">Internal notes</label><textarea id="adminNotes" rows="3" class="field" placeholder="Notes for the team only">${esc(q.admin_notes || "")}</textarea></div>
              <div><label class="field-label" for="eventNote">Message for the timeline / customer</label><input id="eventNote" class="field" placeholder="e.g. Rate confirmed with carrier"></div>
            </div>
            <label class="check-row"><input id="notify" type="checkbox"> Email the customer about this update</label>
            <div class="form-actions"><button class="btn-primary">${icon("check")} Save update</button></div>
          </form>
        </section>

        <div class="stack">
          <section class="panel">
            ${panelHead("calculator", "Estimate breakdown", "Server-calculated indicative pricing for this request.", "amber")}
            ${(q.estimate_breakdown?.lines || []).length ? `<dl class="estimate-list">
              ${(q.estimate_breakdown.lines || []).map(l => `<div class="estimate-row"><dt>${esc(l.label)}${l.detail ? `<small>${esc(l.detail)}</small>` : ""}</dt><dd>${l.amount != null ? zar(l.amount) : "Pending"}</dd></div>`).join("")}
            </dl>` : emptyState("calculator", "", "No estimate breakdown stored.", "compact")}
            <div class="estimate-total"><span>Indicative subtotal</span><b>${zar(q.estimate_total)}</b></div>
            ${q.quoted_amount != null ? `<div class="quote-highlight"><span>Formal quote issued</span><b>${zar(q.quoted_amount)}</b></div>` : ""}
          </section>

          <section class="panel">
            ${panelHead("activity", "Timeline", "Customer-visible milestones and internal notes.", "green", `<span class="table-count">${data.events.length} event${data.events.length === 1 ? "" : "s"}</span>`)}
            ${data.events.length ? `<ol class="timeline">
              ${data.events.map((e, index) => `<li class="${index === data.events.length - 1 ? "is-latest" : ""} ${e.visibility === "internal" ? "is-internal" : ""}">
                <div class="timeline-title">${esc(statusLabel(e.status) || e.status)}${e.visibility === "internal" ? '<span class="vis-tag is-internal">Internal</span>' : '<span class="vis-tag">Customer</span>'}</div>
                ${e.note ? `<div class="timeline-note">${esc(e.note)}</div>` : ""}
                <div class="timeline-meta">${esc(e.created_by || "System")} · ${esc(shortDateTime(e.created_at))}</div>
              </li>`).join("")}
            </ol>` : emptyState("activity", "", "No timeline events yet.", "compact")}
          </section>
        </div>
      </div>

      <section class="panel mt-4">
        ${panelHead("clipboard", "Request details", "Everything the customer submitted with this request.", "violet")}
        <dl class="info-grid cols-4">
          ${detail("Customer", q.contact_name)}${detail("Company", q.company)}${detail("Phone", q.contact_phone)}${detail("Email", q.contact_email)}
          ${detail("Assigned to", assignedName)}
          ${detail("Priority", q.priority || "normal")}${detail("Due", q.due_at ? shortDate(q.due_at) : "")}${detail("Payment", (q.payment_status || "unpaid").replaceAll("_", " "))}${detail("Deposit", q.deposit_amount != null ? zar(q.deposit_amount) : "")}
          ${detail("Service", q.service_option === "collect" ? "Collect from premises" : "Deliver to warehouse")}
          ${detail("Collection address", q.collection_address)}${detail("Collection city", q.collection_city)}${detail("Collection date", q.collection_date ? shortDate(q.collection_date) : "")}${detail("Access", q.access_instructions)}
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
      </section>

      <section class="panel mt-4">
        <div class="panel-head">
          <div class="panel-title-wrap">
            <span class="panel-icon tone-green">${icon("file")}</span>
            <div><h2>Quote builder</h2><p>Build line items, save a version and issue the formal quotation.</p></div>
          </div>
          <span class="version-pill">${icon("layers")} Version v${q.quote_version || 0}</span>
        </div>
        <div class="line-head"><span>Description</span><span>Qty</span><span>Unit price (R)</span><span>Cost (R)</span><span></span></div>
        <div id="quoteLineRows" class="grid gap-2">
          ${(q.quote_lines?.length ? q.quote_lines : [{}]).map(lineRow).join("")}
        </div>
        <button type="button" id="addQuoteLine" class="mini-btn is-brand mt-2">${icon("plus")} Add line item</button>
        <div class="builder-footer">
          <div class="builder-note"><label class="field-label" for="quoteNote">Version note (internal)</label><input id="quoteNote" class="field" placeholder="e.g. Rate confirmed with carrier"></div>
          <div class="builder-total"><small>Quote total</small><span id="quoteBuilderTotal">${zar(0)}</span></div>
        </div>
        <div class="builder-actions">
          <button type="button" id="saveQuoteVersion" class="btn-primary">${icon("check")} Save version</button>
          <a href="/api/admin/quotes/${q.id}/quote.pdf" class="btn-outline ${q.quote_lines?.length ? "" : "pointer-events-none opacity-50"}" ${q.quote_lines?.length ? 'target="_blank" rel="noopener"' : 'aria-disabled="true"'}>${icon("download")} Download PDF</a>
          <button type="button" id="sendQuote" class="btn-outline">${icon("send")} Send to customer</button>
        </div>
        ${data.acceptUrl ? `<div class="accept-link-box">Customer acceptance link: <a href="${esc(data.acceptUrl)}" target="_blank" rel="noopener">${esc(data.acceptUrl)}</a></div>` : ""}
        <div class="history-block">
          <div class="history-title"><h3>Version history</h3><span class="table-count">${data.versions.length} saved</span></div>
          ${data.versions.length ? `<div class="table-wrap"><table class="data-table history-table"><thead><tr><th>Version</th><th>Total</th><th>Note</th><th>By</th><th>Date</th></tr></thead><tbody>${data.versions.map(v => `<tr><td><span class="ref-code">v${v.version}</span></td><td><span class="amount">${zar(v.total)}</span></td><td class="text-xs">${esc(v.note || "—")}</td><td class="text-xs">${esc(v.created_by || "—")}</td><td class="text-xs text-muted">${esc(shortDateTime(v.created_at))}</td></tr>`).join("")}</tbody></table></div>` : emptyState("file", "", "No saved versions yet.", "compact")}
        </div>
      </section>

      <section class="panel mt-4">
        ${panelHead("truck", "Operations", "Collection, warehouse handling, dispatch and proof of delivery.", "blue", statusBadge(shipment.status))}

        <div class="subcard">
          <div class="subcard-head"><div><h3>${icon("activity")} Milestone update</h3><p>Move the shipment to the next operational stage; transitions are validated in order.</p></div></div>
          <form id="milestoneForm" class="form-grid cols-2">
            <div><label class="field-label" for="milestoneStatus">Next status</label><select id="milestoneStatus" class="field">${[...allowedOps(shipment.status), "on_hold", "cancelled"].filter((v, i, a) => a.indexOf(v) === i).map(s => `<option value="${s}">${esc(statusLabel(s))}</option>`).join("")}</select></div>
            <div><label class="field-label" for="milestoneReason">Reason (for hold / exception)</label><input id="milestoneReason" class="field" placeholder="e.g. Awaiting customs documents"></div>
            <div class="span-2"><label class="field-label" for="milestoneNote">Note for the timeline / customer</label><input id="milestoneNote" class="field" placeholder="Optional detail"></div>
            <label class="check-row"><input id="milestoneNotify" type="checkbox" checked> Email the customer about this milestone</label>
            <div class="form-actions"><button class="btn-primary">${icon("check")} Update milestone</button></div>
          </form>
        </div>

        <div class="subcard">
          <div class="subcard-head"><div><h3>${icon("truck")} Collection</h3><p>Schedule and track the door collection job.</p></div></div>
          ${q.service_option === "collect" ? `
          <form id="collectionForm" class="form-grid cols-2">
            <div><label class="field-label" for="collectionScheduledDate">Collection date</label><input id="collectionScheduledDate" type="date" class="field"></div>
            <div><label class="field-label" for="collectionWindow">Time window</label><input id="collectionWindow" class="field" placeholder="e.g. 09:00–12:00"></div>
            <div><label class="field-label" for="collectionDriver">Driver</label><select id="collectionDriver" class="field">${driverOptions(q.driver_id)}</select></div>
            <div><label class="field-label" for="collectionVehicle">Vehicle</label><select id="collectionVehicle" class="field">${vehicleOptions(q.vehicle_id)}</select></div>
            <div class="span-2"><label class="field-label" for="collectionNotes">Notes</label><input id="collectionNotes" class="field" placeholder="Gate code, contact person…"></div>
            <div class="form-actions span-2"><button class="btn-outline">${icon("truck")} Schedule collection</button></div>
          </form>` : `<p class="text-sm text-muted">Customer delivers to the Johannesburg warehouse — no collection job needed.</p>`}
          ${collectionJobs.length ? `<div class="job-list mt-3">
            ${collectionJobs.map(job => `<div class="job-row">
              <div class="job-main"><b>${esc(job.scheduled_date || "No date")}</b> ${esc(job.window || "")} ${badge(job.status, jobTone(job.status))}<small>${esc(data.drivers.find(d => d.id === job.driver_id)?.name || "No driver")} · ${esc(data.vehicles.find(v => v.id === job.vehicle_id)?.name || "No vehicle")}${job.notes ? ` · ${esc(job.notes)}` : ""}</small></div>
              ${job.status !== "completed" && job.status !== "cancelled" ? `<div class="job-actions"><button class="mini-btn is-green" data-job-id="${job.id}" data-job-status="completed">${icon("check")} Complete</button><button class="mini-btn is-danger" data-job-id="${job.id}" data-job-status="cancelled">Cancel</button></div>` : ""}
            </div>`).join("")}
          </div>` : q.service_option === "collect" ? `<p class="mt-3 text-xs text-muted">No collection job scheduled yet.</p>` : ""}
        </div>

        <div class="subcard">
          <div class="subcard-head"><div><h3>${icon("package")} Shipment, vehicle &amp; POD</h3><p>Warehouse receiving, dispatch details and proof of delivery.</p></div></div>
          <form id="shipmentForm" class="form-grid cols-2">
            <div><label class="field-label" for="shipDriver">Driver</label><select id="shipDriver" class="field">${driverOptions(shipment.driver_id)}</select></div>
            <div><label class="field-label" for="shipVehicle">Vehicle</label><select id="shipVehicle" class="field">${vehicleOptions(shipment.vehicle_id)}</select></div>
            <div><label class="field-label" for="sealNo">Seal number</label><input id="sealNo" class="field" value="${esc(shipment.seal_no || "")}"></div>
            <div><label class="field-label" for="storageLocation">Storage location</label><input id="storageLocation" class="field" value="${esc(shipment.storage_location || "")}"></div>
            <div><label class="field-label" for="receivedWeight">Received weight (kg)</label><input id="receivedWeight" type="number" min="0" step="0.1" class="field" value="${shipment.received_weight_kg ?? ""}"></div>
            <div><label class="field-label" for="receivedDims">Received dimensions</label><input id="receivedDims" class="field" value="${esc(shipment.received_dimensions || "")}" placeholder="e.g. 120×100×80 cm"></div>
            <div class="span-2"><label class="field-label" for="discrepancyNote">Discrepancy note</label><input id="discrepancyNote" class="field" value="${esc(shipment.discrepancy_note || "")}" placeholder="Damage, short delivery, different weight…"></div>
            <div><label class="field-label" for="podReceiver">POD receiver</label><input id="podReceiver" class="field" value="${esc(shipment.pod_receiver || "")}"></div>
            <div><label class="field-label" for="podSignature">POD signature / ID</label><input id="podSignature" class="field" value="${esc(shipment.pod_signature || "")}"></div>
            <div class="span-2"><label class="field-label" for="podNotes">POD notes</label><input id="podNotes" class="field" value="${esc(shipment.pod_notes || "")}"></div>
            <div class="form-actions span-2"><button class="btn-outline">${icon("check")} Save shipment details</button></div>
          </form>
          <p class="mt-2 text-xs text-muted">Upload signed POD photos or documents in the Documents section below, then mark the shipment delivered.</p>
        </div>
      </section>

      <div class="detail-grid mt-4">
        <section class="panel">
          ${panelHead("file", "Documents", "Quotations, invoices, customs paperwork and signed POD files.", "violet", `<span class="table-count">${data.documents.length} file${data.documents.length === 1 ? "" : "s"}</span>`)}
          <form id="documentUpload" class="doc-upload">
            <div class="doc-upload-row">
              <div class="upload-file"><label class="field-label" for="docFile">File (max 10 MB)</label><input id="docFile" type="file" name="file" class="field" required></div>
              <div class="upload-kind"><label class="field-label" for="docKind">Type</label><select id="docKind" class="field">${["quote", "invoice", "customs", "pod", "other"].map(k => `<option>${k}</option>`).join("")}</select></div>
              <div class="upload-vis"><label class="field-label" for="docVisibility">Visibility</label><select id="docVisibility" class="field"><option value="internal">Internal</option><option value="customer">Customer</option></select></div>
              <button class="btn-outline">${icon("upload")} Upload</button>
            </div>
          </form>
          <div class="item-list">
            ${data.documents.length ? data.documents.map(d => `<div class="item-row">
              <span class="item-icon tone-violet">${icon("file")}</span>
              <div class="item-main"><b>${esc(d.filename)}</b><small>${esc(d.kind)} · ${Math.round((d.size_bytes || 0) / 1024)} KB · ${d.visibility === "customer" ? "Customer visible" : "Internal"} · ${esc(d.uploaded_by || "System")} · ${esc(shortDateTime(d.created_at))}</small></div>
              <div class="item-side"><a class="mini-btn is-brand" href="/api/admin/documents/${d.id}/download">${icon("download")} Download</a><button class="mini-btn is-danger" data-delete-doc="${d.id}">${icon("trash")} Delete</button></div>
            </div>`).join("") : emptyState("file", "", "No documents uploaded yet.", "compact")}
          </div>
        </section>

        <section class="panel">
          ${panelHead("mail", "Notifications", "Every customer email triggered by this request.", "blue", `<span class="table-count">${data.notifications.length} logged</span>`)}
          <div class="item-list">
            ${data.notifications.length ? data.notifications.map(n => `<div class="item-row">
              <span class="item-icon ${n.status === "failed" ? "tone-red" : n.status === "sent" ? "tone-green" : "tone-blue"}">${icon("mail")}</span>
              <div class="item-main"><b>${esc(n.subject)}</b><small>${esc(n.template)} · ${esc(n.recipient)} · ${esc(shortDateTime(n.created_at))}${n.error ? ` · ${esc(n.error)}` : ""}</small><div class="meta-line">${badge(n.status, n.status === "sent" ? "green" : n.status === "failed" ? "red" : "blue")}</div></div>
              <div class="item-side"><button class="mini-btn is-brand" data-resend="${n.id}">${icon("refresh")} Resend</button></div>
            </div>`).join("") : emptyState("mail", "", "No notifications yet.", "compact")}
          </div>
        </section>
      </div>`;

    view.querySelectorAll("[data-resend]").forEach(button => button.addEventListener("click", async () => {
      try {
        await api(`/api/admin/notifications/${button.dataset.resend}/resend`, { method: "POST", body: "{}" });
        toast("Notification resent.");
        renderQuoteDetail(scope);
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
      if (!event.target.closest("[data-remove-line]")) return;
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
        const result = await api(`/api/admin/quotes/${scope}/quote`, {
          method: "PATCH",
          body: JSON.stringify({ lines, note: document.getElementById("quoteNote").value, validUntil: document.getElementById("validUntil").value })
        });
        toast(`Version v${result.version} saved.`);
        renderQuoteDetail(scope);
      } catch (err) { toast(err.message, true); }
    });

    document.getElementById("sendQuote").addEventListener("click", async () => {
      if (!confirm("Send this quotation to the customer?")) return;
      try {
        const result = await api(`/api/admin/quotes/${scope}/send-quote`, {
          method: "POST",
          body: JSON.stringify({ validUntil: document.getElementById("validUntil").value })
        });
        toast(result.mailQueued ? "Quotation emailed." : `Marked sent. ${result.mailNote || ""}`);
        renderQuoteDetail(scope);
      } catch (err) { toast(err.message, true); }
    });

    document.getElementById("milestoneForm").addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api(`/api/admin/quotes/${scope}/milestone`, {
          method: "POST",
          body: JSON.stringify({
            status: document.getElementById("milestoneStatus").value,
            note: document.getElementById("milestoneNote").value,
            reason: document.getElementById("milestoneReason").value,
            notify: document.getElementById("milestoneNotify").checked
          })
        });
        toast("Milestone updated.");
        renderQuoteDetail(scope);
      } catch (err) { toast(err.message, true); }
    });

    document.getElementById("collectionForm")?.addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api(`/api/admin/quotes/${scope}/collection`, {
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
        renderQuoteDetail(scope);
      } catch (err) { toast(err.message, true); }
    });

    view.querySelectorAll("[data-job-id]").forEach(button => button.addEventListener("click", async () => {
      try {
        await api(`/api/admin/jobs/${button.dataset.jobId}`, {
          method: "PATCH",
          body: JSON.stringify({ status: button.dataset.jobStatus, notify: true })
        });
        toast(`Collection job ${button.dataset.jobStatus}.`);
        renderQuoteDetail(scope);
      } catch (err) { toast(err.message, true); }
    }));

    document.getElementById("shipmentForm").addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api(`/api/admin/quotes/${scope}/shipment`, {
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
        renderQuoteDetail(scope);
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
      const res = await fetch(`/api/admin/quotes/${scope}/documents`, { method: "POST", body, headers: { "X-CSRF-Token": csrf() } });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) return toast(result.error || "Upload failed.", true);
      toast("Document uploaded.");
      renderQuoteDetail(scope);
    });

    view.querySelectorAll("[data-delete-doc]").forEach(button => button.addEventListener("click", async () => {
      if (!confirm("Delete this document?")) return;
      try {
        await api(`/api/admin/documents/${button.dataset.deleteDoc}`, { method: "DELETE" });
        toast("Document deleted.");
        renderQuoteDetail(scope);
      } catch (err) { toast(err.message, true); }
    }));

    document.getElementById("quoteUpdate").addEventListener("submit", async event => {
      event.preventDefault();
      try {
        await api(`/api/admin/quotes/${scope}`, {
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
        renderQuoteDetail(scope);
      } catch (err) { toast(err.message, true); }
    });
  }

  // ---------------- Customers ----------------
  async function renderCustomers() {
    const q = state.customerQuery || "";
    const data = await api(`/api/admin/customers?q=${encodeURIComponent(q)}`);
    view.innerHTML = `
      ${pageHead("Relationships", "Customers", "One record per customer, created automatically from quote requests.")}
      <div class="filter-bar">
        <div class="search-field filter-grow">${icon("search")}<input id="customerSearch" class="field" value="${esc(q)}" placeholder="Search name, company, email, phone…"></div>
        <button id="customerSearchBtn" class="btn-primary">${icon("search")} Search</button>
        ${q ? `<button id="clearCustomerSearch" class="btn-outline">${icon("x")} Clear</button>` : ""}
      </div>
      ${data.customers.length ? `<div class="table-card">
        <div class="table-top">
          <div><h3>Customer directory</h3><p>Select a customer to view contact details and request history.</p></div>
          <span class="table-count">${data.customers.length} customer${data.customers.length === 1 ? "" : "s"}</span>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Customer</th><th>Contact</th><th>Requests</th><th>Quoted value</th><th>Updated</th></tr></thead>
            <tbody>
              ${data.customers.map(c => `<tr data-customer-id="${c.id}">
                <td><div class="customer-cell"><span class="avatar soft sm">${initials(c.name)}</span><div><span class="cell-title">${esc(c.name)}</span><span class="cell-sub">${esc(c.company || "Individual client")}</span></div></div></td>
                <td><span class="cell-title is-small">${esc(c.email || "—")}</span><span class="cell-sub">${esc(c.phone || "No phone")}</span></td>
                <td><span class="table-count">${c.quote_count}</span></td>
                <td><span class="amount">${zar(c.quoted_value)}</span></td>
                <td><span class="cell-title is-small">${esc(shortDate(c.updated_at))}</span><span class="cell-sub">${esc(shortTime(c.updated_at))}</span></td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>` : `<div class="panel">${emptyState("users", q ? "No customers match your search" : "No customers yet", q ? "Try a different name, company, email or phone number." : "Customers are created automatically when quote requests are submitted.")}</div>`}`;
    view.querySelectorAll("tr[data-customer-id]").forEach(row => row.addEventListener("click", () => { location.hash = `#/customers/${row.dataset.customerId}`; }));
    const search = () => { state.customerQuery = document.getElementById("customerSearch").value.trim(); renderCustomers(); };
    document.getElementById("customerSearchBtn").addEventListener("click", search);
    document.getElementById("customerSearch").addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        search();
      }
    });
    document.getElementById("clearCustomerSearch")?.addEventListener("click", () => { state.customerQuery = ""; renderCustomers(); });
  }

  async function renderCustomerDetail(id) {
    const data = await api(`/api/admin/customers/${id}`);
    const c = data.customer;
    const quotedTotal = data.quotes.reduce((sum, q) => sum + (Number(q.quoted_amount) || 0), 0);
    view.innerHTML = `
      <a href="#/customers" class="back-link">${icon("arrow-left")} Back to customers</a>
      <section class="profile-hero">
        <div class="profile-identity">
          <div class="profile-avatar">${initials(c.name)}</div>
          <div class="profile-meta">
            <small>Customer #${c.id} · Since ${esc(shortDate(c.created_at))}</small>
            <h1>${esc(c.name)}</h1>
            <p>${esc(c.company || "Individual client")}${c.email ? ` · ${esc(c.email)}` : ""}</p>
          </div>
        </div>
        <div class="profile-stats">
          <div class="profile-stat"><small>Requests</small><b>${data.quotes.length}</b></div>
          <div class="profile-stat"><small>Quoted value</small><b>${zar(quotedTotal)}</b></div>
        </div>
      </section>
      <div class="detail-grid">
        <section class="panel">
          ${panelHead("users", "Contact details", "Keep customer information accurate for quotes and delivery.", "blue")}
          <form id="customerForm" class="form-grid cols-2">
            <div><label class="field-label" for="custName">Name</label><input id="custName" class="field" value="${esc(c.name || "")}"></div>
            <div><label class="field-label" for="custCompany">Company</label><input id="custCompany" class="field" value="${esc(c.company || "")}"></div>
            <div><label class="field-label" for="custEmail">Email</label><input id="custEmail" type="email" class="field" value="${esc(c.email || "")}"></div>
            <div><label class="field-label" for="custPhone">Phone</label><input id="custPhone" class="field" value="${esc(c.phone || "")}"></div>
            <div><label class="field-label" for="custAddress">Address</label><input id="custAddress" class="field" value="${esc(c.address || "")}"></div>
            <div><label class="field-label" for="custCity">City</label><input id="custCity" class="field" value="${esc(c.city || "")}"></div>
            <div class="span-2"><label class="field-label" for="custNotes">Internal notes</label><textarea id="custNotes" rows="3" class="field">${esc(c.notes || "")}</textarea></div>
            <div class="form-actions span-2"><button class="btn-primary">${icon("check")} Save customer</button></div>
          </form>
        </section>
        <section class="panel">
          ${panelHead("file", "Requests", "Quote requests linked to this customer.", "violet", `<span class="table-count">${data.quotes.length} request${data.quotes.length === 1 ? "" : "s"}</span>`)}
          ${data.quotes.length ? `<div class="table-wrap"><table class="data-table table-sm">
            <thead><tr><th>Reference</th><th>Service</th><th>Estimate</th><th>Quoted</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              ${data.quotes.map(q => `<tr data-id="${q.id}">
                <td><span class="ref-code">${esc(q.reference)}</span><span class="cell-sub cell-capitalize">${esc(q.shipment_type)}</span></td>
                <td><span class="cell-title">${q.service_option === "collect" ? "Collection" : "Drop-off"}</span></td>
                <td><span class="amount is-muted">${zar(q.estimate_total)}</span></td>
                <td><span class="amount">${zar(q.quoted_amount)}</span></td>
                <td>${statusBadge(q.status)}</td>
                <td><span class="cell-title is-small">${esc(shortDate(q.created_at))}</span></td>
              </tr>`).join("")}
            </tbody>
          </table></div>` : emptyState("file", "No requests for this customer", "")}
        </section>
      </div>`;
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
      ${pageHead("Operations", "Fleet & drivers", "Vehicles and drivers used for collections, dispatch and delivery.")}
      <div class="fleet-grid">
        <section class="panel">
          ${panelHead("truck", "Vehicles", "Road fleet available for collection and dispatch.", "blue", `<span class="table-count">${data.vehicles.length} vehicle${data.vehicles.length === 1 ? "" : "s"}</span>`)}
          <div class="entity-list">
            ${data.vehicles.length ? data.vehicles.map(v => `<div class="entity-row">
              <span class="entity-icon tone-blue">${icon("truck")}</span>
              <div class="entity-main"><b>${esc(v.name)}</b><small>${esc([v.plate, v.type, v.capacity_tons ? `${v.capacity_tons} t` : null].filter(Boolean).join(" · ") || "No vehicle details")}</small></div>
              <div class="entity-actions">
                ${badge(v.active ? "Active" : "Inactive", v.active ? "green" : "slate")}
                ${canEdit ? `<button class="mini-btn ${v.active ? "is-danger" : "is-green"}" data-vehicle="${v.id}" data-active="${v.active ? 1 : 0}">${v.active ? "Deactivate" : "Activate"}</button>` : ""}
              </div>
            </div>`).join("") : emptyState("truck", "No vehicles yet", "Add your first vehicle below.", "compact")}
          </div>
          ${canEdit ? `<form id="vehicleForm" class="entity-form">
            <h3>${icon("plus")} Add vehicle</h3>
            <div class="form-grid cols-2">
              <div><label class="field-label" for="vehicleName">Name</label><input id="vehicleName" class="field" placeholder="e.g. 34t side tipper"></div>
              <div><label class="field-label" for="vehiclePlate">Plate</label><input id="vehiclePlate" class="field"></div>
              <div><label class="field-label" for="vehicleType">Type</label><input id="vehicleType" class="field" placeholder="Side tipper, flatbed…"></div>
              <div><label class="field-label" for="vehicleCapacity">Capacity (tons)</label><input id="vehicleCapacity" type="number" min="0" step="0.1" class="field"></div>
              <div class="form-actions span-2"><button class="btn-outline">${icon("plus")} Add vehicle</button></div>
            </div>
          </form>` : ""}
        </section>
        <section class="panel">
          ${panelHead("user-check", "Drivers", "Drivers assigned to collections and deliveries.", "green", `<span class="table-count">${data.drivers.length} driver${data.drivers.length === 1 ? "" : "s"}</span>`)}
          <div class="entity-list">
            ${data.drivers.length ? data.drivers.map(d => `<div class="entity-row">
              <span class="entity-icon tone-green">${icon("user-check")}</span>
              <div class="entity-main"><b>${esc(d.name)}</b><small>${esc([d.phone, d.license].filter(Boolean).join(" · ") || "No driver details")}</small></div>
              <div class="entity-actions">
                ${badge(d.active ? "Active" : "Inactive", d.active ? "green" : "slate")}
                ${canEdit ? `<button class="mini-btn ${d.active ? "is-danger" : "is-green"}" data-driver="${d.id}" data-active="${d.active ? 1 : 0}">${d.active ? "Deactivate" : "Activate"}</button>` : ""}
              </div>
            </div>`).join("") : emptyState("user-check", "No drivers yet", "Add your first driver below.", "compact")}
          </div>
          ${canEdit ? `<form id="driverForm" class="entity-form">
            <h3>${icon("plus")} Add driver</h3>
            <div class="form-grid cols-2">
              <div><label class="field-label" for="driverName">Name</label><input id="driverName" class="field"></div>
              <div><label class="field-label" for="driverPhone">Phone</label><input id="driverPhone" class="field"></div>
              <div class="span-2"><label class="field-label" for="driverLicense">License / ID</label><input id="driverLicense" class="field"></div>
              <div class="form-actions span-2"><button class="btn-outline">${icon("plus")} Add driver</button></div>
            </div>
          </form>` : ""}
        </section>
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
      ${pageHead("Administration", "Users & roles", "Staff accounts, permissions and access state.")}
      <div class="users-grid">
        <section class="table-card">
          <div class="table-top">
            <div><h3>Staff accounts</h3><p>Select Edit to change role, status or reset a password.</p></div>
            <span class="table-count">${data.users.length} user${data.users.length === 1 ? "" : "s"}</span>
          </div>
          <div class="table-scroll">
            <table class="data-table table-users">
              <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Last login</th><th>Action</th></tr></thead>
              <tbody>
                ${data.users.map(u => `<tr class="table-static">
                  <td><div class="customer-cell"><span class="avatar soft sm">${initials(u.name)}</span><div><span class="cell-title">${esc(u.name)}</span><span class="cell-sub">${esc(u.email)}</span></div></div></td>
                  <td>${badge(u.role, u.role === "admin" ? "violet" : u.role === "operations" ? "blue" : u.role === "warehouse" ? "cyan" : u.role === "readonly" ? "slate" : "green", false)}</td>
                  <td>${badge(u.active ? "Active" : "Inactive", u.active ? "green" : "slate")}</td>
                  <td><span class="cell-title is-small">${esc(u.last_login ? shortDateTime(u.last_login) : "Never")}</span></td>
                  <td><button class="mini-btn is-brand" data-edit-user="${u.id}">${icon("edit")} Edit</button></td>
                </tr>`).join("")}
              </tbody>
            </table>
          </div>
        </section>
        <section class="panel form-panel">
          ${edit ? `<div class="edit-banner">${icon("edit")} Editing ${esc(edit.name)}</div>` : ""}
          ${panelHead("shield", edit ? `Edit user #${edit.id}` : "Create user", edit ? "Update this staff member's access." : "Add a new staff member to the workspace.", "violet")}
          <form id="userForm" class="form-grid cols-2">
            <input type="hidden" id="userId" value="${edit?.id || ""}">
            <div class="span-2"><label class="field-label" for="userName">Name</label><input id="userName" class="field" value="${esc(edit?.name || "")}"></div>
            <div class="span-2"><label class="field-label" for="userEmail">Email</label><input id="userEmail" type="email" class="field" value="${esc(edit?.email || "")}" ${edit ? "readonly" : ""}></div>
            <div><label class="field-label" for="userRole">Role</label><select id="userRole" class="field">${state.roles.map(r => `<option ${r === (edit?.role || "sales") ? "selected" : ""}>${r}</option>`).join("")}</select></div>
            <div><label class="field-label" for="userActive">Account</label><select id="userActive" class="field"><option value="1" ${!edit || edit.active ? "selected" : ""}>Active</option><option value="0" ${edit && !edit.active ? "selected" : ""}>Inactive</option></select></div>
            <div class="span-2"><label class="field-label" for="userPassword">${edit ? "New password (leave blank to keep)" : "Password (10+ characters)"}</label><input id="userPassword" type="password" class="field" autocomplete="new-password"></div>
            <div class="form-actions span-2"><button class="btn-primary">${icon("check")} ${edit ? "Save user" : "Create user"}</button>${edit ? '<button type="button" id="cancelUserEdit" class="btn-outline">Cancel</button>' : ""}</div>
          </form>
        </section>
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
      ${pageHead("Administration", "Audit log", "A chronological record of staff actions and system events.")}
      <div class="table-card">
        <div class="table-top">
          <div><h3>Activity trail</h3><p>Latest ${data.entries.length} recorded event${data.entries.length === 1 ? "" : "s"}.</p></div>
          <span class="table-count">${data.entries.length} event${data.entries.length === 1 ? "" : "s"}</span>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead>
            <tbody>
              ${data.entries.map(e => `<tr class="table-static">
                <td><span class="cell-title is-small">${esc(shortDateTime(e.created_at))}</span></td>
                <td><div class="customer-cell"><span class="avatar soft sm">${initials(e.actor || "System")}</span><span class="cell-title is-small">${esc(e.actor || "System")}</span></div></td>
                <td>${badge(e.action, actionTone(e.action), false)}</td>
                <td><span class="ref-code">${esc(e.entity || "—")}${e.entity_id ? ` #${esc(e.entity_id)}` : ""}</span></td>
                <td><span class="audit-details" title="${esc(e.details || "")}">${esc(e.details || "—")}</span></td>
              </tr>`).join("") || `<tr class="table-static"><td colspan="5">${emptyState("activity", "No activity yet", "Staff and system actions will be recorded here.", "compact")}</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>`;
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
    const statusTotal = data.byStatus.reduce((sum, s) => sum + s.count, 0) || 1;
    const serviceTotal = data.byService.reduce((sum, s) => sum + s.requests, 0) || 1;
    const exportUrl = `/api/admin/reports/export.csv?from=${encodeURIComponent(data.range.from)}&to=${encodeURIComponent(data.range.to)}`;
    const monthData = data.byMonth.map(m => ({ key: m.month, label: monthLabel(m.month), value: m.requests, quoted: m.quoted, current: false }));
    const barTones = ["", "is-green", "is-violet", "is-amber"];

    view.innerHTML = `
      ${pageHead("Performance", "Reports", "Pipeline, conversion and operational performance for the selected period.", `<a href="${exportUrl}" class="btn-primary">${icon("download")} Export CSV</a>`)}
      <form id="reportFilter" class="filter-bar">
        <div class="filter-date"><label class="field-label" for="reportFrom">From</label><input id="reportFrom" type="date" class="field" value="${esc(data.range.from)}"></div>
        <div class="filter-date"><label class="field-label" for="reportTo">To</label><input id="reportTo" type="date" class="field" value="${esc(data.range.to)}"></div>
        <button class="btn-primary">${icon("filter")} Apply range</button>
        <span class="filter-note">Showing ${esc(shortDate(data.range.from))} – ${esc(shortDate(data.range.to))}</span>
      </form>

      <section class="kpi-grid">
        ${kpiCard({ tone: "blue", ic: "inbox", label: "Requests", value: totals.requests, foot: `${totals.quoted_count} quoted`, trend: `${totals.accepted_count} accepted`, trendTone: totals.accepted_count ? "up" : "neutral" })}
        ${kpiCard({ tone: "violet", ic: "calculator", label: "Quoted value", value: zar(totals.quoted_value), foot: "Formal quotations issued" })}
        ${kpiCard({ tone: "green", ic: "wallet", label: "Accepted value", value: zar(totals.accepted_value), foot: "Customer-accepted quotes" })}
        ${kpiCard({ tone: "amber", ic: "trend", label: "Conversion", value: `${totals.conversion}%`, foot: "Accepted vs quoted requests", trend: `${totals.accepted_count}/${totals.quoted_count}`, trendTone: totals.accepted_count ? "up" : "neutral" })}
      </section>

      <section class="mini-stat-grid">
        ${miniStat({ tone: "cyan", ic: "clock", label: "Avg. quote response", value: totals.avg_response_hours != null ? `${totals.avg_response_hours} h` : "–" })}
        ${miniStat({ tone: "blue", ic: "file", label: "Quoted requests", value: totals.quoted_count })}
        ${miniStat({ tone: "green", ic: "check-circle", label: "Delivered", value: totals.delivered_count })}
        ${miniStat({ tone: totals.exceptions ? "red" : "amber", ic: "alert", label: "Exceptions", value: totals.exceptions })}
      </section>

      <div class="report-grid">
        <section class="panel">
          <div class="panel-head">
            <div class="panel-title-wrap">
              <span class="panel-icon tone-blue">${icon("chart")}</span>
              <div><h2>Requests by month</h2><p>Request volume and quoted value over time.</p></div>
            </div>
          </div>
          ${data.byMonth.length ? chartBars(monthData, maxMonth, m => `${monthLabel(m.key)}: ${m.value} request${m.value === 1 ? "" : "s"} · ${zar(m.quoted)} quoted`) : emptyState("chart", "", "No requests in this period.", "compact")}
        </section>

        <section class="panel">
          ${panelHead("activity", "Requests by status", "Current pipeline distribution.", "violet")}
          ${data.byStatus.length ? `<div class="bar-list">
            ${data.byStatus.map((s, index) => `<div class="bar-row">
              <span class="bar-row-label">${esc(statusLabel(s.status))}</span>
              <div class="bar-row-track"><div class="bar-row-fill ${barTones[index % barTones.length]}" style="width:${Math.max(4, Math.round((s.count / statusTotal) * 100))}%"></div></div>
              <b class="bar-row-value">${s.count} <small>${Math.round((s.count / statusTotal) * 100)}%</small></b>
            </div>`).join("")}
          </div>` : emptyState("activity", "", "No requests in this period.", "compact")}
        </section>

        <section class="panel">
          ${panelHead("map-pin", "Top destinations", "Request volume by destination.", "green")}
          ${data.byRoute.length ? `<div class="dest-list">
            ${data.byRoute.map((r, index) => `<div class="dest-row">
              <span class="rank-badge">${index + 1}</span>
              <div class="dest-main">
                <div class="dest-name"><span>${esc(r.destination || "Unspecified")}</span><small>${zar(r.quoted)} quoted</small></div>
                <div class="bar-row-track"><div class="bar-row-fill is-green" style="width:${Math.max(5, Math.round((r.requests / maxRoute) * 100))}%"></div></div>
              </div>
              <b>${r.requests}</b>
            </div>`).join("")}
          </div>` : emptyState("map-pin", "", "No requests in this period.", "compact")}
        </section>

        <section class="panel">
          ${panelHead("package", "Service mix", "Collection vs warehouse drop-off by shipment type.", "amber")}
          ${data.byService.length ? `<div class="mix-list">
            ${data.byService.map((s, index) => `<div class="mix-row">
              <span class="mix-icon ${s.service_option === "collect" ? "tone-violet" : "tone-blue"}">${icon(s.service_option === "collect" ? "truck" : "package")}</span>
              <span class="mix-label">${s.service_option === "collect" ? "Door collection" : "Warehouse drop-off"}<small>${esc(s.shipment_type)}</small></span>
              <b>${s.requests}</b>
              <span class="table-count">${Math.round((s.requests / serviceTotal) * 100)}%</span>
            </div>`).join("")}
          </div>` : emptyState("package", "", "No requests in this period.", "compact")}
        </section>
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
    const labels = { company: "Company profile", pricing: "Pricing rules", collectionZones: "Collection zones", destinations: "Destinations", statuses: "Shipment statuses" };
    view.innerHTML = `
      ${pageHead("Administration", "Rates & settings", "These values drive the server-side pricing engine immediately after saving. Keep valid JSON.")}
      <form id="settingsForm" class="settings-form">
        <div class="settings-grid">
          ${keys.map(key => `<section class="panel setting-card ${key === "statuses" ? "span-2" : ""}">
            <div class="setting-head">
              <div><h2>${esc(labels[key] || key)}</h2><p>JSON configuration · ${esc(key)}</p></div>
              ${badge(data.settings[key] ? "Stored" : "Default", data.settings[key] ? "blue" : "slate", false)}
            </div>
            <textarea name="${key}" rows="${key === "statuses" ? 10 : key === "company" ? 8 : 12}" class="field setting-code" spellcheck="false" aria-label="${esc(labels[key] || key)} JSON">${esc(JSON.stringify(data.settings[key], null, 2))}</textarea>
          </section>`).join("")}
        </div>
        <div class="save-bar">
          <p>${icon("shield")} Changes are audited in the database and apply immediately after saving.</p>
          <button class="btn-primary">${icon("check")} Save settings</button>
        </div>
      </form>
      <section class="panel password-panel">
        ${panelHead("shield", "Change your password", "Changing the password signs out every active session.", "violet")}
        <form id="passwordForm" class="form-grid">
          <div><label class="field-label" for="currentPassword">Current password</label><input id="currentPassword" type="password" class="field" autocomplete="current-password"></div>
          <div><label class="field-label" for="newPassword">New password (10+ characters)</label><input id="newPassword" type="password" class="field" autocomplete="new-password"></div>
          <div class="form-actions"><button class="btn-outline">${icon("shield")} Update password</button></div>
        </form>
      </section>`;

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
        const result = await api("/api/admin/password", {
          method: "PATCH",
          body: JSON.stringify({
            currentPassword: document.getElementById("currentPassword").value,
            newPassword: document.getElementById("newPassword").value
          })
        });
        toast(result.message || "Password changed.");
        setTimeout(showLogin, 1200);
      } catch (err) { toast(err.message, true); }
    });
  }

  // ---------------- Login / boot ----------------
  document.getElementById("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    const error = document.getElementById("loginError");
    const submit = document.getElementById("loginSubmit");
    const label = submit.querySelector("span");
    error.classList.add("hidden");
    submit.disabled = true;
    label.textContent = "Signing in…";
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: document.getElementById("loginEmail").value, password: document.getElementById("loginPassword").value })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Login failed.");
      state.user = data.user;
      history.replaceState(null, "", `${location.pathname}${location.search}#/dashboard`);
      await showApp();
    } catch (err) {
      error.textContent = err.message;
      error.classList.remove("hidden");
    } finally {
      submit.disabled = false;
      label.textContent = "Sign in to workspace";
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    try { await fetch("/api/admin/logout", { method: "POST", headers: { "X-CSRF-Token": csrf() } }); } catch { /* ignore */ }
    showLogin();
  });

  (async () => {
    try {
      const me = await api("/api/admin/me");
      if (me.user) { state.user = me.user; await showApp(); } else showLogin();
    } catch { showLogin(); }
  })();
})();
