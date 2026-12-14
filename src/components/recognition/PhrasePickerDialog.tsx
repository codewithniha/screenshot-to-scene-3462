import { Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PHRASES } from "@/data/phrases";
import { cn } from "@/lib/utils";

/** Manual phrase selection. Works without any backend connection. */
export function PhrasePickerDialog({
  open,
  onOpenChange,
  selected,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selected: string | null;
  onSelect: (phrase: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 p-0">
        <DialogHeader className="border-b px-5 py-4 text-left">
          <DialogTitle className="text-base">Select a phrase</DialogTitle>
          <DialogDescription>
            Choose what you want to say. Manual selection works without the model.
          </DialogDescription>
        </DialogHeader>
        <ul className="max-h-[60vh] overflow-y-auto p-2">
          {PHRASES.map((phrase) => {
            const active = phrase.text === selected;
            return (
              <li key={phrase.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(phrase.text);
                    onOpenChange(false);
                  }}
                  className={cn(
                    "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-sm transition-colors duration-150 hover:bg-accent",
                    active && "bg-accent font-medium",
                  )}
                >
                  <span className="w-5 text-xs text-muted-foreground tabular">
                    {String(phrase.number).padStart(2, "0")}
                  </span>
                  <span className="flex-1 text-foreground">{phrase.text}</span>
                  <span className="text-xs text-muted-foreground">{phrase.category}</span>
                  {active && <Check aria-label="Selected" className="size-4 text-primary" />}
                </button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
