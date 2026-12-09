import { Link, NavLink, Outlet, useMatches } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { ApiError, api } from "../lib/api";
import { KeyboardProvider, useKeyboard } from "../keyboard";
import { useRouteFocus } from "../hooks/useRouteFocus";
import { PageTitle, type RouteHandle } from "./PageTitle";
import { ShortcutHelpDialog } from "./ShortcutHelpDialog";
import { CommandPalette } from "./CommandPalette";
import { Kbd } from "./Kbd";

const navClass = ({ isActive }: { isActive: boolean }) =>
  [
    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
    isActive
      ? "bg-[var(--ds-gray-1000)] text-white"
      : "text-[var(--ds-gray-900)] hover:bg-[var(--ds-gray-100)] hover:text-[var(--ds-gray-1000)]",
  ].join(" ");

function ShortcutsButton() {
  const { setHelpOpen } = useKeyboard();
  return (
    <button
      type="button"
      className="btn-secondary btn-sm"
      title="Keyboard shortcuts"
      onClick={() => setHelpOpen(true)}
    >
      Shortcuts
      <Kbd commandId="system.help" />
    </button>
  );
}

function routeTitleFromMatches(
  matches: ReturnType<typeof useMatches>,
): string | undefined {
  for (let i = matches.length - 1; i >= 0; i--) {
    const title = (matches[i]?.handle as RouteHandle | undefined)?.title;
    if (typeof title === "string" && title.trim()) {
      return title;
    }
  }
  return undefined;
}

function AppShellInner() {
  useRouteFocus();
  const matches = useMatches();
  const routeTitle = routeTitleFromMatches(matches);
  const me = useQuery({
    queryKey: ["auth", "me"],
    queryFn: api.me,
    retry: false,
  });
  const user =
    me.isError && me.error instanceof ApiError && me.error.status === 401
      ? null
      : me.data;
  const initial =
    (user?.email ?? user?.displayName ?? "").trim().charAt(0).toUpperCase() ||
    "?";

  return (
    <div className="flex min-h-svh flex-col">
      <PageTitle title={routeTitle} />
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <div
        id="route-announcer"
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
      />
      <header className="sticky top-0 z-40 border-b border-[var(--ds-border-color)] bg-[color-mix(in_srgb,var(--ds-background-100)_85%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]"
          >
            Analyst Edu
          </Link>
          <nav
            className="flex flex-wrap items-center gap-0.5"
            aria-label="Primary"
          >
            <NavLink to="/" end className={navClass}>
              Dashboard
            </NavLink>
            <NavLink to="/paths" className={navClass}>
              Career paths
            </NavLink>
            <NavLink to="/metrics" className={navClass}>
              Metrics
            </NavLink>
            <NavLink to="/cheatsheets" className={navClass}>
              Cheat sheets
            </NavLink>
            <NavLink to="/notebooks" className={navClass}>
              Notebooks
            </NavLink>
            <NavLink to="/playground" className={navClass}>
              Playground
            </NavLink>
            <NavLink to="/uploads" className={navClass}>
              Uploads
            </NavLink>
          </nav>
          <div className="ms-auto flex items-center gap-3 text-sm text-[var(--ds-gray-900)]">
            <ShortcutsButton />
            {user ? (
              <NavLink
                to={`/u/${user.username}`}
                aria-label={`${initial} profile`}
                className={({ isActive }) =>
                  [
                    "inline-grid min-h-8 min-w-8 place-items-center rounded-full bg-[var(--ds-gray-1000)] text-sm font-semibold text-white pointer-coarse:min-h-11 pointer-coarse:min-w-11",
                    isActive
                      ? "ring-2 ring-[var(--ds-gray-1000)] ring-offset-2"
                      : "",
                  ].join(" ")
                }
              >
                {initial}
              </NavLink>
            ) : (
              <Link to="/login" className="btn-primary btn-sm">
                Log in
              </Link>
            )}
          </div>
        </div>
      </header>
      <div
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 flex-col outline-none *:w-full"
      >
        <Outlet />
      </div>
      <ShortcutHelpDialog />
      <CommandPalette />
    </div>
  );
}

export function AppShell() {
  return (
    <KeyboardProvider>
      <AppShellInner />
    </KeyboardProvider>
  );
}
