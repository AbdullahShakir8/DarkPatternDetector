/**
 * Dark Pattern Detector — Popup Controller
 * Implements Detections Dashboard, Report Missed Pattern, Researcher JSON/CSV Export,
 * Settings, Per-Site Pause, and Graceful Restricted-URL Handling.
 */
(function () {
  let activeTab = null;
  let currentDomain = "";
  let currentUrl = "";
  let isRestricted = false;
  let isPaused = false;

  const els = {
    statusPill: document.getElementById("statusPill"),
    summaryBanner: document.getElementById("summaryBanner"),
    bannerTitle: document.getElementById("bannerTitle"),
    bannerMeta: document.getElementById("bannerMeta"),
    tabCount: document.getElementById("tabCount"),
    findingsList: document.getElementById("findingsList"),
    reportMissedBox: document.getElementById("reportMissedBox"),
    openMissedBtn: document.getElementById("openMissedBtn"),
    cancelMissedBtn: document.getElementById("cancelMissedBtn"),
    submitMissedBtn: document.getElementById("submitMissedBtn"),
    missedCategory: document.getElementById("missedCategory"),
    missedNotes: document.getElementById("missedNotes"),
    restoreBtn: document.getElementById("restoreBtn"),
    pauseSiteBtn: document.getElementById("pauseSiteBtn"),
    resStatsText: document.getElementById("resStatsText"),
    researchLogList: document.getElementById("researchLogList"),
    fpCountText: document.getElementById("fpCountText"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    clearLogBtn: document.getElementById("clearLogBtn"),
    clearConfirmBox: document.getElementById("clearConfirmBox"),
    cancelClearBtn: document.getElementById("cancelClearBtn"),
    confirmClearBtn: document.getElementById("confirmClearBtn"),
    toggleOverlays: document.getElementById("toggleOverlays"),
    toggleResearcher: document.getElementById("toggleResearcher"),
    sensitivitySelect: document.getElementById("sensitivitySelect"),
    toast: document.getElementById("toast"),
  };

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    setTimeout(() => els.toast.classList.add("hidden"), 2600);
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Tab switching
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      document.querySelectorAll(".tab").forEach((t) => {
        t.classList.toggle("active", t === btn);
        t.setAttribute("aria-selected", t === btn ? "true" : "false");
      });
      document.querySelectorAll(".panel").forEach((p) => {
        p.classList.toggle("active", p.id === `panel-${target}`);
      });
      if (target === "researcher") renderResearcherTab();
    });
  });

  function setRestrictedState() {
    isRestricted = true;
    els.statusPill.textContent = "Restricted";
    els.statusPill.className = "pill pill-restricted";
    els.summaryBanner.className = "banner banner-muted";
    els.bannerTitle.textContent = "i  Cannot Scan Browser Page";
    els.bannerMeta.textContent =
      "Chrome restricts extensions on chrome://, edge://, and Web Store pages. Visit any http/https page to scan.";
    els.findingsList.innerHTML =
      '<div class="empty-state">Open any website (or the local Dark Pattern Test Sandbox) to see real-time detection.</div>';
    els.pauseSiteBtn.disabled = true;
    els.openMissedBtn.disabled = true;
  }

  function renderDetections(data) {
    const findings = data.findings || [];
    els.tabCount.textContent = String(findings.length);
    els.restoreBtn.classList.toggle("hidden", !(data.dismissedCount > 0));

    if (data.state === "PAUSED") {
      isPaused = true;
      els.statusPill.textContent = "Paused";
      els.statusPill.className = "pill pill-paused";
      els.pauseSiteBtn.textContent = "Resume Site";
      els.summaryBanner.className = "banner banner-muted";
      els.bannerTitle.textContent = "Scanning Paused on This Site";
      els.bannerMeta.textContent = `${data.domain} is muted. Click "Resume Site" anytime.`;
      els.findingsList.innerHTML =
        '<div class="empty-state">No warnings will appear on this domain while paused.</div>';
      return;
    }

    isPaused = false;
    els.statusPill.textContent = "Active";
    els.statusPill.className = "pill pill-active";
    els.pauseSiteBtn.textContent = "Pause Site";

    if (findings.length === 0) {
      els.summaryBanner.className = "banner banner-clean";
      els.bannerTitle.textContent = "✓  No Dark Patterns Detected";
      els.bannerMeta.textContent = `${data.domain} • Clean scan (${data.scanMs || 1} ms) • Zero overlays shown`;
      els.findingsList.innerHTML =
        '<div class="empty-state">This page appears transparent. Spotted something deceptive we missed? Use <strong>+ Report Missed</strong> below.</div>';
      return;
    }

    els.summaryBanner.className = "banner banner-warn";
    els.bannerTitle.textContent = `!  ${findings.length} Deceptive Pattern${findings.length > 1 ? "s" : ""} Found`;
    els.bannerMeta.textContent = `${data.domain} • 100% local scan (${data.scanMs || 1} ms)`;

    els.findingsList.innerHTML = findings
      .map(
        (f) => `
      <article class="card">
        <div class="card-top">
          <span class="sev-badge sev-${f.severity}">${f.icon} ${f.severityLabel} • ${Math.round(f.confidence * 100)}%</span>
          <div>
            ${f.canUncheck ? `<button type="button" class="link-btn" data-uncheck="${f.id}">Uncheck Safely</button>` : ""}
            <button type="button" class="link-btn" data-locate="${f.id}">Locate →</button>
          </div>
        </div>
        <div class="card-title">${escapeHtml(f.name)}</div>
        <div class="card-snippet">"${escapeHtml(f.snippet)}"</div>
        <div class="card-safe"><strong>Safer action:</strong> ${escapeHtml(f.saferAction)}</div>
      </article>
    `
      )
      .join("");

    els.findingsList.querySelectorAll("[data-locate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chrome.tabs.sendMessage(activeTab.id, { type: "LOCATE_ITEM", id: btn.dataset.locate });
      });
    });

    els.findingsList.querySelectorAll("[data-uncheck]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chrome.tabs.sendMessage(activeTab.id, { type: "UNCHECK_ITEM", id: btn.dataset.uncheck }, () => {
          setTimeout(refreshState, 200);
        });
      });
    });
  }

  function renderResearcherTab() {
    chrome.storage.local.get(["researchLog", "falsePositives", "missedReports"], (data) => {
      const log = Array.isArray(data.researchLog) ? data.researchLog : [];
      const fps = Array.isArray(data.falsePositives) ? data.falsePositives : [];
      const missed = Array.isArray(data.missedReports) ? data.missedReports : [];
      const uniqueSites = new Set(log.map((x) => x.domain)).size;

      els.resStatsText.textContent = `${log.length} examples • ${uniqueSites} site${uniqueSites === 1 ? "" : "s"}`;
      els.fpCountText.textContent = `${fps.length} false positives • ${missed.length} missed reports`;

      if (log.length === 0) {
        els.researchLogList.innerHTML =
          '<div class="empty-state">Browse pages with Researcher Auto-Logging enabled to collect structured dark-pattern examples.</div>';
        return;
      }

      els.researchLogList.innerHTML = log
        .slice(0, 25)
        .map(
          (item) => `
        <div class="card">
          <div class="card-top">
            <span class="sev-badge sev-${item.severity}">${escapeHtml(item.categoryName)}</span>
            <span class="hint">${Math.round((item.confidence || 0.8) * 100)}%</span>
          </div>
          <div class="card-snippet">"${escapeHtml(item.snippet)}"</div>
          <div class="hint" style="margin-top:4px;margin-bottom:0;">${escapeHtml(item.domain)} • ${new Date(item.capturedAt).toLocaleTimeString()}</div>
        </div>
      `
        )
        .join("");
    });
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function toCsv(rows) {
    const headers = ["capturedAt", "domain", "url", "category", "categoryName", "severity", "confidence", "method", "snippet"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
  }

  els.exportJsonBtn.addEventListener("click", () => {
    chrome.storage.local.get(["researchLog", "falsePositives", "missedReports"], (data) => {
      const payload = {
        exportedAt: new Date().toISOString(),
        tool: "Dark Pattern Detector v1.0.0",
        detections: data.researchLog || [],
        falsePositives: data.falsePositives || [],
        missedReports: data.missedReports || [],
      };
      downloadFile("dark-patterns-dataset.json", JSON.stringify(payload, null, 2), "application/json");
      showToast("Exported dataset as JSON!");
    });
  });

  els.exportCsvBtn.addEventListener("click", () => {
    chrome.storage.local.get(["researchLog"], (data) => {
      const rows = data.researchLog || [];
      downloadFile("dark-patterns-dataset.csv", toCsv(rows), "text/csv;charset=utf-8");
      showToast("Exported dataset as CSV!");
    });
  });

  els.clearLogBtn.addEventListener("click", () => els.clearConfirmBox.classList.remove("hidden"));
  els.cancelClearBtn.addEventListener("click", () => els.clearConfirmBox.classList.add("hidden"));
  els.confirmClearBtn.addEventListener("click", () => {
    chrome.storage.local.set({ researchLog: [] }, () => {
      els.clearConfirmBox.classList.add("hidden");
      renderResearcherTab();
      showToast("Researcher log cleared.");
    });
  });

  // Report Missed Pattern Form
  els.openMissedBtn.addEventListener("click", () => {
    els.reportMissedBox.classList.remove("hidden");
    els.missedNotes.focus();
  });
  els.cancelMissedBtn.addEventListener("click", () => els.reportMissedBox.classList.add("hidden"));
  els.submitMissedBtn.addEventListener("click", () => {
    const notes = els.missedNotes.value.trim();
    if (!notes) {
      showToast("Please describe the missed pattern first.");
      els.missedNotes.focus();
      return;
    }
    chrome.storage.local.get(["missedReports"], (data) => {
      const list = Array.isArray(data.missedReports) ? data.missedReports : [];
      list.unshift({
        url: currentUrl,
        domain: currentDomain,
        category: els.missedCategory.value,
        notes,
        reportedAt: new Date().toISOString(),
      });
      chrome.storage.local.set({ missedReports: list.slice(0, 200) }, () => {
        els.missedNotes.value = "";
        els.reportMissedBox.classList.add("hidden");
        showToast("Missed pattern saved locally!");
      });
    });
  });

  // Restore dismissed
  els.restoreBtn.addEventListener("click", () => {
    if (!activeTab) return;
    chrome.tabs.sendMessage(activeTab.id, { type: "RESTORE_DISMISSED" }, () => {
      setTimeout(refreshState, 200);
    });
  });

  // Pause / Resume site
  els.pauseSiteBtn.addEventListener("click", () => {
    if (isRestricted || !currentDomain) return;
    chrome.storage.local.get(["pausedDomains"], (data) => {
      const set = new Set(Array.isArray(data.pausedDomains) ? data.pausedDomains : []);
      if (isPaused) set.delete(currentDomain);
      else set.add(currentDomain);
      chrome.storage.local.set({ pausedDomains: [...set] }, () => {
        chrome.tabs.sendMessage(activeTab.id, { type: "RESCAN" }, () => {
          setTimeout(refreshState, 250);
        });
      });
    });
  });

  // Settings bindings
  function initSettings() {
    chrome.storage.local.get(["showOverlays", "researcherMode", "sensitivity"], (data) => {
      els.toggleOverlays.checked = data.showOverlays !== false;
      els.toggleResearcher.checked = data.researcherMode !== false;
      els.sensitivitySelect.value = data.sensitivity || "medium";
    });

    const saveAndRescan = () => {
      chrome.storage.local.set(
        {
          showOverlays: els.toggleOverlays.checked,
          researcherMode: els.toggleResearcher.checked,
          sensitivity: els.sensitivitySelect.value,
        },
        () => {
          showToast("Settings updated.");
          if (activeTab && !isRestricted) {
            chrome.tabs.sendMessage(activeTab.id, { type: "RESCAN" }, () => {
              void chrome.runtime.lastError;
              setTimeout(refreshState, 250);
            });
          }
        }
      );
    };

    els.toggleOverlays.addEventListener("change", saveAndRescan);
    els.toggleResearcher.addEventListener("change", saveAndRescan);
    els.sensitivitySelect.addEventListener("change", saveAndRescan);
  }

  function refreshState() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      activeTab = tabs[0];
      if (!activeTab || !activeTab.url) return setRestrictedState();
      currentUrl = activeTab.url;
      if (/^(chrome|edge|about|chrome-extension|devtools):/i.test(currentUrl) || currentUrl.includes("chromewebstore.google.com")) {
        return setRestrictedState();
      }
      try {
        currentDomain = new URL(currentUrl).hostname || "local-file";
      } catch {
        currentDomain = "local-file";
      }

      chrome.tabs.sendMessage(activeTab.id, { type: "GET_STATE" }, (res) => {
        if (chrome.runtime.lastError || !res) {
          // Tab was likely already open before extension reload — inject content scripts on demand!
          if (chrome.scripting && /^https?:/i.test(currentUrl)) {
            els.bannerTitle.textContent = "Scanning page…";
            els.bannerMeta.textContent = `Injecting local scanner into ${currentDomain}…`;
            chrome.scripting.executeScript(
              {
                target: { tabId: activeTab.id },
                files: [
                  "src/shared/catalogue.js",
                  "src/shared/state-machine.js",
                  "src/engine/classifier.js",
                  "src/engine/detector.js",
                  "src/content/content.js",
                ],
              },
              () => {
                if (chrome.runtime.lastError) {
                  setRestrictedState();
                  return;
                }
                setTimeout(() => {
                  chrome.tabs.sendMessage(activeTab.id, { type: "GET_STATE" }, (res2) => {
                    if (chrome.runtime.lastError || !res2) {
                      setRestrictedState();
                      return;
                    }
                    renderDetections(res2);
                  });
                }, 450);
              }
            );
            return;
          }
          setRestrictedState();
          return;
        }
        renderDetections(res);
      });
    });
  }

  initSettings();
  refreshState();
})();
