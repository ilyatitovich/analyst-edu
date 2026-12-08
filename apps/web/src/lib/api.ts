import type {
  CareerPathDetail,
  CareerPathReadiness,
  CareerPathSummary,
  CommunitySolution,
  CheatsheetDetail,
  CheatsheetSummary,
  DomainSpecializationSummary,
  EnrollPathRequest,
  JourneySummary,
  MetricDetail,
  MetricDomainSummary,
  MetricSummary,
  MockAttempt,
  NotebookCreate,
  NotebookDetail,
  NotebookSummary,
  NotebookUpdate,
  PathBlockDetail,
  PortfolioArtifact,
  PublicUser,
  PublishPortfolioRequest,
  QueryResult,
  RunQueryRequest,
  SubmitTaskRequest,
  SubmitTaskResponse,
  UpdatePathEnrollmentRequest,
  UpdateProfileRequest,
  UserProfile,
  UserProgress,
} from '@analyst-edu/shared';
import {
  QueryResultSchema,
  SubmitTaskResponseSchema,
  UserProgressSchema,
} from '@analyst-edu/shared';

const API_BASE = '/api';

type Parseable<T> = { parse: (data: unknown) => T };

export class ApiError extends Error {
  status: number;
  body?: unknown;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

async function request<T>(
  path: string,
  init?: RequestInit,
  schema?: Parseable<T>,
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = undefined;
    }
    const message =
      typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      (typeof (body as { message: unknown }).message === 'string' ||
        Array.isArray((body as { message: unknown }).message))
        ? Array.isArray((body as { message: unknown[] }).message)
          ? (body as { message: string[] }).message.join(', ')
          : String((body as { message: string }).message)
        : `Request failed (${response.status})`;
    throw new ApiError(message, response.status, body);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const json: unknown = await response.json();
  if (schema) {
    return schema.parse(json);
  }
  return json as T;
}

export interface TrackSummary {
  slug: string;
  title: string;
  description: string;
  unlocked: boolean;
  skillCount: number;
  sortOrder: number;
}

export interface SkillNode {
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
  masteryKataCount: number;
  hardDifficultyMin: number;
  prerequisites: string[];
  taskCount: number;
}

export interface TrackDetail {
  slug: string;
  title: string;
  description: string;
  unlocked: boolean;
  skills: SkillNode[];
}

export interface TaskSummary {
  id: string;
  title: string;
  kind: string;
  difficulty: number;
  dataset: string | null;
  dialects: string[];
  tags?: string[];
}

export interface TaskIndexItem {
  id: string;
  title: string;
  skillSlug: string;
  difficulty: number;
}

export interface SkillDetail extends SkillNode {
  theoryMd: string;
  trackSlug: string;
  tasks: TaskSummary[];
}

export interface PublicTaskDetail {
  id: string;
  title: string;
  kind: string;
  runtime?: string;
  difficulty: number;
  dataset: string | null;
  dialects: string[];
  sandboxMode?: 'readonly' | 'writable';
  prompt: string;
  hints: string[];
  theoryRefs: string[];
  tags?: string[];
  skillSlug: string;
  trackSlug: string;
  starterCode?: string;
  quiz?: {
    type: 'single' | 'multiple';
    options: { id: string; text: string }[];
  };
  mock?: {
    duration_min: number;
    tasks: string[];
  };
  check: {
    mode: string;
    order_sensitive: boolean;
    float_epsilon: number;
    match_column_names?: boolean;
    hidden_variants: string[];
    expected_variable?: string;
    expected_function?: string;
  };
  chart?: Record<string, unknown>;
  tests?: {
    cases: { id: string; input: unknown }[];
  };
  roles?: string[];
  competencies?: string[];
}

export interface UserDatasetSummary {
  id: string;
  slug: string;
  title: string;
  schemaName: string;
  tableName: string;
  rowCount: number;
  isPublic: boolean;
  columns: { name: string; type: string }[];
  createdAt: string;
}

export interface DatasetSummary {
  slug: string;
  title: string;
  description: string;
  domain: string;
  variants: { slug: string; title: string }[];
}

export interface SchemaColumn {
  name: string;
  type: string;
}

export interface SchemaTable {
  name: string;
  columns: SchemaColumn[];
}

export interface DatasetSchema {
  slug: string;
  title: string;
  description: string;
  tables: SchemaTable[];
}

export const api = {
  listTracks: () => request<TrackSummary[]>('/curriculum/tracks'),
  getTrack: (slug: string) =>
    request<TrackDetail>(`/curriculum/tracks/${encodeURIComponent(slug)}`),
  getSkill: (slug: string) =>
    request<SkillDetail>(`/curriculum/skills/${encodeURIComponent(slug)}`),
  getTask: (id: string) =>
    request<PublicTaskDetail>(`/curriculum/tasks/${encodeURIComponent(id)}`),
  listTasks: (track?: string) => {
    const params = new URLSearchParams();
    if (track) params.set('track', track);
    const query = params.toString();
    return request<TaskIndexItem[]>(
      `/curriculum/tasks${query ? `?${query}` : ''}`,
    );
  },

  listDatasets: () => request<DatasetSummary[]>('/datasets'),
  getDatasetSchema: (slug: string) =>
    request<DatasetSchema>(`/datasets/${encodeURIComponent(slug)}/schema`),
  sampleTable: (slug: string, table: string, dialect: string) =>
    request<QueryResult>(
      `/datasets/${encodeURIComponent(slug)}/tables/${encodeURIComponent(table)}/sample?dialect=${encodeURIComponent(dialect)}`,
    ),
  exportTableCsv: (slug: string, table: string) =>
    request<{ filename: string; csv: string; rowCount: number }>(
      `/datasets/${encodeURIComponent(slug)}/tables/${encodeURIComponent(table)}/export.csv`,
    ),

  runQuery: (body: RunQueryRequest) =>
    request<QueryResult>(
      '/execution/run',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      QueryResultSchema,
    ),

  listMyUploads: () => request<UserDatasetSummary[]>('/uploads/mine'),
  listPublicUploads: () => request<UserDatasetSummary[]>('/uploads/public'),
  uploadCsv: (body: {
    title: string;
    slug: string;
    isPublic?: boolean;
    csv: string;
  }) =>
    request<UserDatasetSummary>('/uploads/csv', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deleteUpload: (id: string) =>
    request<{ ok: true }>(`/uploads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  writtenFeedback: (body: {
    taskId: string;
    text: string;
    checklist?: string[];
  }) =>
    request<{
      provider: string;
      score: number;
      summary: string;
      checklist: { item: string; passed: boolean; note?: string }[];
      suggestions: string[];
    }>('/feedback/written', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listDiscussions: (taskId: string) =>
    request<
      {
        id: string;
        body: string;
        createdAt: string;
        author: { displayName: string; avatarUrl: string | null };
      }[]
    >(`/discussions/tasks/${encodeURIComponent(taskId)}`),
  postDiscussion: (taskId: string, body: string) =>
    request<{
      id: string;
      body: string;
      createdAt: string;
      author: { displayName: string; avatarUrl: string | null };
    }>(`/discussions/tasks/${encodeURIComponent(taskId)}`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  me: () => request<PublicUser>('/auth/me'),
  login: (email: string, password: string) =>
    request<PublicUser>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string, displayName?: string) =>
    request<PublicUser>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName }),
    }),
  logout: () =>
    request<{ ok: true }>('/auth/logout', { method: 'POST' }),

  progress: () =>
    request<UserProgress>('/progress/me', undefined, UserProgressSchema),
  submit: (body: SubmitTaskRequest) =>
    request<SubmitTaskResponse>(
      '/progress/submissions',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      SubmitTaskResponseSchema,
    ),
  communitySolutions: (taskId: string) =>
    request<CommunitySolution[]>(
      `/progress/tasks/${encodeURIComponent(taskId)}/solutions`,
    ),

  getProfile: (username: string) =>
    request<UserProfile>(`/profiles/${encodeURIComponent(username)}`),
  updateMyProfile: (body: UpdateProfileRequest) =>
    request<{ username: string; isProfilePublic: boolean }>('/profiles/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),


  startMock: (taskId: string) =>
    request<MockAttempt>(
      `/mocks/${encodeURIComponent(taskId)}/start`,
      { method: 'POST' },
    ),
  getMockAttempt: (attemptId: string) =>
    request<MockAttempt>(
      `/mocks/attempts/${encodeURIComponent(attemptId)}`,
    ),
  finishMockAttempt: (attemptId: string) =>
    request<MockAttempt>(
      `/mocks/attempts/${encodeURIComponent(attemptId)}/finish`,
      { method: 'POST' },
    ),

  listMetricDomains: () =>
    request<MetricDomainSummary[]>('/metrics/domains'),
  listMetrics: (filters?: { domain?: string; q?: string; tag?: string }) => {
    const params = new URLSearchParams();
    if (filters?.domain) {
      params.set('domain', filters.domain);
    }
    if (filters?.q) {
      params.set('q', filters.q);
    }
    if (filters?.tag) {
      params.set('tag', filters.tag);
    }
    const query = params.toString();
    return request<MetricSummary[]>(
      `/metrics${query ? `?${query}` : ''}`,
    );
  },
  getMetric: (slug: string) =>
    request<MetricDetail>(`/metrics/${encodeURIComponent(slug)}`),

  listCheatsheets: () => request<CheatsheetSummary[]>('/cheatsheets'),
  getCheatsheet: (slug: string) =>
    request<CheatsheetDetail>(`/cheatsheets/${encodeURIComponent(slug)}`),

  listNotebooks: () => request<NotebookSummary[]>('/notebooks'),
  getNotebook: (id: string) =>
    request<NotebookDetail>(`/notebooks/${encodeURIComponent(id)}`),
  createNotebook: (body: NotebookCreate) =>
    request<NotebookDetail>('/notebooks', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateNotebook: (id: string, body: NotebookUpdate) =>
    request<NotebookDetail>(`/notebooks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteNotebook: (id: string) =>
    request<{ ok: true }>(`/notebooks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  exportNotebook: (id: string) =>
    request<object>(`/notebooks/${encodeURIComponent(id)}/export.ipynb`),
  importNotebook: (body: { title?: string; notebook: object }) =>
    request<NotebookDetail>('/notebooks/import', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listPaths: () => request<CareerPathSummary[]>('/paths'),
  getPath: (slug: string) =>
    request<CareerPathDetail>(`/paths/${encodeURIComponent(slug)}`),
  getPathBlock: (slug: string, blockSlug: string) =>
    request<PathBlockDetail>(
      `/paths/${encodeURIComponent(slug)}/blocks/${encodeURIComponent(blockSlug)}`,
    ),
  listDomains: (role?: string) => {
    const params = new URLSearchParams();
    if (role) params.set('role', role);
    const q = params.toString();
    return request<DomainSpecializationSummary[]>(
      `/domains${q ? `?${q}` : ''}`,
    );
  },
  listJourneys: () => request<JourneySummary[]>('/me/journeys'),
  enrollPath: (slug: string, body?: EnrollPathRequest) =>
    request<CareerPathDetail>(`/paths/${encodeURIComponent(slug)}/enroll`, {
      method: 'POST',
      body: JSON.stringify(body ?? {}),
    }),
  updatePathEnrollment: (slug: string, body: UpdatePathEnrollmentRequest) =>
    request<CareerPathDetail>(
      `/paths/${encodeURIComponent(slug)}/enrollment`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      },
    ),
  pausePath: (slug: string) =>
    request<CareerPathDetail>(`/paths/${encodeURIComponent(slug)}/pause`, {
      method: 'POST',
    }),
  getPathReadiness: (slug: string) =>
    request<CareerPathReadiness>(
      `/paths/${encodeURIComponent(slug)}/readiness`,
    ),
  publishPortfolio: (body: PublishPortfolioRequest) =>
    request<PortfolioArtifact>('/portfolio/publish', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};
