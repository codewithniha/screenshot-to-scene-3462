import { CircleAlert, CircleCheck, FlaskConical, LoaderCircle } from "lucide-react";
import { useConnection, type ConnectionStatus as Status } from "@/context/ConnectionContext";
import { cn } from "@/lib/utils";

const CONFIG: Record<Status, { label: string; icon: typeof CircleCheck; tone: string }> = {
  connected: { label: "Connected", icon: CircleCheck, tone: "text-success" },
  demo: { label: "Demo mode", icon: FlaskConical, tone: "text-primary" },
  connecting: { label: "Connecting", icon: LoaderCircle, tone: "text-muted-foreground" },
  unavailable: { label: "Backend unavailable", icon: CircleAlert, tone: "text-warning" },
};

/** Model connection state as icon plus text, so it never relies on colour alone. */
export function ConnectionStatus({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { status, detail } = useConnection();
  const { label, icon: Icon, tone } = CONFIG[status];
  return (
    <span
      role="status"
      title={detail ?? label}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full border bg-card px-2.5 text-xs font-medium text-foreground",
        compact && "w-7 justify-center px-0",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("size-3.5 shrink-0", tone, status === "connecting" && "animate-spin")}
      />
      <span className={cn(compact && "sr-only")}>{label}</span>
    </span>
  );
}
