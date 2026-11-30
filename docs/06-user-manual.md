# User Manual — Dark Pattern Detector (v1.0.0)

## 1. Overview
**Dark Pattern Detector** is a privacy-first Chrome/Edge browser extension that automatically detects deceptive UI designs (*dark patterns*) as you browse, explains why they are manipulative in plain language, suggests safer actions, and lets researchers export labelled datasets—**100% locally on your device**.

---

## 2. Installation (Chrome / Edge / Brave)
1. Download or clone the repository:
   ```bash
   git clone https://github.com/AbdullahShakir8/DarkPatternDetector.git
   ```
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the `DarkPatternDetector/extension` folder.
5. *(Optional for local file testing)* Click **Details** on Dark Pattern Detector and enable **"Allow access to file URLs"** so you can test the local sandbox (`sandbox/checkout-demo.html`).
6. Pin **Dark Pattern Detector** to your browser toolbar for quick access.

---

## 3. Using Dark Pattern Detector

### 3.1 Automatic Passive Scanning
* Visit any website (or open `sandbox/checkout-demo.html`).
* **Clean Page:** The toolbar icon shows a green `0`. Zero overlays appear on the page.
* **Dark Patterns Found:** The toolbar icon shows the count in amber/red, and subtle dashed outlines + compact badges (`! Hidden Cost`, `▲ Fake Urgency`, etc.) appear next to flagged elements.

### 3.2 Inspecting Warnings & Taking Safer Actions
1. Click (or `Tab` + `Enter`) any in-page badge to open the accessible explanation tooltip.
2. Read **Why this is flagged** and the highlighted **Safer Action**.
3. For **Pre-Ticked Boxes**, click **Uncheck Safely (1-Click)** to uncheck the add-on immediately.
4. Click **Dismiss** to hide a warning (you can restore dismissed warnings anytime from the Popup), or press `Esc` to close the tooltip.
5. If a warning is incorrect, click **Not a Dark Pattern** to log a false positive locally and hide the badge.

### 3.3 Toolbar Popup Dashboard
Click the Dark Pattern Detector shield icon in Chrome's toolbar to open the dashboard:
* **Detections Tab:** View all active warnings on the current page, click **Locate →** to scroll directly to an element, or click **+ Report Missed** to log a dark pattern the extension didn't catch.
* **Researcher Tab:** View automatically collected examples across websites and click **Export JSON** or **Export CSV** to download your dataset. Click **Clear Log** (with safety confirmation) to reset.
* **Settings Tab:** Toggle in-page badges on/off, toggle Researcher Auto-Logging, or change Detection Sensitivity (`Low`, `Medium`, `High`).
* **Pause Site:** Temporarily mute scanning and overlays on the current domain.

---

## 4. Accessibility & Keyboard Shortcuts
* `Tab` / `Shift+Tab`: Navigate between in-page badges and tooltip controls.
* `Enter` / `Space`: Open a badge tooltip or activate a button.
* `Escape`: Close any open in-page warning tooltip immediately.
* All UI elements meet **WCAG 2.2 AA** contrast (≥ 4.5:1) and encode severity with **icon + text** (never color alone).

---

## 5. Troubleshooting
* **Popup says "Cannot Scan Browser Page":** Chrome blocks extensions on internal pages (`chrome://`, `edge://`, Chrome Web Store) for security. Switch to any normal `http://` or `https://` website.
* **No badges on `sandbox/checkout-demo.html`:** Ensure **"Allow access to file URLs"** is enabled in `chrome://extensions/` → Dark Pattern Detector → Details, then reload the page.
