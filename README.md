# Dark Pattern Detector — Chrome Extension (HCI Project 35)

A privacy-first, 100% offline **Chrome Manifest V3 browser extension** that detects deceptive UI/UX patterns (*dark patterns*) in real time, explains them in plain language through non-intrusive **WCAG 2.2 AA** Shadow-DOM warnings, offers safer actions (including 1-click uncheck for pre-ticked add-ons), lets users report errors, and exports structured datasets for UX/HCI researchers.

* **Author:** Abdullah Shakir (`bsef23m526@pucit.edu.pk`)
* **Course:** Human-Computer Interaction (Final-Year BSSE)
* **Figma Prototypes (Low-Fi & Hi-Fi):** https://www.figma.com/design/1ztmBl7zKEjxiX69P7nxCY
* **Jira Project:** `DAR` (`fyp-63.atlassian.net`)

---

## Detected Dark Patterns (All 6 Categories)
1. **Fake Urgency / Scarcity** — Resettable checkout countdown timers & artificial low-stock / viewer claims.
2. **Hidden Costs (Drip Pricing)** — Late-stage convenience, handling, service, or protection fees at checkout.
3. **Forced Continuity / Hard-to-Cancel** — Auto-renewing free trials & phone-only/retention-team cancellation traps.
4. **Manipulative Cookie Banners** — Asymmetric consent dialogs pushing "Accept All" while hiding/omitting "Reject All".
5. **Confirmshaming** — Guilt-tripping opt-out wording detected via rules + offline Multinomial Naive Bayes JS classifier.
6. **Pre-Ticked Boxes** — Pre-selected paid add-ons (insurance, warranty) or marketing opt-ins with a **1-click Uncheck Safely** helper.

---

## Quick Start (Load Extension in Chrome)
1. Open `chrome://extensions/` and toggle **Developer mode** ON.
2. Click **Load unpacked** and select the [`extension/`](./extension) directory.
3. Enable **"Allow access to file URLs"** in the extension's Details page to test the local sandbox.
4. Open [`sandbox/checkout-demo.html`](./sandbox/checkout-demo.html) to see live detections across all 6 categories, and [`sandbox/clean-store.html`](./sandbox/clean-store.html) to verify zero overlays on clean pages.

---

## Run Automated Benchmark & STN Tests
```bash
node tests/benchmark.js
```
Latest verified result on `dataset/labelled-dark-patterns.json` (60 samples: 42 deceptive + 18 clean/hard-negative controls):
* **STN State Machine Unit Tests:** 10 / 10 Passed
* **Precision:** 92.1% | **Recall:** 83.3% | **F1-Score:** 87.5% | **Accuracy:** 83.3% (`TP=35, FP=3, TN=15, FN=7`)

---

## Repository Structure
```text
DarkPatternDetector/
├── extension/                  # Loadable Chrome Manifest V3 extension
│   ├── manifest.json
│   ├── icons/                  # 16px, 48px, 128px PNG shield icons
│   └── src/
│       ├── shared/             # Catalogue metadata & STN finite state machine
│       ├── engine/             # Offline Naive Bayes classifier & hybrid detector
│       ├── content/            # Shadow-DOM WCAG badges, tooltips & MutationObserver
│       ├── background/         # Manifest V3 service worker (badge & researcher log)
│       └── popup/              # WCAG AA Popup Dashboard (Detections, Researcher, Settings)
├── sandbox/                    # Local test websites (dark-pattern checkout + clean control)
├── dataset/                    # 42-sample labelled dark-pattern benchmark dataset
├── tests/                      # Automated STN tests + Precision/Recall benchmark runner
└── docs/                       # Complete HCI Lifecycle Documentation
    ├── 01-dark-pattern-catalogue.md
    ├── 02-user-research.md
    ├── 03-requirements.md
    ├── 04-design-and-architecture.md
    ├── 05-evaluation-plan-and-results.md
    ├── 06-user-manual.md
    └── 07-final-report-and-presentation.md
```
