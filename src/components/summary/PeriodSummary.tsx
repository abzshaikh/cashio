import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { BreakdownList, type BreakdownListEntry } from '../common/BreakdownList';
import { CurrencyText } from '../common/CurrencyText';
import { Panel } from '../common/Panel';
import { StatStrip } from '../common/StatCard';
import { BudgetProgressList } from '../budgets/BudgetProgressList';
import { CashFlowPanel, type CashFlowPoint } from '../charts/CashFlowPanel';
import { TRANSACTION_TYPE_CHIP_META } from '../../config/transactionTypeMeta';
import { formatDate } from '../../utils/formatDate';
import {
  formatChangePercent,
  formatSavingsRateChange,
  getTrendDirection,
  type PeriodOverPeriodChange,
} from '../../utils/periodComparison';
import type { PeriodTotals } from '../../utils/dashboardCalculations';
import type { Budget } from '../../types/budget';
import {
  TRANSACTION_TYPES,
  type ExpenseTransaction,
  type Transaction,
  type TransactionType,
} from '../../types/transaction';

interface PeriodSummaryProps {
  /** "March 2026" or "2026". */
  periodLabel: string;
  /** What the figures are compared with: "last month", "last year". */
  comparisonLabel: string;
  currency: string;
  totals: PeriodTotals;
  change: PeriodOverPeriodChange;
  savingsRate: number | null;
  previousSavingsRate: number | null;
  categorySpend: BreakdownListEntry[];
  budgets: Budget[];
  transactions: Transaction[];
  biggestExpense: (ExpenseTransaction & { categoryLabel: string }) | null;
  transactionCounts: Record<TransactionType, number>;
  /** The yearly summary adds a month-by-month chart. */
  cashFlow?: CashFlowPoint[];
}

/** Everything below the period picker on the monthly and yearly summaries. */
export function PeriodSummary({
  periodLabel,
  comparisonLabel,
  currency,
  totals,
  change,
  savingsRate,
  previousSavingsRate,
  categorySpend,
  budgets,
  transactions,
  biggestExpense,
  transactionCounts,
  cashFlow,
}: PeriodSummaryProps) {
  const navigate = useNavigate();
  const usedTypes = TRANSACTION_TYPES.filter((type) => transactionCounts[type] > 0);
  const totalCount = usedTypes.reduce((sum, type) => sum + transactionCounts[type], 0);
  const savingsRateChange =
    savingsRate !== null && previousSavingsRate !== null ? (savingsRate - previousSavingsRate) * 100 : null;

  return (
    <Stack spacing={3}>
      <StatStrip
        items={[
          {
            label: 'Income',
            value: <CurrencyText amount={totals.income} currency={currency} />,
            trend: formatChangePercent(change.incomeChangePercent, comparisonLabel),
            trendDirection: getTrendDirection(change.incomeChangePercent, true),
          },
          {
            label: 'Spending',
            value: <CurrencyText amount={totals.expense} currency={currency} />,
            trend: formatChangePercent(change.expenseChangePercent, comparisonLabel),
            trendDirection: getTrendDirection(change.expenseChangePercent, false),
          },
          {
            label: 'Net savings',
            value: <CurrencyText amount={totals.net} currency={currency} />,
            trend: formatChangePercent(change.netChangePercent, comparisonLabel),
            trendDirection: getTrendDirection(change.netChangePercent, true),
          },
          {
            label: 'Savings rate',
            value: savingsRate === null ? '—' : `${(savingsRate * 100).toFixed(1)}%`,
            trend: formatSavingsRateChange(savingsRate, previousSavingsRate, comparisonLabel),
            trendDirection: getTrendDirection(savingsRateChange, true),
          },
        ]}
      />

      {cashFlow && (
        <CashFlowPanel title="Income and spending by month" description={periodLabel} data={cashFlow} currency={currency} />
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Panel title="Spending by category">
            {categorySpend.length === 0 ? (
              <Typography variant="body2" color="textSecondary">
                No spending recorded for {periodLabel}.
              </Typography>
            ) : (
              <BreakdownList entries={categorySpend} currency={currency} max={12} />
            )}
          </Panel>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Panel
            title="Budgets"
            action={
              <Button size="small" onClick={() => navigate('/budgets')}>
                View budgets
              </Button>
            }
          >
            {budgets.length === 0 ? (
              <Typography variant="body2" color="textSecondary">
                No budgets cover {periodLabel}.
              </Typography>
            ) : (
              <BudgetProgressList budgets={budgets} transactions={transactions} currency={currency} />
            )}
          </Panel>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Panel title="Biggest expense">
            {biggestExpense === null ? (
              <Typography variant="body2" color="textSecondary">
                No spending recorded for {periodLabel}.
              </Typography>
            ) : (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 2 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 500 }}>
                    {biggestExpense.merchant || biggestExpense.description || biggestExpense.categoryLabel}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    {formatDate(biggestExpense.date)} · {biggestExpense.categoryLabel}
                  </Typography>
                </Box>
                <Typography variant="h3" component="p" sx={{ whiteSpace: 'nowrap' }}>
                  <CurrencyText amount={biggestExpense.amount} currency={currency} />
                </Typography>
              </Box>
            )}
          </Panel>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Panel title="Transactions recorded">
            {totalCount === 0 ? (
              <Typography variant="body2" color="textSecondary">
                No transactions recorded for {periodLabel}.
              </Typography>
            ) : (
              <Box component="dl" sx={{ m: 0, display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 1 }}>
                {[
                  { label: 'Total', count: totalCount },
                  ...usedTypes.map((type) => ({
                    label: TRANSACTION_TYPE_CHIP_META[type].label,
                    count: transactionCounts[type],
                  })),
                ].map((entry) => (
                  <Box key={entry.label}>
                    <Typography component="dt" variant="body2" color="textSecondary">
                      {entry.label}
                    </Typography>
                    <Typography component="dd" sx={{ m: 0, fontWeight: 600 }}>
                      {entry.count}
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}
          </Panel>
        </Grid>
      </Grid>
    </Stack>
  );
}
