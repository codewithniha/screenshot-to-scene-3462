import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  CircleCheck,
  Copy,
  Hand,
  ListPlus,
  LoaderCircle,
  MessageSquareText,
  PencilLine,
  RotateCcw,
  TriangleAlert,
  Volume2,
  X,
} from "lucide-react";
import { DemoBadge, Notice } from "@/components/feedback/Notice";
import { EmptyState } from "@/components/feedback/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DEMO_NOTICE } from "@/data/demoData";
import type { Phrase } from "@/data/phrases";
import type { PredictionState } from "@/hooks/usePrediction";
import { cn } from "@/lib/utils";
import { formatPercent, formatTime } from "@/utils/format";
import { ConfidenceBar } from "./ConfidenceBar";

export interface ResultsPanelProps {
  state: PredictionState;
  /** Phrase chosen by the user in place of, or without, a model prediction. */
  override: string | null;
  practiceTarget: Phrase | null;
  added: boolean;
  hasClip: boolean;
  demoMode: boolean;
  speaking: boolean;
  onSpeak: () => void;
  onCopy: () => void;
  onConfirm: () => void;
  onAdd: () => void;
  onTryAgain: () => void;
  onPick: () => void;
  onCancel: () => void;
  onRetry: () => void;
}

function StatusBadge({ kind }: { kind: "success" | "low" | "manual" | "corrected" | "rejected" }) {
  const config = {
    success: { label: "Recognized", icon: CircleCheck, className: "border-success/30 bg-success-surface text-success" },
    low: { label: "Low confidence", icon: TriangleAlert, className: "border-warning/30 bg-warning-surface text-warning" },
    rejected: { label: "Not recognized", icon: TriangleAlert, className: "border-warning/30 bg-warning-surface text-warning" },
    manual: { label: "Selected manually", icon: Hand, className: "border-border bg-muted text-foreground" },
    corrected: { label: "Corrected by you", icon: PencilLine, className: "border-border bg-muted text-foreground" },
  }[kind];
  const Icon = config.icon;
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full border px-2 text-xs font-medium", config.className)}>
      <Icon aria-hidden="true" className="size-3" />
      {config.label}
    </span>
  );
}

export function ResultsPanel(props: ResultsPanelProps) {
  const { state, override, practiceTarget, added, hasClip, demoMode, speaking } = props;
  const result = state.result;
  const predicted = result?.phrase ?? null;
  const phrase = override ?? predicted;
  const corrected = Boolean(override && predicted && override !== predicted);
  const manual = Boolean(override && !predicted);
  const kind = manual
    ? "manual"
    : corrected
      ? "corrected"
      : result?.status === "low_confidence"
        ? "low"
        : "success";

  const announcement =
    state.status === "processing"
      ? "Analyzing video."
      : state.status === "error"
        ? `Recognition failed. ${state.error}`
        : phrase
          ? `${manual ? "Selected phrase" : corrected ? "Corrected phrase" : result?.demo ? "Demonstration result" : "Recognized phrase"}: ${phrase}.${
              !manual && !corrected && result?.confidence != null
                ? ` Model-reported confidence ${formatPercent(result.confidence)}.`
                : ""
            }`
          : result?.status === "rejected"
            ? "The model could not recognize a supported phrase."
            : "";

  let view: "processing" | "error" | "result" | "rejected" | "empty" = "empty";
  if (state.status === "processing") view = "processing";
  else if (phrase) view = "result";
  else if (state.status === "error") view = "error";
  else if (result?.status === "rejected") view = "rejected";

  return (
    <section aria-labelledby="results-heading" className="rounded-xl border bg-card shadow-soft">
      <div className="flex h-14 items-center justify-between border-b px-5">
        <h2 id="results-heading" className="text-sm font-medium text-foreground">
          Recognition results
        </h2>
        {view === "result" && result?.demo && !manual && <DemoBadge />}
      </div>
      <p aria-live="polite" role="status" className="sr-only">
        {announcement}
      </p>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view + (phrase ?? "")}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {view === "empty" && (
            <EmptyState
              icon={MessageSquareText}
              title="No prediction yet"
              description="Record or upload a clip of one supported phrase, then analyze it. The predicted phrase will appear here."
              action={
                <Button type="button" variant="outline" size="sm" onClick={props.onPick}>
                  <Hand aria-hidden="true" />
                  Select a phrase manually
                </Button>
              }
              className="py-14"
            />
          )}

          {view === "processing" && (
            <div className="space-y-5 p-5">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-primary" />
                {demoMode ? "Preparing a demonstration result…" : "Uploading and analyzing your clip…"}
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div className="h-full w-2/5 animate-indeterminate rounded-full bg-primary" />
              </div>
              <div className="space-y-3" aria-hidden="true">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="h-2 w-full" />
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <Skeleton className="h-9" />
                  <Skeleton className="h-9" />
                </div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={props.onCancel}>
                <X aria-hidden="true" />
                Cancel
              </Button>
            </div>
          )}

          {view === "error" && state.status === "error" && (
            <div className="space-y-4 p-5">
              <Notice tone="error" title="Recognition did not complete">
                {state.error} No prediction was made.
              </Notice>
              <div className="flex flex-wrap gap-2">
                {hasClip && (
                  <Button type="button" size="sm" onClick={props.onRetry}>
                    <RotateCcw aria-hidden="true" />
                    Retry analysis
                  </Button>
                )}
                <Button type="button" variant="outline" size="sm" onClick={props.onPick}>
                  <Hand aria-hidden="true" />
                  Select a phrase manually
                </Button>
              </div>
            </div>
          )}

          {view === "rejected" && (
            <div className="space-y-4 p-5">
              <StatusBadge kind="rejected" />
              <Notice tone="warning" title="No supported phrase was recognized">
                The model did not return a usable prediction for this clip. Record again with your
                lips clearly visible, or choose the phrase yourself.
              </Notice>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={props.onTryAgain}>
                  <RotateCcw aria-hidden="true" />
                  Try again
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={props.onPick}>
                  <Hand aria-hidden="true" />
                  Select a phrase manually
                </Button>
              </div>
            </div>
          )}

          {view === "result" && phrase && (
            <div className="p-5">
              <StatusBadge kind={kind} />
              <p className="mt-4 text-[34px] leading-[1.1] font-semibold tracking-tight text-balance text-foreground sm:text-[40px]">
                “{phrase}”
              </p>
              {corrected && (
                <p className="mt-2 text-sm text-muted-foreground">
                  The model predicted “{predicted}”. You replaced it.
                </p>
              )}

              {result?.demo && !manual && (
                <Notice tone="demo" className="mt-4">
                  {DEMO_NOTICE}
                </Notice>
              )}

              {result && predicted && (
                <div className="mt-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm text-muted-foreground">
                      {corrected ? "Model confidence in its prediction" : "Model-reported confidence"}
                    </span>
                    <span className="text-sm font-medium text-foreground tabular">
                      {result.confidence !== null ? formatPercent(result.confidence) : "Not reported"}
                    </span>
                  </div>
                  {result.confidence !== null && (
                    <div className="mt-2">
                      <ConfidenceBar
                        value={result.confidence}
                        label="Model-reported confidence"
                        low={result.status === "low_confidence"}
                      />
                    </div>
                  )}
                </div>
              )}

              {result?.status === "low_confidence" && !override && (
                <Notice tone="warning" className="mt-4" title="The model is unsure about this result">
                  Record again with your lips clearly visible, or select the phrase you meant.
                </Notice>
              )}

              {practiceTarget && predicted && (
                <Notice
                  tone={predicted === practiceTarget.text ? "info" : "warning"}
                  className="mt-4"
                  title={
                    predicted === practiceTarget.text
                      ? "Matches your practice target"
                      : "Does not match your practice target"
                  }
                >
                  Target: “{practiceTarget.text}”. Prediction: “{predicted}”.
                </Notice>
              )}

              {result && predicted && (
                <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-4 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Status</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {result.status === "low_confidence" ? "Low confidence" : "Recognized"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Processing time</dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular">
                      {result.processingTimeMs !== null
                        ? `${(result.processingTimeMs / 1000).toFixed(2)} s`
                        : "Not reported"}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Predicted at</dt>
                    <dd className="mt-0.5 font-medium text-foreground tabular">
                      {formatTime(result.timestamp)}
                    </dd>
                  </div>
                </dl>
              )}

              {result && result.alternatives.length > 0 && (
                <div className="mt-5 border-t pt-4">
                  <h3 className="text-sm font-medium text-foreground">Other candidates</h3>
                  <ul className="mt-3 space-y-3">
                    {result.alternatives.map((alternative) => (
                      <li key={alternative.phrase}>
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className="truncate text-foreground">{alternative.phrase}</span>
                          <span className="text-muted-foreground tabular">
                            {formatPercent(alternative.confidence)}
                          </span>
                        </div>
                        <div className="mt-1.5">
                          <ConfidenceBar
                            value={alternative.confidence}
                            label={`Score for ${alternative.phrase}`}
                            subtle
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 space-y-2">
                <Button type="button" className="h-11 w-full" onClick={props.onSpeak}>
                  <Volume2 aria-hidden="true" />
                  {speaking ? "Speaking… replay" : "Speak aloud"}
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant="outline" disabled={added} onClick={props.onConfirm}>
                    <Check aria-hidden="true" />
                    {added ? "Added" : "Confirm phrase"}
                  </Button>
                  <Button type="button" variant="outline" onClick={props.onCopy}>
                    <Copy aria-hidden="true" />
                    Copy phrase
                  </Button>
                  <Button type="button" variant="outline" disabled={added} onClick={props.onAdd}>
                    <ListPlus aria-hidden="true" />
                    Add to session
                  </Button>
                  <Button type="button" variant="outline" onClick={props.onTryAgain}>
                    <RotateCcw aria-hidden="true" />
                    Try again
                  </Button>
                </div>
                <Button type="button" variant="ghost" className="w-full" onClick={props.onPick}>
                  <PencilLine aria-hidden="true" />
                  Select a different phrase
                </Button>
              </div>

              {result && predicted && (
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  Confidence is the model's own estimate. It is not proof that a prediction is
                  correct, so review the phrase before speaking or saving it.
                </p>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
