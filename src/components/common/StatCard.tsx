import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

export interface StatCardProps {
  label: string;
  /** Usually a `<CurrencyText/>`, but any node works. */
  value: ReactNode;
  /** One short comparison or note, e.g. "4.2% more than last month". */
  trend?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
}

const TREND_COLORS = { up: 'success.main', down: 'error.main', neutral: 'text.secondary' } as const;

export function StatCard({ label, value, trend, trendDirection = 'neutral' }: StatCardProps) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="body2" color="textSecondary">
        {label}
      </Typography>
      <Typography
        variant="h2"
        component="p"
        sx={{ mt: 0.5, fontSize: { xs: '1.2rem', md: '1.44rem' }, overflowWrap: 'anywhere' }}
      >
        {value}
      </Typography>
      {trend && (
        <Typography variant="body2" sx={{ mt: 0.5, color: TREND_COLORS[trendDirection] }}>
          {trend}
        </Typography>
      )}
    </Box>
  );
}

/**
 * Headline figures in one frame, split by hairlines, so they read as a
 * single statement instead of a row of loose cards. Two across until there's
 * room for all of them.
 */
export function StatStrip({ items }: { items: StatCardProps[] }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 1.5,
        overflow: 'hidden',
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: `repeat(${items.length}, minmax(0, 1fr))` },
        // Each cell draws its own top and left rule; the -1px pull hides the
        // ones that would double up with the frame.
        '& > *': {
          borderTop: 1,
          borderLeft: 1,
          borderColor: 'divider',
          mt: '-1px',
          ml: '-1px',
          p: { xs: 2, sm: 3 },
        },
        // An odd last figure takes the whole row when two across.
        '& > *:last-child:nth-of-type(odd)': { gridColumn: { xs: '1 / -1', md: 'auto' } },
      }}
    >
      {items.map((item) => (
        <StatCard key={item.label} {...item} />
      ))}
    </Paper>
  );
}
