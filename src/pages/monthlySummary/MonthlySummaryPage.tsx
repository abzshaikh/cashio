import { useMemo } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { PeriodSummary } from '../../components/summary/PeriodSummary';
import { BUDGET_STATUS_LABELS } from '../../config/budgetStatusLabels';
import { PageHeader } from '../../components/common/PageHeader';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { MonthSelector } from '../../components/common/MonthSelector';
import { useAuth } from '../../context/AuthContext';
import { useTransactions } from '../../hooks/useTransactions';
import { useBudgets } from '../../hooks/useBudgets';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import { useMonthNavigation } from '../../hooks/useMonthNavigation';
import { getExpenseByCategory, getPeriodTotals } from '../../utils/dashboardCalculations';
import { getMonthRange } from '../../utils/reportCalculations';
import { getBudgetProgress } from '../../utils/budgetCalculations';
import { getBiggestExpense, getBudgetsForMonth, getMonthOverMonthChange, getSavingsRate, getTransactionCountByType } from '../../utils/monthlySummaryCalculations';
import { getCategoryLabel } from '../../utils/expenseCategoryLookup';
import { formatDate } from '../../utils/formatDate';
import { downloadSummaryPdf } from '../../utils/summaryPdfExport';
import { TRANSACTION_TYPE_CHIP_META } from '../../config/transactionTypeMeta';
import { TRANSACTION_TYPES } from '../../types/transaction';

export function MonthlySummaryPage() {
  const { profile } = useAuth();
  const { transactions, error: transactionsError, reload: reloadTransactions } = useTransactions();
  const { budgets, error: budgetsError, reload: reloadBudgets } = useBudgets();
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

  const previousMonthRange = useMemo(() => {
    const previousMonthDate = new Date(
      selectedMonthDate.getFullYear(),
      selectedMonthDate.getMonth() - 1,
      1,
    );
    return getMonthRange(previousMonthDate.getFullYear(), previousMonthDate.getMonth());
  }, [selectedMonthDate]);

  const loadError = transactionsError ?? budgetsError;
  const stillLoading = transactions === null || budgets === null;

  const currentTotals = useMemo(
    () => getPeriodTotals(transactions ?? [], monthStart, monthEnd),
    [transactions, monthStart, monthEnd],
  );

  const previousTotals = useMemo(
    () => getPeriodTotals(transactions ?? [], previousMonthRange.start, previousMonthRange.end),
    [transactions, previousMonthRange],
  );

  const change = useMemo(
    () => getMonthOverMonthChange(currentTotals, previousTotals),
    [currentTotals, previousTotals],
  );

  const currentSavingsRate = useMemo(() => getSavingsRate(currentTotals), [currentTotals]);
  const previousSavingsRate = useMemo(() => getSavingsRate(previousTotals), [previousTotals]);

  const categorySpend = useMemo(
    () => getExpenseByCategory(transactions ?? [], monthStart, monthEnd),
    [transactions, monthStart, monthEnd],
  );

  const monthBudgets = useMemo(
    () => getBudgetsForMonth(budgets ?? [], monthStart, monthEnd),
    [budgets, monthStart, monthEnd],
  );

  const biggestExpense = useMemo(
    () => getBiggestExpense(transactions ?? [], monthStart, monthEnd),
    [transactions, monthStart, monthEnd],
  );

  const transactionCounts = useMemo(
    () => getTransactionCountByType(transactions ?? [], monthStart, monthEnd),
    [transactions, monthStart, monthEnd],
  );
  const totalTransactionCount = TRANSACTION_TYPES.reduce(
    (sum, type) => sum + transactionCounts[type],
    0,
  );

  const reloadAll = () => {
    reloadTransactions();
    reloadBudgets();
  };

  const handleExportPdf = () => {
    downloadSummaryPdf(
      {
        title: 'Monthly summary',
        periodLabel: monthLabel,
        currency,
        income: currentTotals.income,
        expense: currentTotals.expense,
        net: currentTotals.net,
        savingsRate: currentSavingsRate,
        categorySpend: categorySpend.map((c) => ({
          label: getCategoryLabel(categories ?? [], c.categoryId),
          amount: c.amount,
        })),
        budgets: monthBudgets.map((budget) => {
          const { total, actual, status } = getBudgetProgress(budget, transactions ?? []);
          return { name: budget.name, actual, total, statusLabel: BUDGET_STATUS_LABELS[status] };
        }),
        biggestExpense: biggestExpense
          ? {
              amount: biggestExpense.amount,
              payee: biggestExpense.merchant || biggestExpense.description || 'No description',
              date: formatDate(biggestExpense.date),
              category: getCategoryLabel(categories ?? [], biggestExpense.category),
            }
          : null,
        transactionCounts: TRANSACTION_TYPES.filter((type) => transactionCounts[type] > 0).map(
          (type) => ({ label: TRANSACTION_TYPE_CHIP_META[type].label, count: transactionCounts[type] }),
        ),
        totalTransactionCount,
      },
      `monthly-summary-${formatDate(monthStart, 'yyyy-MM')}.pdf`,
    );
  };

  const header = (canExport: boolean) => (
    <PageHeader
      title="Monthly summary"
      subtitle="The whole month on one page: totals, categories, budgets and how it compares with the one before."
      actions={
        canExport ? (
          <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={handleExportPdf}>
            Export PDF
          </Button>
        ) : undefined
      }
    />
  );

  if (loadError) {
    return (
      <Box>
        {header(false)}
        <ErrorState error={loadError} onRetry={reloadAll} />
      </Box>
    );
  }

  if (stillLoading) {
    return (
      <Box>
        {header(false)}
        <LoadingState message="Loading monthly summary" shape="dashboard" />
      </Box>
    );
  }

  return (
    <Box>
      {header(true)}
      <Box sx={{ mb: 3 }}>
        <MonthSelector
          label={monthLabel}
          onPrevious={goToPreviousMonth}
          onNext={goToNextMonth}
          nextDisabled={isAtCurrentMonth}
        />
      </Box>
      <PeriodSummary
        periodLabel={monthLabel}
        comparisonLabel={'last month'}
        currency={currency}
        totals={currentTotals}
        change={change}
        savingsRate={currentSavingsRate}
        previousSavingsRate={previousSavingsRate}
        categorySpend={categorySpend.map((entry) => ({
          label: getCategoryLabel(categories ?? [], entry.categoryId),
          amount: entry.amount,
        }))}
        budgets={monthBudgets}
        transactions={transactions}
        biggestExpense={
          biggestExpense && {
            ...biggestExpense,
            categoryLabel: getCategoryLabel(categories ?? [], biggestExpense.category),
          }
        }
        transactionCounts={transactionCounts}
      />
    </Box>
  );
}
