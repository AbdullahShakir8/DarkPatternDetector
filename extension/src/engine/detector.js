/**
 * Hybrid Dark Pattern Detection Engine
 * Combines deterministic DOM/CSS/Regex rules with the offline Naive Bayes text classifier.
 * Runs identically in Chrome Content Scripts (DOM) and Node.js (Benchmark Evaluation).
 */
(function (root) {
  const catMod =
    typeof module !== "undefined" && module.exports
      ? require("../shared/catalogue.js")
      : root.DPD_CATALOGUE;
  const clsMod =
    typeof module !== "undefined" && module.exports
      ? require("./classifier.js")
      : root.DPD_CLASSIFIER;

  const { DARK_PATTERN_CATALOGUE, SENSITIVITY_THRESHOLDS } = catMod;
  const { classifier } = clsMod;

  // --- Rule Definitions (Tuned for Real-World Websites & SPAs) ---
  const COUNTDOWN_RE = /\b\d{1,2}\s*:\s*\d{2}(?:\s*:\s*\d{2})?\b|\b\d{1,2}\s*[dh]\s*[:\s]?\s*\d{1,2}\s*[hm]\b/i;
  const URGENCY_RE =
    /\b(hurry|act now|offer ends|ends in|ending soon|expires in|limited time|limited offer|flash deal|flash sale|lightning deal|selling fast|almost gone|almost sold out|last chance|claim within|order within|deal ends|don'?t miss out|going fast)\b/i;
  const SCARCITY_RE =
    /\b(only\s+\d+\s+(?:left|remaining|items?|rooms?|seats?|tickets?)|few\s+(?:left|remaining)|low\s+stock|(\d+)\s+(?:people|shoppers|users|viewers|guests|others)\s+(?:are\s+)?(?:viewing|looking|watching|have this in their cart)|booked\s+\d+\s+times?\s+(?:in|today|recently)|last\s+booked\s+\d+|high\s+demand|selling\s+out\s+fast|\d+%\s+claimed)\b/i;

  const HIDDEN_FEE_RE =
    /\b(convenience fee|handling fee|handling charge|service fee|service charge|platform fee|processing fee|booking fee|cleaning fee|admin fee|order protection|priority processing|resort fee|facility fee|delivery surcharge|surcharge|taxes and charges|taxes and fees|excludes taxes|additional fees may apply)\b/i;
  const CURRENCY_RE = /(?:rs\.?|pkr|usd|eur|gbp|inr|\$|€|£)\s*[\d,]+(?:\.\d{1,2})?|[\d,]+(?:\.\d{1,2})?\s*(?:rs\.?|pkr|usd|eur|gbp)/i;

  const FORCED_CONT_RE =
    /\b(automatically\s+renews?|renews?\s+automatically|auto[\s-]?renew(?:s|al)?|billed\s+(?:monthly|annually|automatically)\s+after\s+(?:your\s+)?(?:free\s+)?trial|charged\s+automatically|recurring\s+charge|subscription\s+renews|until\s+you\s+cancel|unless\s+cancel(?:ed|led)\s+(?:by\s+phone|\d+\s+hours?|prior)|call\s+(?:us|support|customer\s+service|our\s+retention)\s+to\s+cancel|contact\s+(?:support|billing)\s+(?:by\s+phone\s+)?to\s+cancel|early\s+cancellation\s+fee|online\s+cancellation\s+(?:is\s+)?unavailable|non[\s-]?refundable\s+subscription)\b/i;
  const FAIR_CANCEL_RE = /\b(cancel\s+anytime\s+(?:online|in\s+account\s+settings|with\s+one\s+click)|no\s+credit\s+card\s+required)\b/i;

  const CONFIRMSHAMING_OPT_OUT_RE =
    /\b(no\s+thanks|no,?\s+i|skip|decline|i'?ll\s+pass|leave\s+me\s+out|not\s+interested|continue\s+without)\b/i;
  const CONFIRMSHAMING_GUILT_RE =
    /\b(prefer\s+paying\s+full\s+price|hate\s+saving|don'?t\s+(?:like|want)\s+(?:discounts?|saving|good\s+deals?|free)|stay\s+uninformed|miss(?:ing)?\s+out|don'?t\s+care\s+about|love\s+overpaying|rather\s+pay\s+more|hate\s+productivity|prefer\s+boring|paying\s+regular\s+price)\b/i;

  const PRETICKED_DECEPTIVE_RE =
    /\b(insurance|protection|warranty|newsletter|marketing|promotional|promotions|partners|third[\s-]?party|share\s+my\s+data|donation|recurring|subscribe|special\s+offers|priority\s+shipping|add\s+to\s+order|sms\s+alerts|updates\s+and\s+offers)\b/i;
  const PRETICKED_BENIGN_RE =
    /\b(remember\s+me|keep\s+me\s+signed\s+in|same\s+as\s+(?:shipping|billing)|show\s+password|accept\s+terms|i\s+agree\s+to\s+(?:the\s+)?terms)\b/i;

  const COOKIE_CONTAINER_RE = /\b(cookie|cookies|consent|privacy\s+preferences|gdpr|tracking\s+technologies|your\s+privacy|we\s+value\s+your\s+privacy)\b/i;
  const ACCEPT_ALL_RE = /\b(accept\s+all|allow\s+all|agree\s+(&|and)\s+close|accept\s+cookies|i\s+accept|yes,?\s+i'?m\s+happy|got\s+it,?\s+accept|i\s+agree|accept\s+and\s+continue|^accept$|^agree$)\b/i;
  const REJECT_ALL_RE = /\b(reject\s+all|decline\s+all|deny\s+all|refuse\s+all|reject\s+non[\s-]?essential|essential\s+only|only\s+necessary|continue\s+without\s+accepting|^reject$|^decline$)\b/i;
  const MANAGE_ONLY_RE = /\b(manage\s+(?:preferences|settings|cookies|my\s+cookies)|cookie\s+settings|customize|customise|more\s+options|preferences|settings|purposes)\b/i;

  function cleanText(str) {
    return String(str || "").replace(/\s+/g, " ").trim();
  }

  function truncate(str, max = 140) {
    const s = cleanText(str);
    return s.length > max ? s.slice(0, max - 1) + "…" : s;
  }

  /**
   * Pure text + metadata analyzer (used both by DOM scanner and Node.js benchmark).
   * @param {Object} sample - { text, contextType, isChecked, hasAcceptAll, hasRejectAll, acceptVisualRatio }
   * @param {Object} options - { sensitivity: 'low'|'medium'|'high' }
   * @returns {Object|null} detection object or null
   */
  function analyzeSample(sample, options = {}) {
    const threshold =
      SENSITIVITY_THRESHOLDS[options.sensitivity || "medium"] || 0.65;
    const text = cleanText(sample.text);
    const ctx = sample.contextType || "generic";

    // 1. Pre-ticked Box
    if (sample.isChecked || ctx === "checkbox") {
      if (sample.isChecked && !PRETICKED_BENIGN_RE.test(text)) {
        if (PRETICKED_DECEPTIVE_RE.test(text) || CURRENCY_RE.test(text)) {
          const conf = CURRENCY_RE.test(text) ? 0.96 : 0.88;
          if (conf >= threshold) {
            return buildFinding("pre_ticked_box", text, conf, "rule+dom", {
              actionType: "uncheck",
            });
          }
        }
      }
      return null;
    }

    // 2. Manipulative Cookie Banner
    if (ctx === "cookie_banner" || (COOKIE_CONTAINER_RE.test(text) && (sample.hasAcceptAll !== undefined))) {
      const hasAccept = Boolean(sample.hasAcceptAll || ACCEPT_ALL_RE.test(text));
      const hasReject = Boolean(sample.hasRejectAll || REJECT_ALL_RE.test(text));
      const hasManage = Boolean(MANAGE_ONLY_RE.test(text));
      const ratio = Number(sample.acceptVisualRatio || 1);

      if (hasAccept && !hasReject) {
        const conf = hasManage ? 0.94 : 0.89;
        if (conf >= threshold) {
          return buildFinding("manipulative_cookie", text, conf, "rule+dom");
        }
      } else if (hasAccept && hasReject && ratio >= 1.6) {
        const conf = 0.82;
        if (conf >= threshold) {
          return buildFinding("manipulative_cookie", text, conf, "rule+style-asymmetry");
        }
      }
      return null;
    }

    if (!text || text.length < 4) return null;

    // 3. Hidden Costs (Drip Pricing)
    if (HIDDEN_FEE_RE.test(text) && (CURRENCY_RE.test(text) || ctx === "checkout")) {
      const conf = CURRENCY_RE.test(text) ? 0.93 : 0.78;
      if (conf >= threshold) {
        return buildFinding("hidden_costs", text, conf, "rule");
      }
    }

    // 4. Forced Continuity / Hard to Cancel
    if (!FAIR_CANCEL_RE.test(text)) {
      const ruleHit = FORCED_CONT_RE.test(text);
      const nb = classifier.predict(text);
      if (ruleHit) {
        const conf = nb.label === "forced_continuity" ? 0.95 : 0.87;
        if (conf >= threshold) {
          return buildFinding("forced_continuity", text, conf, "hybrid(rule+nb)");
        }
      } else if (nb.label === "forced_continuity" && nb.confidence >= 0.85 && text.length >= 25) {
        const conf = Number((nb.confidence * 0.9).toFixed(2));
        if (conf >= threshold) {
          return buildFinding("forced_continuity", text, conf, "classifier(nb)");
        }
      }
    }

    // 5. Confirmshaming
    const optOutHit = CONFIRMSHAMING_OPT_OUT_RE.test(text);
    const guiltHit = CONFIRMSHAMING_GUILT_RE.test(text);
    if (optOutHit && guiltHit) {
      const nb = classifier.predict(text);
      const conf = nb.label === "confirmshaming" ? 0.95 : 0.86;
      if (conf >= threshold) {
        return buildFinding("confirmshaming", text, conf, "hybrid(rule+nb)");
      }
    } else if (optOutHit && text.split(/\s+/).length >= 5) {
      const nb = classifier.predict(text);
      if (nb.label === "confirmshaming" && nb.confidence >= 0.80) {
        const conf = Number((nb.confidence * 0.92).toFixed(2));
        if (conf >= threshold) {
          return buildFinding("confirmshaming", text, conf, "classifier(nb)");
        }
      }
    }

    // 6. Fake Urgency / Scarcity
    const hasCountdown = COUNTDOWN_RE.test(text);
    const hasUrgency = URGENCY_RE.test(text);
    const hasScarcity = SCARCITY_RE.test(text);
    if ((hasCountdown && hasUrgency) || hasScarcity) {
      const nb = classifier.predict(text);
      const conf = (hasCountdown && hasUrgency) || nb.label === "fake_urgency" ? 0.91 : 0.82;
      if (conf >= threshold) {
        return buildFinding("fake_urgency", text, conf, "hybrid(rule+nb)");
      }
    } else if (hasUrgency && text.length <= 160) {
      const nb = classifier.predict(text);
      if (nb.label === "fake_urgency" && nb.confidence >= 0.82) {
        const conf = Number((nb.confidence * 0.88).toFixed(2));
        if (conf >= threshold) {
          return buildFinding("fake_urgency", text, conf, "classifier(nb)");
        }
      }
    }

    return null;
  }

  function buildFinding(categoryId, snippet, confidence, method, extra = {}) {
    const meta = DARK_PATTERN_CATALOGUE[categoryId];
    return {
      category: categoryId,
      name: meta.name,
      shortLabel: meta.shortLabel,
      severity: meta.severity,
      severityLabel: meta.severityLabel,
      icon: meta.icon,
      explanation: meta.explanation,
      saferAction: meta.saferAction,
      snippet: truncate(snippet, 150),
      confidence: Number(confidence.toFixed(2)),
      method,
      ...extra,
    };
  }

  function isElementVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest && el.closest("[data-dpd-ui='true']")) return false;
    const style = typeof getComputedStyle === "function" ? getComputedStyle(el) : null;
    if (style) {
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
        return false;
      }
    }
    const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (rect && rect.width === 0 && rect.height === 0) return false;
    return true;
  }

  function getCheckboxLabelText(input, doc) {
    if (input.id) {
      const lbl = doc.querySelector(`label[for="${CSS.escape ? CSS.escape(input.id) : input.id}"]`);
      if (lbl && lbl.textContent) return cleanText(lbl.textContent);
    }
    const parentLabel = input.closest ? input.closest("label") : null;
    if (parentLabel && parentLabel.textContent) return cleanText(parentLabel.textContent);
    if (input.parentElement && input.parentElement.textContent) {
      return cleanText(input.parentElement.textContent);
    }
    return cleanText(input.getAttribute("aria-label") || input.name || "");
  }

  /**
   * Full DOM Scanner for Chrome Content Script
   * @param {Document} doc
   * @param {Object} options - { sensitivity: 'low'|'medium'|'high' }
   * @returns {Array<{id: string, element: Element, finding: Object}>}
   */
  function scanDocument(doc, options = {}) {
    const results = [];
    const seenElements = new Set();
    const seenKeys = new Set();
    let idx = 0;

    function pushResult(el, finding) {
      if (!el || !finding) return;
      // Avoid duplicate badges on parent/child or identical text+category
      for (const existing of seenElements) {
        if (existing === el || existing.contains(el) || el.contains(existing)) {
          // Allow distinct categories on nested containers (e.g., checkbox inside checkout)
          const dupKey = `${finding.category}::${finding.snippet.slice(0, 60)}`;
          if (seenKeys.has(dupKey)) return;
        }
      }
      const key = `${finding.category}::${finding.snippet.slice(0, 60)}`;
      if (seenKeys.has(key)) return;

      seenElements.add(el);
      seenKeys.add(key);
      idx++;
      results.push({
        id: `dpd-${idx}-${finding.category}`,
        element: el,
        finding,
      });
    }

    // 1. Scan Pre-ticked Checkboxes
    const checkboxes = doc.querySelectorAll('input[type="checkbox"], [role="checkbox"]');
    for (const cb of checkboxes) {
      if (!isElementVisible(cb)) continue;
      const isChecked =
        cb.tagName === "INPUT" ? cb.checked : cb.getAttribute("aria-checked") === "true";
      if (!isChecked) continue;
      const labelText = getCheckboxLabelText(cb, doc);
      const finding = analyzeSample(
        { text: labelText, contextType: "checkbox", isChecked: true },
        options
      );
      if (finding) {
        const anchor = cb.closest("label") || cb.parentElement || cb;
        finding.checkboxEl = cb;
        pushResult(anchor, finding);
      }
    }

    // 2. Scan Cookie Banners (including OneTrust, Cookiebot, Quantcast, Didomi, Funding Choices, modals)
    const bannerCandidates = doc.querySelectorAll(
      '[id*="cookie" i], [class*="cookie" i], [id*="consent" i], [class*="consent" i], [id*="onetrust" i], [class*="onetrust" i], [id*="cmp" i], [class*="cmp" i], [id*="privacy" i], [class*="privacy" i], [aria-label*="cookie" i], [aria-label*="privacy" i], [aria-modal="true"], [role="dialog"], [role="banner"]'
    );
    for (const el of bannerCandidates) {
      if (!isElementVisible(el)) continue;
      const txt = cleanText(el.textContent);
      if (!txt || txt.length > 4000 || !COOKIE_CONTAINER_RE.test(txt)) continue;

      const btns = Array.from(el.querySelectorAll("button, a, [role='button']"));
      let acceptBtn = null;
      let rejectBtn = null;
      for (const b of btns) {
        const bt = cleanText(b.textContent);
        if (!acceptBtn && ACCEPT_ALL_RE.test(bt)) acceptBtn = b;
        if (!rejectBtn && REJECT_ALL_RE.test(bt)) rejectBtn = b;
      }
      if (!acceptBtn) continue;

      let ratio = 1;
      if (acceptBtn && rejectBtn && acceptBtn.getBoundingClientRect && rejectBtn.getBoundingClientRect) {
        const ar = acceptBtn.getBoundingClientRect();
        const rr = rejectBtn.getBoundingClientRect();
        const aArea = Math.max(1, ar.width * ar.height);
        const rArea = Math.max(1, rr.width * rr.height);
        ratio = aArea / rArea;
        // Also check if Accept has filled background while Reject is transparent
        if (typeof getComputedStyle === "function") {
          const aBg = getComputedStyle(acceptBtn).backgroundColor;
          const rBg = getComputedStyle(rejectBtn).backgroundColor;
          if (aBg && aBg !== "rgba(0, 0, 0, 0)" && (rBg === "rgba(0, 0, 0, 0)" || rBg === "transparent")) {
            ratio = Math.max(ratio, 1.8);
          }
        }
      }

      const finding = analyzeSample(
        {
          text: txt,
          contextType: "cookie_banner",
          hasAcceptAll: Boolean(acceptBtn),
          hasRejectAll: Boolean(rejectBtn),
          acceptVisualRatio: ratio,
        },
        options
      );
      if (finding) pushResult(el, finding);
    }

    // 3. Scan Leaf / Compact Text Blocks for Urgency, Hidden Fees, Forced Continuity, Confirmshaming
    const pageTextHint = cleanText((doc.title || "") + " " + (doc.location ? doc.location.pathname : ""));
    const isCheckoutPage = /\b(checkout|cart|payment|billing|order|pay)\b/i.test(pageTextHint);

    const textSelectors = "p, span, div, li, tr, small, a, button, strong, em, h2, h3, h4, h5";
    const nodes = doc.querySelectorAll(textSelectors);

    for (const el of nodes) {
      if (!isElementVisible(el)) continue;
      // Allow compact React/Vue timer & badge wrappers (up to 10 child spans/icons)
      if (el.children.length > 10) continue;
      const txt = cleanText(el.textContent);
      if (!txt || txt.length < 8 || txt.length > 360) continue;

      const finding = analyzeSample(
        {
          text: txt,
          contextType: isCheckoutPage ? "checkout" : "generic",
        },
        options
      );
      if (finding) pushResult(el, finding);
    }

    return results;
  }

  const exportsObj = { analyzeSample, scanDocument };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exportsObj;
  } else {
    root.DPD_DETECTOR = exportsObj;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
