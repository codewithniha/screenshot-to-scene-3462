import { useCallback, useEffect, useRef, useState } from "react";

export type CameraStatus =
  "idle" | "requesting" | "active" | "denied" | "notfound" | "unsupported" | "error";

export interface CameraDevice {
  deviceId: string;
  label: string;
}

/** Video-only camera access. Never requests the microphone. */
export function useCamera() {
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<CameraDevice[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState("");
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef(0);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      setDevices(
        all
          .filter((device) => device.kind === "videoinput" && device.deviceId)
          .map((device, index) => ({
            deviceId: device.deviceId,
            label: device.label || `Camera ${index + 1}`,
          })),
      );
    } catch {
      // Device listing is optional.
    }
  }, []);

  const stop = useCallback(() => {
    requestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
    setStatus((current) => (current === "active" || current === "requesting" ? "idle" : current));
  }, []);

  const start = useCallback(
    async (deviceId?: string) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("unsupported");
        return;
      }
      const request = (requestRef.current += 1);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setStatus("requesting");

      const open = (id?: string) =>
        navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            ...(id ? { deviceId: { exact: id } } : { facingMode: "user" }),
          },
        });

      try {
        let next: MediaStream;
        try {
          next = await open(deviceId);
        } catch (error) {
          // A saved camera may be unplugged: fall back to the default one.
          if (deviceId && error instanceof DOMException && error.name === "OverconstrainedError") {
            next = await open();
          } else {
            throw error;
          }
        }
        if (request !== requestRef.current) {
          next.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = next;
        setStream(next);
        setActiveDeviceId(next.getVideoTracks()[0]?.getSettings().deviceId ?? "");
        setStatus("active");
        next.getVideoTracks()[0]?.addEventListener("ended", () => {
          if (streamRef.current === next) {
            streamRef.current = null;
            setStream(null);
            setStatus("idle");
          }
        });
        void refreshDevices();
      } catch (error) {
        if (request !== requestRef.current) return;
        const name = error instanceof DOMException ? error.name : "";
        if (name === "NotAllowedError" || name === "SecurityError") setStatus("denied");
        else if (name === "NotFoundError" || name === "OverconstrainedError") setStatus("notfound");
        else setStatus("error");
      }
    },
    [refreshDevices],
  );

  useEffect(() => {
    void refreshDevices();
    const media = navigator.mediaDevices;
    media?.addEventListener?.("devicechange", refreshDevices);
    return () => {
      media?.removeEventListener?.("devicechange", refreshDevices);
      requestRef.current += 1;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [refreshDevices]);

  return { status, stream, devices, activeDeviceId, start, stop, refreshDevices };
}
