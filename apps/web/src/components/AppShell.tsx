import { Link, NavLink, Outlet } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ApiError, api } from '../lib/api';

const navClass = ({ isActive }: { isActive: boolean }) =>
  [
    'rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-teal-700 text-white'
      : 'text-slate-700 hover:bg-teal-50 hover:text-teal-900',
  ].join(' ');

export function AppShell() {
  const me = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: api.me,
    retry: false,
  });
  const user = me.isError && me.error instanceof ApiError && me.error.status === 401
    ? null
    : me.data;

  return (
    <div className="min-h-svh">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="text-lg font-semibold tracking-tight text-slate-900">
            Analyst Edu
          </Link>
          <nav className="flex flex-wrap items-center gap-1" aria-label="Primary">
            <NavLink to="/" end className={navClass}>
              Dashboard
            </NavLink>
            <NavLink to="/learn/sql" className={navClass}>
              Learn SQL
            </NavLink>
            <NavLink to="/metrics" className={navClass}>
              Metrics
            </NavLink>
            <NavLink to="/playground" className={navClass}>
              Playground
            </NavLink>
          </nav>
          <div className="ms-auto flex items-center gap-3 text-sm text-slate-600">
            {user ? (
              <>
                <span>
                  {user.displayName} · {user.rank} · {user.streakDays}d streak
                </span>
                <button
                  type="button"
                  className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
                  onClick={() => {
                    void api.logout().then(() => {
                      void me.refetch();
                    });
                  }}
                >
                  Log out
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="rounded-md bg-teal-700 px-3 py-1.5 font-medium text-white hover:bg-teal-800"
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
