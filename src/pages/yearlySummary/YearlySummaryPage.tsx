import { useMemo } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { PeriodSummary } from '../../components/summary/PeriodSummary';
import { BUDGET_STATUS_LABELS } from '../../config/budgetStatusLabels';
import { PageHeader } from '../../components/common/PageHeader';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { YearSelector } from '../../components/common/YearSelector';
import { useAuth } from '../../context/AuthContext';
import { useTransactions } from '../../hooks/useTransactions';
import { useBudgets } from '../../hooks/useBudgets';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import { useYearNavigation } from '../../hooks/useYearNavigation';
import { getExpenseByCategory, getPeriodTotals } from '../../utils/dashboardCalculations';
import { getYearRange } from '../../utils/reportCalculations';
import { getBudgetProgress } from '../../utils/budgetCalculations';
import {
  getBiggestExpense,
  getBudgetsForMonth,
  getTransactionCountByType,
} from '../../utils/monthlySummaryCalculations';
import { getSavingsRate, getYearlyMonthlyBreakdown, getYearOverYearChange } from '../../utils/yearlySummaryCalculations';
import { getCategoryLabel } from '../../utils/expenseCategoryLookup';
import { formatDate } from '../../utils/formatDate';
import { downloadSummaryPdf } from '../../utils/summaryPdfExport';
import { TRANSACTION_TYPE_CHIP_META } from '../../config/transactionTypeMeta';
import { TRANSACTION_TYPES } from '../../types/transaction';

const YEAR_COMPARISON_LABEL = 'last year';

export function YearlySummaryPage() {
  const { profile } = useAuth();
  const { transactions, error: transactionsError, reload: reloadTransactions } = useTransactions();
  const { budgets, error: budgetsError, reload: reloadBudgets } = useBudgets();
  const { categories } = useExpenseCategories();

  const currency = profile?.currency ?? 'INR';
  const {
    selectedYear,
    yearStart,
    yearEnd,
    yearLabel,
    goToPreviousYear,
    goToNextYear,
    isAtCurrentYear,
  } = useYearNavigation();

  const previousYearRange = useMemo(() => getYearRange(selectedYear - 1), [selectedYear]);

  const loadError = transactionsError ?? budgetsError;
  const stillLoading = transactions === null || budgets === null;

  const currentTotals = useMemo(
    () => getPeriodTotals(transactions ?? [], yearStart, yearEnd),
    [transactions, yearStart, yearEnd],
  );

  const previousTotals = useMemo(
    () => getPeriodTotals(transactions ?? [], previousYearRange.start, previousYearRange.end),
    [transactions, previousYearRange],
  );

  const change = useMemo(
    () => getYearOverYearChange(currentTotals, previousTotals),
    [currentTotals, previousTotals],
  );

  const currentSavingsRate = useMemo(() => getSavingsRate(currentTotals), [currentTotals]);
  const previousSavingsRate = useMemo(() => getSavingsRate(previousTotals), [previousTotals]);

  const monthlyBreakdown = useMemo(
    () => getYearlyMonthlyBreakdown(transactions ?? [], selectedYear),
    [transactions, selectedYear],
  );

  const categorySpend = useMemo(
    () => getExpenseByCategory(transactions ?? [], yearStart, yearEnd),
    [transactions, yearStart, yearEnd],
  );

  // `getBudgetsForMonth` is period-agnostic despite its name — it just
  // filters by date-range overlap, so it works unmodified for a full-year
  // range too (see yearlySummaryCalculations.ts's file comment).
  const yearBudgets = useMemo(
    () => getBudgetsForMonth(budgets ?? [], yearStart, yearEnd),
    [budgets, yearStart, yearEnd],
  );

  const biggestExpense = useMemo(
    () => getBiggestExpense(transactions ?? [], yearStart, yearEnd),
    [transactions, yearStart, yearEnd],
  );

  const transactionCounts = useMemo(
    () => getTransactionCountByType(transactions ?? [], yearStart, yearEnd),
    [transactions, yearStart, yearEnd],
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
        title: 'Yearly summary',
        periodLabel: yearLabel,
        currency,
        income: currentTotals.income,
        expense: currentTotals.expense,
        net: currentTotals.net,
        savingsRate: currentSavingsRate,
        categorySpend: categorySpend.map((c) => ({
          label: getCategoryLabel(categories ?? [], c.categoryId),
          amount: c.amount,
        })),
        budgets: yearBudgets.map((budget) => {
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
      `yearly-summary-${selectedYear}.pdf`,
    );
  };

  const header = (canExport: boolean) => (
    <PageHeader
      title="Yearly summary"
      subtitle="The whole year on one page: totals, categories, budgets and how it compares with the one before."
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
        <LoadingState message="Loading yearly summary" shape="dashboard" />
      </Box>
    );
  }

  return (
    <Box>
      {header(true)}
      <Box sx={{ mb: 3 }}>
        <YearSelector
          label={yearLabel}
          onPrevious={goToPreviousYear}
          onNext={goToNextYear}
          nextDisabled={isAtCurrentYear}
        />
      </Box>
      <PeriodSummary
        periodLabel={yearLabel}
        comparisonLabel={YEAR_COMPARISON_LABEL}
        currency={currency}
        totals={currentTotals}
        change={change}
        savingsRate={currentSavingsRate}
        previousSavingsRate={previousSavingsRate}
        categorySpend={categorySpend.map((entry) => ({
          label: getCategoryLabel(categories ?? [], entry.categoryId),
          amount: entry.amount,
        }))}
        budgets={yearBudgets}
        transactions={transactions}
        biggestExpense={
          biggestExpense && {
            ...biggestExpense,
            categoryLabel: getCategoryLabel(categories ?? [], biggestExpense.category),
          }
        }
        transactionCounts={transactionCounts}
        cashFlow={monthlyBreakdown}
      />
    </Box>
  );
}
