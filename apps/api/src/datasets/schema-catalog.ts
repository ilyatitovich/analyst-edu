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
];

export function findDatasetSchema(slug: string): DatasetSchema | undefined {
  const base = slug.replace(/_v\d+$/, '');
  return DATASET_SCHEMAS.find((d) => d.slug === base || d.slug === slug);
}
