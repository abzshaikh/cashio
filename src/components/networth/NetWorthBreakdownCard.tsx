import Typography from '@mui/material/Typography';
import { BreakdownList } from '../common/BreakdownList';
import { Panel } from '../common/Panel';
import type { BreakdownEntry } from '../../utils/netWorthCalculations';

interface NetWorthBreakdownCardProps {
  title: string;
  entries: BreakdownEntry[];
  currency?: string;
  emptyMessage: string;
}

/** One side of the balance sheet, largest first. */
export function NetWorthBreakdownCard({ title, entries, currency, emptyMessage }: NetWorthBreakdownCardProps) {
  return (
    <Panel title={title}>
      {entries.length === 0 ? (
        <Typography variant="body2" color="textSecondary">
          {emptyMessage}
        </Typography>
      ) : (
        <BreakdownList entries={entries} currency={currency} />
      )}
    </Panel>
  );
}
