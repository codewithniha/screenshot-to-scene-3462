import type { Session } from "@/context/SessionContext";

const cell = (value: string) => `"${value.replace(/"/g, '""')}"`;

export function sessionsToCsv(sessions: Session[]): string {
  const header = [
    "session_started",
    "phrase",
    "timestamp",
    "source",
    "model_confidence",
    "user_corrected",
    "model_prediction",
    "demonstration",
  ];
  const rows = sessions.flatMap((session) =>
    session.entries.map((entry) =>
      [
        session.startedAt,
        entry.phrase,
        entry.timestamp,
        entry.source,
        entry.confidence === null ? "" : entry.confidence.toFixed(4),
        entry.corrected ? "yes" : "no",
        entry.predictedPhrase ?? "",
        entry.demo ? "yes" : "no",
      ]
        .map(cell)
        .join(","),
    ),
  );
  return [header.join(","), ...rows].join("\n");
}

export function downloadTextFile(filename: string, content: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSessions(sessions: Session[], label: string) {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  downloadTextFile(`silentspeak-${label}-${stamp}.csv`, sessionsToCsv(sessions));
}
