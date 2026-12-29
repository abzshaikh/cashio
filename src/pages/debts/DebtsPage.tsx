import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import RequestQuoteOutlinedIcon from '@mui/icons-material/RequestQuoteOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import Paper from '@mui/material/Paper';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { RecordList } from '../../components/common/RecordList';
import { SummaryLine } from '../../components/common/SummaryLine';
import { debtCategoryMeta } from '../../config/debtCategories';
import { PageHeader } from '../../components/common/PageHeader';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { CurrencyText } from '../../components/common/CurrencyText';
import { DebtCard } from '../../components/debts/DebtCard';
import { DebtFormDialog } from '../../components/debts/DebtFormDialog';
import { PaymentFormDialog } from '../../components/debts/PaymentFormDialog';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useConfirm } from '../../context/ConfirmDialogContext';
import {
  createDebt,
  createDebtPayment,
  deleteDebt,
  deleteDebtPayment,
  subscribeToDebtPayments,
  subscribeToDebts,
  updateDebt,
} from '../../services/debtService';
import { getDebtProgress } from '../../utils/debtCalculations';
import { parseDateOnly } from '../../utils/formatDate';
import { toMajorUnits } from '../../utils/money';
import type { DebtFormValues } from '../../schemas/debtSchemas';
import type { DebtPaymentFormValues } from '../../schemas/debtPaymentSchemas';
import type { Debt } from '../../types/debt';
import type { DebtPayment } from '../../types/debtPayment';
import { getActionErrorMessage } from '../../utils/errorMessages';

export function DebtsPage() {
  const { user, profile } = useAuth();
  const { success, error: notifyError } = useNotification();
  const confirm = useConfirm();

  const [debts, setDebts] = useState<Debt[] | null>(null);
  const [payments, setPayments] = useState<DebtPayment[] | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [debtDialogOpen, setDebtDialogOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [paymentDebt, setPaymentDebt] = useState<Debt | null>(null);

  useEffect(() => {
    if (!user) return;
    setDebts(null);
    setPayments(null);
    setLoadError(null);

    const unsubscribeDebts = subscribeToDebts(
      user.uid,
      (data) => setDebts(data),
      (error) => setLoadError(error),
    );
    const unsubscribePayments = subscribeToDebtPayments(
      user.uid,
      (data) => setPayments(data),
      (error) => setLoadError(error),
    );
    return () => {
      unsubscribeDebts();
      unsubscribePayments();
    };
    // reloadKey lets the "Try again" button force a fresh subscription.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, reloadKey]);

  const totals = useMemo(() => {
    if (!debts) return { outstanding: 0, original: 0, paidOff: 0 };
    return debts.reduce(
      (acc, debt) => {
        const progress = getDebtProgress(debt, payments ?? []);
        return {
          outstanding: acc.outstanding + progress.outstandingAmount,
          original: acc.original + debt.originalAmount,
          paidOff: acc.paidOff + (progress.isPaidOff ? 1 : 0),
        };
      },
      { outstanding: 0, original: 0, paidOff: 0 },
    );
  }, [debts, payments]);

  const openCreateDialog = () => {
    setEditingDebt(null);
    setDebtDialogOpen(true);
  };

  const openEditDialog = (debt: Debt) => {
    setEditingDebt(debt);
    setDebtDialogOpen(true);
  };

  const closeDebtDialog = () => setDebtDialogOpen(false);

  const handleSubmitDebt = async (values: DebtFormValues) => {
    if (!user) return;
    if (editingDebt) {
      await updateDebt(editingDebt.id, values);
      success('Debt updated');
    } else {
      await createDebt(user.uid, values);
      success('Debt added');
    }
    setDebtDialogOpen(false);
  };

  const handleDeleteDebt = async (debt: Debt) => {
    if (!user) return;
    const confirmed = await confirm({
      title: `Delete debt “${debt.lender}”?`,
      message: 'The debt and every payment recorded against it are removed for good.',
      confirmLabel: 'Delete debt',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteDebt(user.uid, debt.id);
      success('Debt deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete debt. Check your connection and try again.'));
    }
  };

  const handleSubmitPayment = async (values: DebtPaymentFormValues) => {
    if (!user || !paymentDebt) return;
    await createDebtPayment(user.uid, { ...values, debtId: paymentDebt.id });
    success('Payment recorded');
    setPaymentDebt(null);
  };

  const handleDeletePayment = async (payment: DebtPayment) => {
    const confirmed = await confirm({
      title: `Delete payment of ${formatCurrency(payment.amount, { currency: profile?.currency })} on ${formatDate(payment.date)}?`,
      message: 'The amount goes back onto what you owe. This can’t be undone.',
      confirmLabel: 'Delete payment',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteDebtPayment(payment.id);
      success('Payment deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete payment. Check your connection and try again.'));
    }
  };

  const initialFormValues: DebtFormValues | undefined = editingDebt
    ? {
        lender: editingDebt.lender,
        category: editingDebt.category,
        originalAmount: toMajorUnits(editingDebt.originalAmount),
        interestRate: editingDebt.interestRate,
        minimumPayment: toMajorUnits(editingDebt.minimumPayment),
        paymentDueDay: editingDebt.paymentDueDay,
        startDate: editingDebt.startDate ? parseDateOnly(editingDebt.startDate) : new Date(),
        hasEndDate: editingDebt.endDate !== null,
        endDate: editingDebt.endDate ? parseDateOnly(editingDebt.endDate) : null,
        notes: editingDebt.notes,
      }
    : undefined;

  const currency = profile?.currency ?? 'INR';

  const isLoaded = debts !== null && payments !== null;

  return (
    <Box>
      <PageHeader
        title="Debts"
        subtitle="What you owe, who to, and how much of each is paid off."
        actions={
          <Button variant="contained" startIcon={<AddOutlinedIcon />} onClick={openCreateDialog}>
            Add debt
          </Button>
        }
        meta={
          isLoaded && debts.length > 0 ? (
            <SummaryLine
              items={[
                { label: 'Total outstanding', value: <CurrencyText amount={totals.outstanding} currency={currency} /> },
                { label: 'Total original amount', value: <CurrencyText amount={totals.original} currency={currency} /> },
                { label: 'Debts paid off', value: `${totals.paidOff} / ${debts.length}` },
              ]}
            />
          ) : undefined
        }
      />

      {loadError && <ErrorState error={loadError} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!loadError && !isLoaded && <LoadingState message="Loading debts" />}

      {!loadError && isLoaded && debts.length === 0 && (
        <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
          <EmptyState
            icon={<RequestQuoteOutlinedIcon fontSize="inherit" />}
            title="No debts yet"
            description="Add a loan or money you’ve borrowed, then record payments to watch the balance come down."
            actionLabel="Add debt"
            onAction={openCreateDialog}
          />
        </Paper>
      )}

      {!loadError && isLoaded && debts.length > 0 && (
        <RecordList
          items={debts}
          getKey={(debt) => debt.id}
          getSearchText={(debt) => `${debt.lender} ${debtCategoryMeta[debt.category]?.label ?? ''} ${debt.notes}`}
          searchLabel="Search debts"
          noun="debts"
          renderItem={(debt) => (
            <DebtCard
              debt={debt}
              payments={payments}
              currency={currency}
              onEdit={openEditDialog}
              onDelete={handleDeleteDebt}
              onAddPayment={setPaymentDebt}
              onDeletePayment={handleDeletePayment}
            />
          )}
        />
      )}

      <DebtFormDialog
        open={debtDialogOpen}
        mode={editingDebt ? 'edit' : 'create'}
        initialValues={initialFormValues}
        onClose={closeDebtDialog}
        onSubmit={handleSubmitDebt}
      />

      <PaymentFormDialog
        open={paymentDebt !== null}
        lenderName={paymentDebt?.lender ?? ''}
        onClose={() => setPaymentDebt(null)}
        onSubmit={handleSubmitPayment}
      />
    </Box>
  );
}
