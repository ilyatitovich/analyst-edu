import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { EyeIcon, EyeOffIcon } from '../components/icons';
import { ApiError, api } from '../lib/api';

export function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      if (mode === 'login') {
        return api.login(email, password);
      }
      return api.register(email, password, displayName || undefined);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['auth'] });
      await queryClient.invalidateQueries({ queryKey: ['progress'] });
      navigate('/');
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Authentication failed');
    },
  });

  return (
    <main className="mx-auto flex min-h-[70svh] max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
        {mode === 'login' ? 'Log in' : 'Create account'}
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Submissions and progress require an account. GitHub OAuth is available
        via the API when configured.
      </p>

      <form
        className="mt-6 flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          mutation.mutate();
        }}
      >
        {mode === 'register' ? (
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Display name
            <input
              className="rounded-md border border-slate-300 px-3 py-2"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              autoComplete="nickname"
            />
          </label>
        ) : null}
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Email
          <input
            type="email"
            required
            className="rounded-md border border-slate-300 px-3 py-2"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
        </label>
        <div className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          <label htmlFor="password">Password</label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              className="w-full rounded-md border border-slate-300 px-3 py-2 pe-11"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
            />
            <button
              type="button"
              className="absolute inset-y-0 end-0 flex w-10 items-center justify-center text-slate-600 hover:text-slate-900"
              aria-pressed={showPassword}
              aria-controls="password"
              aria-describedby="password-visibility-warning"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? (
                <EyeOffIcon className="size-5" />
              ) : (
                <EyeIcon className="size-5" />
              )}
            </button>
          </div>
          <span id="password-visibility-warning" className="sr-only">
            Warning: this will display your password on the screen.
          </span>
        </div>
        {error ? (
          <p className="text-sm text-rose-700" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          className="btn-primary disabled:opacity-60"
          disabled={mutation.isPending}
        >
          {mutation.isPending
            ? 'Working…'
            : mode === 'login'
              ? 'Log in'
              : 'Register'}
        </button>
      </form>

      <p className="mt-4 text-sm text-slate-600">
        {mode === 'login' ? (
          <>
            Need an account?{' '}
            <button
              type="button"
              className="font-medium text-[var(--ds-blue-700)] hover:underline"
              onClick={() => setMode('register')}
            >
              Register
            </button>
          </>
        ) : (
          <>
            Already registered?{' '}
            <button
              type="button"
              className="font-medium text-[var(--ds-blue-700)] hover:underline"
              onClick={() => setMode('login')}
            >
              Log in
            </button>
          </>
        )}
        {' · '}
        <Link to="/" className="text-[var(--ds-blue-700)] hover:underline">
          Back
        </Link>
      </p>
    </main>
  );
}
