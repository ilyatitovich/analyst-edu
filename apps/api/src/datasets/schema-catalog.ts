/** Static table/column catalog for schema explorer and autocomplete. */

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

const ECOMMERCE_TABLES: SchemaTable[] = [
  {
    name: 'users',
    columns: [
      { name: 'user_id', type: 'bigint' },
      { name: 'email', type: 'text' },
      { name: 'country', type: 'char(2)' },
      { name: 'signup_at', type: 'timestamptz' },
      { name: 'acquisition_channel', type: 'text' },
    ],
  },
  {
    name: 'items',
    columns: [
      { name: 'item_id', type: 'bigint' },
      { name: 'name', type: 'text' },
      { name: 'category', type: 'text' },
      { name: 'price', type: 'numeric' },
      { name: 'is_active', type: 'boolean' },
    ],
  },
  {
    name: 'orders',
    columns: [
      { name: 'order_id', type: 'bigint' },
      { name: 'user_id', type: 'bigint' },
      { name: 'status', type: 'text' },
      { name: 'ordered_at', type: 'timestamptz' },
      { name: 'currency', type: 'char(3)' },
    ],
  },
  {
    name: 'order_items',
    columns: [
      { name: 'order_id', type: 'bigint' },
      { name: 'item_id', type: 'bigint' },
      { name: 'quantity', type: 'int' },
      { name: 'unit_price', type: 'numeric' },
    ],
  },
  {
    name: 'sessions',
    columns: [
      { name: 'session_id', type: 'bigint' },
      { name: 'user_id', type: 'bigint' },
      { name: 'started_at', type: 'timestamptz' },
      { name: 'ended_at', type: 'timestamptz' },
      { name: 'device', type: 'text' },
      { name: 'landing_page', type: 'text' },
    ],
  },
];

const SAAS_TABLES: SchemaTable[] = [
  {
    name: 'plans',
    columns: [
      { name: 'plan_id', type: 'bigint' },
      { name: 'plan_code', type: 'text' },
      { name: 'name', type: 'text' },
      { name: 'monthly_price', type: 'numeric' },
      { name: 'seats_included', type: 'int' },
    ],
  },
  {
    name: 'accounts',
    columns: [
      { name: 'account_id', type: 'bigint' },
      { name: 'company_name', type: 'text' },
      { name: 'country', type: 'char(2)' },
      { name: 'industry', type: 'text' },
      { name: 'created_at', type: 'timestamptz' },
    ],
  },
  {
    name: 'subscriptions',
    columns: [
      { name: 'subscription_id', type: 'bigint' },
      { name: 'account_id', type: 'bigint' },
      { name: 'plan_id', type: 'bigint' },
      { name: 'status', type: 'text' },
      { name: 'started_at', type: 'timestamptz' },
      { name: 'ended_at', type: 'timestamptz' },
      { name: 'mrr', type: 'numeric' },
    ],
  },
  {
    name: 'invoices',
    columns: [
      { name: 'invoice_id', type: 'bigint' },
      { name: 'account_id', type: 'bigint' },
      { name: 'subscription_id', type: 'bigint' },
      { name: 'issued_at', type: 'timestamptz' },
      { name: 'amount', type: 'numeric' },
      { name: 'status', type: 'text' },
    ],
  },
  {
    name: 'events',
    columns: [
      { name: 'event_id', type: 'bigint' },
      { name: 'account_id', type: 'bigint' },
      { name: 'event_name', type: 'text' },
      { name: 'event_at', type: 'timestamptz' },
      { name: 'properties', type: 'json' },
    ],
  },
];

const MOBILE_GAME_TABLES: SchemaTable[] = [
  {
    name: 'installs',
    columns: [
      { name: 'install_id', type: 'bigint' },
      { name: 'platform', type: 'text' },
      { name: 'country', type: 'char(2)' },
      { name: 'installed_at', type: 'timestamptz' },
      { name: 'campaign', type: 'text' },
    ],
  },
  {
    name: 'ab_assignments',
    columns: [
      { name: 'install_id', type: 'bigint' },
      { name: 'experiment_id', type: 'text' },
      { name: 'variant', type: 'text' },
      { name: 'assigned_at', type: 'timestamptz' },
    ],
  },
  {
    name: 'sessions',
    columns: [
      { name: 'session_id', type: 'bigint' },
      { name: 'install_id', type: 'bigint' },
      { name: 'started_at', type: 'timestamptz' },
      { name: 'duration_sec', type: 'int' },
      { name: 'level_reached', type: 'int' },
    ],
  },
  {
    name: 'purchases',
    columns: [
      { name: 'purchase_id', type: 'bigint' },
      { name: 'install_id', type: 'bigint' },
      { name: 'purchased_at', type: 'timestamptz' },
      { name: 'product_id', type: 'text' },
      { name: 'amount_usd', type: 'numeric' },
      { name: 'is_refunded', type: 'boolean' },
    ],
  },
];

const INTERVIEW_TABLES: SchemaTable[] = [
  {
    name: 'departments',
    columns: [
      { name: 'dept_id', type: 'bigint' },
      { name: 'name', type: 'text' },
    ],
  },
  {
    name: 'employees',
    columns: [
      { name: 'emp_id', type: 'bigint' },
      { name: 'name', type: 'text' },
      { name: 'dept_id', type: 'bigint' },
      { name: 'manager_id', type: 'bigint' },
      { name: 'salary', type: 'numeric' },
      { name: 'hire_date', type: 'date' },
    ],
  },
  {
    name: 'salary_history',
    columns: [
      { name: 'emp_id', type: 'bigint' },
      { name: 'salary', type: 'numeric' },
      { name: 'valid_from', type: 'date' },
      { name: 'valid_to', type: 'date' },
    ],
  },
  {
    name: 'logins',
    columns: [
      { name: 'login_id', type: 'bigint' },
      { name: 'emp_id', type: 'bigint' },
      { name: 'login_date', type: 'date' },
    ],
  },
  {
    name: 'transactions',
    columns: [
      { name: 'txn_id', type: 'bigint' },
      { name: 'emp_id', type: 'bigint' },
      { name: 'amount', type: 'numeric' },
      { name: 'txn_date', type: 'date' },
    ],
  },
  {
    name: 'customers',
    columns: [
      { name: 'customer_id', type: 'bigint' },
      { name: 'name', type: 'text' },
    ],
  },
  {
    name: 'products',
    columns: [
      { name: 'product_id', type: 'bigint' },
      { name: 'name', type: 'text' },
      { name: 'category', type: 'text' },
      { name: 'price', type: 'numeric' },
    ],
  },
  {
    name: 'sales',
    columns: [
      { name: 'sale_id', type: 'bigint' },
      { name: 'customer_id', type: 'bigint' },
      { name: 'product_id', type: 'bigint' },
      { name: 'sold_at', type: 'timestamptz' },
      { name: 'quantity', type: 'int' },
    ],
  },
  {
    name: 'scores',
    columns: [
      { name: 'student_id', type: 'bigint' },
      { name: 'subject', type: 'text' },
      { name: 'score', type: 'numeric' },
    ],
  },
  {
    name: 'follows',
    columns: [
      { name: 'follower_id', type: 'bigint' },
      { name: 'followee_id', type: 'bigint' },
    ],
  },
  {
    name: 'events',
    columns: [
      { name: 'event_id', type: 'bigint' },
      { name: 'user_id', type: 'bigint' },
      { name: 'event_name', type: 'text' },
      { name: 'event_at', type: 'timestamptz' },
    ],
  },
];

const MARKETING_TABLES: SchemaTable[] = [
  {
    name: 'campaigns',
    columns: [
      { name: 'campaign_id', type: 'bigint' },
      { name: 'name', type: 'text' },
      { name: 'channel', type: 'text' },
      { name: 'start_date', type: 'date' },
      { name: 'end_date', type: 'date' },
      { name: 'objective', type: 'text' },
    ],
  },
  {
    name: 'ad_spend',
    columns: [
      { name: 'spend_id', type: 'bigint' },
      { name: 'campaign_id', type: 'bigint' },
      { name: 'spend_date', type: 'date' },
      { name: 'channel', type: 'text' },
      { name: 'spend_usd', type: 'numeric' },
      { name: 'impressions', type: 'bigint' },
      { name: 'clicks', type: 'bigint' },
    ],
  },
  {
    name: 'touchpoints',
    columns: [
      { name: 'touchpoint_id', type: 'bigint' },
      { name: 'user_id', type: 'bigint' },
      { name: 'campaign_id', type: 'bigint' },
      { name: 'channel', type: 'text' },
      { name: 'touched_at', type: 'timestamptz' },
      { name: 'event_type', type: 'text' },
    ],
  },
  {
    name: 'conversions',
    columns: [
      { name: 'conversion_id', type: 'bigint' },
      { name: 'user_id', type: 'bigint' },
      { name: 'converted_at', type: 'timestamptz' },
      { name: 'revenue_usd', type: 'numeric' },
      { name: 'attribution_campaign_id', type: 'bigint' },
    ],
  },
];

const IGAMING_TABLES: SchemaTable[] = [
  {
    name: 'players',
    columns: [
      { name: 'player_id', type: 'bigint' },
      { name: 'registered_at', type: 'timestamptz' },
      { name: 'country', type: 'char(2)' },
      { name: 'channel', type: 'text' },
      { name: 'jurisdiction', type: 'text' },
      { name: 'is_self_excluded', type: 'boolean' },
    ],
  },
  {
    name: 'deposits',
    columns: [
      { name: 'deposit_id', type: 'bigint' },
      { name: 'player_id', type: 'bigint' },
      { name: 'deposited_at', type: 'timestamptz' },
      { name: 'amount_usd', type: 'numeric' },
      { name: 'status', type: 'text' },
      { name: 'is_first_deposit', type: 'boolean' },
    ],
  },
  {
    name: 'ab_assignments',
    columns: [
      { name: 'player_id', type: 'bigint' },
      { name: 'experiment_id', type: 'text' },
      { name: 'variant', type: 'text' },
      { name: 'assigned_at', type: 'timestamptz' },
    ],
  },
  {
    name: 'bets',
    columns: [
      { name: 'bet_id', type: 'bigint' },
      { name: 'player_id', type: 'bigint' },
      { name: 'placed_at', type: 'timestamptz' },
      { name: 'product', type: 'text' },
      { name: 'stake_usd', type: 'numeric' },
      { name: 'winnings_usd', type: 'numeric' },
      { name: 'jurisdiction', type: 'text' },
    ],
  },
  {
    name: 'bonuses',
    columns: [
      { name: 'bonus_id', type: 'bigint' },
      { name: 'player_id', type: 'bigint' },
      { name: 'granted_at', type: 'timestamptz' },
      { name: 'bonus_type', type: 'text' },
      { name: 'bonus_cost_usd', type: 'numeric' },
    ],
  },
];

const FINANCE_TABLES: SchemaTable[] = [
  {
    name: 'accounts',
    columns: [
      { name: 'account_id', type: 'bigint' },
      { name: 'code', type: 'text' },
      { name: 'name', type: 'text' },
      { name: 'account_type', type: 'text' },
      { name: 'parent_account_id', type: 'bigint' },
    ],
  },
  {
    name: 'cost_centres',
    columns: [
      { name: 'cost_centre_id', type: 'bigint' },
      { name: 'name', type: 'text' },
      { name: 'department', type: 'text' },
    ],
  },
  {
    name: 'gl_entries',
    columns: [
      { name: 'entry_id', type: 'bigint' },
      { name: 'account_id', type: 'bigint' },
      { name: 'cost_centre_id', type: 'bigint' },
      { name: 'entry_date', type: 'date' },
      { name: 'amount_usd', type: 'numeric' },
      { name: 'memo', type: 'text' },
    ],
  },
  {
    name: 'budgets',
    columns: [
      { name: 'budget_id', type: 'bigint' },
      { name: 'account_id', type: 'bigint' },
      { name: 'cost_centre_id', type: 'bigint' },
      { name: 'period_month', type: 'date' },
      { name: 'budget_usd', type: 'numeric' },
    ],
  },
  {
    name: 'monthly_revenue',
    columns: [
      { name: 'month_id', type: 'bigint' },
      { name: 'period_month', type: 'date' },
      { name: 'segment', type: 'text' },
      { name: 'revenue_usd', type: 'numeric' },
      { name: 'cogs_usd', type: 'numeric' },
    ],
  },
];

export const DATASET_SCHEMAS: DatasetSchema[] = [
  {
    slug: 'ecommerce',
    title: 'E-commerce',
    description: 'Orders, items, users, and sessions for retail analytics.',
    tables: ECOMMERCE_TABLES,
  },
  {
    slug: 'saas',
    title: 'SaaS subscriptions',
    description: 'Accounts, plans, invoices, and product events.',
    tables: SAAS_TABLES,
  },
  {
    slug: 'mobile_game',
    title: 'Mobile game',
    description: 'Installs, sessions, purchases, and A/B assignments.',
    tables: MOBILE_GAME_TABLES,
  },
  {
    slug: 'interview',
    title: 'Interview HR / classic',
    description: 'Employees, departments, logins, sales, and events.',
    tables: INTERVIEW_TABLES,
  },
  {
    slug: 'marketing',
    title: 'Marketing attribution',
    description: 'Campaigns, spend, touchpoints, and conversions.',
    tables: MARKETING_TABLES,
  },
  {
    slug: 'finance',
    title: 'Finance / GL',
    description: 'Accounts, journal entries, budgets, and monthly revenue.',
    tables: FINANCE_TABLES,
  },
  {
    slug: 'igaming',
    title: 'iGaming',
    description:
      'Players, deposits, A/B assignments, bets, and bonuses for casino/sportsbook KPIs.',
    tables: IGAMING_TABLES,
  },
];

export function findDatasetSchema(slug: string): DatasetSchema | undefined {
  const base = slug
    .replace(/_v\d+$/, '')
    .replace(/_incident$/, '');
  return DATASET_SCHEMAS.find((d) => d.slug === base || d.slug === slug);
}
