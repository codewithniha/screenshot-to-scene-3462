import { FileVideo, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { API_CONFIG } from "@/services/api";
import { validateVideoFile } from "@/services/predictionService";
import { formatBytes } from "@/utils/format";

interface UploadWorkspaceProps {
  clip: { url: string; name: string; size: number } | null;
  onFile: (file: File) => void;
  onRemove: () => void;
  busy?: boolean;
}

export function UploadWorkspace({ clip, onFile, onRemove, busy = false }: UploadWorkspaceProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accept = (file: File | undefined) => {
    if (!file) return;
    const validation = validateVideoFile(file);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }
    setError(null);
    onFile(file);
  };

  const browse = () => inputRef.current?.click();

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-label="Choose a video file"
        accept={[...API_CONFIG.upload.acceptedMimeTypes, ...API_CONFIG.upload.acceptedExtensions].join(",")}
        onChange={(event) => {
          accept(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {clip ? (
        <>
          <div className="aspect-video bg-stage">
            <video
              key={clip.url}
              src={clip.url}
              controls
              playsInline
              muted
              aria-label={`Preview of ${clip.name}`}
              className="size-full object-contain"
            />
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t px-3 py-3 sm:px-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/60">
                <FileVideo aria-hidden="true" className="size-4 text-muted-foreground" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{clip.name}</p>
                <p className="text-xs text-muted-foreground tabular">{formatBytes(clip.size)}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={browse}>
                <RefreshCw aria-hidden="true" />
                Replace
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setError(null);
                  onRemove();
                }}
              >
                <Trash2 aria-hidden="true" />
                Remove
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="p-3 sm:p-4">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              accept(event.dataTransfer.files[0]);
            }}
            className={cn(
              "flex aspect-video flex-col items-center justify-center rounded-lg border border-dashed px-6 text-center transition-colors duration-200",
              dragging ? "border-primary bg-brand-surface" : "border-input bg-muted/40",
            )}
          >
            <span className="flex size-12 items-center justify-center rounded-full border bg-card">
              <UploadCloud aria-hidden="true" className="size-5 text-muted-foreground" />
            </span>
            <p className="mt-5 text-base font-medium tracking-tight text-foreground">
              {dragging ? "Drop the video to add it" : "Drag and drop a video"}
            </p>
            <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">
              MP4 or WebM, up to {Math.round(API_CONFIG.upload.maxBytes / 1024 / 1024)} MB. One
              supported phrase per clip, with the lips clearly visible.
            </p>
            <Button type="button" variant="outline" className="mt-5" onClick={browse}>
              Browse files
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="border-t px-4 py-2.5 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
