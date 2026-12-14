import type { ModelMetrics, TrainingHistoryPoint } from "@/data/modelMetrics";
import { API_CONFIG, ApiError, apiRequest } from "./api";

export interface HealthResult {
  modelVersion: string | null;
}

const asRecord = (json: unknown): Record<string, unknown> => {
  if (!json || typeof json !== "object" || Array.isArray(json)) {
    throw new ApiError("invalid_response", "The model service returned an unexpected response.");
  }
  return json as Record<string, unknown>;
};

export function checkHealth(baseUrl: string, signal?: AbortSignal): Promise<HealthResult> {
  const request = {
    baseUrl,
    timeoutMs: API_CONFIG.timeouts.health,
    retries: 1,
    parse: (json: unknown): HealthResult => {
      const raw = asRecord(json);
      const version = raw["model_version"] ?? raw["version"];
      return { modelVersion: typeof version === "string" ? version : null };
    },
  };
  return apiRequest(API_CONFIG.endpoints.health, signal ? { ...request, signal } : request);
}

/** Optional values the backend may report. Anything it omits falls back to the recorded notebook results. */
export type ReportedMetrics = Partial<Pick<ModelMetrics, "trainingHistory" | "confusionMatrix" | "modelVersion">>;

export function fetchModelMetrics(baseUrl: string, signal?: AbortSignal): Promise<ReportedMetrics> {
  const request = {
    baseUrl,
    timeoutMs: API_CONFIG.timeouts.metrics,
    retries: 1,
    parse: (json: unknown): ReportedMetrics => {
      const raw = asRecord(json);
      const reported: ReportedMetrics = {};
      const history = raw["training_history"];
      if (Array.isArray(history)) {
        const points: TrainingHistoryPoint[] = history.flatMap((item: unknown) => {
          if (!item || typeof item !== "object") return [];
          const point = item as Record<string, unknown>;
          const epoch = point["epoch"];
          const valLoss = point["val_loss"];
          return typeof epoch === "number" && typeof valLoss === "number"
            ? [{ epoch, valLoss }]
            : [];
        });
        if (points.length > 0) reported.trainingHistory = points;
      }
      const matrix = raw["confusion_matrix"];
      if (
        Array.isArray(matrix) &&
        matrix.length > 0 &&
        matrix.every(
          (row: unknown) => Array.isArray(row) && row.every((cell) => typeof cell === "number"),
        )
      ) {
        reported.confusionMatrix = matrix as number[][];
      }
      const version = raw["model_version"];
      if (typeof version === "string") reported.modelVersion = version;
      return reported;
    },
  };
  return apiRequest(API_CONFIG.endpoints.metrics, signal ? { ...request, signal } : request);
}

export interface PersonalizationSample {
  phrase: string;
  video: Blob;
}

export interface PersonalizationResult {
  status: string;
  message: string | null;
  baselineAccuracy: number | null;
  personalizedAccuracy: number | null;
}

export function submitPersonalization(
  baseUrl: string,
  samples: PersonalizationSample[],
  signal?: AbortSignal,
): Promise<PersonalizationResult> {
  const body = new FormData();
  samples.forEach((sample, index) => {
    body.append("videos", sample.video, `sample-${index + 1}.webm`);
    body.append("phrases", sample.phrase);
  });
  const num = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) ? value : null;
  const request = {
    baseUrl,
    method: "POST" as const,
    body,
    timeoutMs: API_CONFIG.timeouts.personalize,
    parse: (json: unknown): PersonalizationResult => {
      const raw = asRecord(json);
      return {
        status: typeof raw["status"] === "string" ? raw["status"] : "received",
        message: typeof raw["message"] === "string" ? raw["message"] : null,
        baselineAccuracy: num(raw["baseline_accuracy"]),
        personalizedAccuracy: num(raw["personalized_accuracy"]),
      };
    },
  };
  return apiRequest(API_CONFIG.endpoints.personalize, signal ? { ...request, signal } : request);
}
