import { Link, createFileRoute } from "@tanstack/react-router";
import { LoaderCircle, Sparkles, Target, Upload, Video, X } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { CameraWorkspace } from "@/components/camera/CameraWorkspace";
import { UploadWorkspace } from "@/components/camera/UploadWorkspace";
import { Notice } from "@/components/feedback/Notice";
import { ConnectionStatus } from "@/components/layout/ConnectionStatus";
import { PhrasePickerDialog } from "@/components/recognition/PhrasePickerDialog";
import { ResultsPanel } from "@/components/recognition/ResultsPanel";
import { Transcript } from "@/components/recognition/Transcript";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { useConnection } from "@/context/ConnectionContext";
import { useSession } from "@/context/SessionContext";
import { findPhraseById } from "@/data/phrases";
import { useClip } from "@/hooks/useClip";
import { usePrediction } from "@/hooks/usePrediction";
import { useSpeech } from "@/hooks/useSpeech";
import { copyText } from "@/utils/clipboard";
import { exportSessions } from "@/utils/export";

export const Route = createFileRoute("/_shell/app")({
  validateSearch: (search: Record<string, unknown>): { practice?: string } => {
    const practice = search["practice"];
    return typeof practice === "string" && practice ? { practice } : {};
  },
  head: () => ({
    meta: [
      { title: "Recognition Studio — SilentSpeak AI" },
      {
        name: "description",
        content:
          "Record or upload a silent video clip and turn lip movements into one of ten supported phrases.",
      },
      { property: "og:title", content: "Recognition Studio — SilentSpeak AI" },
      {
        property: "og:description",
        content: "Transform silent speech into meaningful communication.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudioPage,
});

const TIPS = [
  "Position your face within the guide.",
  "Ensure your lips are clearly visible.",
  "Use adequate lighting.",
  "Silently articulate one supported phrase.",
];

type InputMode = "camera" | "upload";

function StudioPage() {
  const { practice } = Route.useSearch();
  const practiceTarget = practice ? findPhraseById(practice) : null;
  const connection = useConnection();
  const session = useSession();
  const speech = useSpeech();
  const prediction = usePrediction();
  const [inputMode, setInputMode] = useState<InputMode>("camera");
  const [clip, setClip] = useClip();
  const [override, setOverride] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const result = prediction.state.result;
  const predicted = result?.phrase ?? null;
  const phrase = override ?? predicted;
  const processing = prediction.state.status === "processing";

  const resetOutcome = useCallback(() => {
    prediction.reset();
    setOverride(null);
    setAdded(false);
  }, [prediction]);

  const analyze = () => {
    if (!clip) return;
    setOverride(null);
    setAdded(false);
    void prediction.run(clip.blob, clip.name);
  };

  const discardClip = () => {
    setClip(null);
    resetOutcome();
  };

  const speak = (text: string) => {
    if (!speech.speak(text)) toast.error("Speech output is not available in this browser.");
  };

  const addToSession = (confirmed: boolean) => {
    if (!phrase) return;
    const manual = !predicted;
    session.addEntry({
      phrase,
      confidence: manual ? null : (result?.confidence ?? null),
      corrected: Boolean(predicted && override && override !== predicted),
      predictedPhrase: predicted,
      source: manual ? "manual" : "recognition",
      confirmed,
      demo: Boolean(result?.demo) && !manual,
    });
    setAdded(true);
    toast.success(confirmed ? "Phrase confirmed and added to the session" : "Added to the session");
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px] sm:leading-9">
            Recognition Studio
          </h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
            Transform silent speech into meaningful communication.
          </p>
        </div>
        <ConnectionStatus className="self-start sm:self-auto" />
      </div>

      <div className="mb-5 space-y-3">
        {connection.status === "demo" && (
          <Notice
            tone="demo"
            title="Demo mode"
            action={
              <Button asChild variant="outline" size="sm">
                <Link to="/settings">Connect the model</Link>
              </Button>
            }
          >
            The Python model is not connected. Analysis returns fixed sample responses that are
            labelled as demonstrations, never real predictions. Manual phrase selection and speech
            work normally.
          </Notice>
        )}
        {connection.status === "unavailable" && (
          <Notice
            tone="warning"
            title="Backend unavailable"
            action={
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => void connection.test()}>
                  Retry connection
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/settings">Open settings</Link>
                </Button>
              </div>
            }
          >
            {connection.detail ?? "The model service could not be reached."} Recognition is paused;
            you can still select phrases manually and speak them aloud.
          </Notice>
        )}
        {practiceTarget && (
          <div className="flex items-center gap-3 rounded-lg border bg-card px-3.5 py-3 text-sm">
            <Target aria-hidden="true" className="size-4 shrink-0 text-primary" />
            <p className="min-w-0 flex-1 text-muted-foreground">
              Practice target:{" "}
              <span className="font-medium text-foreground">“{practiceTarget.text}”</span>. Silently
              say this phrase, then analyze the clip to compare.
            </p>
            <Button asChild variant="ghost" size="sm">
              <Link to="/app">
                <X aria-hidden="true" />
                End practice
              </Link>
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] lg:items-start">
        <div className="min-w-0 space-y-5">
          <section aria-label="Video input" className="overflow-hidden rounded-xl border bg-card shadow-soft">
            <div className="flex h-14 items-center justify-between gap-3 border-b px-3 sm:px-4">
              <Segmented<InputMode>
                label="Input mode"
                value={inputMode}
                onChange={(next) => {
                  if (next === inputMode || processing) return;
                  discardClip();
                  setInputMode(next);
                }}
                options={[
                  { value: "camera", label: "Camera", icon: Video },
                  { value: "upload", label: "Upload video", icon: Upload },
                ]}
              />
              <span className="hidden text-xs text-muted-foreground sm:block">
                Video only · no microphone
              </span>
            </div>

            {inputMode === "camera" ? (
              <CameraWorkspace
                clipUrl={clip?.url ?? null}
                busy={processing}
                onClip={(blob) => {
                  resetOutcome();
                  const extension = blob.type.includes("mp4") ? "mp4" : "webm";
                  setClip({ blob, name: `recording-${Date.now()}.${extension}`, source: "camera" });
                }}
                onRetake={discardClip}
                onUseUpload={() => setInputMode("upload")}
              />
            ) : (
              <UploadWorkspace
                clip={clip}
                busy={processing}
                onFile={(file) => {
                  resetOutcome();
                  setClip({ blob: file, name: file.name, source: "upload" });
                }}
                onRemove={discardClip}
              />
            )}

            {clip && (
              <div className="flex flex-col gap-3 border-t bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                <p className="text-sm text-muted-foreground">
                  {processing
                    ? "Analysis in progress. You can cancel it from the results panel."
                    : connection.mode === "demo"
                      ? "Ready. In demo mode this returns a labelled sample response."
                      : "Ready. The clip is sent to your model service for analysis."}
                </p>
                <Button type="button" className="h-11 shrink-0 sm:h-9" disabled={processing} onClick={analyze}>
                  {processing ? (
                    <LoaderCircle aria-hidden="true" className="animate-spin" />
                  ) : (
                    <Sparkles aria-hidden="true" />
                  )}
                  {processing ? "Analyzing…" : clip.source === "camera" ? "Analyze recording" : "Analyze video"}
                </Button>
              </div>
            )}
          </section>

          <section aria-labelledby="tips-heading">
            <h2 id="tips-heading" className="sr-only">
              Capture instructions
            </h2>
            <ol className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {TIPS.map((tip, index) => (
                <li key={tip} className="flex items-baseline gap-3 text-sm text-muted-foreground">
                  <span className="text-xs font-medium text-foreground tabular">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {tip}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="min-w-0 lg:sticky lg:top-0">
          <ResultsPanel
            state={prediction.state}
            override={override}
            practiceTarget={practiceTarget}
            added={added}
            hasClip={Boolean(clip)}
            demoMode={connection.mode === "demo"}
            speaking={phrase !== null && speech.speakingText === phrase}
            onSpeak={() => phrase && speak(phrase)}
            onCopy={() => phrase && void copyText(phrase)}
            onConfirm={() => addToSession(true)}
            onAdd={() => addToSession(false)}
            onTryAgain={discardClip}
            onPick={() => setPickerOpen(true)}
            onCancel={prediction.cancel}
            onRetry={analyze}
          />
        </div>
      </div>

      <div className="mt-5">
        <Transcript
          session={session.activeSession}
          onSpeak={speak}
          onCopy={(text) => void copyText(text)}
          onDelete={(entryId) =>
            session.activeSession && session.deleteEntry(session.activeSession.id, entryId)
          }
          onClear={() => {
            session.clearActiveSession();
            toast.success("Session cleared");
          }}
          onExport={() => session.activeSession && exportSessions([session.activeSession], "session")}
        />
      </div>

      <PhrasePickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        selected={phrase}
        onSelect={(text) => {
          // Keep an error state from hiding the manual choice.
          if (prediction.state.status === "error") prediction.reset();
          setOverride(text === predicted ? null : text);
          setAdded(false);
        }}
      />
    </div>
  );
}
