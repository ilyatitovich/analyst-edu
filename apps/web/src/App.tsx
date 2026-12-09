import { lazy, Suspense } from 'react';
import { createBrowserRouter, Link, redirect, RouterProvider } from 'react-router';
import { AppShell } from './components/AppShell';
import { RouteErrorBoundary } from './components/RouteErrorBoundary';
import { Spinner } from './components/Spinner';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';

const KeyboardSettingsPage = lazy(() =>
  import('./pages/KeyboardSettingsPage').then((m) => ({
    default: m.KeyboardSettingsPage,
  })),
);
const CheatsheetDetailPage = lazy(() =>
  import('./pages/CheatsheetDetailPage').then((m) => ({
    default: m.CheatsheetDetailPage,
  })),
);
const CheatsheetsListPage = lazy(() =>
  import('./pages/CheatsheetsListPage').then((m) => ({
    default: m.CheatsheetsListPage,
  })),
);
const MetricDetailPage = lazy(() =>
  import('./pages/MetricDetailPage').then((m) => ({
    default: m.MetricDetailPage,
  })),
);
const MetricsListPage = lazy(() =>
  import('./pages/MetricsListPage').then((m) => ({
    default: m.MetricsListPage,
  })),
);
const PlaygroundPage = lazy(() =>
  import('./pages/PlaygroundPage').then((m) => ({ default: m.PlaygroundPage })),
);
const SkillDetailPage = lazy(() =>
  import('./pages/SkillDetailPage').then((m) => ({
    default: m.SkillDetailPage,
  })),
);
const SkillTreePage = lazy(() =>
  import('./pages/SkillTreePage').then((m) => ({ default: m.SkillTreePage })),
);
const MockAttemptPage = lazy(() =>
  import('./pages/MockAttemptPage').then((m) => ({
    default: m.MockAttemptPage,
  })),
);
const NotebookPage = lazy(() =>
  import('./pages/NotebookPage').then((m) => ({ default: m.NotebookPage })),
);
const NotebooksListPage = lazy(() =>
  import('./pages/NotebookPage').then((m) => ({
    default: m.NotebooksListPage,
  })),
);
const PathsListPage = lazy(() =>
  import('./pages/PathsListPage').then((m) => ({
    default: m.PathsListPage,
  })),
);
const PathDetailPage = lazy(() =>
  import('./pages/PathDetailPage').then((m) => ({
    default: m.PathDetailPage,
  })),
);
const PathOnboardingPage = lazy(() =>
  import('./pages/PathOnboardingPage').then((m) => ({
    default: m.PathOnboardingPage,
  })),
);
const PathBlockPage = lazy(() =>
  import('./pages/PathBlockPage').then((m) => ({
    default: m.PathBlockPage,
  })),
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const ProfileSettingsPage = lazy(() =>
  import('./pages/ProfileSettingsPage').then((m) => ({
    default: m.ProfileSettingsPage,
  })),
);
const TaskWorkspacePage = lazy(() =>
  import('./pages/TaskWorkspacePage').then((m) => ({
    default: m.TaskWorkspacePage,
  })),
);
const UploadsPage = lazy(() =>
  import('./pages/UploadsPage').then((m) => ({ default: m.UploadsPage })),
);

function NotFoundPage() {
  return (
    <main className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-600">
        That URL does not match a route in the app.
      </p>
      <p className="mt-6">
        <Link to="/" className="font-medium text-teal-700 hover:underline">
          Back to dashboard
        </Link>
      </p>
    </main>
  );
}

function Lazy({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="page-loading">
          <Spinner label="Loading" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

function wrap(Component: React.ComponentType) {
  return function LazyRoute() {
    return (
      <Lazy>
        <Component />
      </Lazy>
    );
  };
}

const router = createBrowserRouter([
  {
    Component: AppShell,
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, Component: DashboardPage, handle: { title: 'Dashboard' } },
      {
        path: 'learn/career-roles',
        loader: () => redirect('/paths'),
      },
      {
        path: 'learn/:trackSlug',
        Component: wrap(SkillTreePage),
        handle: { title: 'Learn' },
      },
      {
        path: 'learn/:trackSlug/:skillSlug',
        Component: wrap(SkillDetailPage),
        handle: { title: 'Skill' },
      },
      {
        path: 'tasks/:taskId',
        Component: wrap(TaskWorkspacePage),
        handle: { title: 'Task' },
      },
      {
        path: 'mocks/:attemptId',
        Component: wrap(MockAttemptPage),
        handle: { title: 'Mock interview' },
      },
      {
        path: 'metrics',
        Component: wrap(MetricsListPage),
        handle: { title: 'Metrics' },
      },
      {
        path: 'metrics/:slug',
        Component: wrap(MetricDetailPage),
        handle: { title: 'Metric' },
      },
      {
        path: 'cheatsheets',
        Component: wrap(CheatsheetsListPage),
        handle: { title: 'Cheat sheets' },
      },
      {
        path: 'cheatsheets/:slug',
        Component: wrap(CheatsheetDetailPage),
        handle: { title: 'Cheat sheet' },
      },
      {
        path: 'playground',
        Component: wrap(PlaygroundPage),
        handle: { title: 'Playground' },
      },
      {
        path: 'notebooks',
        Component: wrap(NotebooksListPage),
        handle: { title: 'Notebooks' },
      },
      {
        path: 'notebooks/:id',
        Component: wrap(NotebookPage),
        handle: { title: 'Notebook' },
      },
      {
        path: 'paths',
        Component: wrap(PathsListPage),
        handle: { title: 'Career paths' },
      },
      {
        path: 'paths/:slug/onboarding',
        Component: wrap(PathOnboardingPage),
        handle: { title: 'Path onboarding' },
      },
      {
        path: 'paths/:slug',
        Component: wrap(PathDetailPage),
        handle: { title: 'Career path' },
      },
      {
        path: 'paths/:slug/blocks/:blockSlug',
        Component: wrap(PathBlockPage),
        handle: { title: 'Path block' },
      },
      {
        path: 'uploads',
        Component: wrap(UploadsPage),
        handle: { title: 'Uploads' },
      },
      {
        path: 'u/:username',
        Component: wrap(ProfilePage),
        handle: { title: 'Profile' },
      },
      {
        path: 'settings/keyboard',
        Component: wrap(KeyboardSettingsPage),
        handle: { title: 'Keyboard settings' },
      },
      {
        path: 'settings/profile',
        Component: wrap(ProfileSettingsPage),
        handle: { title: 'Profile settings' },
      },
      { path: 'login', Component: LoginPage, handle: { title: 'Log in' } },
      {
        path: '*',
        Component: NotFoundPage,
        handle: { title: 'Page not found' },
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
