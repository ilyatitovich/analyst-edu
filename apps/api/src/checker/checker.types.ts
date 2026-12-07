import type {
  CheckResult,
  DatasetSlug,
  Dialect,
  TaskCheck,
} from '@analyst-edu/shared';

export interface CheckSubmissionInput {
  dialect: Exclude<Dialect, 'mysql'>;
  /** Visible dataset the learner queries against. */
  dataset: DatasetSlug;
  userSql: string;
  referenceSql: string;
  check: TaskCheck;
}

export interface VariantCheckDetail {
  dataset: DatasetSlug;
  passed: boolean;
  message?: string;
}

export type CheckerCheckResult = CheckResult & {
  /** Present when at least one hidden variant was evaluated. */
  variants?: VariantCheckDetail[];
};
