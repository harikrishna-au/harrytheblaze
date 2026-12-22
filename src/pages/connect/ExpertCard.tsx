import { BadgeCheck, ArrowRight, CalendarOff } from "lucide-react";
import { formatDistanceToNow, parseISO } from "date-fns";

export interface Expert {
  id: string;
  name: string;
  title: string | null;
  bio: string | null;
  skills: string[] | null;
  photo_url: string | null;
  price_inr: number;
  company: string | null;
  interview_date: string | null;
  package_lpa: number | null;
  proof_url: string | null;
  created_at: string;
  // Populated when fetched with availability join
  availability?: { id: string }[];
}

interface ExpertCardProps {
  expert: Expert;
  onBook: (expert: Expert) => void;
}

interface ExpertAvatarProps {
  expert: Pick<Expert, "name" | "photo_url" | "proof_url">;
  size?: "sm" | "md" | "lg";
}

const AVATAR_SIZE = {
  sm: "w-7 h-7 text-xs",
  md: "w-16 h-16 text-3xl",
  lg: "w-28 h-28 text-5xl",
};

export const ExpertAvatar = ({ expert, size = "md" }: ExpertAvatarProps) => (
  <div className="relative flex-shrink-0">
    {expert.photo_url ? (
      <img
        src={expert.photo_url}
        alt={expert.name}
        loading="lazy"
        className={`${AVATAR_SIZE[size]} object-cover bg-[var(--color-paper-2)]`}
      />
    ) : (
      <div
        className={`${AVATAR_SIZE[size]} bg-[var(--color-accent)] flex items-center justify-center font-display text-[var(--color-ink)]`}
        aria-hidden
      >
        {expert.name.charAt(0)}
      </div>
    )}
    {expert.proof_url && size !== "sm" && (
      <span
        title="Placement proof on file"
        className="absolute -bottom-1 -right-1 w-5 h-5 bg-[var(--color-ink)] flex items-center justify-center"
      >
        <BadgeCheck className="w-3 h-3 text-white" />
      </span>
    )}
  </div>
);

/**
 * One senior, in the order a student decides: who they are, what to ask them, where they got placed, what it costs.
 * The whole card is clickable through the Book button's stretched link; the price and the button sit together at the bottom.
 */
const ExpertCard = ({ expert, onBook }: ExpertCardProps) => {
  const placedAgo = expert.interview_date
    ? formatDistanceToNow(parseISO(expert.interview_date), { addSuffix: true })
    : null;
  const unavailable = expert.availability !== undefined && expert.availability.length === 0;
  const skills = expert.skills?.slice(0, 3) ?? [];
  const extraSkills = (expert.skills?.length ?? 0) - skills.length;

  return (
    <article className="group relative flex h-full flex-col border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[var(--color-focus)]">
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-center gap-4">
          <ExpertAvatar expert={expert} size="md" />
          <div className="min-w-0">
            <div
              role="heading"
              aria-level={3}
              className="font-sans text-[19px] font-bold normal-case leading-tight tracking-[-0.015em] text-[var(--color-ink)]"
            >
              {expert.name}
            </div>
            {expert.title && (
              <p className="mt-0.5 line-clamp-2 font-['Inter'] text-[13px] leading-snug text-[var(--color-muted)]">
                {expert.title}
              </p>
            )}
          </div>
        </div>

        {skills.length > 0 && (
          <ul className="flex flex-wrap items-center gap-1.5" aria-label="Ask about">
            <li className="font-['Inter'] text-xs font-bold text-[var(--color-muted)]" aria-hidden>
              Ask about
            </li>
            {skills.map((skill) => (
              <li
                key={skill}
                className="border border-[var(--color-ink)] px-2 py-0.5 font-['Inter'] text-xs font-medium text-[var(--color-ink)]"
              >
                {skill}
              </li>
            ))}
            {extraSkills > 0 && (
              <li className="px-1 py-0.5 font-['Inter'] text-xs text-[var(--color-muted)]">
                +{extraSkills}
              </li>
            )}
          </ul>
        )}

        {expert.bio && (
          <p className="line-clamp-3 font-['Inter'] text-[14px] leading-relaxed text-[var(--color-muted)]">
            {expert.bio}
          </p>
        )}

        {expert.company && (
          <div className="border-l-4 border-[var(--color-accent)] bg-[var(--color-paper-2)] px-3.5 py-2.5 font-['Inter']">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-muted)]">
              Placed at
            </p>
            {/* Own full-width line, wrapping instead of cutting long names like "Amazon Web Services". */}
            <p className="break-words text-[17px] font-extrabold leading-tight text-[var(--color-ink)]">
              {expert.company}
            </p>
            {(expert.package_lpa || placedAgo) && (
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[var(--color-muted)]">
                {expert.package_lpa ? (
                  <span className="text-sm font-bold tabular-nums text-[var(--color-ink)]">
                    ₹{expert.package_lpa} LPA
                  </span>
                ) : null}
                {expert.package_lpa && placedAgo ? <span aria-hidden>·</span> : null}
                {placedAgo && <span>{placedAgo}</span>}
              </p>
            )}
          </div>
        )}

        {unavailable && (
          <div className="flex items-center gap-1.5 bg-[var(--color-paper-2)] px-3 py-2 font-['Inter'] text-xs text-[var(--color-ink)]">
            <CalendarOff className="h-3.5 w-3.5 flex-shrink-0" />
            No open slots right now
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t-2 border-[var(--color-ink)] px-5 py-3.5">
        <div className="font-['Inter']">
          <p className="text-[22px] font-extrabold leading-none tabular-nums text-[var(--color-ink)]">
            ₹{expert.price_inr}
          </p>
          <p className="mt-1 text-xs text-[var(--color-muted)]">20-min live call</p>
        </div>
        <button
          onClick={() => onBook(expert)}
          disabled={unavailable}
          aria-label={`Book a call with ${expert.name}`}
          className="inline-flex items-center gap-2 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] py-2.5 pl-4 pr-3.5 font-['Inter'] text-sm font-semibold text-[var(--color-ink)] transition-transform duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 after:absolute after:inset-0 after:content-['']"
        >
          Book call
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </article>
  );
};

export const ExpertCardSkeleton = () => (
  <div className="border-2 border-[var(--color-rule)] bg-[var(--color-paper-3)]" aria-hidden>
    <div className="space-y-4 p-5">
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 animate-pulse bg-[var(--color-paper-2)]" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 animate-pulse bg-[var(--color-paper-2)]" />
          <div className="h-3 w-1/2 animate-pulse bg-[var(--color-paper-2)]" />
        </div>
      </div>
      <div className="h-12 animate-pulse bg-[var(--color-paper-2)]" />
      <div className="space-y-2">
        <div className="h-3 animate-pulse bg-[var(--color-paper-2)]" />
        <div className="h-3 w-4/5 animate-pulse bg-[var(--color-paper-2)]" />
      </div>
    </div>
    <div className="flex items-center justify-between border-t-2 border-[var(--color-rule)] px-5 py-3.5">
      <div className="h-7 w-16 animate-pulse bg-[var(--color-paper-2)]" />
      <div className="h-10 w-28 animate-pulse bg-[var(--color-paper-2)]" />
    </div>
  </div>
);

export default ExpertCard;
