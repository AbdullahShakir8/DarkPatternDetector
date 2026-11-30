/**
 * Dark Pattern Catalogue Metadata (Shared across Engine, Content Script, Popup, and Node Tests)
 */
(function (root) {
  const DARK_PATTERN_CATALOGUE = {
    fake_urgency: {
      id: "fake_urgency",
      name: "Fake Urgency / Scarcity",
      shortLabel: "Fake Urgency",
      severity: "medium",
      severityLabel: "MEDIUM",
      icon: "▲",
      explanation:
        "This countdown timer or low-stock alert creates artificial time pressure (FOMO) to rush your decision before you compare alternatives.",
      saferAction:
        "Pause before buying. Reload the page to see if the timer resets, and compare the price on another tab.",
    },
    hidden_costs: {
      id: "hidden_costs",
      name: "Hidden Checkout Fee",
      shortLabel: "Hidden Cost",
      severity: "high",
      severityLabel: "HIGH",
      icon: "!",
      explanation:
        "Unexpected surcharges (convenience, handling, service, or protection fees) are added late in checkout after you already invested time.",
      saferAction:
        "Review the itemized total carefully before clicking Pay. Remove any optional protection or priority fees.",
    },
    forced_continuity: {
      id: "forced_continuity",
      name: "Forced Continuity / Hard to Cancel",
      shortLabel: "Subscription Trap",
      severity: "high",
      severityLabel: "HIGH",
      icon: "!",
      explanation:
        "This offer auto-renews into a recurring paid plan or makes cancellation difficult (e.g., requiring a phone call or retention chat).",
      saferAction:
        "Check if self-service online cancellation exists before entering payment details, and set a reminder before the trial ends.",
    },
    manipulative_cookie: {
      id: "manipulative_cookie",
      name: "Manipulative Cookie Banner",
      shortLabel: "Cookie Trick",
      severity: "medium",
      severityLabel: "MEDIUM",
      icon: "▲",
      explanation:
        "This consent banner visually pushes 'Accept All' while hiding, muting, or omitting an equal 'Reject All' choice.",
      saferAction:
        "Avoid clicking 'Accept All'. Open 'Manage Preferences' or 'Cookie Settings' to reject non-essential tracking cookies.",
    },
    confirmshaming: {
      id: "confirmshaming",
      name: "Confirmshaming",
      shortLabel: "Confirmshaming",
      severity: "low",
      severityLabel: "LOW",
      icon: "i",
      explanation:
        "The decline link uses guilt-tripping or self-deprecating wording to pressure you into accepting an offer or newsletter.",
      saferAction:
        "Ignore the emotional framing—clicking the decline link simply closes the popup with no real penalty.",
    },
    pre_ticked_box: {
      id: "pre_ticked_box",
      name: "Pre-Ticked Opt-In / Add-On",
      shortLabel: "Pre-Ticked Box",
      severity: "high",
      severityLabel: "HIGH",
      icon: "!",
      explanation:
        "This checkbox was pre-selected by default to enroll you in an extra paid add-on, recurring charge, or marketing emails.",
      saferAction:
        "Uncheck this box if you do not want the extra add-on or promotional emails.",
    },
  };

  const SENSITIVITY_THRESHOLDS = {
    low: 0.80,
    medium: 0.65,
    high: 0.50,
  };

  const exportsObj = { DARK_PATTERN_CATALOGUE, SENSITIVITY_THRESHOLDS };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exportsObj;
  } else {
    root.DPD_CATALOGUE = exportsObj;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
