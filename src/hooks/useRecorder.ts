import { useCallback, useEffect, useRef, useState } from "react";

const MIME_CANDIDATES = [
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
  "video/mp4",
];

export const MAX_RECORDING_MS = 12000;

function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

/** Records a video-only clip from a camera stream. Stops itself after MAX_RECORDING_MS. */
export function useRecorder(onComplete: (clip: Blob) => void) {
  const [recording, setRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const discardRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const clearTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  };

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }, []);

  const start = useCallback(
    (stream: MediaStream) => {
      if (typeof MediaRecorder === "undefined") {
        setError("This browser cannot record video. Upload a video file instead.");
        return;
      }
      setError(null);
      try {
        const mimeType = pickMimeType();
        // Record the video track only, so no audio can ever be captured.
        const videoOnly = new MediaStream(stream.getVideoTracks());
        const recorder = new MediaRecorder(videoOnly, mimeType ? { mimeType } : {});
        chunksRef.current = [];
        discardRef.current = false;
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) chunksRef.current.push(event.data);
        };
        recorder.onstop = () => {
          clearTimer();
          setRecording(false);
          recorderRef.current = null;
          const clip = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
          chunksRef.current = [];
          if (!discardRef.current && clip.size > 0) onCompleteRef.current(clip);
        };
        recorder.onerror = () => {
          setError("Recording stopped unexpectedly. Try again.");
          discardRef.current = true;
          stop();
        };
        recorderRef.current = recorder;
        recorder.start(250);
        const startedAt = Date.now();
        setElapsedMs(0);
        setRecording(true);
        timerRef.current = setInterval(() => {
          const elapsed = Date.now() - startedAt;
          setElapsedMs(elapsed);
          if (elapsed >= MAX_RECORDING_MS) stop();
        }, 200);
      } catch {
        setError("Recording could not start. Try again or upload a video file.");
      }
    },
    [stop],
  );

  useEffect(
    () => () => {
      discardRef.current = true;
      clearTimer();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") recorder.stop();
    },
    [],
  );

  return { recording, elapsedMs, error, start, stop };
}
