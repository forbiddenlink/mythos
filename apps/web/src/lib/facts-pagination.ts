/** Facts per page on /facts: about 20 keeps the mobile page to a few screens. */
export const FACTS_PAGE_SIZE = 20;

export function factsTotalPages(totalFacts: number): number {
  return Math.max(1, Math.ceil(totalFacts / FACTS_PAGE_SIZE));
}

/** Page 1 stays on the bare /facts URL so existing links keep working. */
export function factsPageHref(page: number): string {
  return page > 1 ? `/facts?page=${page}` : "/facts";
}

export interface FactsPageLinks {
  /** The requested page, clamped into range. */
  page: number;
  canonical: string;
  prev?: string;
  next?: string;
}

/** Canonical and rel=prev/next targets for one page of the facts list. */
export function factsPageLinks(
  requestedPage: number,
  totalPages: number,
): FactsPageLinks {
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  return {
    page,
    canonical: factsPageHref(page),
    ...(page > 1 ? { prev: factsPageHref(page - 1) } : {}),
    ...(page < totalPages ? { next: factsPageHref(page + 1) } : {}),
  };
}
