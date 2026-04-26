import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  /**
   * URL-driven mode: builds the href for a given page number.
   * Mutually exclusive with onNavigate.
   */
  buildHref?: (page: number) => string;
  /**
   * Client-state mode: called when the user clicks a page button.
   * Mutually exclusive with buildHref.
   */
  onNavigate?: (page: number) => void;
  className?: string;
};

/**
 * Build a compact page list with ellipses, e.g. for 50 pages on page 7:
 *   1 … 6 7 8 … 50
 */
function buildPageList(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

const BASE_BTN =
  "inline-flex items-center justify-center rounded-md text-sm h-8 min-w-8 px-2 transition-colors";
const BTN_INACTIVE = "border bg-background hover:bg-accent hover:text-accent-foreground";
const BTN_ACTIVE = "bg-primary text-primary-foreground border border-primary";
const BTN_DISABLED = "border bg-background text-muted-foreground opacity-50 pointer-events-none";

function PageLink({
  page,
  label,
  buildHref,
  onNavigate,
  children,
}: {
  page: number;
  label: string;
  buildHref?: (page: number) => string;
  onNavigate?: (page: number) => void;
  children: React.ReactNode;
}) {
  if (buildHref) {
    return (
      <Link
        href={buildHref(page)}
        className={cn(BASE_BTN, BTN_INACTIVE)}
        aria-label={label}
        scroll
      >
        {children}
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={() => onNavigate?.(page)}
      className={cn(BASE_BTN, BTN_INACTIVE)}
      aria-label={label}
    >
      {children}
    </button>
  );
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  buildHref,
  onNavigate,
  className,
}: Props) {
  if (!buildHref && !onNavigate) {
    throw new Error("Pagination requires either buildHref or onNavigate");
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const pages = buildPageList(safePage, totalPages);
  const hasPrev = safePage > 1;
  const hasNext = safePage < totalPages;

  return (
    <nav
      role="navigation"
      aria-label="ページネーション"
      className={cn("flex items-center justify-center gap-1 mt-4", className)}
    >
      {hasPrev ? (
        <PageLink
          page={safePage - 1}
          label="前のページ"
          buildHref={buildHref}
          onNavigate={onNavigate}
        >
          <ChevronLeft className="h-4 w-4" />
        </PageLink>
      ) : (
        <span className={cn(BASE_BTN, BTN_DISABLED)} aria-hidden>
          <ChevronLeft className="h-4 w-4" />
        </span>
      )}

      {pages.map((p, idx) =>
        p === "ellipsis" ? (
          <span
            key={`e-${idx}`}
            className="px-1 text-sm text-muted-foreground select-none"
          >
            …
          </span>
        ) : p === safePage ? (
          <span
            key={p}
            aria-current="page"
            className={cn(BASE_BTN, BTN_ACTIVE)}
          >
            {p}
          </span>
        ) : (
          <PageLink
            key={p}
            page={p}
            label={`${p} ページ目`}
            buildHref={buildHref}
            onNavigate={onNavigate}
          >
            {p}
          </PageLink>
        ),
      )}

      {hasNext ? (
        <PageLink
          page={safePage + 1}
          label="次のページ"
          buildHref={buildHref}
          onNavigate={onNavigate}
        >
          <ChevronRight className="h-4 w-4" />
        </PageLink>
      ) : (
        <span className={cn(BASE_BTN, BTN_DISABLED)} aria-hidden>
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}

/** Parse `?page=N` into a 1-indexed positive integer, defaulting to 1. */
export function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.floor(n);
}
