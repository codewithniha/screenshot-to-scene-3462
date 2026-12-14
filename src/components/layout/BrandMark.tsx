import { cn } from "@/lib/utils";

/** Brand mark: a lip contour crossed by a single communication wave. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn("size-7", className)}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M7 16c2.600-4 5.600-6 9-6s6.400 2 9 6c-2.600 4-5.600 6-9 6s-6.400-2-9-6Z"
        className="stroke-primary-foreground"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M10.500 16c1.500 1.200 3.300 1.200 5.500 0s4-1.200 5.500 0"
        className="stroke-primary-foreground"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandLockup({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark className="shrink-0" />
      {!compact && (
        <span className="text-[15px] font-semibold tracking-tight text-foreground">
          SilentSpeak <span className="font-normal text-muted-foreground">AI</span>
        </span>
      )}
    </span>
  );
}
