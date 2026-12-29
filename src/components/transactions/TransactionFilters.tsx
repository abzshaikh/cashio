import { useState, type ChangeEvent, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import Popover from '@mui/material/Popover';
import Select, { type SelectChangeEvent } from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FilterListOutlinedIcon from '@mui/icons-material/FilterListOutlined';
import { DateRangeFilter, type DateRangeFilterValue } from '../common/DateRangeFilter';
import { SearchField } from '../common/SearchField';
import { TRANSACTION_TYPES, type TransactionType } from '../../types/transaction';
import { TRANSACTION_TYPE_CHIP_META } from '../../config/transactionTypeMeta';
import {
  defaultTransactionFilters,
  hasActiveTransactionFilters,
  type TransactionFilters as TransactionFiltersValue,
} from '../../utils/transactionSearch';
import { DATE_RANGE_PRESET_LABELS } from '../../utils/dateRangePresets';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { toMajorUnits, toMinorUnits } from '../../utils/money';

export const ALL_TIME: DateRangeFilterValue = { preset: 'allTime', customStart: null, customEnd: null };

interface AccountOption {
  value: string;
  label: string;
}

interface TransactionFiltersProps {
  value: TransactionFiltersValue;
  onChange: (value: TransactionFiltersValue) => void;
  dateRange: DateRangeFilterValue;
  onDateRangeChange: (value: DateRangeFilterValue) => void;
  accountOptions: AccountOption[];
  currency?: string;
  /** How many transactions match everything that's applied. */
  resultCount: number;
  /** Extra toolbar controls, e.g. Export. */
  actions?: ReactNode;
}

function describeDateRange({ preset, customStart, customEnd }: DateRangeFilterValue): string {
  if (preset !== 'custom') return DATE_RANGE_PRESET_LABELS[preset];
  if (customStart && customEnd) return `${formatDate(customStart)} – ${formatDate(customEnd)}`;
  if (customStart) return `From ${formatDate(customStart)}`;
  if (customEnd) return `Until ${formatDate(customEnd)}`;
  return DATE_RANGE_PRESET_LABELS.custom;
}

/**
 * Search, one Filters button holding every other dimension, and a chip per
 * active filter so it's always clear why a row isn't showing. This is live
 * filter state, not a submitted form, so it updates as you go.
 */
export function TransactionFilters({
  value,
  onChange,
  dateRange,
  onDateRangeChange,
  accountOptions,
  currency,
  resultCount,
  actions,
}: TransactionFiltersProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const handleTypesChange = (event: SelectChangeEvent<TransactionType[]>) => {
    const next = event.target.value;
    onChange({ ...value, types: typeof next === 'string' ? (next.split(',') as TransactionType[]) : next });
  };

  const handleAccountsChange = (event: SelectChangeEvent<string[]>) => {
    const next = event.target.value;
    onChange({ ...value, accountIds: typeof next === 'string' ? next.split(',') : next });
  };

  // Phase 34: `filters.minAmount`/`maxAmount` are compared directly against
  // `transaction.amount` in `transactionSearch.ts`, which is an integer
  // minor-unit value — so the decimal major-unit amount typed into these
  // fields converts to minor units right here, the same "convert once, at
  // the form-input boundary" pattern every amount-entry form in this app
  // follows.
  const handleAmountChange = (key: 'minAmount' | 'maxAmount') => (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    onChange({ ...value, [key]: raw === '' ? null : toMinorUnits(Number(raw)) });
  };

  const hasDateRange = dateRange.preset !== 'allTime';
  const isActive = hasActiveTransactionFilters(value) || hasDateRange;

  const clearAll = () => {
    onChange(defaultTransactionFilters);
    onDateRangeChange(ALL_TIME);
  };

  const chips: { key: string; label: string; onDelete: () => void }[] = [
    ...(hasDateRange
      ? [{ key: 'date', label: `Date: ${describeDateRange(dateRange)}`, onDelete: () => onDateRangeChange(ALL_TIME) }]
      : []),
    ...value.types.map((type) => ({
      key: `type-${type}`,
      label: `Type: ${TRANSACTION_TYPE_CHIP_META[type].label}`,
      onDelete: () => onChange({ ...value, types: value.types.filter((t) => t !== type) }),
    })),
    ...value.accountIds.map((id) => ({
      key: `account-${id}`,
      label: `Account: ${accountOptions.find((option) => option.value === id)?.label ?? 'Deleted account'}`,
      onDelete: () => onChange({ ...value, accountIds: value.accountIds.filter((a) => a !== id) }),
    })),
    ...(value.minAmount !== null
      ? [
          {
            key: 'min',
            label: `At least ${formatCurrency(value.minAmount, { currency })}`,
            onDelete: () => onChange({ ...value, minAmount: null }),
          },
        ]
      : []),
    ...(value.maxAmount !== null
      ? [
          {
            key: 'max',
            label: `At most ${formatCurrency(value.maxAmount, { currency })}`,
            onDelete: () => onChange({ ...value, maxAmount: null }),
          },
        ]
      : []),
  ];

  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 1 }}>
        <SearchField
          label="Search transactions"
          value={value.query}
          onChange={(query) => onChange({ ...value, query })}
        />
        <Button
          variant="outlined"
          startIcon={<FilterListOutlinedIcon />}
          aria-haspopup="dialog"
          aria-expanded={Boolean(anchor)}
          onClick={(event) => setAnchor(event.currentTarget)}
        >
          Filters{chips.length > 0 ? ` (${chips.length})` : ''}
        </Button>
        {actions && <Box sx={{ ml: 'auto' }}>{actions}</Box>}
      </Box>

      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': 'Filters',
            sx: { width: 360, maxWidth: 'calc(100vw - 32px)', mt: 0.5 },
          },
        }}
      >
        <Stack spacing={2} sx={{ p: 2 }}>
          <DateRangeFilter value={dateRange} onChange={onDateRangeChange} />
          <FormControl fullWidth>
            <InputLabel id="transaction-type-filter-label">Type</InputLabel>
            <Select
              labelId="transaction-type-filter-label"
              label="Type"
              multiple
              displayEmpty
              value={value.types}
              onChange={handleTypesChange}
              renderValue={(selected) =>
                selected.length === 0
                  ? 'All types'
                  : selected.map((type) => TRANSACTION_TYPE_CHIP_META[type].label).join(', ')
              }
            >
              {TRANSACTION_TYPES.map((type) => (
                <MenuItem key={type} value={type}>
                  <Checkbox size="small" checked={value.types.includes(type)} sx={{ ml: -1 }} />
                  <ListItemText
                    primary={TRANSACTION_TYPE_CHIP_META[type].label}
                    slotProps={{ primary: { variant: 'body2' } }}
                  />
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel id="transaction-account-filter-label">Account</InputLabel>
            <Select
              labelId="transaction-account-filter-label"
              label="Account"
              multiple
              displayEmpty
              value={value.accountIds}
              onChange={handleAccountsChange}
              renderValue={(selected) =>
                selected.length === 0
                  ? 'All accounts'
                  : selected
                      .map((id) => accountOptions.find((option) => option.value === id)?.label ?? 'Deleted account')
                      .join(', ')
              }
            >
              {accountOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  <Checkbox size="small" checked={value.accountIds.includes(option.value)} sx={{ ml: -1 }} />
                  <ListItemText primary={option.label} slotProps={{ primary: { variant: 'body2' } }} />
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Stack direction="row" spacing={2}>
            <TextField
              label="Min amount"
              type="number"
              fullWidth
              // Shown in major units; see `handleAmountChange` for why the
              // stored value isn't.
              value={value.minAmount === null ? '' : toMajorUnits(value.minAmount)}
              onChange={handleAmountChange('minAmount')}
            />
            <TextField
              label="Max amount"
              type="number"
              fullWidth
              value={value.maxAmount === null ? '' : toMajorUnits(value.maxAmount)}
              onChange={handleAmountChange('maxAmount')}
            />
          </Stack>
        </Stack>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            px: 1,
            py: 1,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Button onClick={clearAll} disabled={!isActive}>
            Clear all
          </Button>
          <Button variant="contained" onClick={() => setAnchor(null)}>
            Show {resultCount} {resultCount === 1 ? 'result' : 'results'}
          </Button>
        </Box>
      </Popover>

      {isActive && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 1.5 }}>
          <Typography variant="body2" color="textSecondary" role="status" sx={{ mr: 0.5 }}>
            {resultCount} matching transaction{resultCount === 1 ? '' : 's'}
          </Typography>
          {chips.map(({ key, label, onDelete }) => (
            <Chip key={key} label={label} variant="outlined" onDelete={onDelete} />
          ))}
          <Button size="small" onClick={clearAll}>
            Clear all filters
          </Button>
        </Box>
      )}
    </Box>
  );
}
