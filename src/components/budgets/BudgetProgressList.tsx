import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { CurrencyText } from '../common/CurrencyText';
import { Meter } from '../common/Meter';
import { StatusLabel } from '../common/StatusLabel';
import { BUDGET_STATUS_LABELS } from '../../config/budgetStatusLabels';
import { getBudgetProgress } from '../../utils/budgetCalculations';
import type { Budget } from '../../types/budget';
import type { Transaction } from '../../types/transaction';

interface BudgetProgressListProps {
  budgets: Budget[];
  transactions: Transaction[];
  currency?: string;
}

/** Read-only budget progress, for the dashboard and the summaries. */
export function BudgetProgressList({ budgets, transactions, currency }: BudgetProgressListProps) {
  return (
    <Stack component="ul" spacing={2.5} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {budgets.map((budget) => {
        const { total, actual, percentSpent, status } = getBudgetProgress(budget, transactions);
        return (
          <Box component="li" key={budget.id}>
            <Stack direction="row" spacing={2} sx={{ alignItems: 'baseline', mb: 0.5 }}>
              <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0, fontWeight: 500 }}>
                {budget.name}
              </Typography>
              <Typography variant="body2" component="span" color="textSecondary" sx={{ whiteSpace: 'nowrap' }}>
                <CurrencyText amount={actual} currency={currency} /> of{' '}
                <CurrencyText amount={total} currency={currency} />
              </Typography>
            </Stack>
            <Meter value={percentSpent} color={`status.${status}`} label={`${budget.name} spent`} />
            <Box sx={{ mt: 0.5 }}>
              <StatusLabel color={`status.${status}`}>{BUDGET_STATUS_LABELS[status]}</StatusLabel>
            </Box>
          </Box>
        );
      })}
    </Stack>
  );
}
