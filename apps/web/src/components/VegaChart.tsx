import { useEffect, useRef } from 'react';
import embed, { type Result } from 'vega-embed';

type VegaChartProps = {
  spec: Record<string, unknown>;
  className?: string;
  height?: number;
};

export function VegaChart({ spec, className, height = 320 }: VegaChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const resultRef = useRef<Result | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;

    void (async () => {
      resultRef.current?.finalize();
      resultRef.current = null;
      try {
        const result = await embed(el, spec as never, {
          actions: { export: true, source: false, editor: false, compiled: false },
          renderer: 'canvas',
        });
        if (cancelled) {
          result.finalize();
          return;
        }
        resultRef.current = result;
      } catch (error) {
        el.textContent =
          error instanceof Error ? error.message : 'Failed to render chart';
      }
    })();

    return () => {
      cancelled = true;
      resultRef.current?.finalize();
      resultRef.current = null;
    };
  }, [spec]);

  return (
    <div
      ref={ref}
      className={className ?? 'w-full overflow-auto rounded-md border border-slate-200 bg-white p-2'}
      style={{ minHeight: height }}
    />
  );
}
