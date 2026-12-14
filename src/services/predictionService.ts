import { DEMO_DELAY_MS, DEMO_RESPONSES } from "@/data/demoData";
import { findPhraseByClassId, findPhraseByText } from "@/data/phrases";
import { API_CONFIG, ApiError, apiRequest } from "./api";

export type PredictionStatus = "success" | "low_confidence" | "rejected";

export interface PredictionAlternative {
  phrase: string;
  confidence: number;
}

export interface PredictionResult {
  /** Null when the model rejected the input. */
  phrase: string | null;
  phraseId: string | null;
  classId: number | null;
  /** Model-reported confidence between 0 and 1, or null when not provided. */
  confidence: number | null;
  alternatives: PredictionAlternative[];
  processingTimeMs: number | null;
  status: PredictionStatus;
  /** True when this is a demonstration sample rather than model output. */
  demo: boolean;
  timestamp: string;
}

const isProbability = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;

/**
 * Validates a prediction response. Never fills in missing values: a confidence
 * or alternative the backend did not send stays absent.
 */
export function parsePredictionResponse(json: unknown, demo = false): PredictionResult {
  if (!json || typeof json !== "object") {
    throw new ApiError("invalid_response", "The model service returned an unexpected response.");
  }
  const raw = json as Record<string, unknown>;
  const rawStatus = typeof raw["status"] === "string" ? raw["status"].toLowerCase() : "success";
  const classId =
    typeof raw["class_id"] === "number" && Number.isInteger(raw["class_id"])
      ? raw["class_id"]
      : null;
  const known =
    (classId !== null ? findPhraseByClassId(classId) : null) ??
    (typeof raw["phrase"] === "string" ? findPhraseByText(raw["phrase"]) : null);
  const phraseText =
    known?.text ??
    (typeof raw["phrase"] === "string" && raw["phrase"].trim() ? raw["phrase"].trim() : null);

  const rejected = ["rejected", "no_prediction", "low_confidence", "failed", "error"].includes(
    rawStatus,
  );
  if (!phraseText && !rejected) {
    throw new ApiError(
      "invalid_response",
      "The model service responded without a recognised phrase.",
    );
  }

  const confidence = isProbability(raw["confidence"]) ? raw["confidence"] : null;
  const alternatives: PredictionAlternative[] = Array.isArray(raw["alternatives"])
    ? raw["alternatives"]
        .flatMap((item: unknown) => {
          if (!item || typeof item !== "object") return [];
          const alt = item as Record<string, unknown>;
          const phrase = alt["phrase"];
          const score = alt["confidence"];
          if (typeof phrase !== "string" || !isProbability(score)) return [];
          return [{ phrase: findPhraseByText(phrase)?.text ?? phrase, confidence: score }];
        })
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, 3)
    : [];

  let status: PredictionStatus = "success";
  if (rejected && rawStatus !== "low_confidence") status = "rejected";
  else if (!phraseText) status = "rejected";
  else if (
    rawStatus === "low_confidence" ||
    (confidence !== null && confidence < API_CONFIG.lowConfidenceThreshold)
  ) {
    status = "low_confidence";
  }

  const time = raw["processing_time_ms"];
  return {
    phrase: status === "rejected" ? null : phraseText,
    phraseId: status === "rejected" ? null : (known?.id ?? null),
    classId,
    confidence,
    alternatives,
    processingTimeMs: typeof time === "number" && Number.isFinite(time) && time >= 0 ? time : null,
    status,
    demo,
    timestamp: new Date().toISOString(),
  };
}

export interface VideoValidation {
  ok: boolean;
  error: string | null;
}

export function validateVideoFile(file: { name: string; type: string; size: number }): VideoValidation {
  const { acceptedMimeTypes, acceptedExtensions, maxBytes } = API_CONFIG.upload;
  const name = file.name.toLowerCase();
  const typeOk = (acceptedMimeTypes as readonly string[]).includes(file.type.split(";")[0] ?? "");
  const extensionOk = acceptedExtensions.some((ext) => name.endsWith(ext));
  if (!typeOk && !extensionOk) {
    return { ok: false, error: "This file type is not supported. Choose an MP4 or WebM video." };
  }
  if (file.size === 0) return { ok: false, error: "This file is empty. Choose another video." };
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `This video is larger than ${Math.round(maxBytes / 1024 / 1024)} MB. Choose a shorter clip.`,
    };
  }
  return { ok: true, error: null };
}

let demoCursor = 0;

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ApiError("aborted", "The request was cancelled."));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new ApiError("aborted", "The request was cancelled."));
      },
      { once: true },
    );
  });
}

export interface PredictOptions {
  mode: "demo" | "live";
  baseUrl: string;
  signal?: AbortSignal;
}

/**
 * Sends a silent video clip for recognition.
 * Live failures are thrown to the caller; they are never replaced by demo output.
 */
export async function predictVideo(
  video: Blob,
  filename: string,
  options: PredictOptions,
): Promise<PredictionResult> {
  if (options.mode === "demo") {
    await wait(DEMO_DELAY_MS, options.signal);
    const sample = DEMO_RESPONSES[demoCursor % DEMO_RESPONSES.length];
    demoCursor += 1;
    return parsePredictionResponse(sample, true);
  }

  const body = new FormData();
  body.append(API_CONFIG.videoFieldName, video, filename);
  const request = {
    baseUrl: options.baseUrl,
    method: "POST" as const,
    body,
    timeoutMs: API_CONFIG.timeouts.predict,
    parse: (json: unknown) => parsePredictionResponse(json, false),
  };
  return apiRequest(
    API_CONFIG.endpoints.predict,
    options.signal ? { ...request, signal: options.signal } : request,
  );
}
