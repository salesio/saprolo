/* Service Quote Hub & Modal controller (handles all 6 SAPROLO services). */
(() => {
  const modal = document.getElementById("serviceQuoteModal");
  const hubTriggers = [...document.querySelectorAll("[data-open-service]")];
  const tabs = [...document.querySelectorAll(".sq-tab[data-service]")];
  const panels = [...document.querySelectorAll(".sq-panel[data-service]")];
  // quote.html has tabs/panels but no modal or hub triggers; only bail when nothing is wired up.
  if (!modal && !hubTriggers.length && !tabs.length && !panels.length) return;

  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tr = (k, fb) => (typeof t === "function" && t(k) !== k ? t(k) : fb);
  const titleEl = document.getElementById("sqPanelTitle") || document.getElementById("sqModalTitle");

  const SERVICE_NAMES = {
    sourcing: () => tr("f1_t", "Procurement & Sourcing"),
    shopping: () => tr("f2_t", "Shopping Logistics"),
    freight: () => tr("f3_t", "Cross-Border Freight"),
    consolidation: () => tr("f4_t", "Cargo Consolidation"),
    warehousing: () => tr("f5_t", "Warehousing & Storage"),
    customs: () => tr("f6_t", "Customs & Import Support")
  };

  let activeService = "freight";

  function selectService(service) {
    if (!SERVICE_NAMES[service]) service = "freight";
    activeService = service;
    tabs.forEach(tab => {
      const on = tab.dataset.service === service;
      tab.classList.toggle("active", on);
      tab.setAttribute("aria-selected", String(on));
    });
    panels.forEach(panel => {
      panel.hidden = panel.dataset.service !== service;
    });
    if (titleEl) titleEl.textContent = SERVICE_NAMES[service]();
    if (service === "freight") window.refreshBookingWizard?.();
  }

  function selectAndShow(service) {
    selectService(service || "freight");
    if (modal) {
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      const body = modal.querySelector(".sq-body");
      if (body) body.scrollTop = 0;
      return;
    }
    // Inline layout: bring the hub (menu on top, panel below) into view.
    document.getElementById("service-quote")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  hubTriggers.forEach(btn => {
    btn.addEventListener("click", e => {
      e.preventDefault();
      selectAndShow(btn.dataset.openService);
    });
  });

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      selectService(tab.dataset.service);
      // On small screens the panel sits below the menu list; bring it into view.
      if (window.matchMedia("(max-width: 900px)").matches) {
        document.querySelector(".svc-panel-box")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  if (modal) {
    modal.querySelectorAll("[data-sq-close]").forEach(el => el.addEventListener("click", closeModal));
    modal.addEventListener("click", e => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && !modal.hidden) closeModal();
    });
  }

  // Multi-step logic for each non-freight service form
  document.querySelectorAll("form.sq-service-form").forEach(form => {
    const steps = [...form.querySelectorAll(".sq-step")];
    const indicators = [...form.querySelectorAll(".sq-svc-steps span")];
    const errorBox = form.querySelector(".sq-error");
    const confirmBox = form.querySelector(".sq-confirm");
    let step = 1;

    function showStep(n) {
      step = n;
      steps.forEach(s => { s.hidden = Number(s.dataset.step) !== n; });
      indicators.forEach((ind, idx) => {
        const num = idx + 1;
        ind.classList.toggle("active", num === n);
        ind.classList.toggle("done", num < n);
      });
      if (errorBox) { errorBox.hidden = true; errorBox.textContent = ""; }
    }

    function validateStep(n) {
      const currentPanel = steps.find(s => Number(s.dataset.step) === n);
      if (!currentPanel) return true;
      const required = [...currentPanel.querySelectorAll("[required]")];
      for (const el of required) {
        if (!String(el.value || "").trim() || (el.type === "email" && !el.checkValidity())) {
          el.focus();
          if (errorBox) {
            errorBox.textContent = tr("sq_err_required", "Please complete the required fields before continuing.");
            errorBox.hidden = false;
          }
          return false;
        }
      }
      return true;
    }

    form.querySelectorAll("[data-sq-next]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (validateStep(step)) showStep(Math.min(steps.length, step + 1));
      });
    });

    form.querySelectorAll("[data-sq-back]").forEach(btn => {
      btn.addEventListener("click", () => showStep(Math.max(1, step - 1)));
    });

    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (!validateStep(step)) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalLabel = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = tr("sq_sending", "Sending..."); }

      const fd = new FormData(form);
      const serviceKey = form.dataset.service || "sourcing";
      const serviceName = SERVICE_NAMES[serviceKey] ? SERVICE_NAMES[serviceKey]() : serviceKey;
      const name = String(fd.get("name") || "").trim();
      const email = String(fd.get("email") || "").trim();
      const phone = String(fd.get("phone") || "").trim();

      const lines = [`Service: ${serviceName}`];
      for (const [k, v] of fd.entries()) {
        if (["name", "email", "phone"].includes(k)) continue;
        const val = String(v || "").trim();
        if (val) lines.push(`${k}: ${val}`);
      }
      const message = lines.join("\n");

      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, phone, service: serviceName, message })
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || "Could not send request.");

        steps.forEach(s => { s.hidden = true; });
        const stepHeader = form.querySelector(".sq-svc-steps");
        if (stepHeader) stepHeader.hidden = true;
        if (errorBox) errorBox.hidden = true;
        if (confirmBox) {
          const waText = encodeURIComponent(`Hi SAPROLO, I just submitted a ${serviceName} request:\n${lines.slice(1, 6).join("\n")}`);
          confirmBox.hidden = false;
          confirmBox.innerHTML = `
            <h3>${esc(tr("sq_done_h3", "Request received"))}</h3>
            <p>${esc(tr("sq_done_p", "Thank you. Our team has received your service request and will reply shortly."))}</p>
            <div style="display:flex;gap:.6rem;flex-wrap:wrap">
              <a class="btn btn-primary" href="https://wa.me/27717629659?text=${waText}" target="_blank" rel="noopener">${esc(tr("sq_wa", "Chat on WhatsApp"))}</a>
              <button type="button" class="btn btn-ghost-dark" data-sq-reset>${esc(tr("sq_done_new", "Submit another request"))}</button>
            </div>`;
          confirmBox.querySelector("[data-sq-reset]")?.addEventListener("click", () => {
            form.reset();
            confirmBox.hidden = true;
            if (stepHeader) stepHeader.hidden = false;
            showStep(1);
          });
        }
      } catch (err) {
        if (errorBox) {
          errorBox.textContent = `${err.message} (info@saprolo.co.za)`;
          errorBox.hidden = false;
        }
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = originalLabel; }
      }
    });
  });

  // Support deep-link ?service=... on quote.html or index.html
  const qsService = new URLSearchParams(location.search).get("service");
  if (qsService && SERVICE_NAMES[qsService]) {
    selectAndShow(qsService);
  }
})();
