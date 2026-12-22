import { BLOG_TYPES, type BlogType } from "@/lib/blog-utils";

type FilterType = BlogType | "all";

interface BlogFiltersProps {
  active: FilterType;
  onChange: (type: FilterType) => void;
}

const ALL_FILTERS: { key: FilterType; label: string }[] = [
  { key: "all", label: "All" },
  ...Object.entries(BLOG_TYPES).map(([key, val]) => ({ key: key as BlogType, label: val.label })),
];

/** A quiet tab row: one line, scrolls sideways on a phone, the chosen category underlined in flame. */
export function BlogFilters({ active, onChange }: BlogFiltersProps) {
  return (
    <div
      role="tablist"
      aria-label="Blog category"
      className="-mx-4 flex gap-1 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,#000_85%,transparent)] [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:[mask-image:none]"
    >
      {ALL_FILTERS.map(({ key, label }) => {
        const isActive = active === key;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(key)}
            className={`flex-shrink-0 whitespace-nowrap border-b-4 px-3 py-3 text-[15px] transition-colors sm:px-4 ${
              isActive
                ? "border-[var(--color-accent)] font-bold text-[var(--color-ink)]"
                : "border-[var(--color-rule)] font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
