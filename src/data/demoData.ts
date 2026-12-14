/**
 * Demonstration responses. These are NOT model predictions: they are a fixed,
 * repeating sequence used only in demo mode so the interface can be explored
 * without the Python model. Every result built from them is flagged `demo: true`.
 */
export interface RawPredictionResponse {
  phrase?: unknown;
  class_id?: unknown;
  confidence?: unknown;
  alternatives?: unknown;
  processing_time_ms?: unknown;
  status?: unknown;
}

export const DEMO_RESPONSES: RawPredictionResponse[] = [
  {
    phrase: "Thank you",
    class_id: 3,
    confidence: 0.78,
    alternatives: [
      { phrase: "Excuse me", confidence: 0.12 },
      { phrase: "You are welcome", confidence: 0.06 },
    ],
    processing_time_ms: 1200,
    status: "success",
  },
  {
    phrase: "How are you",
    class_id: 8,
    confidence: 0.64,
    alternatives: [
      { phrase: "Have a good time", confidence: 0.21 },
      { phrase: "Good bye", confidence: 0.09 },
    ],
    processing_time_ms: 1340,
    status: "success",
  },
  {
    phrase: "Nice to meet you",
    class_id: 6,
    confidence: 0.31,
    alternatives: [
      { phrase: "I love this game", confidence: 0.27 },
      { phrase: "Excuse me", confidence: 0.18 },
    ],
    processing_time_ms: 1280,
    status: "success",
  },
  {
    phrase: "Stop navigation",
    class_id: 0,
    confidence: 0.83,
    alternatives: [
      { phrase: "I am sorry", confidence: 0.08 },
      { phrase: "Good bye", confidence: 0.04 },
    ],
    processing_time_ms: 1150,
    status: "success",
  },
];

export const DEMO_DELAY_MS = 1400;
export const DEMO_NOTICE =
  "Demonstration result. This is a fixed sample response, not a prediction from the model.";
