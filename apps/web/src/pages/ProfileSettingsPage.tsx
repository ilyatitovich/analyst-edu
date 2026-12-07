import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UsernameSchema } from '@analyst-edu/shared';
import { ApiError, api } from '../lib/api';

export function ProfileSettingsPage() {
  const me = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: api.me,
    retry: false,
  });

  const profile = useQuery({
    queryKey: ['profiles', me.data?.username],
    queryFn: () => api.getProfile(me.data!.username),
    enabled: Boolean(me.data?.username),
    retry: false,
  });

  if (me.isError && me.error instanceof ApiError && me.error.status === 401) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <h1 className="text-2xl font-semibold text-[var(--ds-gray-1000)]">
          Log in required
        </h1>
        <p className="mt-2 text-[var(--ds-gray-900)]">
          Sign in to edit your profile.
        </p>
        <p className="mt-6">
          <Link to="/login" className="btn-primary btn-sm">
            Log in
          </Link>
        </p>
      </main>
    );
  }

  if (!me.data || (!profile.data && !profile.isError)) {
    return (
      <main className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <p className="text-sm text-[var(--ds-gray-900)]">Loading…</p>
      </main>
    );
  }

  return (
    <ProfileSettingsForm
      initialUsername={me.data.username}
      initialIsPublic={profile.data?.user.isProfilePublic ?? true}
    />
  );
}

function ProfileSettingsForm({
  initialUsername,
  initialIsPublic,
}: {
  initialUsername: string;
  initialIsPublic: boolean;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [username, setUsername] = useState(initialUsername);
  const [isProfilePublic, setIsProfilePublic] = useState(initialIsPublic);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () =>
      api.updateMyProfile({
        username: username.trim().toLowerCase(),
        isProfilePublic,
      }),
    onSuccess: async (result) => {
      setFormError(null);
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      await queryClient.invalidateQueries({ queryKey: ['profiles'] });
      void navigate(`/u/${result.username}`);
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        setFormError(error.message);
      } else {
        setFormError('Could not save profile');
      }
    },
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = UsernameSchema.safeParse(username.trim().toLowerCase());
    if (!parsed.success) {
      setUsernameError(
        parsed.error.issues[0]?.message ?? 'Invalid username',
      );
      return;
    }
    setUsernameError(null);
    save.mutate();
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <p className="text-sm text-[var(--ds-gray-900)]">
        <Link to={`/u/${initialUsername}`} className="hover:underline">
          ← Profile
        </Link>
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ds-gray-1000)]">
        Edit profile
      </h1>
      <p className="mt-2 text-sm text-[var(--ds-gray-900)]">
        Choose a public username and visibility. Your profile lives at{' '}
        <code className="rounded bg-[var(--ds-gray-200)] px-1.5 py-0.5 text-xs">
          /u/{username || '…'}
        </code>
        .
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div>
          <label
            htmlFor="username"
            className="block text-sm font-medium text-[var(--ds-gray-1000)]"
          >
            Username
          </label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(event) => {
              setUsername(event.target.value.toLowerCase());
              setUsernameError(null);
            }}
            className="mt-1.5 w-full rounded-lg border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] px-3 py-2 text-sm text-[var(--ds-gray-1000)] outline-none focus:border-[var(--ds-border-color-strong)]"
            minLength={3}
            maxLength={30}
            required
          />
          {usernameError ? (
            <p className="mt-1.5 text-sm text-rose-700">{usernameError}</p>
          ) : (
            <p className="mt-1.5 text-xs text-[var(--ds-gray-900)]">
              3–30 lowercase letters, digits, or hyphens.
            </p>
          )}
        </div>

        <label className="flex items-start gap-3 text-sm text-[var(--ds-gray-1000)]">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={isProfilePublic}
            onChange={(event) => setIsProfilePublic(event.target.checked)}
          />
          <span>
            <span className="font-medium">Public profile</span>
            <span className="mt-0.5 block text-[var(--ds-gray-900)]">
              Anyone with the link can see your stats. Turn off to hide from
              others.
            </span>
          </span>
        </label>

        {formError ? (
          <p className="text-sm text-rose-700" role="alert">
            {formError}
          </p>
        ) : null}

        <div className="flex gap-3">
          <button
            type="submit"
            className="btn-primary btn-sm"
            disabled={save.isPending}
          >
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
          <Link to={`/u/${initialUsername}`} className="btn-secondary btn-sm">
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}
