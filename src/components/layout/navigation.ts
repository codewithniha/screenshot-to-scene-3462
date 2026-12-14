import {
  BookOpen,
  ChartColumn,
  CircleHelp,
  History,
  Settings,
  SlidersHorizontal,
  Video,
  type LucideIcon,
} from "lucide-react";

export type AppPath =
  "/app" | "/phrases" | "/history" | "/personalization" | "/analytics" | "/settings" | "/about";

export interface NavItem {
  to: AppPath;
  label: string;
  icon: LucideIcon;
}

export const PRIMARY_NAV: NavItem[] = [
  { to: "/app", label: "Recognition Studio", icon: Video },
  { to: "/phrases", label: "Phrase Library", icon: BookOpen },
  { to: "/history", label: "Session History", icon: History },
  { to: "/personalization", label: "Personalization", icon: SlidersHorizontal },
  { to: "/analytics", label: "Model Performance", icon: ChartColumn },
  { to: "/settings", label: "Settings", icon: Settings },
];

export const SECONDARY_NAV: NavItem[] = [
  { to: "/about", label: "Help and information", icon: CircleHelp },
];

export const PAGE_TITLES: Record<AppPath, string> = {
  "/app": "Recognition Studio",
  "/phrases": "Phrase Library",
  "/history": "Session History",
  "/personalization": "Personalization",
  "/analytics": "Model Performance",
  "/settings": "Settings",
  "/about": "About the System",
};
