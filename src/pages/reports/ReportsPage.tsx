import { useMemo } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { BreakdownList } from '../../components/common/BreakdownList';
import { Panel } from '../../components/common/Panel';
import { StatStrip } from '../../components/common/StatCard';
import { CashFlowPanel } from '../../components/charts/CashFlowPanel';
import { PageHeader } from '../../components/common/PageHeader';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { CurrencyText } from '../../components/common/CurrencyText';
import { MonthSelector } from '../../components/common/MonthSelector';
import { useAuth } from '../../context/AuthContext';
import { useTransactions } from '../../hooks/useTransactions';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import { useMonthNavigation } from '../../hooks/useMonthNavigation';
import { getExpenseByCategory, getPeriodTotals } from '../../utils/dashboardCalculations';
import { getMonthlyTrend } from '../../utils/reportCalculations';
import { getCategoryLabel } from '../../utils/expenseCategoryLookup';

const TREND_MONTHS = 6;

export function ReportsPage() {
  const { profile } = useAuth();
  const { transactions, error: transactionsError, reload } = useTransactions();
  const { categories } = useExpenseCategories();

  const currency = profile?.currency ?? 'INR';
  const {
    selectedMonthDate,
    monthStart,
    monthEnd,
    monthLabel,
    goToPreviousMonth,
    goToNextMonth,
    isAtCurrentMonth,
  } = useMonthNavigation();

  const periodTotals = useMemo(
    () => getPeriodTotals(transactions ?? [], monthStart, monthEnd),
    [transactions, monthStart, monthEnd],
  );

  const categorySpend = useMemo(
    () => getExpenseByCategory(transactions ?? [], monthStart, monthEnd),
    [transactions, monthStart, monthEnd],
  );

  const trend = useMemo(
    () => getMonthlyTrend(transactions ?? [], TREND_MONTHS, selectedMonthDate),
    [transactions, selectedMonthDate],
  );

  const header = (
    <PageHeader title="Reports" subtitle="One month at a time: what came in, what went out, and on what." />
  );

  if (transactionsError) {
    return (
      <Box>
        {header}
        <ErrorState error={transactionsError} onRetry={reload} />
      </Box>
    );
  }

  if (transactions === null) {
    return (
      <Box>
        {header}
        <LoadingState message="Loading reports" shape="dashboard" />
      </Box>
    );
  }

  return (
    <Box>
      {header}

      <Stack spacing={3}>
        <Box>
          <MonthSelector
            label={monthLabel}
            onPrevious={goToPreviousMonth}
            onNext={goToNextMonth}
            nextDisabled={isAtCurrentMonth}
          />
        </Box>

        <StatStrip
          items={[
            { label: 'Income', value: <CurrencyText amount={periodTotals.income} currency={currency} /> },
            { label: 'Spending', value: <CurrencyText amount={periodTotals.expense} currency={currency} /> },
            { label: 'Net', value: <CurrencyText amount={periodTotals.net} currency={currency} /> },
          ]}
        />

        <CashFlowPanel
          title="Income and spending"
          description={`${TREND_MONTHS} months to ${monthLabel}`}
          data={trend}
          currency={currency}
        />

        <Panel title="Spending by category" description={monthLabel}>
          {categorySpend.length === 0 ? (
            <Typography variant="body2" color="textSecondary">
              No spending recorded for {monthLabel}.
            </Typography>
          ) : (
            <BreakdownList
              currency={currency}
              max={12}
              entries={categorySpend.map((entry) => ({
                label: getCategoryLabel(categories ?? [], entry.categoryId),
                amount: entry.amount,
              }))}
            />
          )}
        </Panel>
      </Stack>
    </Box>
  );
}
