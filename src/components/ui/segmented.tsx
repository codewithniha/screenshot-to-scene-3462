import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

/** Single-choice control with a sliding indicator. Each option is a pressed-state button. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
  size = "md",
}: {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  label: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const id = useId();
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex max-w-full rounded-lg border bg-muted/70 p-0.5", className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative inline-flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors duration-200",
              size === "md" ? "h-9" : "h-8 text-[13px]",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId={`segmented-${id}`}
                className="absolute inset-0 rounded-md border bg-card shadow-soft"
                transition={{ duration: 0.2, ease: [0.3, 0, 0.2, 1] }}
              />
            )}
            <span className="relative inline-flex items-center gap-1.5">
              {Icon && <Icon aria-hidden="true" className="size-4" />}
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
