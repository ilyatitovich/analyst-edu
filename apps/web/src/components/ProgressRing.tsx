interface ProgressRingProps {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  label?: string;
  mastered?: boolean;
  locked?: boolean;
}

export function ProgressRing({
  value,
  max,
  size = 56,
  stroke = 5,
  label,
  mastered = false,
  locked = false,
}: ProgressRingProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  const offset = circumference * (1 - ratio);
  const color = mastered
    ? 'var(--ds-gray-1000)'
    : locked
      ? 'var(--ds-gray-500)'
      : 'var(--ds-gray-1000)';

  return (
    <div
      className="relative inline-grid place-items-center"
      style={{ width: size, height: size }}
      aria-label={label ?? `${value} of ${max}`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--ds-gray-200)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span className="absolute text-xs font-semibold text-[var(--ds-gray-900)]">
        {mastered ? '✓' : `${value}/${max}`}
      </span>
    </div>
  );
}
