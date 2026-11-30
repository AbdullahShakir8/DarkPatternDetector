# Step 2: Requirements Definition — Dark Pattern Detector

> **Lifecycle Step:** Step 2 (Define Requirements)  
> **Traceability:** Every requirement and user story traces directly back to the pain points and HTA tasks in [02-user-research.md](./02-user-research.md) and the 5 required project use cases.

---

## 1. To-Be Task Model (Improved, Shorter Task Structure)

**Goal 0:** Browse, shop, and sign up safely with automatic dark-pattern awareness and zero browsing disruption.

* **1. Automatic Passive Scanning (System)**
  * 1.1 Extension silently scans page DOM & text on load and dynamic DOM updates (SPA/popups).
  * 1.2 If page is clean → Toolbar icon shows subtle green `0`; **no on-page UI appears** (zero annoyance).
  * 1.3 If dark patterns are found → Toolbar badge shows count; subtle non-blocking indicator badge attaches near each flagged element.
* **2. Inspect Warning & Take Safer Action (User)**
  * 2.1 User glances at subtle in-page badge or clicks toolbar Popup to see summary.
  * 2.2 User hovers/clicks badge → Accessible tooltip explains **what pattern was detected**, **why it is manipulative**, and **recommended safer action** (with 1-click "Uncheck" helper for pre-ticked boxes or "Scroll to element" from Popup).
  * 2.3 User takes safer action, dismisses the warning, or mutes alerts for the current domain.
* **3. Report Detection Errors (User)**
  * 3.1 User clicks **"Report False Positive"** on a tooltip or **"Report Missed Pattern"** in the Popup.
  * 3.2 Report is stored locally (and exportable) to improve rules & compute precision/recall.
* **4. Export Evidence (Researcher)**
  * 4.1 Researcher opens Popup → **Researcher Mode** → clicks **Export JSON** or **Export CSV** containing URL, category, confidence, snippet, and timestamp.

---

## 2. To-Be User Journey Map (Persona: Ayesha — With Dark Pattern Detector)

```mermaid
journey
    title To-Be Journey: Online Checkout With Dark Pattern Detector
    section Landing & Browsing
      Cookie banner appears; subtle badge flags "Manipulative Cookie Banner": 4: Ayesha
      Tooltip guides her to "Manage Preferences -> Reject All": 5: Ayesha
      Checkout countdown flagged as "Likely Fake Urgency": 5: Ayesha
    section Cart & Checkout
      Pre-ticked "Rs. 299 Insurance" badged with 1-click Uncheck: 5: Ayesha
      Confirmshaming popup explained calmly; Ayesha closes it confidently: 5: Ayesha
    section Payment & Control
      Hidden "Rs. 350 Convenience Fee" highlighted before Pay button: 5: Ayesha
      Ayesha makes an informed decision without feeling tricked or annoyed: 5: Ayesha
```

---

## 3. User Stories (Mapped to All 5 Required Use Cases + Core Controls)

| Story ID | Use Case / Pain Point | User Story | Acceptance Criteria |
| :--- | :--- | :--- | :--- |
| **US-01** | *UC1: Spotting a fake countdown timer at checkout* | As an online shopper (Ayesha), I want to be warned when a checkout page displays a fake or resettable countdown timer or urgency claim so that I don't rush into an impulsive purchase. | Countdown/scarcity elements are detected, badged without blocking content, and tooltip advises pausing/reloading to verify. |
| **US-02** | *UC2: Flagging hidden fees before payment* | As an online shopper (Ayesha), I want unexpected surcharges (convenience, handling, protection fees) highlighted before I click Pay so that I see the true total cost. | Checkout fee line-items are flagged with high-severity icon + text badge and a clear explanation before payment submission. |
| **US-03** | *UC3: Warning about a subscription that is hard to cancel* | As a subscription user (Bilal), I want to be alerted when a free trial auto-renews or requires calling support to cancel so that I avoid unwanted recurring charges. | Auto-renewal fine print and cancel-friction phrases trigger a clear warning explaining the renewal trap and safer action. |
| **US-04** | *UC4: Highlighting a manipulative cookie banner* | As a privacy-conscious user (Ayesha), I want asymmetric cookie banners (bright "Accept All", hidden "Reject") flagged so that I can avoid accidentally giving away my data. | Cookie dialogs lacking an equal "Reject All" button or using visual asymmetry are flagged with guidance to reject non-essential cookies. |
| **US-05** | *UC5: Helping researchers collect examples of dark patterns* | As an HCI researcher (Sana), I want to log and export detected dark patterns (URL, category, text snippet, confidence, timestamp) as JSON or CSV so that I can build a structured dataset quickly. | Researcher tab in Popup displays session/history log and downloads valid JSON and CSV files in one click. |
| **US-06** | *Confirmshaming & Pre-ticked Boxes* | As a user filling out forms, I want guilt-tripping opt-out links and pre-ticked add-on checkboxes flagged so that I don't accidentally opt into paid extras or spam. | Confirmshaming text (via rules + JS classifier) and pre-ticked opt-in boxes are flagged; pre-ticked boxes offer a 1-click "Uncheck safely" button. |
| **US-07** | *Error Reporting & Trust* | As a user, I want to report false positives or missed dark patterns directly from the warning or popup so that detection accuracy improves and I can dismiss wrong alerts. | Every warning tooltip has a "Not a dark pattern" (false positive) button; Popup has "Report missed pattern" form stored locally. |
| **US-08** | *Non-Intrusiveness & Control* | As a user, I want to mute warnings per website, toggle highlights on/off, and adjust sensitivity so that the extension never annoys me. | Per-domain pause toggle, global highlight toggle, and sensitivity selector (Low/Medium/High) persist via `chrome.storage.local`. |

---

## 4. Functional Requirements
* **FR-01 (DOM & Text Scanning):** Extension shall automatically scan loaded webpages and dynamically injected DOM elements (via debounced `MutationObserver`).
* **FR-02 (Hybrid Detection Engine):** Detection shall combine deterministic DOM/CSS/regex rules with an offline lightweight JavaScript Naive Bayes / n-gram text classifier for ambiguous phrasing (confirmshaming, forced continuity).
* **FR-03 (Six Pattern Categories):** System shall detect Fake Urgency/Scarcity, Hidden Costs, Forced Continuity/Hard-to-Cancel, Manipulative Cookie Banners, Confirmshaming, and Pre-Ticked Boxes.
* **FR-04 (Non-Intrusive In-Page Indicators):** Flagged elements shall receive a subtle outline and small Shadow-DOM badge (isolated from page CSS) that never blocks clicking or page layout.
* **FR-05 (Explainable Tooltip + Safer Action):** Clicking or focusing a badge shall display an accessible popover showing: pattern category, severity, confidence, plain-language explanation, safer action, "Dismiss", and "Report False Positive".
* **FR-06 (Toolbar Popup Dashboard):** Clicking the extension icon shall display: page risk summary, list of detected items (click to scroll & pulse element), per-site pause toggle, sensitivity setting, "Report Missed Pattern", and "Researcher Export (JSON/CSV)".
* **FR-07 (Graceful Failure Handling):** Extension shall safely ignore restricted browser URLs (`chrome://`, `edge://`, Chrome Web Store) and display a clear informational state in the Popup instead of throwing errors.

---

## 5. Non-Functional Requirements
* **NFR-01 (Accessibility — WCAG 2.2 AA):**
  * Minimum text contrast ratio ≥ 4.5:1 (≥ 3:1 for UI components/borders).
  * Never convey severity by color alone — always pair color with distinct icons and explicit text labels (`High`, `Medium`, `Low`).
  * Full keyboard operability (`Tab`, `Enter`, `Space`, `Escape` to close tooltips) and `aria-label` / `role="dialog"` / `aria-live="polite"` semantics.
* **NFR-02 (Performance):** Initial page scan must complete in **< 150 ms** on typical e-commerce pages; `MutationObserver` re-scans must be debounced (≥ 400 ms) to prevent UI jank.
* **NFR-03 (Privacy-First):** 100% of scanning and classification runs **locally in the browser**. Zero page content, URLs, or personal data are transmitted to external servers.
* **NFR-04 (Non-Intrusiveness):** No modal popups blocking page interaction; zero overlays rendered on clean pages; all badges rendered inside an isolated Shadow DOM so host website styles never break.
* **NFR-05 (Maintainability & Compatibility):** Built on Chrome **Manifest V3** (compatible with Chrome, Edge, Brave) with modular pure-JS detection engine testable in Node.js.

---

## 6. MoSCoW Prioritised Feature List

| Priority | Features |
| :--- | :--- |
| **Must Have** | Manifest V3 extension; Hybrid rule + offline JS classifier engine; All 6 dark pattern detectors; Subtle Shadow-DOM in-page badges + accessible tooltip with plain-language explanation & safer action; Toolbar Popup summary; False-positive / missed-pattern reporting; Researcher JSON/CSV export; Per-site pause toggle; Graceful handling of restricted pages. |
| **Should Have** | 1-click "Uncheck safely" helper for pre-ticked boxes; Click-to-scroll from Popup to flagged element; Sensitivity slider (Low / Medium / High); Session history log for researchers; Resettable countdown timer check. |
| **Could Have** | Dark/Light theme sync in Popup; Screenshot capture button for researchers (`chrome.tabs.captureVisibleTab`); Domain-level dark pattern score history. |
| **Won't Have (This Semester)** | Cloud sync / central backend server (intentionally excluded for privacy-first architecture); Automatic payment blocking (violates user control heuristic). |
