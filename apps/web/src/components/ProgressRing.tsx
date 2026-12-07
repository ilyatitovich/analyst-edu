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
    ? '#0f766e'
    : locked
      ? '#94a3b8'
      : '#0d9488';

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
          stroke="#e2e8f0"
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
      <span className="absolute text-xs font-semibold text-slate-700">
        {mastered ? '✓' : `${value}/${max}`}
      </span>
    </div>
  );
}
