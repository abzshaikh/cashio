import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import PauseCircleOutlineOutlinedIcon from '@mui/icons-material/PauseCircleOutlineOutlined';
import PlayCircleOutlineOutlinedIcon from '@mui/icons-material/PlayCircleOutlineOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import Paper from '@mui/material/Paper';
import { NarrowRow } from '../../components/common/NarrowRow';
import { RowMenu } from '../../components/common/RowMenu';
import { SearchField } from '../../components/common/SearchField';
import { SummaryLine } from '../../components/common/SummaryLine';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { DataTable, type DataTableColumn } from '../../components/common/DataTable';
import { CurrencyText } from '../../components/common/CurrencyText';
import { RecurringTransactionFormDialog } from '../../components/recurring/RecurringTransactionFormDialog';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useConfirm } from '../../context/ConfirmDialogContext';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import { subscribeToAccounts } from '../../services/accountService';
import {
  createRecurringTransaction,
  deleteRecurringTransaction,
  setRecurringTransactionActive,
  subscribeToRecurringTransactions,
  updateRecurringTransaction,
} from '../../services/recurringTransactionService';
import { recurringFrequencyMeta } from '../../config/recurringFrequencies';
import { getCategoryLabel, getSubcategoryLabel } from '../../utils/expenseCategoryLookup';
import { getSubscriptionTotals, normalizeToMonthly } from '../../utils/subscriptionCalculations';
import { formatDate, parseDateOnly } from '../../utils/formatDate';
import { toMajorUnits } from '../../utils/money';
import type { RecurringTransactionFormValues } from '../../schemas/recurringTransactionSchemas';
import { defaultRecurringTransactionFormValues } from '../../schemas/recurringTransactionSchemas';
import type { Account } from '../../types/account';
import type { RecurringExpenseRule, RecurringTransaction } from '../../types/recurringTransaction';
import { getActionErrorMessage } from '../../utils/errorMessages';

/**
 * A specialized, expense-only view over the same `recurringTransactions`
 * collection `RecurringTransactionsPage` reads — not a duplicate collection
 * or service. Every mutation here (create/update/delete/pause) goes through
 * the exact same `recurringTransactionService` functions that page uses; the
 * only thing unique to this page is the `isSubscription` filter and the
 * cost-normalization totals from `subscriptionCalculations.ts`. See Phase
 * 14's PHASE_LOG.md section for why this design was chosen up front.
 */
export function SubscriptionsPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { success, error: notifyError } = useNotification();
  const confirm = useConfirm();
  const { categories } = useExpenseCategories();

  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [rules, setRules] = useState<RecurringTransaction[] | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [query, setQuery] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<RecurringExpenseRule | null>(null);

  useEffect(() => {
    if (!user) return;
    setAccounts(null);
    setRules(null);
    setLoadError(null);

    const unsubscribeAccounts = subscribeToAccounts(
      user.uid,
      (data) => setAccounts(data),
      (error) => setLoadError(error),
    );
    const unsubscribeRules = subscribeToRecurringTransactions(
      user.uid,
      (data) => setRules(data),
      (error) => setLoadError(error),
    );
    return () => {
      unsubscribeAccounts();
      unsubscribeRules();
    };
    // reloadKey lets the "Try again" button force a fresh subscription.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, reloadKey]);

  const accountsById = useMemo(
    () => Object.fromEntries((accounts ?? []).map((a) => [a.id, a])),
    [accounts],
  );
  const accountOptions = useMemo(
    () => (accounts ?? []).map((a) => ({ value: a.id, label: a.name })),
    [accounts],
  );

  // The whole reason this page exists rather than just linking to a filtered
  // Recurring Transactions view: subscriptions are expense rules flagged
  // `isSubscription`, nothing more.
  const subscriptions = useMemo(
    () =>
      (rules ?? []).filter(
        (r): r is RecurringExpenseRule => r.type === 'expense' && r.isSubscription,
      ),
    [rules],
  );

  const totals = useMemo(() => getSubscriptionTotals(subscriptions), [subscriptions]);

  // Aggregate stat-card totals assume a single currency, same accepted
  // simplification `DashboardPage.tsx` makes for its own totals — a
  // multi-currency breakdown is future work, not a Phase 15 requirement.
  const currency = profile?.currency ?? 'INR';

  const openCreateDialog = () => {
    setEditingRule(null);
    setDialogOpen(true);
  };

  const openEditDialog = (rule: RecurringExpenseRule) => {
    setEditingRule(rule);
    setDialogOpen(true);
  };

  const closeDialog = () => setDialogOpen(false);

  const handleSubmit = async (values: RecurringTransactionFormValues) => {
    if (!user) return;
    if (editingRule) {
      await updateRecurringTransaction(editingRule.id, values, editingRule.lastGeneratedDate);
      success('Subscription updated');
    } else {
      await createRecurringTransaction(user.uid, values);
      success('Subscription added');
    }
    setDialogOpen(false);
  };

  const handleDelete = async (rule: RecurringExpenseRule) => {
    const confirmed = await confirm({
      title: `Delete subscription “${getName(rule)}”?`,
      message:
        'No more charges are added from it here. This doesn’t cancel the service itself, and past charges stay in your history.',
      confirmLabel: 'Delete subscription',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteRecurringTransaction(rule.id);
      success('Subscription deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete subscription. Check your connection and try again.'));
    }
  };

  const handleToggleActive = async (rule: RecurringExpenseRule) => {
    try {
      await setRecurringTransactionActive(rule.id, !rule.isActive);
      success(rule.isActive ? 'Subscription paused' : 'Subscription resumed');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t update subscription. Check your connection and try again.'));
    }
  };

  const initialFormValues: RecurringTransactionFormValues | undefined = editingRule
    ? {
        type: 'expense',
        amount: toMajorUnits(editingRule.amount),
        frequency: editingRule.frequency,
        startDate: parseDateOnly(editingRule.startDate),
        neverEnds: editingRule.endDate === null,
        endDate: editingRule.endDate ? parseDateOnly(editingRule.endDate) : null,
        accountId: editingRule.accountId,
        category: editingRule.category,
        subcategory: editingRule.subcategory,
        merchant: editingRule.merchant,
        paymentMethod: editingRule.paymentMethod,
        isSubscription: editingRule.isSubscription,
        source: '',
        description: editingRule.description,
        notes: editingRule.notes,
      }
    : {
        // Pre-fills "Add Subscription" as an expense flagged as a
        // subscription — the Type field is left editable (not locked) so a
        // user who picked the wrong page isn't stuck, but the sensible
        // defaults mean most people never need to touch it.
        ...defaultRecurringTransactionFormValues,
        type: 'expense',
        isSubscription: true,
        category: categories?.[0]?.slug ?? '',
      };

  const getCategory = (row: RecurringExpenseRule): string => {
    const category = getCategoryLabel(categories ?? [], row.category);
    if (!row.subcategory) return category;
    return `${category} · ${getSubcategoryLabel(categories ?? [], row.category, row.subcategory)}`;
  };
  const getName = (row: RecurringExpenseRule): string => row.merchant || row.description || getCategory(row);
  const getFrequency = (row: RecurringExpenseRule): string =>
    recurringFrequencyMeta[row.frequency]?.label ?? row.frequency;

  const renderMenu = (row: RecurringExpenseRule) => (
    <RowMenu
      label={`Actions for ${getName(row)}`}
      items={[
        {
          label: row.isActive ? 'Pause subscription' : 'Resume subscription',
          icon: row.isActive ? PauseCircleOutlineOutlinedIcon : PlayCircleOutlineOutlinedIcon,
          onSelect: () => handleToggleActive(row),
        },
        { label: 'Edit subscription', icon: EditOutlinedIcon, onSelect: () => openEditDialog(row) },
        {
          label: 'Delete subscription',
          icon: DeleteOutlineOutlinedIcon,
          onSelect: () => handleDelete(row),
          destructive: true,
        },
      ]}
    />
  );

  const columns: DataTableColumn<RecurringExpenseRule>[] = [
    {
      id: 'merchant',
      header: 'Service',
      primary: true,
      render: getName,
      secondary: (row) => (getCategory(row) === getName(row) ? null : getCategory(row)),
    },
    { id: 'account', header: 'Account', render: (row) => accountsById[row.accountId]?.name ?? 'Deleted account' },
    { id: 'frequency', header: 'Billed', render: getFrequency },
    {
      id: 'nextOccurrence',
      header: 'Next billing',
      accessor: (row) => row.nextOccurrence,
      sortable: true,
      noWrap: true,
      render: (row) => (row.isActive ? formatDate(row.nextOccurrence) : 'Paused'),
    },
    {
      id: 'monthlyEquivalent',
      header: 'Per month',
      align: 'right',
      accessor: (row) => normalizeToMonthly(row.amount, row.frequency),
      sortable: true,
      render: (row) => (
        <CurrencyText
          amount={normalizeToMonthly(row.amount, row.frequency)}
          currency={accountsById[row.accountId]?.currency}
          sx={{ color: 'text.secondary' }}
        />
      ),
    },
    {
      id: 'amount',
      header: 'Amount',
      align: 'right',
      accessor: (row) => row.amount,
      sortable: true,
      render: (row) => (
        <CurrencyText amount={row.amount} currency={accountsById[row.accountId]?.currency} sx={{ fontWeight: 600 }} />
      ),
    },
    { id: 'actions', header: '', align: 'right', width: 72, render: renderMenu },
  ];

  const noAccountsYet = accounts !== null && accounts.length === 0;
  const needle = query.trim().toLowerCase();
  const visibleSubscriptions = subscriptions.filter((row) =>
    `${getName(row)} ${getCategory(row)} ${row.description} ${row.notes}`.toLowerCase().includes(needle),
  );
  const hasSubscriptions = subscriptions.length > 0;

  return (
    <Box>
      <PageHeader
        title="Subscriptions"
        subtitle="Services that bill you on a schedule, and what they add up to."
        actions={
          <Button
            variant="contained"
            startIcon={<AddOutlinedIcon />}
            onClick={openCreateDialog}
            disabled={noAccountsYet}
          >
            Add subscription
          </Button>
        }
        meta={
          hasSubscriptions ? (
            <SummaryLine
              items={[
                { label: 'Monthly cost', value: <CurrencyText amount={totals.monthlyTotal} currency={currency} /> },
                { label: 'Yearly cost', value: <CurrencyText amount={totals.yearlyTotal} currency={currency} /> },
                { label: 'Active subscriptions', value: totals.activeCount },
              ]}
            />
          ) : undefined
        }
      />

      {loadError && <ErrorState error={loadError} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!loadError && noAccountsYet && (
        <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
          <EmptyState
            icon={<AccountBalanceWalletOutlinedIcon fontSize="inherit" />}
            title="Add an account first"
            description="A subscription needs an account to post its charges to."
            actionLabel="Add account"
            onAction={() => navigate('/accounts')}
          />
        </Paper>
      )}

      {!loadError && !noAccountsYet && (
        <>
          <Box sx={{ mb: 2 }}>
            <SearchField label="Search subscriptions" value={query} onChange={setQuery} />
          </Box>
          <DataTable
            columns={columns}
            rows={visibleSubscriptions}
            getRowId={(row) => row.id}
            loading={rules === null || accounts === null}
            loadingMessage="Loading subscriptions"
            onRowClick={openEditDialog}
            defaultSort={{ columnId: 'nextOccurrence', order: 'asc' }}
            renderNarrowRow={(row) => (
              <NarrowRow
                title={getName(row)}
                detail={`${getFrequency(row)} · ${accountsById[row.accountId]?.name ?? 'Deleted account'}`}
                value={
                  <CurrencyText
                    amount={row.amount}
                    currency={accountsById[row.accountId]?.currency}
                    sx={{ fontWeight: 600 }}
                  />
                }
                valueDetail={row.isActive ? formatDate(row.nextOccurrence) : 'Paused'}
                onOpen={() => openEditDialog(row)}
                menu={renderMenu(row)}
              />
            )}
            emptyTitle={hasSubscriptions ? `No subscriptions match “${query.trim()}”` : 'No subscriptions yet'}
            emptyDescription={
              hasSubscriptions
                ? 'Try a different word, or clear the search to see everything.'
                : 'Add streaming, software or a gym membership to see the real monthly cost.'
            }
            emptyActionLabel={hasSubscriptions ? 'Clear search' : 'Add subscription'}
            onEmptyAction={hasSubscriptions ? () => setQuery('') : openCreateDialog}
          />
        </>
      )}

      <RecurringTransactionFormDialog
        open={dialogOpen}
        mode={editingRule ? 'edit' : 'create'}
        initialValues={initialFormValues}
        accountOptions={accountOptions}
        categories={categories ?? []}
        draftId="subscription"
        noun="subscription"
        onClose={closeDialog}
        onSubmit={handleSubmit}
      />
    </Box>
  );
}
