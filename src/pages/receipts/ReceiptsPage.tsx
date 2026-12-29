import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ReceiptOutlinedIcon from '@mui/icons-material/ReceiptOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import Paper from '@mui/material/Paper';
import { RecordList } from '../../components/common/RecordList';
import { SummaryLine } from '../../components/common/SummaryLine';
import { PageHeader } from '../../components/common/PageHeader';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { CurrencyText } from '../../components/common/CurrencyText';
import { ReceiptCard } from '../../components/receipts/ReceiptCard';
import { ReceiptFormDialog } from '../../components/receipts/ReceiptFormDialog';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useConfirm } from '../../context/ConfirmDialogContext';
import { useTransactions } from '../../hooks/useTransactions';
import {
  createReceiptWithFile,
  deleteReceipt,
  subscribeToReceipts,
  updateReceipt,
} from '../../services/receiptService';
import { parseDateOnly } from '../../utils/formatDate';
import { toMajorUnits } from '../../utils/money';
import type { ReceiptFormValues } from '../../schemas/receiptSchemas';
import type { Receipt } from '../../types/receipt';
import type { Transaction } from '../../types/transaction';
import { getActionErrorMessage } from '../../utils/errorMessages';

export function ReceiptsPage() {
  const { user, profile } = useAuth();
  const { success, error: notifyError } = useNotification();
  const confirm = useConfirm();
  const { transactions } = useTransactions();

  const [receipts, setReceipts] = useState<Receipt[] | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingReceipt, setEditingReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    if (!user) return;
    setReceipts(null);
    setLoadError(null);
    const unsubscribe = subscribeToReceipts(
      user.uid,
      (data) => setReceipts(data),
      (error) => setLoadError(error),
    );
    return unsubscribe;
    // reloadKey lets the "Try again" button force a fresh subscription.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, reloadKey]);

  const transactionsById = useMemo(() => {
    const map = new Map<string, Transaction>();
    (transactions ?? []).forEach((t) => map.set(t.id, t));
    return map;
  }, [transactions]);

  const totals = useMemo(() => {
    if (!receipts) return { count: 0, amount: 0, linked: 0 };
    return receipts.reduce(
      (acc, receipt) => ({
        count: acc.count + 1,
        amount: acc.amount + receipt.amount,
        linked: acc.linked + (receipt.transactionId ? 1 : 0),
      }),
      { count: 0, amount: 0, linked: 0 },
    );
  }, [receipts]);

  const openCreateDialog = () => {
    setEditingReceipt(null);
    setDialogOpen(true);
  };

  const openEditDialog = (receipt: Receipt) => {
    setEditingReceipt(receipt);
    setDialogOpen(true);
  };

  const closeDialog = () => setDialogOpen(false);

  const handleSubmit = async (values: ReceiptFormValues, file: File | null) => {
    if (!user) return;
    if (editingReceipt) {
      await updateReceipt(editingReceipt.id, values);
      success('Receipt updated');
    } else {
      // file is guaranteed non-null here — ReceiptFormDialog itself
      // refuses to submit a create without one. `createReceiptWithFile`
      // cleans up the uploaded file if the Firestore write that follows
      // it fails, so this doesn't leave an orphaned Storage object behind.
      await createReceiptWithFile(user.uid, values, file as File);
      success('Receipt added');
    }
    setDialogOpen(false);
  };

  const handleDelete = async (receipt: Receipt) => {
    const confirmed = await confirm({
      title: `Delete receipt from “${receipt.merchant}”?`,
      message: 'The receipt and its file are removed for good. This can’t be undone.',
      confirmLabel: 'Delete receipt',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteReceipt(receipt.id, receipt.storagePath);
      success('Receipt deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete receipt. Check your connection and try again.'));
    }
  };

  const initialFormValues: ReceiptFormValues | undefined = editingReceipt
    ? {
        merchant: editingReceipt.merchant,
        amount: toMajorUnits(editingReceipt.amount),
        date: editingReceipt.date ? parseDateOnly(editingReceipt.date) : new Date(),
        notes: editingReceipt.notes,
        transactionId: editingReceipt.transactionId ?? '',
      }
    : undefined;

  const currency = profile?.currency ?? 'INR';

  return (
    <Box>
      <PageHeader
        title="Receipts"
        subtitle="Photos and PDFs of receipts, linked to the transactions they back up."
        actions={
          <Button variant="contained" startIcon={<AddOutlinedIcon />} onClick={openCreateDialog}>
            Add receipt
          </Button>
        }
        meta={
          receipts !== null && receipts.length > 0 ? (
            <SummaryLine
              items={[
                { label: 'Total amount', value: <CurrencyText amount={totals.amount} currency={currency} /> },
                { label: 'Linked to transactions', value: `${totals.linked} / ${totals.count}` },
              ]}
            />
          ) : undefined
        }
      />

      {loadError && <ErrorState error={loadError} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!loadError && receipts === null && <LoadingState message="Loading receipts" />}

      {!loadError && receipts !== null && receipts.length === 0 && (
        <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
          <EmptyState
            icon={<ReceiptOutlinedIcon fontSize="inherit" />}
            title="No receipts yet"
            description="Upload a photo or PDF so it’s there when you need to return something or claim it back."
            actionLabel="Add receipt"
            onAction={openCreateDialog}
          />
        </Paper>
      )}

      {!loadError && receipts !== null && receipts.length > 0 && (
        <RecordList
          items={receipts}
          getKey={(receipt) => receipt.id}
          getSearchText={(receipt) => `${receipt.merchant} ${receipt.notes} ${receipt.fileName}`}
          searchLabel="Search receipts"
          noun="receipts"
          layout="grid"
          renderItem={(receipt) => (
            <ReceiptCard
              receipt={receipt}
              linkedTransaction={
                receipt.transactionId ? (transactionsById.get(receipt.transactionId) ?? null) : null
              }
              currency={currency}
              onEdit={openEditDialog}
              onDelete={handleDelete}
            />
          )}
        />
      )}

      <ReceiptFormDialog
        open={dialogOpen}
        mode={editingReceipt ? 'edit' : 'create'}
        initialValues={initialFormValues}
        existingFileName={editingReceipt?.fileName}
        transactions={transactions ?? []}
        onClose={closeDialog}
        onSubmit={handleSubmit}
      />
    </Box>
  );
}
