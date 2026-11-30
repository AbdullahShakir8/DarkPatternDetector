# Dark Pattern Catalogue — Dark Pattern Detector

> **Project:** Project 35 — Dark-Pattern Detector Browser Extension  
> **Course:** Human-Computer Interaction (Final-Year BSSE)  
> **Author:** Abdullah Shakir (`bsef23m526@pucit.edu.pk`)

---

## 1. Purpose of This Catalogue
This catalogue defines the **6 core deceptive UI/UX patterns (dark patterns)** targeted by **Dark Pattern Detector**. Each entry documents the psychological mechanism, real-world examples, observable DOM/text signals used by our hybrid detection engine, and the **safer action** recommended to users.

Taxonomy references: Harry Brignull's *Deceptive Patterns* (deceptive.design) and Mathur et al. (CSCW 2019), *"Dark Patterns at Scale: Findings from a Crawl of 11K Shopping Websites"*.

---

## 2. Core Dark Pattern Categories

### 2.1 Fake Urgency & Scarcity
* **Definition:** Fabricated or exaggerated time limits and stock counts designed to rush users into purchasing before comparing alternatives.
* **Psychological Mechanism:** Loss aversion & Fear of Missing Out (FOMO).
* **Real-World Examples:**
  * *"Hurry! Offer ends in 04:59"* countdown timer that resets to `05:00` on page reload.
  * *"Only 1 item left in stock! 38 people are viewing this right now."*
* **Detection Signals (DOM + Text + Classifier):**
  * Countdown pattern (`\d{1,2}:\d{2}(:\d{2})?`) combined with urgency lexicons (*hurry, expires in, limited time, act now, flash deal, selling fast*).
  * Dynamic timer mutation check: element text updates every ~1 second (`MutationObserver` / interval check) or stores a client-side resettable countdown.
  * Scarcity phrases: *"only X left"*, *"X people viewing"*, *"almost gone"*, *"high demand"*.
* **Severity:** Medium
* **Safer Action Offered:** *"Pause before buying. Reload the page to check if this timer resets, and compare prices on another tab."*

---

### 2.2 Hidden Costs (Drip Pricing)
* **Definition:** Mandatory extra charges (service fees, convenience fees, handling fees, resort fees, unexpected shipping) concealed until the final checkout or payment step.
* **Psychological Mechanism:** Sunk-cost fallacy (users feel committed after filling out shipping/payment forms).
* **Real-World Examples:**
  * Product listed at Rs. 2,500, then checkout adds *"Platform Convenience Fee: Rs. 350"* and *"Handling & Protection Charge: Rs. 200"*.
  * Mandatory *"Order Protection"* fee added silently to the order summary.
* **Detection Signals (DOM + Text):**
  * Checkout/cart context (URL or headings containing *checkout, payment, cart, order summary, billing*).
  * Fee line-items matching unexpected surcharges (*convenience fee, handling fee, service charge, processing fee, booking fee, admin fee, priority processing, protection fee*) paired with currency amounts (`Rs.`, `PKR`, `$`, `€`, `£`).
  * Small-print surcharge disclaimers (`font-size < 12px` or muted contrast near total).
* **Severity:** High
* **Safer Action Offered:** *"Review the itemized breakdown above before clicking Pay. Remove optional protection/priority fees or compare the true total."*

---

### 2.3 Forced Continuity & Hard-to-Cancel Subscriptions (Roach Motel)
* **Definition:** Signing up for a "free trial" requires a credit card and automatically converts into a recurring paid subscription without clear reminders, or cancellation is intentionally obstructed (e.g., "call customer support during business hours to cancel").
* **Psychological Mechanism:** Status-quo bias & friction asymmetry (1 click to subscribe, 6+ steps or phone call to cancel).
* **Real-World Examples:**
  * *"Start your FREE 7-day trial!"* with tiny grey text: *"Automatically renews at $29.99/month unless cancelled by phone 48 hours prior."*
  * *"To cancel your membership, please contact our retention team via phone or postal mail."*
* **Detection Signals (DOM + Text + Classifier):**
  * Proximity of *"free trial"* / *"try free"* with auto-renewal fine print (*automatically renews, auto-renew, recurring charge, billed monthly after trial, unless canceled*).
  * Cancellation obstruction phrases (*call to cancel, contact support to cancel, retention team, cancellation fee, non-refundable subscription*).
  * Visual asymmetry: fine print `font-size` significantly smaller than primary CTA text.
* **Severity:** High
* **Safer Action Offered:** *"Set a calendar reminder before the trial ends, use a virtual/capped card, or verify self-service online cancellation first."*

---

### 2.4 Manipulative Cookie Banners (Visual Interference / Obstruction)
* **Definition:** Consent dialogs that make *"Accept All"* large, bright, and 1-click while hiding, greying out, or burying *"Reject All"* behind multiple *"Manage Preferences"* clicks.
* **Psychological Mechanism:** Default bias & visual saliency manipulation.
* **Real-World Examples:**
  * Bright green **"Accept All Cookies"** button next to a tiny plain-text *"Manage settings"* link with no *"Reject All"* button.
* **Detection Signals (DOM + Computed Styles):**
  * Cookie/consent container (`id`/`class`/`role`/`aria-label` or text matching *cookie, consent, privacy preferences, gdpr, tracking*).
  * Button asymmetry check:
    1. Presence of an *"Accept All"* / *"Allow All"* button **without** an equal-level *"Reject All"* / *"Decline"* button.
    2. Visual prominence mismatch: *"Accept"* button has a saturated filled background & larger area while *"Reject"* / *"Settings"* is low-contrast, transparent, or link-styled.
* **Severity:** Medium
* **Safer Action Offered:** *"Avoid clicking 'Accept All'. Open 'Manage Preferences' / 'Reject Non-Essential' to limit tracking cookies."*

---

### 2.5 Confirmshaming
* **Definition:** Emotionally manipulative or guilt-tripping wording on opt-out buttons or links to shame users into accepting an offer or newsletter.
* **Psychological Mechanism:** Social desirability bias & guilt framing.
* **Real-World Examples:**
  * *"No thanks, I prefer paying full price."*
  * *"No, I don't want to save money / I hate good deals."*
  * *"Skip — I'm okay missing out on exclusive tips."*
* **Detection Signals (Text Rules + Lightweight JS Classifier):**
  * Opt-out triggers (*no thanks, no, skip, decline, dismiss, I'll pass*) paired with self-deprecating or guilt phrases (*prefer paying full price, hate saving, don't like discounts, stay uninformed, miss out, don't care about*).
  * Scored by our offline **Naive Bayes / weighted n-gram text classifier** trained on real confirmshaming vs. neutral opt-out phrases (e.g., *"No thanks"* or *"Close"* alone is **not** flagged).
* **Severity:** Low–Medium
* **Safer Action Offered:** *"This is emotional framing—clicking the decline link simply closes the popup with no real penalty."*

---

### 2.6 Pre-Ticked Boxes (Sneak into Basket / Default Opt-In)
* **Definition:** Checkboxes pre-selected by default to enroll users into marketing emails, paid add-ons (shipping insurance, donations, extended warranty), or third-party data sharing.
* **Psychological Mechanism:** Default effect & cognitive load during form completion.
* **Real-World Examples:**
  * `[x] Add Rs. 299 Shipping Protection Insurance` pre-checked at checkout.
  * `[x] Yes, share my data with trusted marketing partners and subscribe me to promotional emails.`
* **Detection Signals (DOM + Label Context):**
  * `input[type="checkbox"]:checked` (or `role="checkbox"[aria-checked="true"]`) inside forms/checkouts.
  * Associated `<label>` or parent container text matching opt-in/add-on terms (*newsletter, marketing, promotional, partners, insurance, protection, warranty, donation, recurring, subscribe, add to order*).
  * Excludes benign functional checkboxes (e.g., *"Remember me"* on login or *"Same as shipping address"*) to keep false positives low.
* **Severity:** Medium–High
* **Safer Action Offered:** *"Uncheck this box if you do not want the extra add-on or promotional emails."*

---

## 3. Summary Matrix

| ID | Category | Detection Method | Target Use Case |
| :--- | :--- | :--- | :--- |
| `DP-01` | Fake Urgency / Scarcity | Regex + Timer Mutation Check | Spotting a fake countdown timer at checkout |
| `DP-02` | Hidden Costs | Checkout Context + Fee Regex + Visual Size Check | Flagging hidden fees before payment |
| `DP-03` | Forced Continuity | Auto-Renew / Cancel Friction Rules + Classifier | Warning about a subscription that is hard to cancel |
| `DP-04` | Manipulative Cookie Banner | Container Detection + Button Style/Presence Asymmetry | Highlighting a manipulative cookie banner |
| `DP-05` | Confirmshaming | Pattern Rules + Offline Naive Bayes Text Classifier | Explaining guilt-tripping opt-out popups |
| `DP-06` | Pre-Ticked Boxes | DOM `:checked` + Label Semantic Filtering | Flagging pre-selected add-ons / marketing opt-ins |
