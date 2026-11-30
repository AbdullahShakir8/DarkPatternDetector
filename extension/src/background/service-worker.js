/**
 * Dark Pattern Detector — Background Service Worker (Manifest V3)
 * Updates toolbar badge status per tab and appends detections to Researcher Log.
 */
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["sensitivity"], (data) => {
    if (!data.sensitivity) {
      chrome.storage.local.set({
        sensitivity: "medium",
        showOverlays: true,
        researcherMode: true,
        pausedDomains: [],
        researchLog: [],
        falsePositives: [],
        missedReports: [],
      });
    }
  });
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type !== "SCAN_RESULT" || !sender.tab?.id) return;

  const tabId = sender.tab.id;
  const { state, count, url, domain, findings } = msg.payload;

  if (state === "PAUSED") {
    chrome.action.setBadgeText({ tabId, text: "OFF" });
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#64748b" });
    return;
  }

  if (state === "SCAN_ERROR") {
    chrome.action.setBadgeText({ tabId, text: "!" });
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#dc2626" });
    return;
  }

  if (count > 0) {
    chrome.action.setBadgeText({ tabId, text: String(count) });
    const hasHigh = findings.some((f) => f.severity === "high");
    chrome.action.setBadgeBackgroundColor({
      tabId,
      color: hasHigh ? "#b91c1c" : "#d97706",
    });

    // Append to Researcher Log if enabled
    chrome.storage.local.get(["researcherMode", "researchLog"], (data) => {
      if (data.researcherMode === false) return;
      const log = Array.isArray(data.researchLog) ? data.researchLog : [];
      const existingKeys = new Set(log.map((e) => `${e.url}::${e.category}::${e.snippet}`));

      let added = false;
      for (const f of findings) {
        const key = `${url}::${f.category}::${f.snippet}`;
        if (!existingKeys.has(key)) {
          log.unshift({
            url,
            domain,
            category: f.category,
            categoryName: f.name,
            severity: f.severity,
            confidence: f.confidence,
            method: f.method,
            snippet: f.snippet,
            capturedAt: new Date().toISOString(),
          });
          existingKeys.add(key);
          added = true;
        }
      }
      if (added) {
        chrome.storage.local.set({ researchLog: log.slice(0, 500) });
      }
    });
  } else {
    chrome.action.setBadgeText({ tabId, text: "0" });
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#059669" });
  }
});
