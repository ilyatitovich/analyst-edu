import {
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
}

interface TabsProps<T extends string> {
  items: readonly TabItem<T>[] | ReadonlyArray<{ id: T; label: string }>;
  value: T;
  onChange: (id: T) => void;
  children: (active: T) => ReactNode;
  'aria-label': string;
  className?: string;
  panelClassName?: string;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  children,
  'aria-label': ariaLabel,
  className = '',
  panelClassName = '',
}: TabsProps<T>) {
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState(() =>
    Math.max(
      0,
      items.findIndex((item) => item.id === value),
    ),
  );

  const selectIndex = (index: number) => {
    const item = items[index];
    if (!item) return;
    setFocusIndex(index);
    onChange(item.id);
    tabRefs.current[index]?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent, index: number) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      selectIndex((index + 1) % items.length);
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      selectIndex((index - 1 + items.length) % items.length);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      selectIndex(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      selectIndex(items.length - 1);
    }
  };

  const active = items.find((item) => item.id === value) ?? items[0]!;
  const panelId = `${baseId}-panel-${active.id}`;

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex flex-wrap gap-1 border-b border-slate-200 p-2"
      >
        {items.map((tab, index) => {
          const selected = tab.id === value;
          const tabId = `${baseId}-tab-${tab.id}`;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={tabId}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={[
                'rounded-md px-3 py-1.5 text-sm font-medium',
                selected
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100',
              ].join(' ')}
              onClick={() => {
                setFocusIndex(index);
                onChange(tab.id);
              }}
              onKeyDown={(event) => onKeyDown(event, index)}
              onFocus={() => setFocusIndex(index)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={panelId}
        aria-labelledby={`${baseId}-tab-${active.id}`}
        tabIndex={0}
        className={panelClassName}
        data-focus-index={focusIndex}
      >
        {children(active.id)}
      </div>
    </div>
  );
}
