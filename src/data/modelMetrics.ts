/**
 * Results recorded in the training notebook. These are the only model figures
 * shown in the interface unless the backend supplies GET /api/model/metrics.
 */
export interface TrainingHistoryPoint {
  epoch: number;
  valLoss: number;
}

export interface ModelMetrics {
  dataset: string;
  framework: string;
  testAccuracy: number;
  validationLoss: number;
  recordingsDiscovered: number;
  speakers: number;
  phraseClasses: number;
  epochs: number;
  split: { training: number; validation: number; testing: number; skipped: number };
  /** Per-epoch validation loss. Null until real training history is supplied. */
  trainingHistory: TrainingHistoryPoint[] | null;
  /** Row = actual phrase, column = predicted phrase. Null until supplied. */
  confusionMatrix: number[][] | null;
  modelVersion: string | null;
}

export const RECORDED_METRICS: ModelMetrics = {
  dataset: "MIRACL-VC1",
  framework: "Python · PyTorch (GPU-supported training)",
  testAccuracy: 0.5562,
  validationLoss: 1.7211,
  recordingsDiscovered: 1500,
  speakers: 15,
  phraseClasses: 10,
  epochs: 40,
  split: { training: 1097, validation: 200, testing: 178, skipped: 25 },
  trainingHistory: null,
  confusionMatrix: null,
  modelVersion: null,
};

export const MODEL_LIMITATIONS = [
  "Closed vocabulary: the model chooses between ten fixed phrases. It cannot transcribe arbitrary sentences or continuous speech.",
  "Recorded test accuracy is 55.62%, so a substantial share of predictions will be wrong. Always review a result before relying on it.",
  "Trained on 15 speakers from a single dataset. Performance for new faces, lighting, camera angles and speaking styles may be lower.",
  "Per-prediction confidence is the model's own estimate and is not calibrated proof of correctness.",
  "This is a research prototype, not a medical device or a certified assistive technology.",
];

export const FUTURE_IMPROVEMENTS = [
  "Larger and more diverse training data across speakers, lighting and devices.",
  "A broader phrase vocabulary, loaded from the model service.",
  "Per-user calibration and personalization once adaptation endpoints are available.",
  "Published confusion matrix and per-phrase precision and recall.",
  "On-device lip-region tracking to give real-time capture feedback.",
];
