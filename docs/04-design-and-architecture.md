# Step 3 & 4: Interaction Design, STNs & System Architecture — Dark Pattern Detector

> **Lifecycle Steps:** Step 3 (Design — User Flows, Dialog Design with STNs, Wireframes, Prototypes) & Step 4 (Architecture & Stack)

---

## 1. User Flows (Key Tasks, Decisions, Errors & Exits)

### Flow A: Passive Scan → Inspect Warning → Take Safer Action / Report Error
```mermaid
flowchart TD
    A["User Opens Webpage"] --> B{"Supported URL?\n(http/https)"}
    B -- No --> C["Restricted Page State\n(Popup shows friendly notice)"]
    B -- Yes --> D{"Site Paused\nby User?"}
    D -- Yes --> E["Idle / Paused State\n(No scan, grey icon)"]
    D -- No --> F["Hybrid Engine Scans DOM & Text"]
    F --> G{"Dark Patterns\nFound?"}
    G -- "No (0)" --> H["Clean State\n(Green badge 0, zero overlays)"]
    G -- "Yes (>=1)" --> I["Attach Subtle Shadow-DOM Badges\n& Update Toolbar Count"]
    I --> J{"User Action"}
    J -- "Ignore & Continue" --> K["Non-blocking Browsing Continues"]
    J -- "Click/Focus Badge" --> L["Open Accessible Warning Tooltip"]
    L --> M{"Choice in Tooltip"}
    M -- "Take Safer Action\n(e.g. Uncheck Box)" --> N["Apply Helper / Guide User\n& Mark Resolved"]
    M -- "Dismiss" --> O["Hide Badge for Element\n(Undo available in Popup)"]
    M -- "Report False Positive" --> P["Log Feedback Locally\n& Hide Badge + Toast Confirm"]
    M -- "Press Esc / Click Outside" --> I
```

### Flow B: Researcher Collects & Exports Dark Pattern Examples
```mermaid
flowchart LR
    R1["Browse Target Sites"] --> R2["Extension Auto-Logs Detections\n(if Researcher Mode ON)"]
    R2 --> R3["Open Popup -> Researcher Tab"]
    R3 --> R4{"Review Captured Items"}
    R4 -- "Delete False Positive" --> R5["Remove Entry from Log"]
    R4 -- "Export Dataset" --> R6["Download JSON or CSV File"]
    R4 -- "Clear Log (with Confirm)" --> R7["Empty Log Safely"]
```

---

## 2. Dialog Design — State Transition Network (STN)

The STN formalizes every screen, mode, user event, system response, error path, cancel, undo, and confirmation state. **In Step 4, this STN maps directly to our extension's finite state machine (`src/shared/state-machine.js`).**

```mermaid
stateDiagram-v2
    [*] --> IDLE : Extension Installed / Tab Created
    IDLE --> RESTRICTED : Navigate to chrome:// or blocked URL
    IDLE --> PAUSED : Domain in pausedDomains list
    IDLE --> SCANNING : Page loaded / DOM mutated (debounced)

    RESTRICTED --> SCANNING : Navigate to http/https URL
    PAUSED --> SCANNING : User clicks "Resume on this site"

    SCANNING --> CLEAN : 0 patterns detected
    SCANNING --> FINDINGS_READY : >=1 patterns detected
    SCANNING --> SCAN_ERROR : DOM/Classifier exception (caught gracefully)

    SCAN_ERROR --> SCANNING : User clicks "Retry Scan"
    CLEAN --> SCANNING : Dynamic DOM update (e.g. popup appears)

    FINDINGS_READY --> TOOLTIP_OPEN : User clicks or presses Enter on badge
    FINDINGS_READY --> POPUP_DASHBOARD : User clicks extension toolbar icon
    FINDINGS_READY --> PAUSED : User clicks "Pause on this site"

    TOOLTIP_OPEN --> FINDINGS_READY : Press Esc / Click Close / Click Outside
    TOOLTIP_OPEN --> ACTION_APPLIED : User clicks "Uncheck Safely" / Safer Action
    TOOLTIP_OPEN --> DISMISSED_ITEM : User clicks "Dismiss"
    TOOLTIP_OPEN --> REPORT_FP_CONFIRM : User clicks "Not a Dark Pattern"

    ACTION_APPLIED --> FINDINGS_READY : Toast shown ("Action applied")
    DISMISSED_ITEM --> FINDINGS_READY : Badge hidden (Undo available in Popup)
    REPORT_FP_CONFIRM --> FINDINGS_READY : Saved to local feedback log + Toast

    POPUP_DASHBOARD --> REPORT_MISSED_FORM : User clicks "Report Missed Pattern"
    POPUP_DASHBOARD --> RESEARCHER_VIEW : User switches to "Researcher" tab
    POPUP_DASHBOARD --> SETTINGS_VIEW : User switches to "Settings" tab

    REPORT_MISSED_FORM --> POPUP_DASHBOARD : Cancel OR Submit (validated + saved)
    RESEARCHER_VIEW --> EXPORT_DONE : Click Export JSON / CSV
    RESEARCHER_VIEW --> CLEAR_CONFIRM : Click "Clear Log"
    CLEAR_CONFIRM --> RESEARCHER_VIEW : Cancel OR Confirm Clear
    EXPORT_DONE --> RESEARCHER_VIEW : Download triggered + Toast
    SETTINGS_VIEW --> SCANNING : Sensitivity changed (triggers re-scan)
```

### STN Error, Cancel, Undo & Confirmation Paths Covered
1. **Restricted Page Error (`RESTRICTED`):** Gracefully handles `chrome://`, `about:`, PDFs without crashing; explains why scanning is unavailable.
2. **Scan Exception (`SCAN_ERROR`):** Wrapped in `try/catch` with user-visible "Retry Scan" button.
3. **Cancel / Escape (`TOOLTIP_OPEN → FINDINGS_READY`, `REPORT_MISSED_FORM → POPUP_DASHBOARD`):** Every modal/tooltip supports `Escape` key and explicit Cancel.
4. **Undo (`DISMISSED_ITEM`):** Dismissed warnings can be restored via **"Restore dismissed warnings"** in the Popup.
5. **Destructive Confirmation (`CLEAR_CONFIRM`):** Clearing the Researcher Log requires explicit confirmation so collected data isn't lost accidentally.

---

## 3. System Architecture & Technology Stack

### Tech Stack
* **Platform:** Chrome / Edge Browser Extension (**Manifest V3**)
* **UI & Styling:** Vanilla HTML5, CSS3 (WCAG 2.2 AA tokens), **Shadow DOM** for isolated in-page badges/tooltips (zero CSS conflict with host websites).
* **Detection Engine (Pure JS, 100% Offline):**
  * **Rule Engine (`src/engine/rules.js`):** Deterministic DOM, CSS computed-style asymmetry, regex, and timer-mutation detectors for all 6 dark-pattern categories.
  * **Lightweight JS Classifier (`src/engine/classifier.js`):** Offline Multinomial Naive Bayes text classifier trained on curated deceptive vs. neutral UI microcopy (for Confirmshaming & Forced Continuity).
  * **Hybrid Aggregator (`src/engine/detector.js`):** Combines rule + classifier scores, deduplicates overlapping DOM nodes, and filters by user sensitivity threshold.
* **State & Storage:** `chrome.storage.local` (settings, paused domains, false-positive reports, missed-pattern reports, researcher log).
* **Testing & Benchmarking:** Node.js automated test runner (`tests/benchmark.js`) measuring Precision, Recall, and F1-score against our labelled dataset (`dataset/labelled-dark-patterns.json`).

### System Architecture Diagram
```mermaid
flowchart LR
    subgraph BrowserTab["Webpage Tab (Host DOM)"]
        DOM["Host Webpage DOM & Text"]
        CS["Content Script\n(content.js + MutationObserver)"]
        SD["Isolated Shadow DOM\n(Subtle Badges & Accessible Tooltips)"]
    end

    subgraph Engine["Offline Hybrid Detection Engine (src/engine/)"]
        RULES["DOM / CSS / Regex\nRule Engine"]
        NB["Lightweight JS\nNaive Bayes Classifier"]
        AGG["Hybrid Scorer &\nDeduplicator"]
    end

    subgraph ExtensionCore["Extension Core (Manifest V3)"]
        BG["Background Service Worker\n(Badge Counter & Messaging)"]
        SM["STN State Machine\n(state-machine.js)"]
        STORE[("chrome.storage.local\nSettings, Reports, Research Log")]
        POP["Toolbar Popup UI\n(Dashboard, Report, Researcher, Settings)"]
    end

    DOM --> CS
    CS --> RULES
    CS --> NB
    RULES --> AGG
    NB --> AGG
    AGG --> SM
    SM --> SD
    SM --> BG
    BG <--> POP
    POP <--> STORE
    CS <--> STORE
```

---

## 4. Usability Heuristics (Nielsen) & WCAG 2.2 AA Mapping

| Heuristic / Standard | How Dark Pattern Detector Satisfies It |
| :--- | :--- |
| **1. Visibility of System Status** | Toolbar icon badge shows live count (`0` green, `1+` amber/red); Popup displays scan state (`Clean`, `Warnings Found`, `Paused`, `Restricted`). |
| **2. Match Between System & Real World** | Plain-language explanations (e.g., *"Hidden Checkout Fee"*, *"Guilt-Tripping Opt-Out"*) instead of academic jargon. |
| **3. User Control & Freedom** | Dismiss individual alerts, Undo dismissed alerts, Pause per site, Escape key closes any tooltip/form. |
| **4. Consistency & Standards** | Consistent badge layout, severity icons (`!` High, `▲` Medium, `i` Low), and standard Chrome extension popup patterns. |
| **5. Error Prevention** | Confirmation prompt before clearing Researcher Log; form validation on "Report Missed Pattern". |
| **6. Recognition Rather Than Recall** | In-page badge sits directly next to the manipulative element; Popup items scroll & highlight the exact element on click. |
| **7. Flexibility & Efficiency of Use** | Keyboard shortcuts (`Tab`, `Enter`, `Esc`), sensitivity presets (`Low / Medium / High`), 1-click "Uncheck Safely" and 1-click JSON/CSV export. |
| **8. Aesthetic & Minimalist Design** | Zero overlays on clean pages; compact non-blocking badges; clean, high-contrast card UI. |
| **9. Help Users Recognize & Recover from Errors** | Friendly notices on restricted pages (`chrome://`) and Retry button if a scan fails; False-Positive button on every tooltip. |
| **10. Help & Documentation** | Built-in "Pattern Guide" link and concise micro-help inside every warning tooltip + full User Manual. |
| **WCAG 2.2 AA Accessibility** | ≥ 4.5:1 contrast ratio, icon + text (never color-only), visible focus rings, `aria-label`, `role="dialog"`, `aria-live="polite"`. |
