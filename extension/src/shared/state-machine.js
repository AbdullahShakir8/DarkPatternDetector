/**
 * State Transition Network (STN) Implementation
 * Directly maps docs/04-design-and-architecture.md STN states to runtime state transitions.
 */
(function (root) {
  const STATES = {
    IDLE: "IDLE",
    RESTRICTED: "RESTRICTED",
    PAUSED: "PAUSED",
    SCANNING: "SCANNING",
    CLEAN: "CLEAN",
    FINDINGS_READY: "FINDINGS_READY",
    SCAN_ERROR: "SCAN_ERROR",
  };

  const VALID_TRANSITIONS = {
    IDLE: ["RESTRICTED", "PAUSED", "SCANNING"],
    RESTRICTED: ["SCANNING", "IDLE"],
    PAUSED: ["SCANNING", "IDLE"],
    SCANNING: ["CLEAN", "FINDINGS_READY", "SCAN_ERROR", "PAUSED"],
    CLEAN: ["SCANNING", "PAUSED", "FINDINGS_READY"],
    FINDINGS_READY: ["SCANNING", "CLEAN", "PAUSED", "FINDINGS_READY"],
    SCAN_ERROR: ["SCANNING", "PAUSED", "IDLE"],
  };

  class ExtensionStateMachine {
    constructor(initialState = STATES.IDLE) {
      this.state = initialState;
      this.history = [{ state: initialState, reason: "init", at: Date.now() }];
    }

    transition(nextState, reason = "") {
      const allowed = VALID_TRANSITIONS[this.state] || [];
      if (!allowed.includes(nextState) && nextState !== this.state) {
        return false;
      }
      this.state = nextState;
      this.history.push({ state: nextState, reason, at: Date.now() });
      if (this.history.length > 30) this.history.shift();
      return true;
    }

    getState() {
      return this.state;
    }
  }

  const exportsObj = { STATES, VALID_TRANSITIONS, ExtensionStateMachine };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exportsObj;
  } else {
    root.DPD_STN = exportsObj;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
