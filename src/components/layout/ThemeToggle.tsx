import { Monitor, Moon, Sun } from "lucide-react";
import { usePreferences, type ThemeChoice } from "@/context/ThemeContext";
import { Button } from "@/components/ui/button";

const ORDER: ThemeChoice[] = ["light", "dark", "system"];
const META: Record<ThemeChoice, { label: string; icon: typeof Sun }> = {
  light: { label: "Light", icon: Sun },
  dark: { label: "Dark", icon: Moon },
  system: { label: "System", icon: Monitor },
};

/** Cycles light, dark and system themes. */
export function ThemeToggle({ showLabel = false }: { showLabel?: boolean }) {
  const { preferences, setPreference } = usePreferences();
  const current = preferences.theme;
  const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length] ?? "light";
  const Icon = META[current].icon;
  return (
    <Button
      type="button"
      variant="ghost"
      size={showLabel ? "sm" : "icon"}
      className={showLabel ? "h-9 justify-start gap-2 px-2.5 text-sm font-normal" : ""}
      aria-label={`Theme: ${META[current].label}. Switch to ${META[next].label}.`}
      title={`Theme: ${META[current].label}`}
      onClick={() => setPreference("theme", next)}
    >
      <Icon aria-hidden="true" />
      {showLabel && <span>{META[current].label} theme</span>}
    </Button>
  );
}
