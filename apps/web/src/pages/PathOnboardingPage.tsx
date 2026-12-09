import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ExperienceLevel } from '@analyst-edu/shared';
import { PageTitle } from '../components/PageTitle';
import { ApiError, api } from '../lib/api';

const EXPERIENCE: { id: ExperienceLevel; title: string; blurb: string }[] = [
  {
    id: 'beginner',
    title: 'Beginner',
    blurb: 'New to analytics or this role — start from foundations.',
  },
  {
    id: 'intermediate',
    title: 'Intermediate',
    blurb: 'Comfortable with SQL/Python basics; want role + domain depth.',
  },
  {
    id: 'advanced',
    title: 'Advanced',
    blurb: 'Experienced analyst sharpening domain metrics and portfolio.',
  },
];

export function PathOnboardingPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [domainSlug, setDomainSlug] = useState<string | null>(null);
  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceLevel | null>(null);

  const path = useQuery({
    queryKey: ['paths', slug],
    queryFn: () => api.getPath(slug),
    enabled: Boolean(slug),
  });
  const domains = useQuery({
    queryKey: ['domains', slug],
    queryFn: () => api.listDomains(slug),
    enabled: Boolean(slug),
  });

  const selectedDomain = useMemo(
    () => domains.data?.find((d) => d.slug === domainSlug) ?? null,
    [domains.data, domainSlug],
  );

  const enroll = useMutation({
    mutationFn: () =>
      api.enrollPath(slug, {
        domainSlug: domainSlug ?? undefined,
        experienceLevel: experienceLevel ?? undefined,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['paths', slug], data);
      void queryClient.invalidateQueries({ queryKey: ['paths'] });
      void queryClient.invalidateQueries({ queryKey: ['journeys'] });
      void navigate(`/paths/${slug}`);
    },
  });

  if (path.isLoading || domains.isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-slate-500">Loading onboarding…</p>
      </main>
    );
  }

  if (path.isError || !path.data) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-rose-700">
          {path.error instanceof ApiError
            ? path.error.message
            : 'Path not found'}
        </p>
      </main>
    );
  }

  const requiresDomain = (domains.data?.length ?? 0) > 0;
  const data = path.data;

  if (!requiresDomain) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <PageTitle title={`${data.title} · Onboarding`} />
        <p className="text-sm font-semibold tracking-[0.2em] text-teal-700 uppercase">
          <Link to={`/paths/${slug}`} className="hover:underline">
            {data.title}
          </Link>
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">
          Start this track
        </h1>
        <p className="mt-3 text-slate-600">
          Industry specializations are not available for this role yet. You can
          enroll directly.
        </p>
        <button
          type="button"
          className="mt-6 rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          disabled={enroll.isPending}
          onClick={() => enroll.mutate()}
        >
          {enroll.isPending ? 'Starting…' : 'Start track'}
        </button>
        {enroll.isError ? (
          <p className="mt-3 text-sm text-rose-700">
            {enroll.error instanceof ApiError
              ? enroll.error.message
              : 'Could not start — log in first?'}
          </p>
        ) : null}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageTitle title={`${data.title} · Onboarding`} />
      <p className="text-sm font-semibold tracking-[0.2em] text-teal-700 uppercase">
        <Link to={`/paths/${slug}`} className="hover:underline">
          {data.title}
        </Link>
        {' · '}
        Onboarding
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
        Personalize your journey
      </h1>
      <p className="mt-3 text-slate-600">
        Step {step} of 3 — we keep shared foundations and add a domain
        deep-dive.
      </p>

      <ol className="mt-6 flex gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
        {(['Domain', 'Experience', 'Confirm'] as const).map((label, i) => {
          const n = (i + 1) as 1 | 2 | 3;
          return (
            <li
              key={label}
              className={[
                'rounded-full px-3 py-1',
                step === n
                  ? 'bg-teal-700 text-white'
                  : step > n
                    ? 'bg-teal-100 text-teal-900'
                    : 'bg-slate-100',
              ].join(' ')}
            >
              {n}. {label}
            </li>
          );
        })}
      </ol>

      {step === 1 ? (
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-slate-900">
            Choose your industry
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Domain metrics, exams, and portfolio cases layer onto the Product
            track.
          </p>
          <div className="mt-4 grid gap-3">
            {(domains.data ?? []).map((domain) => (
              <button
                key={domain.slug}
                type="button"
                onClick={() => setDomainSlug(domain.slug)}
                className={[
                  'rounded-xl border px-4 py-4 text-left transition',
                  domainSlug === domain.slug
                    ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-600/30'
                    : 'border-slate-200 bg-white hover:border-teal-300',
                ].join(' ')}
              >
                <p className="font-semibold text-slate-900">{domain.title}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {domain.description}
                </p>
              </button>
            ))}
          </div>
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              disabled={!domainSlug}
              className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-40"
              onClick={() => setStep(2)}
            >
              Continue
            </button>
          </div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-slate-900">
            Experience level
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Stored for guidance — foundations stay on the path for now.
          </p>
          <div className="mt-4 grid gap-3">
            {EXPERIENCE.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setExperienceLevel(item.id)}
                className={[
                  'rounded-xl border px-4 py-4 text-left transition',
                  experienceLevel === item.id
                    ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-600/30'
                    : 'border-slate-200 bg-white hover:border-teal-300',
                ].join(' ')}
              >
                <p className="font-semibold text-slate-900">{item.title}</p>
                <p className="mt-1 text-sm text-slate-600">{item.blurb}</p>
              </button>
            ))}
          </div>
          <div className="mt-6 flex justify-between">
            <button
              type="button"
              className="rounded-md border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => setStep(1)}
            >
              Back
            </button>
            <button
              type="button"
              disabled={!experienceLevel}
              className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-40"
              onClick={() => setStep(3)}
            >
              Continue
            </button>
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-slate-900">
            Confirm your journey
          </h2>
          <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/70 p-5">
            <p className="text-lg font-semibold text-teal-950">
              {data.title}
              {selectedDomain ? ` · ${selectedDomain.title}` : ''}
            </p>
            <p className="mt-1 text-sm text-teal-900">
              Experience: {experienceLevel}
            </p>
            <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-teal-950">
              <li>Shared foundations (SQL, Python, stats, metrics & A/B, …)</li>
              {selectedDomain?.blockOutline?.length ? (
                selectedDomain.blockOutline.map((b) => (
                  <li key={b.slug}>Domain deep-dive: {b.title}</li>
                ))
              ) : (
                <li>Domain deep-dive block after Metrics and A/B</li>
              )}
              <li>
                Portfolio
                {selectedDomain?.portfolioTaskSlugs?.length
                  ? ` (${selectedDomain.portfolioTaskSlugs.length} cases)`
                  : ''}
              </li>
              <li>Capstone mock</li>
            </ul>
          </div>
          <div className="mt-6 flex justify-between">
            <button
              type="button"
              className="rounded-md border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => setStep(2)}
            >
              Back
            </button>
            <button
              type="button"
              disabled={enroll.isPending || !domainSlug || !experienceLevel}
              className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-40"
              onClick={() => enroll.mutate()}
            >
              {enroll.isPending ? 'Starting…' : 'Start personalized track'}
            </button>
          </div>
          {enroll.isError ? (
            <p className="mt-3 text-sm text-rose-700">
              {enroll.error instanceof ApiError
                ? enroll.error.message
                : 'Could not start — log in first?'}
            </p>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
