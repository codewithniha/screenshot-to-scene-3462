/**
 * Centralized API configuration and request helper for the Python model service.
 * The endpoints below are proposed contracts; adjust them here to match the real backend.
 */
export const API_CONFIG = {
  /** Set VITE_API_BASE_URL at build time, or enter an address in Settings. */
  envBaseUrl: String(import.meta.env["VITE_API_BASE_URL"] ?? "").trim(),
  endpoints: {
    health: "/api/health",
    predict: "/api/predict",
    phrases: "/api/phrases",
    metrics: "/api/model/metrics",
    personalize: "/api/personalize",
  },
  /** Multipart field name the backend expects for the video file. */
  videoFieldName: "video",
  timeouts: { health: 6000, predict: 60000, metrics: 10000, personalize: 120000 },
  /** Below this model-reported confidence the result is shown as low confidence. */
  lowConfidenceThreshold: 0.5,
  upload: {
    maxBytes: 50 * 1024 * 1024,
    acceptedMimeTypes: ["video/mp4", "video/webm"],
    acceptedExtensions: [".mp4", ".webm"],
  },
} as const;

export type ApiErrorKind =
  "not_configured" | "network" | "timeout" | "aborted" | "http" | "invalid_response";

export class ApiError extends Error {
  kind: ApiErrorKind;
  status: number | null;
  constructor(kind: ApiErrorKind, message: string, status: number | null = null) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}

export function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, "");
}

export interface RequestOptions<T> {
  baseUrl: string;
  method?: "GET" | "POST";
  body?: FormData;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Extra attempts after a network failure or timeout. Use only for safe requests. */
  retries?: number;
  /** Validates the JSON body and returns typed data, or throws ApiError("invalid_response"). */
  parse: (json: unknown) => T;
}

async function requestOnce<T>(url: string, options: RequestOptions<T>): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? 15000);
  const onAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener("abort", onAbort, { once: true });
  }

  try {
    let response: Response;
    try {
      const init: RequestInit = { method: options.method ?? "GET", signal: controller.signal };
      if (options.body) init.body = options.body;
      response = await fetch(url, init);
    } catch {
      if (timedOut) throw new ApiError("timeout", "The model service took too long to respond.");
      if (controller.signal.aborted) throw new ApiError("aborted", "The request was cancelled.");
      throw new ApiError("network", "The model service could not be reached.");
    }

    if (!response.ok) {
      let detail = "";
      try {
        const body: unknown = await response.json();
        if (body && typeof body === "object") {
          const record = body as Record<string, unknown>;
          const value = record["detail"] ?? record["message"] ?? record["error"];
          if (typeof value === "string") detail = value;
        }
      } catch {
        // The error body is optional.
      }
      throw new ApiError(
        "http",
        detail || `The model service returned an error (HTTP ${response.status}).`,
        response.status,
      );
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch {
      if (timedOut) throw new ApiError("timeout", "The model service took too long to respond.");
      if (controller.signal.aborted) throw new ApiError("aborted", "The request was cancelled.");
      throw new ApiError("invalid_response", "The model service returned an unreadable response.");
    }
    return options.parse(json);
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onAbort);
  }
}

export async function apiRequest<T>(path: string, options: RequestOptions<T>): Promise<T> {
  const base = normalizeBaseUrl(options.baseUrl);
  if (!base) {
    throw new ApiError("not_configured", "No model service address is configured.");
  }
  const attempts = 1 + Math.max(0, options.retries ?? 0);
  let lastError: ApiError | null = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await requestOnce(`${base}${path}`, options);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind !== "network" && apiError.kind !== "timeout") throw apiError;
      lastError = apiError;
    }
  }
  throw lastError ?? new ApiError("network", "The model service could not be reached.");
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  return new ApiError("network", error instanceof Error ? error.message : "Unexpected error.");
}

/** Plain-language message for any error thrown by the service layer. */
export function describeApiError(error: unknown): string {
  const apiError = toApiError(error);
  switch (apiError.kind) {
    case "not_configured":
      return "No model service address is configured. Add one in Settings or use demo mode.";
    case "network":
      return "The model service could not be reached. Check that it is running and allows requests from this site.";
    case "timeout":
      return "The model service took too long to respond. Try again in a moment.";
    case "aborted":
      return "The request was cancelled.";
    case "invalid_response":
      return apiError.message;
    case "http":
      return apiError.message;
  }
}
