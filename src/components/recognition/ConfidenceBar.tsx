import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { formatPercent } from "@/utils/format";

/** Horizontal indicator for a model-reported score between 0 and 1. */
export function ConfidenceBar({
  value,
  label,
  subtle = false,
  low = false,
}: {
  value: number;
  label: string;
  subtle?: boolean;
  low?: boolean;
}) {
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-valuetext={formatPercent(value)}
      className={cn("w-full overflow-hidden rounded-full bg-muted", subtle ? "h-1" : "h-1.5")}
    >
      <motion.div
        className={cn(
          "h-full rounded-full",
          subtle ? "bg-muted-foreground/50" : low ? "bg-warning" : "bg-primary",
        )}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      />
    </div>
  );
}
