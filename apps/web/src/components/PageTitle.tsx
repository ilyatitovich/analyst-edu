const APP_NAME = 'Analyst Edu';

export type RouteHandle = {
  title?: string;
};

export function formatPageTitle(segment?: string | null): string {
  const trimmed = segment?.trim();
  return trimmed ? `${trimmed} · ${APP_NAME}` : APP_NAME;
}

/** Sets `document.title` via React 19 head hoisting (child overrides parent). */
export function PageTitle({ title }: { title?: string | null }) {
  return <title>{formatPageTitle(title)}</title>;
}
