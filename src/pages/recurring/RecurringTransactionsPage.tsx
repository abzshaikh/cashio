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
import { incomeCategoryMeta } from '../../config/incomeCategories';
import { recurringFrequencyMeta } from '../../config/recurringFrequencies';
import { getCategoryLabel, getSubcategoryLabel } from '../../utils/expenseCategoryLookup';
import { getBalanceEffect } from '../../utils/transactionBalance';
import { formatDate, parseDateOnly } from '../../utils/formatDate';
import { toMajorUnits } from '../../utils/money';
import type { RecurringTransactionFormValues } from '../../schemas/recurringTransactionSchemas';
import type { Account } from '../../types/account';
import type { RecurringTransaction } from '../../types/recurringTransaction';
import { getActionErrorMessage } from '../../utils/errorMessages';

export function RecurringTransactionsPage() {
  const { user } = useAuth();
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
  const [editingRule, setEditingRule] = useState<RecurringTransaction | null>(null);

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

  const openCreateDialog = () => {
    setEditingRule(null);
    setDialogOpen(true);
  };

  const openEditDialog = (rule: RecurringTransaction) => {
    setEditingRule(rule);
    setDialogOpen(true);
  };

  const closeDialog = () => setDialogOpen(false);

  const handleSubmit = async (values: RecurringTransactionFormValues) => {
    if (!user) return;
    if (editingRule) {
      await updateRecurringTransaction(editingRule.id, values, editingRule.lastGeneratedDate);
      success('Recurring rule updated');
    } else {
      await createRecurringTransaction(user.uid, values);
      success('Recurring rule added');
    }
    setDialogOpen(false);
  };

  const handleDelete = async (rule: RecurringTransaction) => {
    const confirmed = await confirm({
      title: `Delete recurring rule “${getName(rule)}”?`,
      message: 'No more transactions are added from it. Ones already added stay in your history.',
      confirmLabel: 'Delete recurring rule',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteRecurringTransaction(rule.id);
      success('Recurring rule deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete recurring rule. Check your connection and try again.'));
    }
  };

  const handleToggleActive = async (rule: RecurringTransaction) => {
    try {
      await setRecurringTransactionActive(rule.id, !rule.isActive);
      success(rule.isActive ? 'Recurring rule paused' : 'Recurring rule resumed');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t update recurring rule. Check your connection and try again.'));
    }
  };

  const initialFormValues: RecurringTransactionFormValues | undefined = editingRule
    ? {
        type: editingRule.type,
        amount: toMajorUnits(editingRule.amount),
        frequency: editingRule.frequency,
        startDate: parseDateOnly(editingRule.startDate),
        neverEnds: editingRule.endDate === null,
        endDate: editingRule.endDate ? parseDateOnly(editingRule.endDate) : null,
        accountId: editingRule.accountId,
        category: editingRule.category,
        subcategory: editingRule.type === 'expense' ? editingRule.subcategory : '',
        merchant: editingRule.type === 'expense' ? editingRule.merchant : '',
        paymentMethod: editingRule.type === 'expense' ? editingRule.paymentMethod : 'other',
        isSubscription: editingRule.type === 'expense' ? editingRule.isSubscription : false,
        source: editingRule.type === 'income' ? editingRule.source : '',
        description: editingRule.description,
        notes: editingRule.notes,
      }
    : undefined;

  const getCategory = (row: RecurringTransaction): string => {
    if (row.type === 'income') return incomeCategoryMeta[row.category]?.label ?? row.category;
    const category = getCategoryLabel(categories ?? [], row.category);
    if (!row.subcategory) return category;
    return `${category} · ${getSubcategoryLabel(categories ?? [], row.category, row.subcategory)}`;
  };
  const getName = (row: RecurringTransaction): string =>
    (row.type === 'income' ? row.source : row.merchant) || row.description || getCategory(row);
  const getFrequency = (row: RecurringTransaction): string =>
    recurringFrequencyMeta[row.frequency]?.label ?? row.frequency;

  const renderAmount = (row: RecurringTransaction) => (
    <Box
      component="span"
      sx={{ fontWeight: 600, whiteSpace: 'nowrap', color: row.type === 'income' ? 'success.main' : 'text.primary' }}
    >
      <CurrencyText
        amount={getBalanceEffect(row.type, row.amount)}
        currency={accountsById[row.accountId]?.currency}
        signDisplay="exceptZero"
      />
    </Box>
  );

  const renderMenu = (row: RecurringTransaction) => (
    <RowMenu
      label={`Actions for ${getName(row)}`}
      items={[
        {
          label: row.isActive ? 'Pause recurring rule' : 'Resume recurring rule',
          icon: row.isActive ? PauseCircleOutlineOutlinedIcon : PlayCircleOutlineOutlinedIcon,
          onSelect: () => handleToggleActive(row),
        },
        { label: 'Edit recurring rule', icon: EditOutlinedIcon, onSelect: () => openEditDialog(row) },
        {
          label: 'Delete recurring rule',
          icon: DeleteOutlineOutlinedIcon,
          onSelect: () => handleDelete(row),
          destructive: true,
        },
      ]}
    />
  );

  const columns: DataTableColumn<RecurringTransaction>[] = [
    {
      id: 'name',
      header: 'Details',
      primary: true,
      render: getName,
      secondary: (row) => (getCategory(row) === getName(row) ? null : getCategory(row)),
    },
    {
      id: 'type',
      header: 'Type',
      render: (row) => {
        if (row.type === 'income') return 'Income';
        return row.isSubscription ? 'Subscription' : 'Expense';
      },
    },
    { id: 'account', header: 'Account', render: (row) => accountsById[row.accountId]?.name ?? 'Deleted account' },
    { id: 'frequency', header: 'Repeats', render: getFrequency },
    {
      id: 'nextOccurrence',
      header: 'Next due',
      accessor: (row) => row.nextOccurrence,
      sortable: true,
      noWrap: true,
      render: (row) => (row.isActive ? formatDate(row.nextOccurrence) : 'Paused'),
    },
    {
      id: 'amount',
      header: 'Amount',
      align: 'right',
      accessor: (row) => row.amount,
      sortable: true,
      render: renderAmount,
    },
    { id: 'actions', header: '', align: 'right', width: 72, render: renderMenu },
  ];

  const noAccountsYet = accounts !== null && accounts.length === 0;
  const needle = query.trim().toLowerCase();
  const visibleRules = (rules ?? []).filter((row) =>
    `${getName(row)} ${getCategory(row)} ${row.description} ${row.notes}`.toLowerCase().includes(needle),
  );
  const hasRules = (rules?.length ?? 0) > 0;

  return (
    <Box>
      <PageHeader
        title="Recurring"
        subtitle="Income and expenses that repeat, added for you as they fall due."
        actions={
          <Button
            variant="contained"
            startIcon={<AddOutlinedIcon />}
            onClick={openCreateDialog}
            disabled={noAccountsYet}
          >
            Add recurring rule
          </Button>
        }
      />

      {loadError && <ErrorState error={loadError} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!loadError && noAccountsYet && (
        <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
          <EmptyState
            icon={<AccountBalanceWalletOutlinedIcon fontSize="inherit" />}
            title="Add an account first"
            description="A recurring rule needs an account to post its transactions to."
            actionLabel="Add account"
            onAction={() => navigate('/accounts')}
          />
        </Paper>
      )}

      {!loadError && !noAccountsYet && (
        <>
          <Box sx={{ mb: 2 }}>
            <SearchField label="Search recurring rules" value={query} onChange={setQuery} />
          </Box>
          <DataTable
            columns={columns}
            rows={visibleRules}
            getRowId={(row) => row.id}
            loading={rules === null || accounts === null}
            loadingMessage="Loading recurring rules"
            onRowClick={openEditDialog}
            defaultSort={{ columnId: 'nextOccurrence', order: 'asc' }}
            renderNarrowRow={(row) => (
              <NarrowRow
                title={getName(row)}
                detail={`${getFrequency(row)} · ${accountsById[row.accountId]?.name ?? 'Deleted account'}`}
                value={renderAmount(row)}
                valueDetail={row.isActive ? formatDate(row.nextOccurrence) : 'Paused'}
                onOpen={() => openEditDialog(row)}
                menu={renderMenu(row)}
              />
            )}
            emptyTitle={hasRules ? `No recurring rules match “${query.trim()}”` : 'No recurring rules yet'}
            emptyDescription={
              hasRules
                ? 'Try a different word, or clear the search to see everything.'
                : 'Add your salary, rent or a bill once, and stop typing it in every month.'
            }
            emptyActionLabel={hasRules ? 'Clear search' : 'Add recurring rule'}
            onEmptyAction={hasRules ? () => setQuery('') : openCreateDialog}
          />
        </>
      )}

      <RecurringTransactionFormDialog
        open={dialogOpen}
        mode={editingRule ? 'edit' : 'create'}
        initialValues={initialFormValues}
        accountOptions={accountOptions}
        categories={categories ?? []}
        onClose={closeDialog}
        onSubmit={handleSubmit}
      />
    </Box>
  );
}
