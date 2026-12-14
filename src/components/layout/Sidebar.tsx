import { Link, useLocation } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { BrandLockup } from "./BrandMark";
import { ConnectionStatus } from "./ConnectionStatus";
import { PRIMARY_NAV, SECONDARY_NAV, type NavItem } from "./navigation";
import { ThemeToggle } from "./ThemeToggle";

function NavLink({
  item,
  collapsed,
  active,
  indicatorId,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  active: boolean;
  indicatorId: string;
  onNavigate?: (() => void) | undefined;
}) {
  const Icon = item.icon;
  const link = (
    <Link
      to={item.to}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      onClick={onNavigate}
      className={cn(
        "relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors duration-150",
        collapsed && "justify-center px-0",
        active
          ? "font-medium text-foreground"
          : "text-muted-foreground hover:bg-accent hover:text-foreground",
      )}
    >
      {active && (
        <motion.span
          layoutId={indicatorId}
          className="absolute inset-0 rounded-md bg-accent"
          transition={{ duration: 0.2, ease: [0.3, 0, 0.2, 1] }}
        >
          <span className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-primary" />
        </motion.span>
      )}
      <Icon aria-hidden="true" className="relative size-4 shrink-0" />
      {!collapsed && <span className="relative truncate">{item.label}</span>}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{item.label}</TooltipContent>
    </Tooltip>
  );
}

export function SidebarContent({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  indicatorId,
}: {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  indicatorId: string;
}) {
  const pathname = useLocation({ select: (location) => location.pathname });
  const isActive = (to: string) => pathname === to || pathname.startsWith(`${to}/`);

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-14 shrink-0 items-center border-b px-4", collapsed && "justify-center px-0")}>
        <Link to="/" aria-label="SilentSpeak AI home" onClick={onNavigate} className="rounded-md">
          <BrandLockup compact={collapsed} />
        </Link>
      </div>

      <nav aria-label="Application" className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-0.5">
          {PRIMARY_NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                item={item}
                collapsed={collapsed}
                active={isActive(item.to)}
                indicatorId={indicatorId}
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ul>
        <div className="my-3 border-t" />
        <ul className="space-y-0.5">
          {SECONDARY_NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                item={item}
                collapsed={collapsed}
                active={isActive(item.to)}
                indicatorId={indicatorId}
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ul>
      </nav>

      <div className={cn("shrink-0 space-y-2 border-t p-3", collapsed && "flex flex-col items-center")}>
        <div className={cn("flex items-center justify-between gap-2", collapsed && "flex-col")}>
          <span className="sr-only">Model connection</span>
          <ConnectionStatus compact={collapsed} />
        </div>
        <div className={cn("flex items-center justify-between", collapsed && "flex-col gap-1")}>
          <ThemeToggle showLabel={!collapsed} />
          {onToggleCollapse && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              onClick={onToggleCollapse}
            >
              {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
