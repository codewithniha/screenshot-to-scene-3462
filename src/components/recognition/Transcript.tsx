import { AnimatePresence, motion } from "framer-motion";
import { Copy, Download, MessagesSquare, Trash2, Volume2 } from "lucide-react";
import { EmptyState } from "@/components/feedback/EmptyState";
import { Button } from "@/components/ui/button";
import type { Session } from "@/context/SessionContext";
import { formatPercent, formatTime } from "@/utils/format";

export function entryNote(entry: Session["entries"][number]): string {
  if (entry.source === "manual") return "Selected manually";
  if (entry.corrected) return `Corrected from “${entry.predictedPhrase ?? "unknown"}”`;
  const confidence =
    entry.confidence !== null ? `Confidence ${formatPercent(entry.confidence)}` : "Confidence not reported";
  return entry.confirmed ? `${confidence} · Confirmed` : confidence;
}

export function Transcript({
  session,
  onSpeak,
  onCopy,
  onDelete,
  onClear,
  onExport,
}: {
  session: Session | null;
  onSpeak: (phrase: string) => void;
  onCopy: (phrase: string) => void;
  onDelete: (entryId: string) => void;
  onClear: () => void;
  onExport: () => void;
}) {
  const entries = session?.entries ?? [];
  return (
    <section aria-labelledby="transcript-heading" className="rounded-xl border bg-card shadow-soft">
      <div className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 id="transcript-heading" className="text-sm font-medium text-foreground">
            Communication transcript
            <span className="ml-2 font-normal text-muted-foreground tabular">{entries.length}</span>
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            A list of individually recognized or manually confirmed supported phrases, not a
            continuous transcription.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button type="button" variant="outline" size="sm" disabled={entries.length === 0} onClick={onExport}>
            <Download aria-hidden="true" />
            Export session
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={entries.length === 0} onClick={onClear}>
            <Trash2 aria-hidden="true" />
            Clear session
          </Button>
        </div>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="Your session is empty"
          description="Confirm a recognized phrase or add one manually and it will be listed here."
          className="py-10"
        />
      ) : (
        <ol className="divide-y">
          <AnimatePresence initial={false}>
            {entries.map((entry) => (
              <motion.li
                key={entry.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-foreground">{entry.phrase}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground tabular">
                      {formatTime(entry.timestamp)} · {entryNote(entry)}
                      {entry.demo ? " · Demonstration" : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Speak “${entry.phrase}”`}
                      onClick={() => onSpeak(entry.phrase)}
                    >
                      <Volume2 aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Copy “${entry.phrase}”`}
                      onClick={() => onCopy(entry.phrase)}
                    >
                      <Copy aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete “${entry.phrase}” from the session`}
                      onClick={() => onDelete(entry.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
    </section>
  );
}
