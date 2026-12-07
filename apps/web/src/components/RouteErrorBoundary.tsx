import { isRouteErrorResponse, Link, useRouteError } from 'react-router';

export function RouteErrorBoundary() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Something went wrong';

  return (
    <main className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-semibold text-slate-900">Unexpected error</h1>
      <p className="mt-2 text-slate-600" role="alert">
        {message}
      </p>
      <p className="mt-6">
        <Link to="/" className="font-medium text-teal-700 hover:underline">
          Back to dashboard
        </Link>
      </p>
    </main>
  );
}
