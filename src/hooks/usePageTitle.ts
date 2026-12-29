import { useEffect } from 'react';

const DEFAULT_TITLE = 'Coinlo: Personal Budget & Expense Tracker';

/** Names the browser tab after the page. Pass `null` for the site title. */
export function usePageTitle(label: string | null): void {
  useEffect(() => {
    document.title = label ? `${label} · Coinlo` : DEFAULT_TITLE;
  }, [label]);
}
