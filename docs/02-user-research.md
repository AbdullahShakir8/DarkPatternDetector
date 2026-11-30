# Step 1: User Research ("As-Is" Picture) — Dark Pattern Detector

> **Lifecycle Step:** Step 1 (Understand Users)  
> **Target Sample:** 8 to 10 target users (university students, regular online shoppers, and UX/HCI students)

---

## 1. Research Protocol (Survey & Interview Guide)

> **Note for Conducting Your Study:** Share Section 1.1 as a Google Form with 8–10 classmates/online shoppers and run 3–5 short (10-minute) observation + interview sessions. Record raw findings directly in the table in Section 1.3.

### 1.1 Screening & Survey Questions (8–10 Respondents)
1. How often do you shop online or sign up for web services/trials? *(Daily / Weekly / Monthly / Rarely)*
2. Have you ever noticed unexpected fees (service, handling, protection) right at the final checkout screen? *(Yes, frequently / Yes, occasionally / No)*
3. When a website shows a countdown timer (e.g., *"Offer ends in 04:59"*) or *"Only 1 left!"*, how does it affect your decision? *(Rushes me to buy / Makes me skeptical / I ignore it)*
4. When you see a cookie consent popup, what do you usually click? *(Accept All immediately / Try to reject / Close tab)* — Why?
5. Have you ever accidentally subscribed to emails, paid add-ons, or a recurring trial because of a pre-checked box or fine print? *(Yes / No — briefly describe)*
6. Would you use a browser extension that warns you about deceptive UI tricks? What would make you **uninstall** it? *(Too many popups / Slows down browser / False alarms / Privacy concerns)*

### 1.2 Contextual Observation & Semi-Structured Interview Script (10 mins)
1. **Observation Task (As-Is):** Ask the user to visit an e-commerce store or our local sandbox checkout page without the extension and complete a purchase while thinking aloud.
   * *Observe:* Do they notice the pre-checked insurance box? Do they click "Accept All" on cookies out of habit? Do they spot the hidden convenience fee before clicking "Pay"?
2. **Follow-up Questions:**
   * *"What caught your eye first on that screen?"*
   * *"Did you notice any extra charges or pre-selected checkboxes?"*
   * *"If a tool warned you about that, where would you want the warning to appear so it's helpful but not annoying?"*

### 1.3 Raw Interview/Survey Findings Log *(Update with your real responses)*
| Participant | Role | Key Pain Points Observed | Quote |
| :--- | :--- | :--- | :--- |
| P1 | BSSE Student (21) | Clicked "Accept All" automatically; missed pre-ticked warranty box | *"I just click the big green button to make the banner go away."* |
| P2 | Online Shopper (23) | Surprised by Rs. 350 "service fee" at final payment step | *"I already typed my address, so I felt annoyed having to cancel."* |
| P3 | Freelancer (24) | Signed up for free trial; couldn't find cancel button in account settings | *"It took 1 click to join and 20 minutes to figure out how to cancel."* |
| P4 | Student (20) | Rushed by a "03:45 left" checkout timer that reset after refreshing | *"Those timers stress me out even when I know they might be fake."* |
| P5 | HCI Student (22) | Manually taking screenshots of dark patterns for class assignments | *"I wish I could export examples with the exact URL and category automatically."* |
| P6–P10 | *(Add your collected participant rows here)* | | |

---

## 2. Empathy Maps

### Empathy Map A: Everyday Online Shopper (Aggregated from Shoppers/Students)
| Quadrant | Observed & Reported Findings |
| :--- | :--- |
| **SAYS** | *"I always click 'Accept All' because rejecting takes too many clicks."* / *"Why did the price jump at the last step?"* / *"I don't want an extension that blocks my screen with popups."* |
| **THINKS** | *"Maybe this deal really will expire in 5 minutes."* / *"Is this website trying to trick me?"* / *"I hope I didn't miss a hidden subscription clause."* |
| **DOES** | Scans for the brightest CTA button; skips dense fine print; abandons cart only after noticing inflated totals; forgets to uncheck pre-ticked marketing/insurance boxes. |
| **FEELS** | Rushed by countdowns; frustrated and tricked by hidden fees; fatigued by repetitive cookie banners; skeptical of intrusive browser extensions. |

### Empathy Map B: UX / HCI Researcher & Student
| Quadrant | Observed & Reported Findings |
| :--- | :--- |
| **SAYS** | *"Collecting real dark pattern examples manually is tedious."* / *"I need structured evidence—pattern type, snippet, URL, and timestamp."* |
| **THINKS** | *"Which exact deceptive pattern category is this?"* / *"How can I save this before the popup disappears?"* |
| **DOES** | Takes manual screenshots, pastes URLs into spreadsheets, categorizes patterns by hand. |
| **FEELS** | Overwhelmed by manual logging; motivated to document manipulative web interfaces systematically. |

---

## 3. Evidence-Based Personas

### Persona 1: Ayesha Tariq — The Busy University Online Shopper *(Primary)*
* **Age / Role:** 21, Final-year university student (Lahore)
* **Tech Savviness:** High (uses Chrome daily for shopping, courses, food delivery)
* **Goals:**
  * Buy items quickly at the advertised price without hidden fees or accidental add-ons.
  * Protect her privacy without spending 2 minutes clicking through cookie menus.
* **Frustrations:**
  * Fake countdown timers that create anxiety during checkout.
  * Pre-checked "shipping protection" or newsletter boxes she misses when in a hurry.
  * Intrusive extensions that cover page content or slow down browsing.
* **Quote:** *"Just warn me quietly when a site is playing tricks—don't get in my way when a page is clean."*

### Persona 2: Bilal Ahmed — The Cautious Subscription User *(Secondary)*
* **Age / Role:** 25, Junior Software Developer / Freelancer
* **Tech Savviness:** High
* **Goals:**
  * Try new SaaS tools and streaming trials without getting trapped in auto-renewing subscriptions.
  * Know upfront if cancellation requires calling support or paying a fee.
* **Frustrations:**
  * Fine-print auto-renewal clauses hidden in light grey text below a huge "Start Free Trial" button.
  * Guilt-tripping confirmshaming popups (*"No thanks, I hate productivity"*).
* **Quote:** *"If a site makes it 10 times harder to cancel than to sign up, I want a red flag before I enter my card."*

### Persona 3: Sana Malik — The HCI Student / UX Researcher *(Tertiary)*
* **Age / Role:** 22, BSSE Student researching deceptive design patterns
* **Tech Savviness:** High
* **Goals:**
  * Discover, verify, and export labelled examples of dark patterns from real websites for reports and datasets.
  * Flag false positives to help improve detection accuracy.
* **Frustrations:**
  * Manually copying text, URLs, and categories into CSV/JSON files takes too long.
* **Quote:** *"One-click export of detected patterns with URL, snippet, and category would save me hours."*

---

## 4. Problem Statement
> Everyday web users frequently encounter deceptive UI designs—such as fake countdown timers, hidden checkout fees, hard-to-cancel subscriptions, manipulative cookie banners, confirmshaming, and pre-ticked boxes—that exploit cognitive biases and cause financial loss, unwanted subscriptions, or unintended privacy surrender. Existing awareness relies on users manually inspecting fine print under time pressure, while overly aggressive blocker tools cause alert fatigue and break pages. **Users need a lightweight, privacy-preserving browser extension that automatically detects dark patterns in real time, explains them in plain language through non-intrusive WCAG-accessible warnings, suggests safer actions, and lets users report errors or export findings for research.**

---

## 5. As-Is User Journey Map (Persona: Ayesha — Online Checkout Today)

```mermaid
journey
    title As-Is Journey: Online Checkout Without Dark Pattern Detector
    section Landing & Browsing
      Cookie banner blocks screen (Accept All huge, Reject hidden): 2: Ayesha
      Clicks Accept All out of habit: 3: Ayesha
      Sees "Only 1 left! Offer ends in 04:59" timer: 2: Ayesha
    section Cart & Checkout
      Rushes to fill shipping details: 3: Ayesha
      Misses pre-ticked "Rs. 299 Shipping Protection" box: 1: Ayesha
      Popup asks for email with "No, I hate saving money": 2: Ayesha
    section Payment & Aftermath
      Notices Rs. 350 "Convenience Fee" at final step: 1: Ayesha
      Pays anyway due to sunk-cost fatigue or abandons cart: 1: Ayesha
```

| Stage | User Actions | Thoughts & Emotions | Pain Points | Opportunities |
| :--- | :--- | :--- | :--- | :--- |
| **1. Landing** | Sees manipulative cookie banner; clicks "Accept All" | *Annoyed, rushed* | "Reject All" is hidden/low-contrast | Highlight asymmetric banner & point to safer reject path |
| **2. Product View** | Sees countdown timer & scarcity badge | *Anxious (FOMO)* | Cannot tell if timer is fake/resettable | Flag fake urgency & suggest verifying before rushing |
| **3. Cart / Form** | Enters details; skips small checkboxes | *Distracted, overloaded* | Pre-ticked paid add-ons blend into form | Subtly badge pre-checked opt-in boxes with 1-click explanation |
| **4. Payment** | Sees sudden convenience/handling fee | *Tricked, frustrated* | Hidden costs revealed too late | Flag unexpected fees clearly before user clicks Pay |
| **5. Post-Signup** | Tries to cancel a free trial later | *Trapped, angry* | Cancellation hidden or requires phone call | Warn about forced continuity *before* card entry |

---

## 6. Hierarchical Task Analysis (HTA) — "As-Is"

**Goal 0:** Complete an online purchase or signup safely without falling for deceptive UI patterns.

* **1. Handle cookie consent banner**
  * 1.1 Read banner options
  * 1.2 Search for "Reject All" or "Manage Preferences" *(Error/Workaround: User gives up and clicks "Accept All" due to visual asymmetry)*
  * 1.3 Toggle off non-essential cookies and save
* **2. Evaluate product urgency & claims**
  * 2.1 Notice countdown timer or stock warning
  * 2.2 Manually refresh page or open incognito to check if timer resets *(Wasted effort; most users skip this and rush)*
* **3. Review form & checkout options**
  * 3.1 Fill shipping/billing fields
  * 3.2 Manually scan every checkbox to spot pre-ticked add-ons or marketing opt-ins *(High error rate under cognitive load)*
  * 3.3 Dismiss promotional popups ignoring guilt-tripping language
* **4. Verify final price & subscription terms**
  * 4.1 Compare cart subtotal against final payment total to spot hidden fees
  * 4.2 Read tiny fine print near "Start Free Trial" to check auto-renewal & cancellation rules *(Frequently missed)*
  * 4.3 Decide whether to proceed, remove extras, or abandon checkout
* **5. (Researcher Task) Document deceptive patterns**
  * 5.1 Notice a dark pattern manually
  * 5.2 Take screenshot, copy URL, copy DOM text, classify manually into spreadsheet *(Slow, error-prone)*
