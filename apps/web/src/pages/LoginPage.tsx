import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError, api } from '../lib/api';

export function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Password
          <input
            type="password"
            required
            minLength={8}
            className="rounded-md border border-slate-300 px-3 py-2"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
          />
        </label>
        {error ? (
          <p className="text-sm text-rose-700" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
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
              className="font-medium text-teal-700 hover:underline"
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
              className="font-medium text-teal-700 hover:underline"
              onClick={() => setMode('login')}
            >
              Log in
            </button>
          </>
        )}
        {' · '}
        <Link to="/" className="text-teal-700 hover:underline">
          Back
        </Link>
      </p>
    </main>
  );
}
