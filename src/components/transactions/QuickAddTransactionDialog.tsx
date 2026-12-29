import { useMemo, useState } from 'react';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Stack from '@mui/material/Stack';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import ToggleButton from '@mui/material/ToggleButton';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { useFormDraft } from '../../hooks/useFormDraft';
import { FormTextField } from '../common/form/FormTextField';
import { FormSelect, type FormSelectOption } from '../common/form/FormSelect';
import { FormDatePicker } from '../common/form/FormDatePicker';
import {
  quickAddFormSchema,
  defaultQuickAddFormValues,
  type QuickAddFormValues,
} from '../../schemas/quickAddSchemas';
import { toCategoryOptions } from '../../utils/expenseCategoryLookup';
import { incomeCategoryOptions } from '../../config/incomeCategories';
import { resolveLiveDefaultId } from '../../utils/userSettingsDefaults';
import type { ExpenseFormValues } from '../../schemas/expenseSchemas';
import type { IncomeFormValues } from '../../schemas/incomeSchemas';
import type { IncomeCategory } from '../../types/transaction';
import type { ExpenseCategoryRecord } from '../../types/category';
import { pickAccountId, rememberLastAccount } from '../../utils/localMemory';
import { getActionErrorMessage } from '../../utils/errorMessages';

interface QuickAddTransactionDialogProps {
  open: boolean;
  accountOptions: FormSelectOption[];
  expenseCategories: ExpenseCategoryRecord[];
  /** Phase 36 settings — pre-fill, but only ever for Expense (Income has
   * its own fixed category enum, not a Phase 6 expense-category slug —
   * same reasoning `TransactionsPage`'s own pre-fill already follows). */
  defaultAccountId: string | null;
  defaultExpenseCategoryId: string | null;
  onClose: () => void;
  onSubmitExpense: (values: ExpenseFormValues) => Promise<void>;
  onSubmitIncome: (values: IncomeFormValues) => Promise<void>;
}

export function QuickAddTransactionDialog({
  open,
  accountOptions,
  expenseCategories,
  defaultAccountId,
  defaultExpenseCategoryId,
  onClose,
  onSubmitExpense,
  onSubmitIncome,
}: QuickAddTransactionDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <QuickAddFormFields
          accountOptions={accountOptions}
          expenseCategories={expenseCategories}
          defaultAccountId={defaultAccountId}
          defaultExpenseCategoryId={defaultExpenseCategoryId}
          onSubmitExpense={onSubmitExpense}
          onSubmitIncome={onSubmitIncome}
        />
      )}
    </SlideOver>
  );
}

type QuickAddFormFieldsProps = Omit<QuickAddTransactionDialogProps, 'open' | 'onClose'>;

function QuickAddFormFields({
  accountOptions,
  expenseCategories,
  defaultAccountId,
  defaultExpenseCategoryId,
  onSubmitExpense,
  onSubmitIncome,
}: QuickAddFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const expenseCategoryOptions = useMemo(() => toCategoryOptions(expenseCategories), [expenseCategories]);
  const firstExpenseCategory = expenseCategories[0]?.slug ?? '';

  // Both defaults come straight from Settings and can point at an account or
  // category that has since been deleted, so each is checked against what's
  // actually selectable before being used.
  const startingAccountId = useMemo(
    () => pickAccountId(defaultAccountId, accountOptions.map((option) => option.value)),
    [defaultAccountId, accountOptions],
  );
  const liveDefaultExpenseCategoryId = useMemo(
    () => resolveLiveDefaultId(defaultExpenseCategoryId, new Set(expenseCategories.map((c) => c.slug))),
    [defaultExpenseCategoryId, expenseCategories],
  );

  const form = useForm<QuickAddFormValues>({
    mode: 'onTouched',
    // See the matching comment in BudgetFormDialog.tsx/ExpenseFormDialog.tsx
    // — zod v4's z.coerce.number() has an `unknown` input type that doesn't
    // quite fit a plain Resolver<QuickAddFormValues>. The coercion still
    // happens correctly at runtime.
    resolver: zodResolver(quickAddFormSchema) as Resolver<QuickAddFormValues>,
    defaultValues: {
      ...defaultQuickAddFormValues,
      accountId: startingAccountId,
      category: liveDefaultExpenseCategoryId ?? firstExpenseCategory,
    },
  });
  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = form;
  const draft = useFormDraft(form, 'quick-add');

  const type = useWatch({ control, name: 'type' });
  const categoryOptions = type === 'expense' ? expenseCategoryOptions : incomeCategoryOptions;

  // Switching type invalidates whatever category was selected under the
  // other one (an expense-category slug means nothing as an income
  // category and vice versa) — reset it right in this change handler, the
  // same "handle it where the causing event fires, not in a useEffect
  // watching the field" pattern `ExpenseFormDialog`'s own category/
  // subcategory reset already uses.
  const handleTypeChange = (_: unknown, next: 'expense' | 'income' | null) => {
    if (!next) return;
    setValue('type', next);
    setValue('category', next === 'expense' ? (liveDefaultExpenseCategoryId ?? firstExpenseCategory) : 'salary');
  };

  const submit = async (values: QuickAddFormValues) => {
    setFormError(null);
    try {
      if (values.type === 'expense') {
        await onSubmitExpense({
          amount: values.amount,
          date: values.date,
          accountId: values.accountId,
          category: values.category,
          subcategory: '',
          merchant: '',
          paymentMethod: 'cash',
          description: values.description,
          notes: '',
          tags: [],
        });
      } else {
        await onSubmitIncome({
          amount: values.amount,
          date: values.date,
          accountId: values.accountId,
          category: values.category as IncomeCategory,
          source: '',
          description: values.description,
          notes: '',
          isRecurring: false,
          tags: [],
        });
      }
      draft.clear();
      rememberLastAccount(values.accountId);
    } catch (error) {
      setFormError(getActionErrorMessage(error));
    }
  };

  return (
    <SlideOverForm
      title="Add transaction"
      formId="quick-add-form"
      submitLabel={type === 'expense' ? 'Add expense' : 'Add income'}
      submitting={isSubmitting}
      error={formError}
      draft={draft}
      onSubmit={handleSubmit(submit)}
    >
      <ToggleButtonGroup value={type} exclusive fullWidth aria-label="Type" onChange={handleTypeChange}>
        <ToggleButton value="expense">Expense</ToggleButton>
        <ToggleButton value="income">Income</ToggleButton>
      </ToggleButtonGroup>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <FormTextField name="amount" control={control} label="Amount" type="number" autoFocus />
        <FormDatePicker name="date" control={control} label="Date" />
      </Stack>
      <FormSelect name="accountId" control={control} label="Account" options={accountOptions} />
      <FormSelect
        name="category"
        control={control}
        label={type === 'expense' ? 'Category' : 'Income category'}
        options={categoryOptions}
      />
      <FormTextField name="description" control={control} label="Description (optional)" />
    </SlideOverForm>
  );
}
