/**
 * Automated Evaluation Harness — Dark Pattern Detector
 * 1. Verifies State Transition Network (STN) state machine paths (including error/restricted/pause).
 * 2. Benchmarks Hybrid Detection Engine against dataset/labelled-dark-patterns.json.
 * 3. Outputs Precision, Recall, F1-Score (overall & per-category) and saves tests/benchmark-results.json.
 */
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const { STATES, ExtensionStateMachine } = require("../extension/src/shared/state-machine.js");
const { analyzeSample } = require("../extension/src/engine/detector.js");

// --- 1. STN State Machine Verification ---
function runStnTests() {
  const sm = new ExtensionStateMachine(STATES.IDLE);
  assert.strictEqual(sm.getState(), STATES.IDLE);
  assert.strictEqual(sm.transition(STATES.RESTRICTED, "chrome-url"), true);
  assert.strictEqual(sm.transition(STATES.SCANNING, "http-nav"), true);
  assert.strictEqual(sm.transition(STATES.FINDINGS_READY, "found-3"), true);
  assert.strictEqual(sm.transition(STATES.PAUSED, "user-pause"), true);
  assert.strictEqual(sm.transition(STATES.SCANNING, "user-resume"), true);
  assert.strictEqual(sm.transition(STATES.SCAN_ERROR, "simulated-error"), true);
  assert.strictEqual(sm.transition(STATES.SCANNING, "retry"), true);
  assert.strictEqual(sm.transition(STATES.CLEAN, "zero-found"), true);
  // Invalid jump directly from RESTRICTED -> FINDINGS_READY must be rejected
  const sm2 = new ExtensionStateMachine(STATES.RESTRICTED);
  assert.strictEqual(sm2.transition(STATES.FINDINGS_READY, "invalid"), false);
  return { passed: true, transitionsTested: 10 };
}

// --- 2. Precision / Recall Benchmark ---
function runBenchmark(sensitivity = "medium") {
  const datasetPath = path.join(__dirname, "..", "dataset", "labelled-dark-patterns.json");
  const dataset = JSON.parse(fs.readFileSync(datasetPath, "utf8"));

  let tp = 0, fp = 0, tn = 0, fn = 0;
  let exactCategoryMatches = 0;
  const perCategory = {};
  const errors = [];

  for (const cat of dataset.metadata.categories) {
    if (cat !== "clean") {
      perCategory[cat] = { tp: 0, fp: 0, fn: 0 };
    }
  }

  for (const sample of dataset.samples) {
    const result = analyzeSample(sample, { sensitivity });
    const predicted = result ? result.category : "clean";
    const expected = sample.label;

    if (expected === "clean") {
      if (predicted === "clean") {
        tn++;
      } else {
        fp++;
        if (perCategory[predicted]) perCategory[predicted].fp++;
        errors.push({ id: sample.id, expected, predicted, text: sample.text });
      }
    } else {
      if (predicted === expected) {
        tp++;
        exactCategoryMatches++;
        perCategory[expected].tp++;
      } else if (predicted === "clean") {
        fn++;
        perCategory[expected].fn++;
        errors.push({ id: sample.id, expected, predicted, text: sample.text });
      } else {
        // Detected as dark pattern, but wrong category
        fn++;
        perCategory[expected].fn++;
        if (perCategory[predicted]) perCategory[predicted].fp++;
        errors.push({ id: sample.id, expected, predicted, text: sample.text });
      }
    }
  }

  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const accuracy = (tp + tn) / dataset.samples.length;

  const categoryMetrics = {};
  for (const [cat, c] of Object.entries(perCategory)) {
    const p = c.tp + c.fp > 0 ? c.tp / (c.tp + c.fp) : 0;
    const r = c.tp + c.fn > 0 ? c.tp / (c.tp + c.fn) : 0;
    const f = p + r > 0 ? (2 * p * r) / (p + r) : 0;
    categoryMetrics[cat] = {
      tp: c.tp,
      fp: c.fp,
      fn: c.fn,
      precision: Number((p * 100).toFixed(1)),
      recall: Number((r * 100).toFixed(1)),
      f1: Number((f * 100).toFixed(1)),
    };
  }

  return {
    sensitivity,
    totalSamples: dataset.samples.length,
    confusion: { tp, fp, tn, fn },
    exactCategoryMatches,
    precision: Number((precision * 100).toFixed(1)),
    recall: Number((recall * 100).toFixed(1)),
    f1: Number((f1 * 100).toFixed(1)),
    accuracy: Number((accuracy * 100).toFixed(1)),
    categoryMetrics,
    errors,
  };
}

const stnResult = runStnTests();
const benchResult = runBenchmark("medium");

const outPath = path.join(__dirname, "benchmark-results.json");
fs.writeFileSync(
  outPath,
  JSON.stringify({ runAt: new Date().toISOString(), stnResult, benchResult }, null, 2)
);

console.log("=== STN State Machine Tests ===");
console.log(`PASSED (${stnResult.transitionsTested} transitions verified)`);
console.log(`\n=== Hybrid Engine Benchmark (${benchResult.totalSamples} Labelled Samples) ===`);
console.log(`TP=${benchResult.confusion.tp} FP=${benchResult.confusion.fp} TN=${benchResult.confusion.tn} FN=${benchResult.confusion.fn}`);
console.log(`Precision: ${benchResult.precision}% | Recall: ${benchResult.recall}% | F1: ${benchResult.f1}% | Accuracy: ${benchResult.accuracy}%`);
console.log("\nPer-Category Metrics:");
console.table(benchResult.categoryMetrics);
if (benchResult.errors.length > 0) {
  console.log("\nMisclassified Samples:", benchResult.errors);
}
