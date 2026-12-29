import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import ArrowDropDownOutlinedIcon from '@mui/icons-material/ArrowDropDownOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import Paper from '@mui/material/Paper';
import { IconAction } from '../../components/common/IconAction';
import { NarrowRow } from '../../components/common/NarrowRow';
import { RowMenu } from '../../components/common/RowMenu';
import { TagLabel } from '../../components/common/TagLabel';
import { TransactionAmount } from '../../components/transactions/TransactionAmount';
import { formatCurrency } from '../../utils/formatCurrency';
import {
  getTransactionAccount,
  getTransactionCategory,
  getTransactionCurrency,
  getTransactionName,
} from '../../utils/transactionDisplay';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { DataTable, type DataTableColumn } from '../../components/common/DataTable';
import type { DateRangeFilterValue } from '../../components/common/DateRangeFilter';
import { IncomeFormDialog } from '../../components/transactions/IncomeFormDialog';
import { ExpenseFormDialog } from '../../components/transactions/ExpenseFormDialog';
import { RefundFormDialog } from '../../components/transactions/RefundFormDialog';
import { AdjustmentFormDialog } from '../../components/transactions/AdjustmentFormDialog';
import { TransferFormDialog } from '../../components/transactions/TransferFormDialog';
import { ALL_TIME, TransactionFilters } from '../../components/transactions/TransactionFilters';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useConfirm } from '../../context/ConfirmDialogContext';
import { useSettings } from '../../context/SettingsContext';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import { useTags } from '../../hooks/useTags';
import { subscribeToAccounts } from '../../services/accountService';
import {
  createAdjustmentTransaction,
  createExpenseTransaction,
  createIncomeTransaction,
  createRefundTransaction,
  createTransferTransaction,
  deleteTransaction,
  subscribeToTransactions,
  updateAdjustmentTransaction,
  updateExpenseTransaction,
  updateIncomeTransaction,
  updateRefundTransaction,
  updateTransferTransaction,
} from '../../services/transactionService';
import { TRANSACTION_TYPE_CHIP_META } from '../../config/transactionTypeMeta';
import { getTagColor, getTagLabel } from '../../utils/tagLookup';
import { toMajorUnits } from '../../utils/money';
import { formatDate, parseDateOnly, toDateOnlyString } from '../../utils/formatDate';
import { downloadTextFile } from '../../utils/downloadFile';
import { transactionsToCsv } from '../../utils/transactionCsvExport';
import { getDateRangeForPreset, isWithinDateRange } from '../../utils/dateRangePresets';
import {
  defaultTransactionFilters,
  filterTransactions,
  type TransactionFilters as TransactionFiltersValue,
} from '../../utils/transactionSearch';
import { defaultIncomeFormValues, type IncomeFormValues } from '../../schemas/incomeSchemas';
import { defaultExpenseFormValues, type ExpenseFormValues } from '../../schemas/expenseSchemas';
import { resolveLiveDefaultId } from '../../utils/userSettingsDefaults';
import type { RefundFormValues } from '../../schemas/refundSchemas';
import type { AdjustmentFormValues } from '../../schemas/adjustmentSchemas';
import type { TransferFormValues } from '../../schemas/transferSchemas';
import type { Account } from '../../types/account';
import type { Transaction, TransactionType } from '../../types/transaction';
import { getActionErrorMessage } from '../../utils/errorMessages';

type ActiveDialog = TransactionType | null;

export function TransactionsPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { success, error: notifyError } = useNotification();
  const confirm = useConfirm();

  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [transactions, setTransactions] = useState<Transaction[] | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const { categories } = useExpenseCategories();
  const { tags } = useTags();
  const { settings } = useSettings();

  const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [addMenuAnchor, setAddMenuAnchor] = useState<HTMLElement | null>(null);

  // Defaults to "All time" so this new filter never hides transactions a
  // user could already see before Phase 13 added it.
  const [dateFilter, setDateFilter] = useState<DateRangeFilterValue>(ALL_TIME);

  // Phase 20's search/filter bar, layered on top of the date range above —
  // same "defaults to showing everything" reasoning as `dateFilter`.
  const [searchFilters, setSearchFilters] = useState<TransactionFiltersValue>(defaultTransactionFilters);

  useEffect(() => {
    if (!user) return;
    setAccounts(null);
    setTransactions(null);
    setLoadError(null);

    const unsubscribeAccounts = subscribeToAccounts(
      user.uid,
      (data) => setAccounts(data),
      (error) => setLoadError(error),
    );
    const unsubscribeTransactions = subscribeToTransactions(
      user.uid,
      (data) => setTransactions(data),
      (error) => setLoadError(error),
    );
    return () => {
      unsubscribeAccounts();
      unsubscribeTransactions();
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

  const dateFilteredTransactions = useMemo(() => {
    if (!transactions) return transactions;
    const range = getDateRangeForPreset(dateFilter.preset, new Date(), {
      start: dateFilter.customStart,
      end: dateFilter.customEnd,
    });
    return transactions.filter((t) => isWithinDateRange(t.date, range));
  }, [transactions, dateFilter]);

  // Phase 20: search/type/account/amount filters apply on top of the date
  // range above, entirely client-side over what's already been subscribed.
  const visibleTransactions = useMemo(() => {
    if (!dateFilteredTransactions) return dateFilteredTransactions;
    return filterTransactions(dateFilteredTransactions, searchFilters, {
      accountsById,
      categories: categories ?? [],
      tags: tags ?? [],
    });
  }, [dateFilteredTransactions, searchFilters, accountsById, categories, tags]);

  const openAddMenu = (event: MouseEvent<HTMLElement>) => setAddMenuAnchor(event.currentTarget);
  const closeAddMenu = () => setAddMenuAnchor(null);

  /** Closes the menu completely first, so it can't take focus back from the
   * form that opens next (see RowMenu). */
  const openCreate = (type: Transaction['type']) => {
    flushSync(closeAddMenu);
    setEditingTransaction(null);
    setActiveDialog(type);
  };

  const openEditDialog = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setActiveDialog(transaction.type);
  };

  const closeDialog = () => setActiveDialog(null);

  const handleIncomeSubmit = async (values: IncomeFormValues) => {
    if (!user) return;
    if (editingTransaction && editingTransaction.type === 'income') {
      await updateIncomeTransaction(editingTransaction.id, user.uid, values);
      success('Income updated');
    } else {
      await createIncomeTransaction(user.uid, values);
      success('Income added');
    }
    setActiveDialog(null);
  };

  const handleExpenseSubmit = async (values: ExpenseFormValues) => {
    if (!user) return;
    if (editingTransaction && editingTransaction.type === 'expense') {
      await updateExpenseTransaction(editingTransaction.id, user.uid, values);
      success('Expense updated');
    } else {
      await createExpenseTransaction(user.uid, values);
      success('Expense added');
    }
    setActiveDialog(null);
  };

  const handleRefundSubmit = async (values: RefundFormValues) => {
    if (!user) return;
    if (editingTransaction && editingTransaction.type === 'refund') {
      await updateRefundTransaction(editingTransaction.id, user.uid, values);
      success('Refund updated');
    } else {
      await createRefundTransaction(user.uid, values);
      success('Refund added');
    }
    setActiveDialog(null);
  };

  const handleAdjustmentSubmit = async (values: AdjustmentFormValues) => {
    if (!user) return;
    if (editingTransaction && editingTransaction.type === 'adjustment') {
      await updateAdjustmentTransaction(editingTransaction.id, user.uid, values);
      success('Adjustment updated');
    } else {
      await createAdjustmentTransaction(user.uid, values);
      success('Adjustment added');
    }
    setActiveDialog(null);
  };

  const handleTransferSubmit = async (values: TransferFormValues) => {
    if (!user) return;
    if (editingTransaction && editingTransaction.type === 'transfer') {
      await updateTransferTransaction(editingTransaction.id, user.uid, values);
      success('Transfer updated');
    } else {
      await createTransferTransaction(user.uid, values);
      success('Transfer added');
    }
    setActiveDialog(null);
  };

  const handleDelete = async (transaction: Transaction) => {
    const typeLabel = TRANSACTION_TYPE_CHIP_META[transaction.type].label.toLowerCase();
    const message =
      transaction.type === 'transfer'
        ? `It’s removed for good, and the balances of ${
            accountsById[transaction.fromAccountId]?.name ?? 'the source account'
          } and ${accountsById[transaction.toAccountId]?.name ?? 'the destination account'} go back to what they were.`
        : `It’s removed for good, and the balance of ${
            accountsById[transaction.accountId]?.name ?? 'its account'
          } goes back to what it was.`;
    const confirmed = await confirm({
      title: `Delete ${typeLabel} “${getTransactionName(transaction, categories ?? [])}”, ${formatCurrency(
        transaction.amount,
        { currency: getTransactionCurrency(transaction, accountsById) },
      )}?`,
      message,
      confirmLabel: `Delete ${typeLabel}`,
      destructive: true,
    });
    if (!confirmed || !user) return;
    try {
      await deleteTransaction(transaction.id, user.uid);
      success('Transaction deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete transaction. Check your connection and try again.'));
    }
  };

  // Exports exactly what's currently visible (after the date range and
  // search/type/account/amount filters above) rather than the full
  // ledger — what a user sees on screen is what they get in the file.
  const handleExportCsv = () => {
    const csv = transactionsToCsv(visibleTransactions ?? [], {
      accountsById,
      categories: categories ?? [],
      tags: tags ?? [],
    });
    const today = toDateOnlyString(new Date());
    downloadTextFile(`transactions-${today}.csv`, csv);
    success(`Exported ${(visibleTransactions ?? []).length} transaction${(visibleTransactions ?? []).length === 1 ? '' : 's'}`);
  };

  // Phase 36: a brand-new Income/Expense starts from the user's saved
  // default account (both) and default category (Expense only — Income
  // has its own fixed category enum, not a Phase 6 expense-category slug)
  // rather than a blank field, when the user has set one. Only applies to
  // *creating* a new transaction — `editingTransaction`'s own values
  // always win, same precedence `BudgetsPage`'s create-dialog defaults use.
  //
  // `settings.defaultAccountId`/`defaultCategoryId` can point at an account
  // or category deleted since they were set — see `resolveLiveDefaultId`'s
  // doc comment — so both are checked against the live `accounts`/
  // `categories` lists before being used to pre-fill anything.
  const liveDefaultAccountId = resolveLiveDefaultId(
    settings.defaultAccountId,
    new Set((accounts ?? []).map((account) => account.id)),
  );
  const liveDefaultCategoryId = resolveLiveDefaultId(
    settings.defaultCategoryId,
    new Set((categories ?? []).map((category) => category.slug)),
  );

  const incomeInitialValues: IncomeFormValues | undefined =
    editingTransaction && editingTransaction.type === 'income'
      ? {
          amount: toMajorUnits(editingTransaction.amount),
          date: parseDateOnly(editingTransaction.date),
          accountId: editingTransaction.accountId,
          category: editingTransaction.category,
          source: editingTransaction.source,
          description: editingTransaction.description,
          notes: editingTransaction.notes,
          isRecurring: editingTransaction.isRecurring,
          tags: editingTransaction.tags,
        }
      : liveDefaultAccountId
        ? { ...defaultIncomeFormValues, accountId: liveDefaultAccountId }
        : undefined;

  const expenseInitialValues: ExpenseFormValues | undefined =
    editingTransaction && editingTransaction.type === 'expense'
      ? {
          amount: toMajorUnits(editingTransaction.amount),
          date: parseDateOnly(editingTransaction.date),
          accountId: editingTransaction.accountId,
          category: editingTransaction.category,
          subcategory: editingTransaction.subcategory,
          merchant: editingTransaction.merchant,
          paymentMethod: editingTransaction.paymentMethod,
          description: editingTransaction.description,
          notes: editingTransaction.notes,
          tags: editingTransaction.tags,
        }
      : liveDefaultAccountId || liveDefaultCategoryId
        ? {
            ...defaultExpenseFormValues,
            accountId: liveDefaultAccountId ?? '',
            category: liveDefaultCategoryId ?? categories?.[0]?.slug ?? '',
          }
        : undefined;

  const refundInitialValues: RefundFormValues | undefined =
    editingTransaction && editingTransaction.type === 'refund'
      ? {
          amount: toMajorUnits(editingTransaction.amount),
          date: parseDateOnly(editingTransaction.date),
          accountId: editingTransaction.accountId,
          category: editingTransaction.category,
          subcategory: editingTransaction.subcategory,
          merchant: editingTransaction.merchant,
          description: editingTransaction.description,
          notes: editingTransaction.notes,
          tags: editingTransaction.tags,
        }
      : undefined;

  const adjustmentInitialValues: AdjustmentFormValues | undefined =
    editingTransaction && editingTransaction.type === 'adjustment'
      ? {
          amount: toMajorUnits(editingTransaction.amount),
          date: parseDateOnly(editingTransaction.date),
          accountId: editingTransaction.accountId,
          direction: editingTransaction.direction,
          reason: editingTransaction.reason,
          description: editingTransaction.description,
          notes: editingTransaction.notes,
          tags: editingTransaction.tags,
        }
      : undefined;

  const transferInitialValues: TransferFormValues | undefined =
    editingTransaction && editingTransaction.type === 'transfer'
      ? {
          amount: toMajorUnits(editingTransaction.amount),
          date: parseDateOnly(editingTransaction.date),
          fromAccountId: editingTransaction.fromAccountId,
          toAccountId: editingTransaction.toAccountId,
          description: editingTransaction.description,
          notes: editingTransaction.notes,
          tags: editingTransaction.tags,
        }
      : undefined;

  const renderMenu = (row: Transaction) => (
    <RowMenu
      label={`Actions for ${getTransactionName(row, categories ?? [])} on ${formatDate(row.date)}`}
      items={[
        { label: 'Edit transaction', icon: EditOutlinedIcon, onSelect: () => openEditDialog(row) },
        {
          label: 'Delete transaction',
          icon: DeleteOutlineOutlinedIcon,
          onSelect: () => handleDelete(row),
          destructive: true,
        },
      ]}
    />
  );

  /** The category line, unless the category is already serving as the name. */
  const getDetail = (row: Transaction): string | null => {
    const category = getTransactionCategory(row, categories ?? []);
    return category === getTransactionName(row, categories ?? []) ? null : category;
  };

  const columns: DataTableColumn<Transaction>[] = [
    {
      id: 'date',
      header: 'Date',
      accessor: (row) => row.date,
      render: (row) => formatDate(row.date),
      sortable: true,
      noWrap: true,
    },
    {
      id: 'details',
      header: 'Details',
      primary: true,
      render: (row) => getTransactionName(row, categories ?? []),
      secondary: getDetail,
    },
    {
      id: 'type',
      header: 'Type',
      render: (row) => TRANSACTION_TYPE_CHIP_META[row.type].label,
    },
    {
      id: 'account',
      header: 'Account',
      render: (row) => getTransactionAccount(row, accountsById),
    },
    {
      id: 'tags',
      header: 'Tags',
      render: (row) =>
        row.tags.length === 0 ? null : (
          <Stack spacing={0.5}>
            {row.tags.map((slug) => (
              <TagLabel key={slug} label={getTagLabel(tags ?? [], slug)} color={getTagColor(tags ?? [], slug)} />
            ))}
          </Stack>
        ),
    },
    {
      id: 'amount',
      header: 'Amount',
      align: 'right',
      accessor: (row) => row.amount,
      sortable: true,
      render: (row) => (
        <TransactionAmount transaction={row} currency={getTransactionCurrency(row, accountsById)} />
      ),
    },
    { id: 'actions', header: '', align: 'right', width: 72, render: renderMenu },
  ];

  const noAccountsYet = accounts !== null && accounts.length === 0;
  // A transfer needs two distinct accounts to move money between.
  const canTransfer = (accounts?.length ?? 0) >= 2;
  const nothingRecorded = !transactions || transactions.length === 0;

  const clearAllFilters = () => {
    setSearchFilters(defaultTransactionFilters);
    setDateFilter(ALL_TIME);
  };

  return (
    <Box>
      <PageHeader
        title="Transactions"
        subtitle="Everything that went in, out or between your accounts."
        actions={
          <>
            <Button variant="outlined" onClick={() => navigate('/import')} disabled={noAccountsYet}>
              Import CSV
            </Button>
            <Button
              variant="contained"
              endIcon={<ArrowDropDownOutlinedIcon />}
              aria-haspopup="menu"
              aria-expanded={Boolean(addMenuAnchor) || undefined}
              onClick={openAddMenu}
              disabled={noAccountsYet}
            >
              Add transaction
            </Button>
            <Menu anchorEl={addMenuAnchor} open={Boolean(addMenuAnchor)} onClose={closeAddMenu}>
              <MenuItem onClick={() => openCreate('expense')}>Add expense</MenuItem>
              <MenuItem onClick={() => openCreate('income')}>Add income</MenuItem>
              <MenuItem onClick={() => openCreate('transfer')} disabled={!canTransfer}>
                Add transfer
              </MenuItem>
              <MenuItem onClick={() => openCreate('refund')}>Add refund</MenuItem>
              <MenuItem onClick={() => openCreate('adjustment')}>Add adjustment</MenuItem>
            </Menu>
          </>
        }
      />

      {loadError && <ErrorState error={loadError} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!loadError && noAccountsYet && (
        <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
          <EmptyState
            icon={<AccountBalanceWalletOutlinedIcon fontSize="inherit" />}
            title="Add an account first"
            description="Every transaction belongs to an account. Add a bank account, card or cash wallet to start."
            actionLabel="Add account"
            onAction={() => navigate('/accounts')}
          />
        </Paper>
      )}

      {!loadError && !noAccountsYet && (
        <>
          <TransactionFilters
            value={searchFilters}
            onChange={setSearchFilters}
            dateRange={dateFilter}
            onDateRangeChange={setDateFilter}
            accountOptions={accountOptions}
            currency={profile?.currency}
            resultCount={visibleTransactions?.length ?? 0}
            actions={
              <IconAction
                label="Export CSV"
                onClick={handleExportCsv}
                disabled={(visibleTransactions?.length ?? 0) === 0}
                sx={{ border: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
              >
                <FileDownloadOutlinedIcon />
              </IconAction>
            }
          />
          <DataTable
            columns={columns}
            rows={visibleTransactions ?? []}
            getRowId={(row) => row.id}
            loading={transactions === null || accounts === null}
            loadingMessage="Loading transactions"
            onRowClick={openEditDialog}
            defaultSort={{ columnId: 'date', order: 'desc' }}
            defaultRowsPerPage={25}
            renderNarrowRow={(row) => (
              <NarrowRow
                title={getTransactionName(row, categories ?? [])}
                detail={getDetail(row) ?? getTransactionAccount(row, accountsById)}
                value={<TransactionAmount transaction={row} currency={getTransactionCurrency(row, accountsById)} />}
                valueDetail={formatDate(row.date)}
                onOpen={() => openEditDialog(row)}
                menu={renderMenu(row)}
              />
            )}
            emptyTitle={nothingRecorded ? 'No transactions yet' : 'No transactions match your filters'}
            emptyDescription={
              nothingRecorded
                ? 'Add your first one, or bring in your history from a bank’s CSV file.'
                : 'Try a wider date range or fewer filters.'
            }
            emptyActionLabel={nothingRecorded ? 'Add transaction' : 'Clear all filters'}
            onEmptyAction={nothingRecorded ? () => openCreate('expense') : clearAllFilters}
            emptySecondaryActionLabel={nothingRecorded ? 'Import CSV' : undefined}
            onEmptySecondaryAction={nothingRecorded ? () => navigate('/import') : undefined}
          />
        </>
      )}

      <IncomeFormDialog
        open={activeDialog === 'income'}
        mode={editingTransaction?.type === 'income' ? 'edit' : 'create'}
        initialValues={incomeInitialValues}
        accountOptions={accountOptions}
        tags={tags ?? []}
        onClose={closeDialog}
        onSubmit={handleIncomeSubmit}
      />
      <ExpenseFormDialog
        open={activeDialog === 'expense'}
        mode={editingTransaction?.type === 'expense' ? 'edit' : 'create'}
        initialValues={expenseInitialValues}
        accountOptions={accountOptions}
        categories={categories ?? []}
        tags={tags ?? []}
        onClose={closeDialog}
        onSubmit={handleExpenseSubmit}
      />
      <RefundFormDialog
        open={activeDialog === 'refund'}
        mode={editingTransaction?.type === 'refund' ? 'edit' : 'create'}
        initialValues={refundInitialValues}
        accountOptions={accountOptions}
        categories={categories ?? []}
        tags={tags ?? []}
        onClose={closeDialog}
        onSubmit={handleRefundSubmit}
      />
      <AdjustmentFormDialog
        open={activeDialog === 'adjustment'}
        mode={editingTransaction?.type === 'adjustment' ? 'edit' : 'create'}
        initialValues={adjustmentInitialValues}
        accountOptions={accountOptions}
        tags={tags ?? []}
        onClose={closeDialog}
        onSubmit={handleAdjustmentSubmit}
      />
      <TransferFormDialog
        open={activeDialog === 'transfer'}
        mode={editingTransaction?.type === 'transfer' ? 'edit' : 'create'}
        initialValues={transferInitialValues}
        accountOptions={accountOptions}
        tags={tags ?? []}
        onClose={closeDialog}
        onSubmit={handleTransferSubmit}
      />
    </Box>
  );
}
