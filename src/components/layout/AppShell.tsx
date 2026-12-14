import { Link, useLocation } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { CircleHelp, Download, Menu, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { usePreferences } from "@/context/ThemeContext";
import { useSession } from "@/context/SessionContext";
import { cn } from "@/lib/utils";
import { exportSessions } from "@/utils/export";
import { ConnectionStatus } from "./ConnectionStatus";
import { PAGE_TITLES, type AppPath } from "./navigation";
import { SidebarContent } from "./Sidebar";

function HeaderActions({ pathname }: { pathname: string }) {
  const { activeSession, sessions, startNewSession } = useSession();
  if (pathname === "/app") {
    const hasEntries = (activeSession?.entries.length ?? 0) > 0;
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!hasEntries}
        onClick={() => {
          startNewSession();
          toast.success("Session saved to history. A new session has started.");
        }}
      >
        <Plus aria-hidden="true" />
        <span className="hidden sm:inline">New session</span>
        <span className="sr-only sm:hidden">New session</span>
      </Button>
    );
  }
  if (pathname === "/history") {
    const withEntries = sessions.filter((s) => s.entries.length > 0);
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={withEntries.length === 0}
        onClick={() => exportSessions(withEntries, "history")}
      >
        <Download aria-hidden="true" />
        <span className="hidden sm:inline">Export all</span>
        <span className="sr-only sm:hidden">Export all sessions</span>
      </Button>
    );
  }
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { preferences, setPreference } = usePreferences();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const collapsed = preferences.sidebarCollapsed;
  const title = PAGE_TITLES[pathname as AppPath] ?? "SilentSpeak AI";

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside
        className={cn(
          "hidden shrink-0 border-r bg-sidebar transition-[width] duration-200 ease-out lg:block",
          collapsed ? "w-16" : "w-60",
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          indicatorId="sidebar-active-desktop"
          onToggleCollapse={() => setPreference("sidebarCollapsed", !collapsed)}
        />
      </aside>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="w-72 gap-0 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Move between SilentSpeak AI pages.</SheetDescription>
          <SidebarContent indicatorId="sidebar-active-mobile" onNavigate={() => setDrawerOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-card px-4 sm:px-6">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-ml-2 lg:hidden"
            aria-label="Open navigation"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu aria-hidden="true" />
          </Button>
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{title}</p>
          <div className="flex shrink-0 items-center gap-2">
            <HeaderActions pathname={pathname} />
            <ConnectionStatus className="hidden sm:inline-flex" />
            <Button asChild variant="ghost" size="icon">
              <Link to="/about" aria-label="Help and documentation">
                <CircleHelp aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto outline-hidden">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px] sm:leading-9">
          {title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  children,
  className,
  ...props
}: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn("rounded-xl border bg-card shadow-soft", className)} {...props}>
      {children}
    </section>
  );
}
