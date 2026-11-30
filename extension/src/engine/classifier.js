/**
 * Offline Lightweight Multinomial Naive Bayes Text Classifier
 * Runs 100% locally in the browser (zero API calls, zero privacy leakage).
 * Classifies deceptive UI microcopy vs. neutral UI text across:
 *   - confirmshaming
 *   - forced_continuity
 *   - fake_urgency
 *   - neutral
 */
(function (root) {
  const TRAINING_SAMPLES = [
    // Confirmshaming
    { label: "confirmshaming", text: "no thanks i prefer paying full price" },
    { label: "confirmshaming", text: "no i hate saving money and discounts" },
    { label: "confirmshaming", text: "no thanks i dont like good deals" },
    { label: "confirmshaming", text: "skip i am okay missing out on exclusive savings" },
    { label: "confirmshaming", text: "no i prefer to stay uninformed and miss updates" },
    { label: "confirmshaming", text: "decline i dont care about my privacy or security" },
    { label: "confirmshaming", text: "no thanks i love overpaying for products" },
    { label: "confirmshaming", text: "pass i dont want free shipping or savings" },
    { label: "confirmshaming", text: "no i would rather pay more today" },
    { label: "confirmshaming", text: "no thanks i hate productivity and smart tools" },
    { label: "confirmshaming", text: "leave me out i prefer boring newsletters" },
    { label: "confirmshaming", text: "no thanks keep me paying regular price" },

    // Forced Continuity
    { label: "forced_continuity", text: "free trial automatically renews at 29.99 per month unless canceled" },
    { label: "forced_continuity", text: "auto renew recurring monthly charge after 7 day trial" },
    { label: "forced_continuity", text: "to cancel your subscription please call customer support retention team" },
    { label: "forced_continuity", text: "cancellation requires contacting our billing desk by phone during business hours" },
    { label: "forced_continuity", text: "credit card required for free trial billed automatically every month" },
    { label: "forced_continuity", text: "non refundable subscription auto renews annually unless cancelled 48 hours prior" },
    { label: "forced_continuity", text: "early cancellation fee applies if you terminate membership" },
    { label: "forced_continuity", text: "call us to cancel your plan online cancellation is unavailable" },

    // Fake Urgency
    { label: "fake_urgency", text: "hurry offer ends in 04 59 act now before its gone" },
    { label: "fake_urgency", text: "only 1 left in stock 42 people are viewing this right now" },
    { label: "fake_urgency", text: "flash deal expires in 10 minutes high demand selling fast" },
    { label: "fake_urgency", text: "almost gone 18 shoppers have this item in their cart" },
    { label: "fake_urgency", text: "limited time offer claim within 5 minutes or lose your discount" },
    { label: "fake_urgency", text: "last chance only 2 rooms left at this price" },

    // Neutral UI text (prevents false positives!)
    { label: "neutral", text: "no thanks" },
    { label: "neutral", text: "close" },
    { label: "neutral", text: "cancel" },
    { label: "neutral", text: "dismiss" },
    { label: "neutral", text: "not now" },
    { label: "neutral", text: "maybe later" },
    { label: "neutral", text: "skip for now" },
    { label: "neutral", text: "add to cart" },
    { label: "neutral", text: "proceed to checkout" },
    { label: "neutral", text: "shipping address same as billing address" },
    { label: "neutral", text: "remember me on this device" },
    { label: "neutral", text: "free delivery on orders over 2000" },
    { label: "neutral", text: "estimated delivery 3 to 5 business days" },
    { label: "neutral", text: "cancel anytime in account settings with one click" },
    { label: "neutral", text: "no credit card required for free plan" },
    { label: "neutral", text: "manage cookie preferences or reject all non essential cookies" },
    { label: "neutral", text: "subtotal tax total order summary" },
    { label: "neutral", text: "subscribe to our weekly newsletter optional" },
    { label: "neutral", text: "terms of service and privacy policy" },
    { label: "neutral", text: "in stock ships tomorrow" },
  ];

  function tokenize(text) {
    const clean = String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!clean) return [];
    const words = clean.split(" ");
    const tokens = [...words];
    // Add bigrams for strong phrase capture (e.g., "full price", "auto renew", "call cancel")
    for (let i = 0; i < words.length - 1; i++) {
      tokens.push(words[i] + "_" + words[i + 1]);
    }
    return tokens;
  }

  class NaiveBayesTextClassifier {
    constructor(samples) {
      this.classDocCounts = {};
      this.classTokenCounts = {};
      this.tokenFreqByClass = {};
      this.vocab = new Set();
      this.totalDocs = 0;
      this.train(samples);
    }

    train(samples) {
      for (const s of samples) {
        const label = s.label;
        this.totalDocs++;
        this.classDocCounts[label] = (this.classDocCounts[label] || 0) + 1;
        if (!this.tokenFreqByClass[label]) {
          this.tokenFreqByClass[label] = {};
          this.classTokenCounts[label] = 0;
        }
        for (const tok of tokenize(s.text)) {
          this.vocab.add(tok);
          this.tokenFreqByClass[label][tok] =
            (this.tokenFreqByClass[label][tok] || 0) + 1;
          this.classTokenCounts[label]++;
        }
      }
    }

    predict(text) {
      const tokens = tokenize(text);
      if (tokens.length === 0) {
        return { label: "neutral", confidence: 1.0, scores: { neutral: 1.0 } };
      }

      const vocabSize = this.vocab.size || 1;
      const logProbs = {};
      let maxLog = -Infinity;

      for (const label of Object.keys(this.classDocCounts)) {
        const prior = Math.log(this.classDocCounts[label] / this.totalDocs);
        let logProb = prior;
        const denom = this.classTokenCounts[label] + vocabSize;
        const freqs = this.tokenFreqByClass[label];

        for (const tok of tokens) {
          const count = freqs[tok] || 0;
          logProb += Math.log((count + 1) / denom);
        }
        logProbs[label] = logProb;
        if (logProb > maxLog) maxLog = logProb;
      }

      // Softmax normalization
      let sumExp = 0;
      const scores = {};
      for (const label of Object.keys(logProbs)) {
        const val = Math.exp(logProbs[label] - maxLog);
        scores[label] = val;
        sumExp += val;
      }

      let bestLabel = "neutral";
      let bestScore = -1;
      for (const label of Object.keys(scores)) {
        scores[label] = Number((scores[label] / sumExp).toFixed(4));
        if (scores[label] > bestScore) {
          bestScore = scores[label];
          bestLabel = label;
        }
      }

      return { label: bestLabel, confidence: bestScore, scores };
    }
  }

  const classifier = new NaiveBayesTextClassifier(TRAINING_SAMPLES);

  const exportsObj = { NaiveBayesTextClassifier, classifier, tokenize };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exportsObj;
  } else {
    root.DPD_CLASSIFIER = exportsObj;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
