import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { CurrencyText } from './CurrencyText';
import { Meter } from './Meter';
import { formatPercent } from '../../utils/formatCurrency';

export interface BreakdownListEntry {
  label: string;
  amount: number;
}

interface BreakdownListProps {
  entries: BreakdownListEntry[];
  currency?: string;
  /** Rows past this fold into one "Other" row so the shares still add up. */
  max?: number;
}

/**
 * Ranked bars for "where did it go". Every bar is the same colour: the rows
 * are named and sorted, so hue would only repeat what length already says.
 * Bars are scaled to the largest entry; the percentage is the true share.
 */
export function BreakdownList({ entries, currency, max = 8 }: BreakdownListProps) {
  const total = entries.reduce((sum, entry) => sum + entry.amount, 0);
  const shown = entries.length > max ? entries.slice(0, max - 1) : entries;
  const rest = entries.slice(shown.length);
  const rows =
    rest.length > 0
      ? [...shown, { label: `${rest.length} more`, amount: rest.reduce((sum, e) => sum + e.amount, 0) }]
      : shown;
  const largest = Math.max(...rows.map((row) => row.amount), 1);

  return (
    <Stack component="ul" spacing={2} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {rows.map((row) => {
        const share = total > 0 ? row.amount / total : 0;
        return (
          <Box component="li" key={row.label}>
            <Stack direction="row" spacing={2} sx={{ alignItems: 'baseline', mb: 0.5 }}>
              <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }}>
                {row.label}
              </Typography>
              <Typography variant="body2" component="span" sx={{ fontWeight: 500 }}>
                <CurrencyText amount={row.amount} currency={currency} />
              </Typography>
              <Typography
                variant="body2"
                component="span"
                color="textSecondary"
                sx={{ width: 48, textAlign: 'right' }}
              >
                {formatPercent(share)}
              </Typography>
            </Stack>
            <Meter value={row.amount / largest} label={`${row.label}: ${formatPercent(share)} of the total`} />
          </Box>
        );
      })}
    </Stack>
  );
}
