import { useMemo, useState } from 'react';
import Button from '@mui/material/Button';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import { IconAction } from '../common/IconAction';
import { QuickAddTransactionDialog } from '../transactions/QuickAddTransactionDialog';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useNotification } from '../../context/NotificationContext';
import { useAccounts } from '../../hooks/useAccounts';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import { createExpenseTransaction, createIncomeTransaction } from '../../services/transactionService';
import type { ExpenseFormValues } from '../../schemas/expenseSchemas';
import type { IncomeFormValues } from '../../schemas/incomeSchemas';

interface QuickAddButtonProps {
  /** Icon only, for the phone top bar. */
  compact?: boolean;
}

/**
 * Logs an income or expense from any page. Lives in the app chrome, so it's
 * always in the same place and never floats over a figure or a row action.
 *
 * It writes through the same services as the full forms on the Transactions
 * page, with defaults for the fields the short form leaves out. A failed
 * write shows inside the panel; a successful one gets a toast.
 */
export function QuickAddButton({ compact = false }: QuickAddButtonProps) {
  const { user } = useAuth();
  const { settings } = useSettings();
  const { success } = useNotification();
  const { accounts } = useAccounts();
  const { categories } = useExpenseCategories();
  const [open, setOpen] = useState(false);

  const accountOptions = useMemo(
    () => (accounts ?? []).map((account) => ({ value: account.id, label: account.name })),
    [accounts],
  );

  if (!user) return null;

  const handleSubmitExpense = async (values: ExpenseFormValues) => {
    await createExpenseTransaction(user.uid, values);
    success('Expense added');
    setOpen(false);
  };

  const handleSubmitIncome = async (values: IncomeFormValues) => {
    await createIncomeTransaction(user.uid, values);
    success('Income added');
    setOpen(false);
  };

  return (
    <>
      {compact ? (
        <IconAction label="Add transaction" color="primary" onClick={() => setOpen(true)}>
          <AddOutlinedIcon />
        </IconAction>
      ) : (
        <Button variant="outlined" fullWidth startIcon={<AddOutlinedIcon />} onClick={() => setOpen(true)}>
          Add transaction
        </Button>
      )}
      <QuickAddTransactionDialog
        open={open}
        accountOptions={accountOptions}
        expenseCategories={categories ?? []}
        defaultAccountId={settings.defaultAccountId}
        defaultExpenseCategoryId={settings.defaultCategoryId}
        onClose={() => setOpen(false)}
        onSubmitExpense={handleSubmitExpense}
        onSubmitIncome={handleSubmitIncome}
      />
    </>
  );
}
