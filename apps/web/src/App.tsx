import { createBrowserRouter, RouterProvider } from 'react-router';
import { AppShell } from './components/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { KeyboardSettingsPage } from './pages/KeyboardSettingsPage';
import { LoginPage } from './pages/LoginPage';
import { MetricDetailPage } from './pages/MetricDetailPage';
import { MetricsListPage } from './pages/MetricsListPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { SkillDetailPage } from './pages/SkillDetailPage';
import { SkillTreePage } from './pages/SkillTreePage';
import { TaskWorkspacePage } from './pages/TaskWorkspacePage';

const router = createBrowserRouter([
  {
    Component: AppShell,
    children: [
      { index: true, Component: DashboardPage },
      { path: 'learn/:trackSlug', Component: SkillTreePage },
      { path: 'learn/:trackSlug/:skillSlug', Component: SkillDetailPage },
      { path: 'tasks/:taskId', Component: TaskWorkspacePage },
      { path: 'metrics', Component: MetricsListPage },
      { path: 'metrics/:slug', Component: MetricDetailPage },
      { path: 'playground', Component: PlaygroundPage },
      { path: 'settings/keyboard', Component: KeyboardSettingsPage },
      { path: 'login', Component: LoginPage },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
