/**
 * Dark Pattern Detector — Content Script
 * Renders non-intrusive Shadow-DOM badges & WCAG 2.2 AA accessible tooltips.
 * Zero host-page CSS leakage, keyboard accessible (Tab/Enter/Escape), 1-click safer actions.
 */
(function () {
  if (window.__DPD_INITIALIZED__) return;
  window.__DPD_INITIALIZED__ = true;

  const { STATES, ExtensionStateMachine } = window.DPD_STN;
  const { scanDocument } = window.DPD_DETECTOR;

  const stn = new ExtensionStateMachine(STATES.IDLE);
  const currentHost = window.location.hostname || "local-file";

  let settings = {
    sensitivity: "medium",
    showOverlays: true,
    researcherMode: true,
    pausedDomains: [],
  };

  let currentResults = [];
  let dismissedIds = new Set();
  let shadowHost = null;
  let shadowRoot = null;
  let activeTooltipId = null;
  let scanTimer = null;
  let lastScanMs = 0;
  let lastRenderSignature = "";
  let isRendering = false;

  function loadSettings() {
    return new Promise((resolve) => {
      if (!chrome?.storage?.local) return resolve(settings);
      chrome.storage.local.get(
        ["sensitivity", "showOverlays", "researcherMode", "pausedDomains"],
        (data) => {
          settings = {
            sensitivity: data.sensitivity || "medium",
            showOverlays: data.showOverlays !== false,
            researcherMode: data.researcherMode !== false,
            pausedDomains: Array.isArray(data.pausedDomains) ? data.pausedDomains : [],
          };
          resolve(settings);
        }
      );
    });
  }

  function ensureShadowRoot() {
    if (shadowRoot) return shadowRoot;
    shadowHost = document.createElement("div");
    shadowHost.id = "dpd-shadow-host";
    shadowHost.setAttribute("data-dpd-ui", "true");
    shadowHost.style.position = "fixed";
    shadowHost.style.top = "0";
    shadowHost.style.left = "0";
    shadowHost.style.width = "0";
    shadowHost.style.height = "0";
    shadowHost.style.zIndex = "2147483640";
    document.documentElement.appendChild(shadowHost);

    shadowRoot = shadowHost.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      * { box-sizing: border-box; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
      .dpd-badge {
        position: fixed;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 9px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
        border: 1.5px solid #ffffff;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.25);
        z-index: 2147483641;
        transition: transform 0.12s ease;
      }
      .dpd-badge:hover, .dpd-badge:focus-visible {
        transform: scale(1.05);
        outline: 3px solid #38bdf8;
        outline-offset: 2px;
      }
      .dpd-sev-high { background: #b91c1c; color: #ffffff; }
      .dpd-sev-medium { background: #b45309; color: #ffffff; }
      .dpd-sev-low { background: #1d4ed8; color: #ffffff; }

      .dpd-tooltip {
        position: fixed;
        width: 320px;
        max-width: calc(100vw - 24px);
        background: #0f172a;
        color: #f8fafc;
        border: 1.5px solid #38bdf8;
        border-radius: 12px;
        padding: 14px;
        box-shadow: 0 12px 32px rgba(2, 6, 23, 0.45);
        z-index: 2147483645;
        font-size: 12.5px;
        line-height: 1.45;
      }
      .dpd-tip-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 10px;
      }
      .dpd-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
      }
      .dpd-pill-high { background: #fee2e2; color: #991b1b; }
      .dpd-pill-medium { background: #fef3c7; color: #92400e; }
      .dpd-pill-low { background: #dbeafe; color: #1e40af; }

      .dpd-close {
        background: transparent;
        border: 1px solid #475569;
        color: #e2e8f0;
        border-radius: 6px;
        padding: 2px 7px;
        font-size: 11px;
        cursor: pointer;
      }
      .dpd-close:focus-visible { outline: 2px solid #38bdf8; }
      .dpd-title { font-size: 14px; font-weight: 700; margin: 0 0 6px; color: #ffffff; }
      .dpd-desc { margin: 0 0 10px; color: #e2e8f0; }
      .dpd-safe-box {
        background: #064e3b;
        border: 1px solid #10b981;
        border-radius: 8px;
        padding: 9px 10px;
        margin-bottom: 12px;
      }
      .dpd-safe-label { font-size: 11px; font-weight: 700; color: #6ee7b7; text-transform: uppercase; letter-spacing: 0.03em; margin-bottom: 3px; }
      .dpd-safe-text { margin: 0; color: #ecfdf5; font-size: 12px; }
      .dpd-btn-primary {
        margin-top: 8px;
        width: 100%;
        background: #10b981;
        color: #022c22;
        border: none;
        border-radius: 7px;
        padding: 7px 10px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .dpd-btn-primary:hover { background: #34d399; }
      .dpd-foot {
        display: flex;
        justify-content: space-between;
        gap: 8px;
      }
      .dpd-btn-sec {
        flex: 1;
        background: #1e293b;
        color: #f1f5f9;
        border: 1px solid #475569;
        border-radius: 7px;
        padding: 6px 8px;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .dpd-btn-fp {
        flex: 1.3;
        background: #1e293b;
        color: #fca5a5;
        border: 1px solid #ef4444;
        border-radius: 7px;
        padding: 6px 8px;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .dpd-toast {
        position: fixed;
        bottom: 18px;
        right: 18px;
        background: #0f172a;
        color: #f8fafc;
        border: 1.5px solid #10b981;
        border-radius: 10px;
        padding: 10px 14px;
        font-size: 12.5px;
        font-weight: 600;
        box-shadow: 0 8px 24px rgba(2, 6, 23, 0.35);
        z-index: 2147483647;
      }
    `;
    shadowRoot.appendChild(style);

    const container = document.createElement("div");
    container.id = "dpd-ui-layer";
    shadowRoot.appendChild(container);
    return shadowRoot;
  }

  function clearOutlines() {
    document.querySelectorAll("[data-dpd-flagged]").forEach((el) => {
      el.style.outline = el.getAttribute("data-dpd-orig-outline") || "";
      el.style.outlineOffset = "";
      el.removeAttribute("data-dpd-flagged");
      el.removeAttribute("data-dpd-orig-outline");
    });
  }

  function clearOverlays() {
    clearOutlines();
    if (shadowRoot) {
      const layer = shadowRoot.getElementById("dpd-ui-layer");
      if (layer) layer.innerHTML = "";
    }
    activeTooltipId = null;
  }

  function showToast(message) {
    const root = ensureShadowRoot();
    const existing = root.querySelector(".dpd-toast");
    if (existing) existing.remove();
    const toast = document.createElement("div");
    toast.className = "dpd-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.textContent = message;
    root.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  function getResultSignature(items) {
    return items
      .filter((r) => !dismissedIds.has(r.id))
      .map((r) => `${r.finding.category}:${r.finding.snippet.slice(0, 40)}`)
      .join("|");
  }

  function renderOverlays(force = false) {
    // Never destroy an open tooltip during background rescans
    if (activeTooltipId && !force) return;

    const visibleItems = currentResults.filter((r) => !dismissedIds.has(r.id));
    const sig = getResultSignature(currentResults);
    if (!force && sig === lastRenderSignature && shadowRoot) {
      updateBadgePositions();
      return;
    }

    isRendering = true;
    clearOverlays();
    lastRenderSignature = sig;

    if (!settings.showOverlays || stn.getState() === STATES.PAUSED || visibleItems.length === 0) {
      isRendering = false;
      return;
    }

    const root = ensureShadowRoot();
    const layer = root.getElementById("dpd-ui-layer");

    for (const item of visibleItems) {
      const el = item.element;
      if (!el || !document.contains(el)) continue;

      // Subtle non-blocking outline on host element
      if (!el.hasAttribute("data-dpd-flagged")) {
        el.setAttribute("data-dpd-orig-outline", el.style.outline || "");
        el.setAttribute("data-dpd-flagged", item.id);
        const color =
          item.finding.severity === "high"
            ? "#dc2626"
            : item.finding.severity === "medium"
            ? "#d97706"
            : "#2563eb";
        el.style.outline = `2px dashed ${color}`;
        el.style.outlineOffset = "2px";
      }

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      const badge = document.createElement("button");
      badge.type = "button";
      badge.className = `dpd-badge dpd-sev-${item.finding.severity}`;
      badge.dataset.itemId = item.id;
      badge.setAttribute(
        "aria-label",
        `${item.finding.severityLabel} dark pattern warning: ${item.finding.name}. Press Enter for explanation and safer action.`
      );
      badge.textContent = `${item.finding.icon} ${item.finding.shortLabel}`;
      positionBadge(badge, rect);

      badge.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        openTooltip(item, badge.getBoundingClientRect());
      });

      layer.appendChild(badge);
    }
    isRendering = false;
  }

  function positionBadge(badge, rect) {
    if (rect.bottom < 0 || rect.top > window.innerHeight || rect.width === 0) {
      badge.style.display = "none";
      return;
    }
    badge.style.display = "inline-flex";
    const top = Math.max(6, Math.min(window.innerHeight - 28, rect.top - 10));
    const left = Math.max(6, Math.min(window.innerWidth - 140, rect.right - 120));
    badge.style.top = `${top}px`;
    badge.style.left = `${left}px`;
  }

  function updateBadgePositions() {
    if (!shadowRoot) return;
    const layer = shadowRoot.getElementById("dpd-ui-layer");
    if (!layer) return;
    layer.querySelectorAll(".dpd-badge").forEach((badge) => {
      const item = currentResults.find((r) => r.id === badge.dataset.itemId);
      if (item && item.element && document.contains(item.element)) {
        positionBadge(badge, item.element.getBoundingClientRect());
      }
    });
  }

  function openTooltip(item, anchorRect) {
    const root = ensureShadowRoot();
    const layer = root.getElementById("dpd-ui-layer");
    const prev = layer.querySelector(".dpd-tooltip");
    if (prev) prev.remove();

    if (activeTooltipId === item.id) {
      activeTooltipId = null;
      return;
    }
    activeTooltipId = item.id;

    const tip = document.createElement("div");
    tip.className = "dpd-tooltip";
    tip.setAttribute("role", "dialog");
    tip.setAttribute("aria-label", `Dark Pattern Warning: ${item.finding.name}`);

    const top = Math.min(window.innerHeight - 260, Math.max(12, anchorRect.bottom + 8));
    const left = Math.min(window.innerWidth - 332, Math.max(12, anchorRect.left - 120));
    tip.style.top = `${top}px`;
    tip.style.left = `${left}px`;

    const hasUncheck = item.finding.category === "pre_ticked_box" && item.finding.checkboxEl;

    tip.innerHTML = `
      <div class="dpd-tip-head">
        <span class="dpd-pill dpd-pill-${item.finding.severity}">${item.finding.icon} ${item.finding.severityLabel} • ${Math.round(item.finding.confidence * 100)}%</span>
        <button type="button" class="dpd-close" aria-label="Close warning">Esc ✕</button>
      </div>
      <h3 class="dpd-title">${item.finding.name}</h3>
      <p class="dpd-desc">${item.finding.explanation}</p>
      <div class="dpd-safe-box">
        <div class="dpd-safe-label">Safer Action</div>
        <p class="dpd-safe-text">${item.finding.saferAction}</p>
        ${hasUncheck ? '<button type="button" class="dpd-btn-primary" data-action="uncheck">Uncheck Safely (1-Click)</button>' : ""}
      </div>
      <div class="dpd-foot">
        <button type="button" class="dpd-btn-sec" data-action="dismiss">Dismiss</button>
        <button type="button" class="dpd-btn-fp" data-action="report-fp">Not a Dark Pattern</button>
      </div>
    `;

    tip.querySelector(".dpd-close").addEventListener("click", () => {
      tip.remove();
      activeTooltipId = null;
    });

    const uncheckBtn = tip.querySelector('[data-action="uncheck"]');
    if (uncheckBtn) {
      uncheckBtn.addEventListener("click", () => {
        applyUncheck(item);
        tip.remove();
        activeTooltipId = null;
      });
    }

    tip.querySelector('[data-action="dismiss"]').addEventListener("click", () => {
      dismissedIds.add(item.id);
      activeTooltipId = null;
      renderOverlays(true);
      notifyBackground();
      showToast("Warning dismissed. Restore anytime from the extension popup.");
    });

    tip.querySelector('[data-action="report-fp"]').addEventListener("click", () => {
      reportFalsePositive(item);
      dismissedIds.add(item.id);
      activeTooltipId = null;
      renderOverlays(true);
      notifyBackground();
      showToast("False positive saved locally. Thank you for improving accuracy!");
    });

    layer.appendChild(tip);
    tip.querySelector(".dpd-close").focus();
  }

  function applyUncheck(item) {
    const cb = item.finding.checkboxEl;
    if (cb) {
      if (cb.tagName === "INPUT") {
        cb.checked = false;
        cb.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        cb.setAttribute("aria-checked", "false");
        cb.click();
      }
      dismissedIds.add(item.id);
      activeTooltipId = null;
      renderOverlays(true);
      notifyBackground();
      showToast("Pre-ticked add-on unchecked safely!");
    }
  }

  function reportFalsePositive(item) {
    if (!chrome?.storage?.local) return;
    chrome.storage.local.get(["falsePositives"], (data) => {
      const list = Array.isArray(data.falsePositives) ? data.falsePositives : [];
      list.unshift({
        url: window.location.href,
        domain: currentHost,
        category: item.finding.category,
        snippet: item.finding.snippet,
        confidence: item.finding.confidence,
        reportedAt: new Date().toISOString(),
      });
      chrome.storage.local.set({ falsePositives: list.slice(0, 200) });
    });
  }

  function serializeFindings() {
    return currentResults
      .filter((r) => !dismissedIds.has(r.id))
      .map((r) => ({
        id: r.id,
        category: r.finding.category,
        name: r.finding.name,
        shortLabel: r.finding.shortLabel,
        severity: r.finding.severity,
        severityLabel: r.finding.severityLabel,
        icon: r.finding.icon,
        explanation: r.finding.explanation,
        saferAction: r.finding.saferAction,
        snippet: r.finding.snippet,
        confidence: r.finding.confidence,
        method: r.finding.method,
        canUncheck: r.finding.category === "pre_ticked_box" && Boolean(r.finding.checkboxEl),
      }));
  }

  function notifyBackground() {
    if (!chrome?.runtime?.sendMessage) return;
    const active = serializeFindings();
    chrome.runtime.sendMessage(
      {
        type: "SCAN_RESULT",
        payload: {
          state: stn.getState(),
          url: window.location.href,
          domain: currentHost,
          scanMs: lastScanMs,
          count: active.length,
          dismissedCount: dismissedIds.size,
          findings: active,
        },
      },
      () => {
        void chrome.runtime.lastError;
      }
    );
  }

  async function runScan() {
    await loadSettings();
    if (settings.pausedDomains.includes(currentHost)) {
      stn.transition(STATES.PAUSED, "domain-paused");
      clearOverlays();
      notifyBackground();
      return;
    }

    try {
      stn.transition(STATES.SCANNING, "scan-start");
      const t0 = performance.now();
      currentResults = scanDocument(document, { sensitivity: settings.sensitivity });
      lastScanMs = Math.max(1, Math.round(performance.now() - t0));

      const activeCount = currentResults.filter((r) => !dismissedIds.has(r.id)).length;
      stn.transition(activeCount > 0 ? STATES.FINDINGS_READY : STATES.CLEAN, "scan-complete");
      renderOverlays();
      notifyBackground();
    } catch (err) {
      stn.transition(STATES.SCAN_ERROR, err.message || "scan-error");
      clearOverlays();
      notifyBackground();
    }
  }

  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(runScan, 450);
  }

  // Keyboard Escape closes open tooltip
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activeTooltipId && shadowRoot) {
      const tip = shadowRoot.querySelector(".dpd-tooltip");
      if (tip) tip.remove();
      activeTooltipId = null;
    }
  });

  // Reposition badges cleanly on scroll/resize without destroying DOM or tooltips
  let posTimer = null;
  function reposition() {
    clearTimeout(posTimer);
    posTimer = setTimeout(() => {
      updateBadgePositions();
    }, 60);
  }
  window.addEventListener("scroll", reposition, { passive: true });
  window.addEventListener("resize", reposition, { passive: true });

  // Dynamic DOM updates: only rescan when new ELEMENT nodes are inserted (ignores 1-second timer text ticks!)
  const observer = new MutationObserver((mutations) => {
    if (isRendering || activeTooltipId) return;
    let hasNewElement = false;
    for (const m of mutations) {
      if (m.target && (m.target.id === "dpd-shadow-host" || m.target.closest?.("[data-dpd-ui='true']"))) {
        continue;
      }
      for (const node of m.addedNodes) {
        if (node.nodeType === 1 && node.id !== "dpd-shadow-host" && !node.hasAttribute?.("data-dpd-ui")) {
          hasNewElement = true;
          break;
        }
      }
      if (hasNewElement) break;
    }
    if (hasNewElement) scheduleScan();
  });
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // Handle messages from Popup
  if (chrome?.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg.type === "GET_STATE") {
        sendResponse({
          state: stn.getState(),
          url: window.location.href,
          domain: currentHost,
          scanMs: lastScanMs,
          dismissedCount: dismissedIds.size,
          findings: serializeFindings(),
        });
        return true;
      }
      if (msg.type === "RESCAN") {
        activeTooltipId = null;
        lastRenderSignature = "";
        runScan().then(() => sendResponse({ ok: true }));
        return true;
      }
      if (msg.type === "RESTORE_DISMISSED") {
        dismissedIds.clear();
        activeTooltipId = null;
        renderOverlays(true);
        notifyBackground();
        showToast("Restored dismissed warnings on this page.");
        sendResponse({ ok: true });
        return true;
      }
      if (msg.type === "LOCATE_ITEM") {
        const target = currentResults.find((r) => r.id === msg.id);
        if (target && target.element) {
          target.element.scrollIntoView({ behavior: "smooth", block: "center" });
          setTimeout(() => {
            updateBadgePositions();
            openTooltip(target, target.element.getBoundingClientRect());
          }, 320);
        }
        sendResponse({ ok: true });
        return true;
      }
      if (msg.type === "UNCHECK_ITEM") {
        const target = currentResults.find((r) => r.id === msg.id);
        if (target) applyUncheck(target);
        sendResponse({ ok: true });
        return true;
      }
      return false;
    });
  }

  runScan();
  // Catch delayed SPA hydration (React/Vue/Next.js banners, flash-sale timers & popups)
  setTimeout(() => { if (!activeTooltipId) runScan(); }, 1800);
  setTimeout(() => { if (!activeTooltipId) runScan(); }, 4000);
})();
