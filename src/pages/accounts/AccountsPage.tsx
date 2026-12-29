import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import Paper from '@mui/material/Paper';
import { RecordList } from '../../components/common/RecordList';
import { SummaryLine, type SummaryItem } from '../../components/common/SummaryLine';
import { accountTypeMeta } from '../../config/accountTypes';
import { PageHeader } from '../../components/common/PageHeader';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { CurrencyText } from '../../components/common/CurrencyText';
import { AccountCard } from '../../components/accounts/AccountCard';
import { AccountFormDialog } from '../../components/accounts/AccountFormDialog';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useConfirm } from '../../context/ConfirmDialogContext';
import {
  createAccount,
  deleteAccount,
  subscribeToAccounts,
  updateAccount,
} from '../../services/accountService';
import { sumBalancesByCurrency } from '../../utils/accountFormatting';
import { getCreditCardProgress } from '../../utils/creditCardCalculations';
import { toMajorUnits } from '../../utils/money';
import type { AccountFormValues, AccountSubmitValues } from '../../schemas/accountSchemas';
import type { Account, AccountType } from '../../types/account';
import { getActionErrorMessage } from '../../utils/errorMessages';

const CASH_TYPES: AccountType[] = ['bank', 'savings', 'cash', 'wallet'];

const ACCOUNT_GROUPS = [
  { label: 'Bank and cash', includes: (account: Account) => CASH_TYPES.includes(account.type) },
  { label: 'Credit cards', includes: (account: Account) => account.type === 'credit_card' },
  { label: 'Investments', includes: (account: Account) => account.type === 'investment' },
  { label: 'Other', includes: (account: Account) => account.type === 'other' },
];

function getAccountSearchText(account: Account): string {
  return [account.name, account.institution, accountTypeMeta[account.type].label, account.accountNumber].join(' ');
}

export function AccountsPage() {
  const { user, profile } = useAuth();
  const { success, error: notifyError } = useNotification();
  const confirm = useConfirm();

  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  useEffect(() => {
    if (!user) return;
    setAccounts(null);
    setLoadError(null);
    const unsubscribe = subscribeToAccounts(
      user.uid,
      (data) => setAccounts(data),
      (error) => setLoadError(error),
    );
    return unsubscribe;
    // reloadKey lets the "Try again" button force a fresh subscription.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, reloadKey]);

  const totalsByCurrency = useMemo(
    () => sumBalancesByCurrency(accounts ?? []),
    [accounts],
  );

  // Credit cards already contribute their (negative-when-owing) balance to
  // totalsByCurrency above like any other account; these are an additional,
  // clarifying view specifically for card debt/available credit, only
  // shown when at least one credit card has a credit limit set.
  const creditCardTotals = useMemo(() => {
    const cards = (accounts ?? []).filter(
      (account) => account.type === 'credit_card' && account.creditLimit,
    );
    return cards.reduce(
      (acc, account) => {
        const progress = getCreditCardProgress(account);
        return {
          debt: acc.debt + progress.debt,
          available: acc.available + progress.availableCredit,
          count: acc.count + 1,
        };
      },
      { debt: 0, available: 0, count: 0 },
    );
  }, [accounts]);

  const openCreateDialog = () => {
    setEditingAccount(null);
    setDialogOpen(true);
  };

  const openEditDialog = (account: Account) => {
    setEditingAccount(account);
    setDialogOpen(true);
  };

  const closeDialog = () => setDialogOpen(false);

  const handleSubmit = async (values: AccountSubmitValues) => {
    if (!user) return;
    if (editingAccount) {
      await updateAccount(editingAccount.id, {
        name: values.name,
        type: values.type,
        institution: values.institution,
        accountNumber: values.accountNumber,
        currency: values.currency,
        status: values.status,
        notes: values.notes,
        creditLimit: values.creditLimit,
        statementDay: values.statementDay,
        paymentDueDay: values.paymentDueDay,
      });
      success('Account updated');
    } else {
      await createAccount(user.uid, {
        name: values.name,
        type: values.type,
        institution: values.institution,
        accountNumber: values.accountNumber,
        openingBalance: values.openingBalance,
        currency: values.currency,
        status: values.status,
        notes: values.notes,
        creditLimit: values.creditLimit,
        statementDay: values.statementDay,
        paymentDueDay: values.paymentDueDay,
      });
      success('Account added');
    }
    setDialogOpen(false);
  };

  const handleDelete = async (account: Account) => {
    const confirmed = await confirm({
      title: `Delete account “${account.name}”?`,
      message: 'The account and its balance are removed for good. Transactions recorded against it stay in your history.',
      confirmLabel: 'Delete account',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteAccount(account.id);
      success('Account deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete account. Check your connection and try again.'));
    }
  };

  const initialFormValues: AccountFormValues | undefined = editingAccount
    ? {
        name: editingAccount.name,
        type: editingAccount.type,
        institution: editingAccount.institution,
        accountNumber: editingAccount.accountNumber,
        openingBalance: toMajorUnits(editingAccount.openingBalance),
        currency: editingAccount.currency,
        status: editingAccount.status,
        notes: editingAccount.notes,
        creditLimit:
          editingAccount.creditLimit == null ? 0 : toMajorUnits(editingAccount.creditLimit),
        statementDay: editingAccount.statementDay ?? 1,
        paymentDueDay: editingAccount.paymentDueDay ?? 1,
      }
    : undefined;

  const currency = profile?.currency ?? 'INR';

  const summary: SummaryItem[] = [
    ...Object.entries(totalsByCurrency).map(([balanceCurrency, total]) => ({
      label: Object.keys(totalsByCurrency).length > 1 ? `Total balance (${balanceCurrency})` : 'Total balance',
      value: <CurrencyText amount={total} currency={balanceCurrency} />,
    })),
    ...(creditCardTotals.count > 0
      ? [
          { label: 'Card debt', value: <CurrencyText amount={creditCardTotals.debt} currency={currency} /> },
          { label: 'Available credit', value: <CurrencyText amount={creditCardTotals.available} currency={currency} /> },
        ]
      : []),
  ];

  return (
    <Box>
      <PageHeader
        title="Accounts"
        subtitle="Bank accounts, cash, cards and investments, with what each one holds today."
        actions={
          <Button variant="contained" startIcon={<AddOutlinedIcon />} onClick={openCreateDialog}>
            Add account
          </Button>
        }
        meta={summary.length > 0 ? <SummaryLine items={summary} /> : undefined}
      />

      {loadError && <ErrorState error={loadError} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!loadError && accounts === null && <LoadingState message="Loading accounts" />}

      {!loadError && accounts !== null && accounts.length === 0 && (
        <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
          <EmptyState
            icon={<AccountBalanceWalletOutlinedIcon fontSize="inherit" />}
            title="No accounts yet"
            description="Add a bank account, card or cash wallet. Every transaction belongs to one, and balances update as you log."
            actionLabel="Add account"
            onAction={openCreateDialog}
          />
        </Paper>
      )}

      {!loadError && accounts !== null && accounts.length > 0 && (
        <RecordList
          items={accounts}
          getKey={(account) => account.id}
          getSearchText={getAccountSearchText}
          searchLabel="Search accounts"
          noun="accounts"
          groups={ACCOUNT_GROUPS}
          renderItem={(account) => (
            <AccountCard account={account} onEdit={openEditDialog} onDelete={handleDelete} />
          )}
        />
      )}

      <AccountFormDialog
        open={dialogOpen}
        mode={editingAccount ? 'edit' : 'create'}
        initialValues={initialFormValues}
        defaultCurrency={profile?.currency}
        onClose={closeDialog}
        onSubmit={handleSubmit}
      />
    </Box>
  );
}
