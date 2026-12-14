import {
  Camera,
  CameraOff,
  Circle,
  LoaderCircle,
  Maximize,
  Minimize,
  RotateCcw,
  ScanFace,
  Square,
  Upload,
  VideoOff,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePreferences } from "@/context/ThemeContext";
import { useCamera, type CameraStatus } from "@/hooks/useCamera";
import { MAX_RECORDING_MS, useRecorder } from "@/hooks/useRecorder";
import { cn } from "@/lib/utils";
import { formatClock } from "@/utils/format";
import { FaceGuide } from "./FaceGuide";

interface CameraWorkspaceProps {
  /** Object URL of the recorded clip, or null while capturing. */
  clipUrl: string | null;
  onClip: (clip: Blob) => void;
  onRetake: () => void;
  /** Offered as a recovery path when the camera cannot be used. */
  onUseUpload?: () => void;
  /** Locks the controls while a clip is being analyzed. */
  busy?: boolean;
}

const PROBLEMS: Partial<Record<CameraStatus, { title: string; body: string; steps: string[] }>> = {
  denied: {
    title: "Camera access is blocked",
    body: "SilentSpeak AI needs your camera to read lip movements. The microphone is never requested.",
    steps: [
      "Select the camera or lock icon in your browser's address bar.",
      "Set Camera to Allow for this site.",
      "Choose Try again below.",
    ],
  },
  notfound: {
    title: "No camera was found",
    body: "Connect a camera, or make sure another app is not using it, then try again.",
    steps: [],
  },
  unsupported: {
    title: "This browser cannot open the camera",
    body: "Camera capture needs a current browser and a secure (https) connection. You can still upload a video.",
    steps: [],
  },
  error: {
    title: "The camera could not start",
    body: "Another app may be using it. Close other apps that use the camera, then try again.",
    steps: [],
  },
};

export function CameraWorkspace({ clipUrl, onClip, onRetake, onUseUpload, busy = false }: CameraWorkspaceProps) {
  const { preferences, setPreference } = usePreferences();
  const camera = useCamera();
  const { start: startCamera, stop: stopCamera } = camera;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const handleComplete = useCallback(
    (clip: Blob) => {
      // The camera is released as soon as a clip exists; Retake turns it back on.
      stopCamera();
      onClip(clip);
    },
    [onClip, stopCamera],
  );
  const recorder = useRecorder(handleComplete);

  useEffect(() => {
    const video = videoRef.current;
    if (video && camera.stream) {
      video.srcObject = camera.stream;
      void video.play().catch(() => undefined);
    }
  }, [camera.stream, clipUrl]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const enableCamera = () => void startCamera(preferences.cameraId || undefined);

  const toggleFullscreen = () => {
    const element = containerRef.current;
    if (!element) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void element.requestFullscreen?.().catch(() => undefined);
  };

  // When a clip is discarded (Retake or Try again), turn the camera back on.
  const previousClip = useRef(clipUrl);
  useEffect(() => {
    if (previousClip.current && !clipUrl) void startCamera(preferences.cameraId || undefined);
    previousClip.current = clipUrl;
  }, [clipUrl, startCamera, preferences.cameraId]);

  const active = camera.status === "active" && !clipUrl;
  const problem = PROBLEMS[camera.status];

  return (
    <div ref={containerRef} className={cn("bg-card", fullscreen && "flex h-full flex-col")}>
      <div
        className={cn(
          "relative overflow-hidden bg-stage text-stage-foreground",
          fullscreen ? "min-h-0 flex-1" : "aspect-video",
        )}
      >
        {clipUrl ? (
          <>
            <video
              key={clipUrl}
              src={clipUrl}
              controls
              playsInline
              muted
              loop
              aria-label="Recorded clip preview"
              className="size-full object-contain"
            />
            <span className="absolute top-3 left-3 rounded-full bg-stage/75 px-2.5 py-1 text-xs font-medium">
              Recorded clip · video only
            </span>
          </>
        ) : active ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              aria-label="Live camera preview"
              className={cn("size-full object-cover", preferences.mirrorPreview && "-scale-x-100")}
            />
            {preferences.showGuides && <FaceGuide />}
            <div className="absolute top-3 left-3 flex items-center gap-2">
              {recorder.recording ? (
                <span
                  role="status"
                  className="inline-flex items-center gap-2 rounded-full bg-stage/80 px-2.5 py-1 text-xs font-medium tabular"
                >
                  <span className="size-2 animate-rec rounded-full bg-recording" aria-hidden="true" />
                  Recording {formatClock(recorder.elapsedMs)}
                  <span className="text-stage-muted">/ {formatClock(MAX_RECORDING_MS)}</span>
                </span>
              ) : (
                <span className="rounded-full bg-stage/75 px-2.5 py-1 text-xs font-medium">
                  Camera on · no audio
                </span>
              )}
            </div>
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            {camera.status === "requesting" ? (
              <>
                <LoaderCircle aria-hidden="true" className="size-6 animate-spin text-stage-muted" />
                <p role="status" className="mt-4 text-sm font-medium">
                  Waiting for camera permission…
                </p>
                <p className="mt-1 text-sm text-stage-muted">Choose Allow in your browser's prompt.</p>
              </>
            ) : problem ? (
              <div role="alert" className="max-w-md">
                <span className="mx-auto flex size-11 items-center justify-center rounded-full border border-stage-border bg-stage-surface">
                  <VideoOff aria-hidden="true" className="size-5 text-stage-muted" />
                </span>
                <p className="mt-4 text-base font-medium">{problem.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-stage-muted">{problem.body}</p>
                {problem.steps.length > 0 && (
                  <ol className="mx-auto mt-3 max-w-sm list-decimal space-y-1 pl-5 text-left text-sm text-stage-muted">
                    {problem.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                )}
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {camera.status !== "unsupported" && (
                    <Button type="button" size="sm" onClick={enableCamera}>
                      <RotateCcw aria-hidden="true" />
                      Try again
                    </Button>
                  )}
                  {onUseUpload && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-stage-border bg-stage-surface text-stage-foreground hover:bg-stage-border hover:text-stage-foreground"
                      onClick={onUseUpload}
                    >
                      <Upload aria-hidden="true" />
                      Upload a video instead
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <span className="flex size-12 items-center justify-center rounded-full border border-stage-border bg-stage-surface">
                  <Camera aria-hidden="true" className="size-5 text-stage-muted" />
                </span>
                <p className="mt-5 text-lg font-medium tracking-tight">Ready when you are</p>
                <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-stage-muted">
                  Enable your camera to begin visual speech recognition.
                </p>
                <Button type="button" className="mt-6" onClick={enableCamera}>
                  <Camera aria-hidden="true" />
                  Enable camera
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t px-3 py-3 sm:px-4">
        <div className="order-1 flex w-full items-center gap-2 sm:order-none sm:w-auto">
          {clipUrl ? (
            <Button
              type="button"
              variant="outline"
              className="h-11 flex-1 sm:h-9 sm:flex-none"
              disabled={busy}
              onClick={onRetake}
            >
              <RotateCcw aria-hidden="true" />
              Retake
            </Button>
          ) : recorder.recording ? (
            <Button
              type="button"
              variant="destructive"
              className="h-11 flex-1 sm:h-9 sm:flex-none"
              onClick={recorder.stop}
            >
              <Square aria-hidden="true" className="fill-current" />
              Stop recording
            </Button>
          ) : (
            <Button
              type="button"
              className="h-11 flex-1 sm:h-9 sm:flex-none"
              disabled={!active || !camera.stream}
              onClick={() => camera.stream && recorder.start(camera.stream)}
            >
              <Circle aria-hidden="true" className="fill-current" />
              Record
            </Button>
          )}
        </div>

        {active && camera.devices.length > 1 && !fullscreen && (
          <Select
            value={camera.activeDeviceId}
            disabled={recorder.recording}
            onValueChange={(deviceId) => {
              setPreference("cameraId", deviceId);
              void startCamera(deviceId);
            }}
          >
            <SelectTrigger aria-label="Camera" className="h-9 w-full min-w-0 sm:w-52">
              <SelectValue placeholder="Choose camera" />
            </SelectTrigger>
            <SelectContent>
              {camera.devices.map((device) => (
                <SelectItem key={device.deviceId} value={device.deviceId}>
                  {device.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <div className="ml-auto flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-pressed={preferences.showGuides}
            aria-label="Positioning guide"
            title="Positioning guide"
            className={cn(preferences.showGuides && "bg-accent text-foreground")}
            onClick={() => setPreference("showGuides", !preferences.showGuides)}
          >
            <ScanFace aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={recorder.recording || Boolean(clipUrl) || camera.status === "requesting"}
            aria-label={active ? "Turn camera off" : "Turn camera on"}
            title={active ? "Turn camera off" : "Turn camera on"}
            onClick={() => (active ? stopCamera() : enableCamera())}
          >
            {active ? <CameraOff aria-hidden="true" /> : <Camera aria-hidden="true" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            onClick={toggleFullscreen}
          >
            {fullscreen ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
          </Button>
        </div>
      </div>

      {recorder.error && (
        <p role="alert" className="border-t px-4 py-2.5 text-sm text-destructive">
          {recorder.error}
        </p>
      )}
    </div>
  );
}
