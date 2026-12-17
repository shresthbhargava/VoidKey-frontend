export interface TabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  className?: string;
}

export function Tabs<T extends string>({
  items,
  activeId,
  onChange,
  className = '',
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={`flex items-center gap-6 border-b border-[#E4E4E7] ${className}`}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative py-3 text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap border-b-2 -mb-px flex items-center gap-2 ${
              active
                ? 'border-[#CC4A33] text-[#18181B]'
                : 'border-transparent text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={`text-[12px] px-1.5 py-0.25 rounded-[6px] tabular-nums ${
                  active
                    ? 'bg-[#FDF0EC] text-[#B23D27] border border-[#F3BFB2]'
                    : 'bg-[#F4F4F5] text-[#52525B]'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
