import { CircleAlert, FlaskConical, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "info" | "demo" | "warning" | "error";

const TONES: Record<Tone, { icon: typeof Info; wrapper: string; iconClass: string }> = {
  info: { icon: Info, wrapper: "border-border bg-muted/60", iconClass: "text-muted-foreground" },
  demo: { icon: FlaskConical, wrapper: "border-primary/20 bg-brand-surface", iconClass: "text-primary" },
  warning: {
    icon: TriangleAlert,
    wrapper: "border-warning/30 bg-warning-surface",
    iconClass: "text-warning",
  },
  error: {
    icon: CircleAlert,
    wrapper: "border-destructive/30 bg-destructive-surface",
    iconClass: "text-destructive",
  },
};

export function Notice({
  tone = "info",
  title,
  children,
  className,
  action,
}: {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  const { icon: Icon, wrapper, iconClass } = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "note"}
      className={cn("flex gap-3 rounded-lg border px-3.5 py-3 text-sm", wrapper, className)}
    >
      <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", iconClass)} />
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-medium text-foreground">{title}</p>}
        {children && <div className="leading-relaxed text-muted-foreground">{children}</div>}
        {action && <div className="pt-1.5">{action}</div>}
      </div>
    </div>
  );
}

export function DemoBadge({ className, label = "Demonstration" }: { className?: string; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border border-primary/25 bg-brand-surface px-2 text-xs font-medium text-primary",
        className,
      )}
    >
      <FlaskConical aria-hidden="true" className="size-3" />
      {label}
    </span>
  );
}
