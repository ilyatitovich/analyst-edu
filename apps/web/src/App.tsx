import { createBrowserRouter, Link, RouterProvider } from 'react-router';
import { AppShell } from './components/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { KeyboardSettingsPage } from './pages/KeyboardSettingsPage';
import { LoginPage } from './pages/LoginPage';
import { CheatsheetDetailPage } from './pages/CheatsheetDetailPage';
import { CheatsheetsListPage } from './pages/CheatsheetsListPage';
import { MetricDetailPage } from './pages/MetricDetailPage';
import { MetricsListPage } from './pages/MetricsListPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { SkillDetailPage } from './pages/SkillDetailPage';
import { SkillTreePage } from './pages/SkillTreePage';
import { MockAttemptPage } from './pages/MockAttemptPage';
import {
  NotebookPage,
  NotebooksListPage,
} from './pages/NotebookPage';
import { PathDetailPage } from './pages/PathDetailPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { TaskWorkspacePage } from './pages/TaskWorkspacePage';
import { UploadsPage } from './pages/UploadsPage';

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

const router = createBrowserRouter([
  {
    Component: AppShell,
    children: [
      { index: true, Component: DashboardPage },
      { path: 'learn/:trackSlug', Component: SkillTreePage },
      { path: 'learn/:trackSlug/:skillSlug', Component: SkillDetailPage },
      { path: 'tasks/:taskId', Component: TaskWorkspacePage },
      { path: 'mocks/:attemptId', Component: MockAttemptPage },
      { path: 'metrics', Component: MetricsListPage },
      { path: 'metrics/:slug', Component: MetricDetailPage },
      { path: 'cheatsheets', Component: CheatsheetsListPage },
      { path: 'cheatsheets/:slug', Component: CheatsheetDetailPage },
      { path: 'playground', Component: PlaygroundPage },
      { path: 'notebooks', Component: NotebooksListPage },
      { path: 'notebooks/:id', Component: NotebookPage },
      { path: 'paths/:slug', Component: PathDetailPage },
      { path: 'uploads', Component: UploadsPage },
      { path: 'u/:username', Component: ProfilePage },
      // Flat multi-segment path — more reliable under Vite HMR than a
      // path-only parent without its own Outlet.
      { path: 'settings/keyboard', Component: KeyboardSettingsPage },
      { path: 'settings/profile', Component: ProfileSettingsPage },
      { path: 'login', Component: LoginPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
