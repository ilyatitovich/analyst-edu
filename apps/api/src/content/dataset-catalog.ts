/** Visible sandbox domains and their hidden variants. */
export const DATASET_CATALOG = [
  {
    slug: 'ecommerce',
    title: 'E-commerce',
    description: 'Orders, items, users, and sessions for retail analytics.',
    domain: 'ecommerce',
    variants: [
      { slug: 'ecommerce', title: 'E-commerce (visible)', isHidden: false },
      { slug: 'ecommerce_v2', title: 'E-commerce hidden variant', isHidden: true },
      {
        slug: 'ecommerce_incident',
        title: 'E-commerce incident (anomaly)',
        isHidden: true,
      },
    ],
  },
  {
    slug: 'saas',
    title: 'SaaS subscriptions',
    description: 'Accounts, plans, invoices, and product events.',
    domain: 'saas',
    variants: [
      { slug: 'saas', title: 'SaaS (visible)', isHidden: false },
      { slug: 'saas_v2', title: 'SaaS hidden variant', isHidden: true },
    ],
  },
  {
    slug: 'mobile_game',
    title: 'Mobile game',
    description: 'Installs, sessions, purchases, and A/B assignments.',
    domain: 'mobile_game',
    variants: [
      {
        slug: 'mobile_game',
        title: 'Mobile game (visible)',
        isHidden: false,
      },
      {
        slug: 'mobile_game_v2',
        title: 'Mobile game hidden variant',
        isHidden: true,
      },
    ],
  },
  {
    slug: 'interview',
    title: 'Interview HR / classic',
    description:
      'Employees, departments, logins, sales, and events for classic SQL interview problems.',
    domain: 'interview',
    variants: [
      { slug: 'interview', title: 'Interview (visible)', isHidden: false },
      {
        slug: 'interview_v2',
        title: 'Interview hidden variant',
        isHidden: true,
      },
    ],
  },
  {
    slug: 'marketing',
    title: 'Marketing attribution',
    description:
      'Campaigns, ad spend, touchpoints, and conversions for growth analysts.',
    domain: 'marketing',
    variants: [
      { slug: 'marketing', title: 'Marketing (visible)', isHidden: false },
      {
        slug: 'marketing_v2',
        title: 'Marketing hidden variant',
        isHidden: true,
      },
    ],
  },
  {
    slug: 'finance',
    title: 'Finance / GL',
    description:
      'Accounts, journal entries, budgets, and monthly revenue for financial analysts.',
    domain: 'finance',
    variants: [
      { slug: 'finance', title: 'Finance (visible)', isHidden: false },
      { slug: 'finance_v2', title: 'Finance hidden variant', isHidden: true },
    ],
  },
  {
    slug: 'igaming',
    title: 'iGaming',
    description:
      'Players, deposits, A/B assignments, bets, and bonuses for casino/sportsbook analytics (FTD, GGR, NGR, experiments).',
    domain: 'igaming',
    variants: [
      { slug: 'igaming', title: 'iGaming (visible)', isHidden: false },
      { slug: 'igaming_v2', title: 'iGaming hidden variant', isHidden: true },
    ],
  },
] as const;
