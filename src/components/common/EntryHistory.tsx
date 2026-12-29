import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { CurrencyText } from './CurrencyText';
import { IconAction } from './IconAction';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';

interface HistoryEntry {
  id: string;
  date: string;
  amount: number;
  note: string;
}

interface EntryHistoryProps<T extends HistoryEntry> {
  entries: T[];
  currency?: string;
  emptyMessage: string;
  /** "contribution" or "payment". */
  noun: string;
  onDelete: (entry: T) => void;
}

/** Past contributions to a goal, or payments on a debt, newest first. */
export function EntryHistory<T extends HistoryEntry>({
  entries,
  currency,
  emptyMessage,
  noun,
  onDelete,
}: EntryHistoryProps<T>) {
  if (entries.length === 0) {
    return (
      <Typography variant="body2" color="textSecondary" sx={{ mt: 1.5 }}>
        {emptyMessage}
      </Typography>
    );
  }
  return (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, mt: 1, p: 0, maxWidth: 560 }}>
      {entries.map((entry) => (
        <Box
          component="li"
          key={entry.id}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }}>
            {formatDate(entry.date)}
            {entry.note ? ` · ${entry.note}` : ''}
          </Typography>
          <Typography variant="body2" component="span" sx={{ fontWeight: 500 }}>
            <CurrencyText amount={entry.amount} currency={currency} />
          </Typography>
          <IconAction
            label={`Delete ${noun}`}
            ariaLabel={`Delete ${noun} of ${formatCurrency(entry.amount, { currency })} on ${formatDate(entry.date)}`}
            size="small"
            onClick={() => onDelete(entry)}
          >
            <DeleteOutlineOutlinedIcon fontSize="small" />
          </IconAction>
        </Box>
      ))}
    </Box>
  );
}
