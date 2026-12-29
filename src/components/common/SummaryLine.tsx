import Box from '@mui/material/Box';
import type { ReactNode } from 'react';

export interface SummaryItem {
  label: string;
  value: ReactNode;
}

/**
 * A page's totals as one quiet line under its heading. Deliberately not a
 * row of tiles: on a list page the list is the job, and the totals are
 * context for it.
 */
export function SummaryLine({ items }: { items: SummaryItem[] }) {
  return (
    <Box component="dl" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 1, m: 0 }}>
      {items.map((item) => (
        <Box key={item.label} sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
          <Box component="dt" sx={{ typography: 'body2', color: 'text.secondary' }}>
            {item.label}
          </Box>
          <Box component="dd" sx={{ m: 0, typography: 'subtitle1', fontWeight: 600 }}>
            {item.value}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
