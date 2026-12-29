import { useMemo, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { EmptyState } from './EmptyState';
import { PaginationBar } from './PaginationBar';
import { SearchField } from './SearchField';

interface RecordListProps<T> {
  items: T[];
  getKey: (item: T) => string;
  /** Everything about an item someone might type to find it. */
  getSearchText: (item: T) => string;
  /** Visible label on the search box, e.g. "Search accounts". */
  searchLabel: string;
  renderItem: (item: T) => ReactNode;
  /** Splits the list under small headings, in the order given. */
  groups?: { label: string; includes: (item: T) => boolean }[];
  /** Plural noun for the no-matches message, e.g. "accounts". */
  noun: string;
  /** `grid` is for records best told apart by their picture. */
  layout?: 'rows' | 'grid';
}

const PAGE_SIZE = 25;

/**
 * A searchable, paginated list for records that carry more than a table row
 * holds comfortably (a balance with a credit meter, a budget with its
 * categories). Plain tabular records use `DataTable`.
 */
export function RecordList<T>({
  items,
  getKey,
  getSearchText,
  searchLabel,
  renderItem,
  groups,
  noun,
  layout = 'rows',
}: RecordListProps<T>) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const found = needle ? items.filter((item) => getSearchText(item).toLowerCase().includes(needle)) : items;
    if (!groups) return found;
    // Keep each group's rows together before slicing into pages.
    return groups.flatMap((group) => found.filter(group.includes));
  }, [items, query, getSearchText, groups]);

  const lastPage = Math.max(0, Math.ceil(matches.length / PAGE_SIZE) - 1);
  const currentPage = Math.min(page, lastPage);
  const visible = matches.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const sections = groups
    ? groups
        .map((group) => ({ label: group.label, items: visible.filter(group.includes) }))
        .filter((section) => section.items.length > 0)
    : [{ label: null, items: visible }];

  return (
    <Box>
      <Box sx={{ mb: 2 }}>
        <SearchField label={searchLabel} value={query} onChange={setQuery} />
      </Box>
      <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
        {matches.length === 0 && (
          <EmptyState
            title={`No ${noun} match “${query.trim()}”`}
            description="Try a different word, or clear the search to see everything."
            actionLabel="Clear search"
            onAction={() => setQuery('')}
          />
        )}
        {sections.map((section) => (
          <Box key={section.label ?? 'all'}>
            {section.label && (
              <Typography
                variant="subtitle2"
                component="h2"
                color="textSecondary"
                sx={{ px: { xs: 2, sm: 3 }, py: 1, bgcolor: 'surfaceMuted', borderBottom: 1, borderColor: 'divider' }}
              >
                {section.label}
              </Typography>
            )}
            <Box
              component="ul"
              sx={{
                listStyle: 'none',
                m: 0,
                p: layout === 'grid' ? { xs: 2, sm: 3 } : 0,
                ...(layout === 'grid'
                  ? { display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(min(240px, 100%), 1fr))' }
                  : { '& > li + li': { borderTop: 1, borderColor: 'divider' } }),
              }}
            >
              {section.items.map((item) => (
                <Box component="li" key={getKey(item)} sx={{ minWidth: 0 }}>
                  {renderItem(item)}
                </Box>
              ))}
            </Box>
          </Box>
        ))}
        <PaginationBar count={matches.length} page={currentPage} rowsPerPage={PAGE_SIZE} onPageChange={setPage} />
      </Paper>
    </Box>
  );
}
