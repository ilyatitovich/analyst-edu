import { Link } from "react-router";

export function TrackCard({
  title,
  description,
  unlocked,
  meta,
  to,
}: {
  title: string;
  description: string;
  unlocked: boolean;
  meta: string;
  to?: string;
}) {
  const body = (
    <>
      <p className="text-xs font-medium tracking-wide text-[var(--ds-gray-900)] uppercase">
        {meta}
      </p>
      <h3 className="mt-2 text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ds-gray-900)]">
        {description}
      </p>
      {!unlocked ? (
        <p className="mt-3 text-xs font-medium text-amber-700">Soft-locked</p>
      ) : null}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={[
          "block rounded-xl border p-5 transition-[border-color,box-shadow] duration-150",
          unlocked
            ? "border-[var(--ds-border-color)] bg-[var(--ds-background-100)] hover:border-[var(--ds-border-color-strong)] hover:shadow-[var(--ds-shadow-md)]"
            : "border-amber-200/80 bg-amber-50/50",
        ].join(" ")}
      >
        {body}
      </Link>
    );
  }

  return (
    <div className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-200)] p-5 opacity-80">
      {body}
    </div>
  );
}
