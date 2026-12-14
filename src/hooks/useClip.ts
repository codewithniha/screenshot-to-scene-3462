import { useCallback, useEffect, useRef, useState } from "react";

export interface Clip {
  blob: Blob;
  url: string;
  name: string;
  size: number;
  source: "camera" | "upload";
}

/** Holds the current video clip in memory only and releases its object URL when replaced. */
export function useClip() {
  const [clip, setClipState] = useState<Clip | null>(null);
  const urlRef = useRef<string | null>(null);

  const setClip = useCallback((next: Pick<Clip, "blob" | "name" | "source"> | null) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = next ? URL.createObjectURL(next.blob) : null;
    setClipState(
      next && urlRef.current ? { ...next, url: urlRef.current, size: next.blob.size } : null,
    );
  }, []);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  return [clip, setClip] as const;
}
