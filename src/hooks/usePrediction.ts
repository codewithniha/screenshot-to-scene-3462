import { useCallback, useEffect, useRef, useState } from "react";
import { useConnection } from "@/context/ConnectionContext";
import { describeApiError, toApiError } from "@/services/api";
import { predictVideo, type PredictionResult } from "@/services/predictionService";

export type PredictionState =
  | { status: "idle"; result: null; error: null }
  | { status: "processing"; result: null; error: null }
  | { status: "success"; result: PredictionResult; error: null }
  | { status: "error"; result: null; error: string };

const IDLE: PredictionState = { status: "idle", result: null, error: null };

export function usePrediction() {
  const { mode, baseUrl } = useConnection();
  const [state, setState] = useState<PredictionState>(IDLE);
  const controllerRef = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setState(IDLE);
  }, []);

  const run = useCallback(
    async (video: Blob, filename: string) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      setState({ status: "processing", result: null, error: null });
      try {
        const result = await predictVideo(video, filename, {
          mode,
          baseUrl,
          signal: controller.signal,
        });
        if (controllerRef.current !== controller) return;
        setState({ status: "success", result, error: null });
      } catch (error) {
        if (controllerRef.current !== controller) return;
        if (toApiError(error).kind === "aborted") {
          setState(IDLE);
          return;
        }
        // A failed live request is reported as a failure. It is never replaced by demo output.
        setState({ status: "error", result: null, error: describeApiError(error) });
      }
    },
    [mode, baseUrl],
  );

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setState(IDLE);
  }, []);

  useEffect(() => () => controllerRef.current?.abort(), []);

  return { state, run, cancel, reset };
}
