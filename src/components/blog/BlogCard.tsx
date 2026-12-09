import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import type { Blog } from "@/lib/blog-utils";
import { BLOG_TYPES, formatDate, displayAuthor } from "@/lib/blog-utils";

/**
 * One reading order: category, then title, then the summary, then a single quiet line of who/when/how long.
 * The title is Inter in sentence case on purpose: these are long sentences people want to read, not slogans.
 * `featured` is the lead story, shown wide with a bigger title.
 */
export function BlogCard({ blog, featured = false }: { blog: Blog; featured?: boolean }) {
  const meta = BLOG_TYPES[blog.type] ?? BLOG_TYPES.general;
  const author = displayAuthor(blog.author_name);
  return (
    <Link
      to={`/blog/${blog.slug}`}
      className={`group flex h-full flex-col border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)] ${
        featured ? "gap-5 p-7 sm:p-10 lg:col-span-3" : "gap-3 p-6"
      }`}
    >
      <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-agni-text)]">
        {featured && (
          <span className="mr-3 bg-[var(--color-accent)] px-2 py-0.5 text-[var(--color-ink)]">
            Latest
          </span>
        )}
        {meta.label}
      </p>

      <div
        role="heading"
        aria-level={3}
        className={`font-sans font-bold normal-case text-[var(--color-ink)] group-hover:underline decoration-2 underline-offset-4 ${
          featured
            ? "max-w-[30ch] text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.1] tracking-[-0.025em]"
            : "line-clamp-3 text-[1.25rem] leading-[1.25] tracking-[-0.015em]"
        }`}
      >
        {blog.title}
      </div>

      {blog.excerpt && (
        <p
          className={`text-[var(--color-muted)] ${featured ? "line-clamp-3 max-w-[62ch] text-lg leading-relaxed" : "line-clamp-3 text-[15px] leading-relaxed"}`}
        >
          {blog.excerpt}
        </p>
      )}

      <div className="mt-auto flex items-end justify-between gap-3 pt-3 text-[13px] text-[var(--color-muted)]">
        <div className={`flex ${featured ? "flex-wrap items-center gap-x-2" : "flex-col gap-0.5"}`}>
          <span className="font-semibold text-[var(--color-ink)]">{author}</span>
          <span className="whitespace-nowrap">
            {blog.published_at && <>{formatDate(blog.published_at)} · </>}
            {blog.read_time} min read
          </span>
        </div>
        <ArrowUpRight
          className="h-5 w-5 flex-none text-[var(--color-ink)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden
        />
      </div>
    </Link>
  );
}
