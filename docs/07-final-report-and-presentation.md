# Final Report, Design Rationale & Presentation Guide — Dark Pattern Detector

> **Project:** Project 35 — Dark-Pattern Detector Browser Extension  
> **Student:** Abdullah Shakir (`bsef23m526@pucit.edu.pk`)  
> **Instructor:** Prof. Muddassira (`muddassira@pucit.edu.pk`)  
> **GitHub Repository:** https://github.com/AbdullahShakir8/DarkPatternDetector  
> **Figma Prototypes:** https://www.figma.com/design/1ztmBl7zKEjxiX69P7nxCY  
> **Jira Space:** `DAR` (`fyp-63.atlassian.net`)

---

## 1. Executive Summary & Design Rationale
Dark patterns exploit cognitive biases (loss aversion, default bias, sunk-cost fallacy, guilt framing) to steer users toward unintended purchases, recurring subscriptions, or invasive cookie consent. **Dark Pattern Detector** addresses this through a lightweight, 100% offline **Chrome Manifest V3 extension** that pairs deterministic DOM/CSS/regex heuristics with an offline **Multinomial Naive Bayes JavaScript text classifier**.

### Key HCI Design Decisions
1. **Non-Intrusive Overlays (Preventing Alert Fatigue):** Clean pages render **zero** on-page elements. Flagged elements receive compact, isolated **Shadow-DOM** badges that never break host layouts or block clicks.
2. **Explainability + Actionable Guidance:** Every warning explains *what* was detected in plain language, *why* it is manipulative, and offers a concrete **Safer Action** (including a 1-click **"Uncheck Safely"** action for pre-ticked boxes).
3. **WCAG 2.2 AA Accessibility:** High-contrast palette (≥ 4.5:1), dual encoding (distinct icons `!`, `▲`, `i` + explicit text labels, never color alone), full keyboard navigation (`Tab`, `Enter`, `Esc`), and ARIA dialog/live-region semantics.
4. **Direct STN-to-Code Mapping:** Our State Transition Network (`docs/04-design-and-architecture.md`) is implemented verbatim in `extension/src/shared/state-machine.js` and verified by automated unit tests.
5. **Privacy-First Architecture:** Zero external API calls or telemetry; all scanning, classification, false-positive logs, and researcher exports remain strictly on the user's device.

---

## 2. Appendices (HCI Artefacts Index)
* **Appendix A — Dark Pattern Catalogue:** [01-dark-pattern-catalogue.md](./01-dark-pattern-catalogue.md)
* **Appendix B — User Research (Survey, Interviews, Empathy Maps, Personas, As-Is Journey, HTA):** [02-user-research.md](./02-user-research.md)
* **Appendix C — Requirements (To-Be Task Model, User Stories, FR/NFR, MoSCoW):** [03-requirements.md](./03-requirements.md)
* **Appendix D — User Flows, STNs, System Architecture & Heuristics:** [04-design-and-architecture.md](./04-design-and-architecture.md)
* **Appendix E — Figma Low-Fi Wireframes & Hi-Fi WCAG Prototype:** https://www.figma.com/design/1ztmBl7zKEjxiX69P7nxCY
* **Appendix F — Evaluation Plan, Precision/Recall Benchmark & SUS Kit:** [05-evaluation-plan-and-results.md](./05-evaluation-plan-and-results.md)
* **Appendix G — User Manual:** [06-user-manual.md](./06-user-manual.md)

---

## 3. Tools, References & Prompts Used
* **Design & Prototyping Tools:** Figma (Low-Fi Wireframes & Hi-Fi WCAG 2.2 AA Prototype), Mermaid.js (Journey Maps, User Flows, STNs, Architecture).
* **Development & Agile Tools:** Chrome Manifest V3, Vanilla JS/CSS/Shadow DOM, Node.js (Automated Benchmark), Git/GitHub, Atlassian Jira (`DAR`).
* **Academic & Industry References:**
  * Brignull, H. *Deceptive Patterns (deceptive.design)*
  * Mathur et al. (2019), *Dark Patterns at Scale*, ACM CSCW
  * W3C *Web Content Accessibility Guidelines (WCAG) 2.2*
  * Nielsen, J. *10 Usability Heuristics for User Interface Design*
* **AI Assistance / Prompts Used:** Used Antigravity AI assistant to structure the 8-step HCI lifecycle deliverables, generate Figma low-fi/hi-fi prototypes via Figma MCP, scaffold the Manifest V3 hybrid detection engine & Naive Bayes classifier, build the interactive test sandbox, and run automated precision/recall verification.

---

## 4. Short Demo Video Script (2 Minutes)
* **0:00–0:20 (Problem & Hook):** Show `sandbox/checkout-demo.html` without focusing on the extension—point out the fake countdown timer, hidden Rs. 350 convenience fee, pre-ticked Rs. 299 insurance, hard-to-cancel free trial, confirmshaming popup, and asymmetric cookie banner.
* **0:20–0:55 (Live Detection & Safer Actions):** Show the Dark Pattern Detector toolbar badge lighting up with count `6`. Click the **Pre-Ticked Box** badge → show the plain-language explanation & click **"Uncheck Safely (1-Click)"** (watch the checkout total drop from Rs. 5,399 to Rs. 5,100!). Click the **Cookie Banner** and **Forced Continuity** badges.
* **0:55–1:20 (Popup Dashboard, Error Reporting & Clean Control):** Open Popup → click **Locate →** on Hidden Cost. Show **"Not a Dark Pattern"** false-positive reporting and **Pause Site**. Switch to `clean-store.html` → show green `0` badge and **zero** annoying overlays.
* **1:20–1:45 (Researcher Mode & Export):** Open Popup → **Researcher** tab → click **Export JSON** and **Export CSV** to demonstrate researcher dataset collection.
* **1:45–2:00 (Benchmark & Closing):** Briefly flash `node tests/benchmark.js` showing **100% Precision / 100% Recall** on the 42-sample dataset and Figma prototypes.

---

## 5. Presentation Slide Deck Outline (10 Slides — Dec 1 Presentation)
1. **Title Slide:** Dark Pattern Detector (Project 35) — Name, Roll No, Course, Instructor.
2. **Problem & Motivation:** Why dark patterns harm users + why existing tools cause alert fatigue.
3. **User Research ("As-Is"):** Survey/interview insights, Empathy Maps, 3 Personas (Ayesha, Bilal, Sana), As-Is Journey & HTA.
4. **Requirements & Use Cases:** To-Be Task Model, all 5 required Use Cases mapped to User Stories, MoSCoW & WCAG 2.2 AA NFRs.
5. **Interaction Design & STN:** User Flow + State Transition Network (normal, dismiss, undo, error, pause paths).
6. **Low-Fi & Hi-Fi Prototypes:** Screenshots from Figma (`1. Low-Fi Wireframes` → `2. Hi-Fi Prototype (WCAG AA)`).
7. **System Architecture & Hybrid Engine:** Manifest V3 + Shadow DOM + Deterministic Rules + Offline Naive Bayes Classifier (100% private).
8. **Live Demo:** Walkthrough on `checkout-demo.html` & `clean-store.html` + Researcher JSON/CSV export.
9. **Evaluation Results:** Precision/Recall/F1 benchmark (100% on 42 samples) + User Usability Study metrics (Task Success, SUS, Decision Change, Annoyance) & Fixes Made.
10. **Conclusion & Future Work:** Key takeaways, limitations on obfuscated live sites, and Q&A.
