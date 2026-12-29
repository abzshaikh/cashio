import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import Paper from '@mui/material/Paper';
import { BreakdownList } from '../../components/common/BreakdownList';
import { NarrowRow } from '../../components/common/NarrowRow';
import { Panel } from '../../components/common/Panel';
import { StatStrip } from '../../components/common/StatCard';
import { BudgetProgressList } from '../../components/budgets/BudgetProgressList';
import { CashFlowPanel } from '../../components/charts/CashFlowPanel';
import { TransactionAmount } from '../../components/transactions/TransactionAmount';
import { getMonthlyTrend } from '../../utils/reportCalculations';
import { getTransactionCurrency, getTransactionName } from '../../utils/transactionDisplay';
import { PageHeader } from '../../components/common/PageHeader';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { CurrencyText } from '../../components/common/CurrencyText';
import { DashboardCustomizeDialog } from '../../components/dashboard/DashboardCustomizeDialog';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useNotification } from '../../context/NotificationContext';
import { useAccounts } from '../../hooks/useAccounts';
import { useTransactions } from '../../hooks/useTransactions';
import { useBudgets } from '../../hooks/useBudgets';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import { sumBalancesByCurrency } from '../../utils/accountFormatting';
import {
  getActiveBudgets,
  getCurrentMonthRange,
  getExpenseByCategory,
  getPeriodTotals,
} from '../../utils/dashboardCalculations';
import { getCategoryLabel } from '../../utils/expenseCategoryLookup';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import type { DashboardWidgetId } from '../../config/dashboardWidgets';
import { getActionErrorMessage } from '../../utils/errorMessages';

const TREND_MONTHS = 6;

export function DashboardPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { settings, updateSettings } = useSettings();
  const { error: notifyError } = useNotification();
  const { accounts, error: accountsError, reload: reloadAccounts } = useAccounts();
  const { transactions, error: transactionsError, reload: reloadTransactions } = useTransactions();
  const { budgets, error: budgetsError, reload: reloadBudgets } = useBudgets();
  const { categories } = useExpenseCategories();
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const currency = profile?.currency ?? 'INR';
  const loadError = accountsError ?? transactionsError ?? budgetsError;
  const stillLoading = accounts === null || transactions === null || budgets === null;

  const totalsByCurrency = useMemo(() => sumBalancesByCurrency(accounts ?? []), [accounts]);
  const { start: monthStart, end: monthEnd } = useMemo(() => getCurrentMonthRange(), []);

  const periodTotals = useMemo(
    () => getPeriodTotals(transactions ?? [], monthStart, monthEnd),
    [transactions, monthStart, monthEnd],
  );

  const activeBudgets = useMemo(() => getActiveBudgets(budgets ?? []), [budgets]);

  const categorySpend = useMemo(
    () => getExpenseByCategory(transactions ?? [], monthStart, monthEnd),
    [transactions, monthStart, monthEnd],
  );

  const trend = useMemo(() => getMonthlyTrend(transactions ?? [], TREND_MONTHS, new Date()), [transactions]);

  const accountsById = useMemo(
    () => Object.fromEntries((accounts ?? []).map((account) => [account.id, account])),
    [accounts],
  );

  const recentTransactions = useMemo(() => (transactions ?? []).slice(0, 5), [transactions]);

  const reloadAll = () => {
    reloadAccounts();
    reloadTransactions();
    reloadBudgets();
  };

  const handleSaveWidgets = async (widgets: DashboardWidgetId[]) => {
    try {
      // Explicit field list rather than destructuring-and-omitting `settings`
      // — `noUnusedLocals` would otherwise flag the omitted `userId`/
      // `updatedAt` bindings, and this reads as clearly as a spread anyway.
      await updateSettings({
        defaultBudgetPeriod: settings.defaultBudgetPeriod,
        defaultBudgetWarningThreshold: settings.defaultBudgetWarningThreshold,
        defaultBudgetOverThreshold: settings.defaultBudgetOverThreshold,
        defaultAccountId: settings.defaultAccountId,
        defaultCategoryId: settings.defaultCategoryId,
        notifyOnSeverity: settings.notifyOnSeverity,
        dashboardWidgets: widgets,
      });
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t update the dashboard layout. Check your connection and try again.'));
    }
  };

  const header = (actions?: ReactNode) => (
    <PageHeader title="Dashboard" subtitle="Where your money stands today." actions={actions} />
  );

  if (loadError) {
    return (
      <Box>
        {header()}
        <ErrorState error={loadError} onRetry={reloadAll} />
      </Box>
    );
  }

  if (stillLoading) {
    return (
      <Box>
        {header()}
        <LoadingState message="Loading dashboard" shape="dashboard" />
      </Box>
    );
  }

  if (accounts.length === 0 && transactions.length === 0) {
    return (
      <Box>
        {header()}
        <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
          <EmptyState
            title="Start with an account"
            description="Add where your money lives, then log what you earn and spend. Balances, budgets and charts fill in from there."
            actionLabel="Add account"
            onAction={() => navigate('/accounts')}
          />
        </Paper>
      </Box>
    );
  }

  // The headline balance is in the profile's own currency; any others sit
  // under it rather than adding tiles or being summed across currencies.
  const { [currency]: mainBalance = 0, ...otherBalances } = totalsByCurrency;
  const otherBalanceText = Object.entries(otherBalances)
    .map(([code, total]) => formatCurrency(total, { currency: code }))
    .join(' + ');

  /**
   * Phase 39: one panel per customizable widget, keyed by `DashboardWidgetId`
   * so the render loop below can map straight over `settings.dashboardWidgets`
   * without a switch statement growing here every time a widget is added.
   */
  const widgetCards: Record<DashboardWidgetId, ReactNode> = {
    activeBudgets: (
      <Panel
        title="Active budgets"
        action={
          <Button size="small" onClick={() => navigate('/budgets')}>
            View budgets
          </Button>
        }
      >
        {activeBudgets.length === 0 ? (
          <Typography variant="body2" color="textSecondary">
            No budget covers today. Add one to see how much is left to spend.
          </Typography>
        ) : (
          <BudgetProgressList budgets={activeBudgets} transactions={transactions} currency={currency} />
        )}
      </Panel>
    ),
    recentTransactions: (
      <Panel
        title="Recent transactions"
        flush
        action={
          <Button size="small" onClick={() => navigate('/transactions')}>
            View transactions
          </Button>
        }
      >
        {recentTransactions.length === 0 ? (
          <Typography variant="body2" color="textSecondary" sx={{ px: { xs: 2, sm: 3 }, py: 2 }}>
            Nothing recorded yet. Use “Add transaction” to log the first one.
          </Typography>
        ) : (
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {recentTransactions.map((transaction) => (
              <Box
                component="li"
                key={transaction.id}
                sx={{ '& + &': { borderTop: 1, borderColor: 'divider' } }}
              >
                <NarrowRow
                  title={getTransactionName(transaction, categories ?? [])}
                  detail={formatDate(transaction.date)}
                  value={
                    <TransactionAmount
                      transaction={transaction}
                      currency={getTransactionCurrency(transaction, accountsById) ?? currency}
                    />
                  }
                />
              </Box>
            ))}
          </Box>
        )}
      </Panel>
    ),
    categorySpending: (
      <Panel title="Spending by category" description="This month">
        {categorySpend.length === 0 ? (
          <Typography variant="body2" color="textSecondary">
            No spending recorded this month yet.
          </Typography>
        ) : (
          <BreakdownList
            currency={currency}
            max={6}
            entries={categorySpend.map((entry) => ({
              label: getCategoryLabel(categories ?? [], entry.categoryId),
              amount: entry.amount,
            }))}
          />
        )}
      </Panel>
    ),
  };

  const visibleWidgets = settings.dashboardWidgets.filter((id) => id in widgetCards);

  return (
    <Box>
      {header(
        <Button variant="outlined" startIcon={<TuneOutlinedIcon />} onClick={() => setCustomizeOpen(true)}>
          Customize
        </Button>,
      )}

      <Stack spacing={3}>
        <StatStrip
          items={[
            {
              label: 'Total balance',
              value: <CurrencyText amount={mainBalance} currency={currency} />,
              trend: otherBalanceText ? `and ${otherBalanceText}` : undefined,
            },
            { label: 'Income this month', value: <CurrencyText amount={periodTotals.income} currency={currency} /> },
            { label: 'Spending this month', value: <CurrencyText amount={periodTotals.expense} currency={currency} /> },
            { label: 'Net this month', value: <CurrencyText amount={periodTotals.net} currency={currency} /> },
          ]}
        />

        <CashFlowPanel title="Income and spending" description="Last 6 months" data={trend} currency={currency} />
      </Stack>

      {visibleWidgets.length === 0 ? (
        <Paper variant="outlined" sx={{ borderRadius: 1.5, mt: 3 }}>
          <EmptyState
            title="All sections are hidden"
            description="Bring back budgets, recent transactions or spending by category whenever you like."
            actionLabel="Choose sections"
            onAction={() => setCustomizeOpen(true)}
          />
        </Paper>
      ) : (
        // Text-column flow keeps the chosen order and leaves no holes when
        // the panels are different heights.
        <Box sx={{ mt: 3, columnCount: { xs: 1, md: 2 }, columnGap: 3 }}>
          {visibleWidgets.map((id) => (
            <Box key={id} sx={{ breakInside: 'avoid', pb: 3 }}>
              {widgetCards[id]}
            </Box>
          ))}
        </Box>
      )}

      <DashboardCustomizeDialog
        open={customizeOpen}
        value={settings.dashboardWidgets}
        onClose={() => setCustomizeOpen(false)}
        onSave={handleSaveWidgets}
      />
    </Box>
  );
}
