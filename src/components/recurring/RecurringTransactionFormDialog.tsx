import { useMemo, useState } from 'react';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { useFormDraft } from '../../hooks/useFormDraft';
import { FormTextField } from '../common/form/FormTextField';
import { FormSelect, type FormSelectOption } from '../common/form/FormSelect';
import { FormDatePicker } from '../common/form/FormDatePicker';
import { FormSwitch } from '../common/form/FormSwitch';
import {
  recurringTransactionFormSchema,
  defaultRecurringTransactionFormValues,
  type RecurringTransactionFormValues,
} from '../../schemas/recurringTransactionSchemas';
import { recurringFrequencyOptions } from '../../config/recurringFrequencies';
import { incomeCategoryOptions } from '../../config/incomeCategories';
import { paymentMethodOptions } from '../../config/paymentMethods';
import { getSubcategoryOptionsFor, toCategoryOptions } from '../../utils/expenseCategoryLookup';
import type { ExpenseCategoryRecord } from '../../types/category';
import { getActionErrorMessage } from '../../utils/errorMessages';
import { withStartingAccount } from '../../utils/startingAccount';

const typeOptions: FormSelectOption[] = [
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
];

interface RecurringTransactionFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialValues?: RecurringTransactionFormValues;
  accountOptions: FormSelectOption[];
  categories: ExpenseCategoryRecord[];
  /** Keeps an unfinished new rule under this name. Subscriptions use their
   * own, so the two pages don't restore each other's entries. */
  draftId?: string;
  /** What this entry is called on the page that opened it. */
  noun?: 'recurring rule' | 'subscription';
  onClose: () => void;
  onSubmit: (values: RecurringTransactionFormValues) => Promise<void>;
}

export function RecurringTransactionFormDialog({
  open,
  mode,
  initialValues,
  accountOptions,
  categories,
  draftId = 'recurring',
  noun = 'recurring rule',
  onClose,
  onSubmit,
}: RecurringTransactionFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <RecurringTransactionFormFields
          mode={mode}
          initialValues={initialValues}
          accountOptions={accountOptions}
          categories={categories}
          draftId={draftId}
          noun={noun}
          onSubmit={onSubmit}
        />
      )}
    </SlideOver>
  );
}

type RecurringTransactionFormFieldsProps = Omit<RecurringTransactionFormDialogProps, 'open' | 'onClose'>;

function RecurringTransactionFormFields({
  mode,
  initialValues,
  accountOptions,
  categories,
  draftId = 'recurring',
  noun = 'recurring rule',
  onSubmit,
}: RecurringTransactionFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const expenseCategoryOptions = useMemo(() => toCategoryOptions(categories), [categories]);

  const form = useForm<RecurringTransactionFormValues>({
    mode: 'onTouched',
    // See the matching comment in ExpenseFormDialog.tsx — zod v4's
    // z.coerce.number() has an `unknown` input type that doesn't quite fit
    // a plain Resolver<RecurringTransactionFormValues>. The coercion still
    // happens correctly at runtime.
    resolver: zodResolver(recurringTransactionFormSchema) as Resolver<RecurringTransactionFormValues>,
    defaultValues: withStartingAccount(
      initialValues ?? { ...defaultRecurringTransactionFormValues, category: categories[0]?.slug ?? '' },
      mode,
      accountOptions,
    ),
  });
  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = form;
  const draft = useFormDraft(form, mode === 'create' ? draftId : null);

  const type = useWatch({ control, name: 'type' });
  const neverEnds = useWatch({ control, name: 'neverEnds' });
  const selectedCategory = useWatch({ control, name: 'category' });
  const subcategoryOptions = useMemo(
    () => getSubcategoryOptionsFor(categories, selectedCategory),
    [categories, selectedCategory],
  );

  const submit = async (values: RecurringTransactionFormValues) => {
    setFormError(null);
    try {
      // `endDate` only means something when `neverEnds` is false — clear it
      // here rather than trusting whatever a previously-checked "Custom
      // range"-style picker still holds, same defensive clearing
      // `budgetService.ts`'s `toFirestoreFields` does for a budget's unused
      // scope side.
      await onSubmit({ ...values, endDate: values.neverEnds ? null : values.endDate });
      draft.clear();
    } catch (error) {
      setFormError(getActionErrorMessage(error));
    }
  };

  return (
    <SlideOverForm
      title={mode === 'create' ? `Add ${noun}` : `Edit ${noun}`}
      formId="recurring-transaction-form"
      submitLabel={mode === 'create' ? `Add ${noun}` : 'Save changes'}
      submitting={isSubmitting}
      error={formError}
      draft={draft}
      onSubmit={handleSubmit(submit)}
    >
      <FormSelect
        name="type"
        control={control}
        label="Type"
        options={typeOptions}
        disabled={mode === 'edit'}
        onValueChange={() => setValue('category', '')}
      />
      {mode === 'edit' && (
        <Alert severity="info" variant="outlined">
          The type is fixed once a rule exists. To change it, delete this rule and add a new one.
        </Alert>
      )}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <FormTextField name="amount" control={control} label="Amount" type="number" autoFocus />
        <FormSelect
          name="frequency"
          control={control}
          label="Frequency"
          options={recurringFrequencyOptions}
        />
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <FormDatePicker name="startDate" control={control} label="Start date" />
        {!neverEnds && <FormDatePicker name="endDate" control={control} label="End date" />}
      </Stack>
      <FormSwitch
        name="neverEnds"
        control={control}
        label="Repeats indefinitely"
        helperText="Turn off to set an end date."
      />

      <FormSelect name="accountId" control={control} label="Account" options={accountOptions} />

      {type === 'income' ? (
        <>
          <FormSelect
            name="category"
            control={control}
            label="Category"
            options={incomeCategoryOptions}
          />
          <FormTextField
            name="source"
            control={control}
            label="Source (optional)"
            placeholder="e.g. Acme Corp, a tenant's name"
          />
        </>
      ) : (
        <>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <FormSelect
              name="category"
              control={control}
              label="Category"
              options={expenseCategoryOptions}
              onValueChange={() => setValue('subcategory', '')}
            />
            <FormSelect
              name="subcategory"
              control={control}
              label="Subcategory (optional)"
              options={subcategoryOptions}
              disabled={subcategoryOptions.length === 0}
            />
          </Stack>
          <FormTextField
            name="merchant"
            control={control}
            label="Merchant (optional)"
            placeholder="e.g. Netflix, the landlord's name"
          />
          <FormSelect
            name="paymentMethod"
            control={control}
            label="Payment method"
            options={paymentMethodOptions}
          />
          <FormSwitch
            name="isSubscription"
            control={control}
            label="This is a subscription"
            helperText="Also lists it on the Subscriptions page. Leave off for rent or loan payments."
          />
        </>
      )}

      <FormTextField name="description" control={control} label="Description (optional)" />
      <FormTextField name="notes" control={control} label="Notes (optional)" multiline minRows={2} />
    </SlideOverForm>
  );
}
