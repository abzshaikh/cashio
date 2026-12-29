import { useMemo, useState } from 'react';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Stack from '@mui/material/Stack';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { useFormDraft } from '../../hooks/useFormDraft';
import { FormTextField } from '../common/form/FormTextField';
import { FormSelect, type FormSelectOption } from '../common/form/FormSelect';
import { FormDatePicker } from '../common/form/FormDatePicker';
import { FormTagsInput } from '../common/form/FormTagsInput';
import {
  expenseFormSchema,
  defaultExpenseFormValues,
  type ExpenseFormValues,
} from '../../schemas/expenseSchemas';
import { getSubcategoryOptionsFor, toCategoryOptions } from '../../utils/expenseCategoryLookup';
import { toTagOptions } from '../../utils/tagLookup';
import { paymentMethodOptions } from '../../config/paymentMethods';
import type { ExpenseCategoryRecord } from '../../types/category';
import type { Tag } from '../../types/tag';
import { getActionErrorMessage } from '../../utils/errorMessages';
import { withStartingAccount } from '../../utils/startingAccount';
import { rememberLastAccount } from '../../utils/localMemory';

interface ExpenseFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialValues?: ExpenseFormValues;
  accountOptions: FormSelectOption[];
  categories: ExpenseCategoryRecord[];
  tags: Tag[];
  onClose: () => void;
  onSubmit: (values: ExpenseFormValues) => Promise<void>;
}

export function ExpenseFormDialog({
  open,
  mode,
  initialValues,
  accountOptions,
  categories,
  tags,
  onClose,
  onSubmit,
}: ExpenseFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <ExpenseFormFields
          mode={mode}
          initialValues={initialValues}
          accountOptions={accountOptions}
          categories={categories}
          tags={tags}
          onSubmit={onSubmit}
        />
      )}
    </SlideOver>
  );
}

type ExpenseFormFieldsProps = Omit<ExpenseFormDialogProps, 'open' | 'onClose'>;

function ExpenseFormFields({
  mode,
  initialValues,
  accountOptions,
  categories,
  tags,
  onSubmit,
}: ExpenseFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const categoryOptions = useMemo(() => toCategoryOptions(categories), [categories]);
  const tagOptions = useMemo(() => toTagOptions(tags), [tags]);

  const form = useForm<ExpenseFormValues>({
    mode: 'onTouched',
    // See the matching comment in AccountFormDialog.tsx — zod v4's
    // z.coerce.number() has an `unknown` input type that doesn't quite fit
    // a plain Resolver<ExpenseFormValues>. The coercion still happens
    // correctly at runtime.
    resolver: zodResolver(expenseFormSchema) as Resolver<ExpenseFormValues>,
    // Pick the first available category as the default for a brand new
    // entry — categories are now a live, per-user Firestore list (Phase
    // 6), so there's no fixed "other" slug to fall back to like Phase 5's
    // static enum used.
    defaultValues: withStartingAccount(
      initialValues ?? { ...defaultExpenseFormValues, category: categories[0]?.slug ?? '' },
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
  const draft = useFormDraft(form, mode === 'create' ? 'expense' : null);

  const selectedCategory = useWatch({ control, name: 'category' });
  const subcategoryOptions = useMemo(
    () => getSubcategoryOptionsFor(categories, selectedCategory),
    [categories, selectedCategory],
  );

  const submit = async (values: ExpenseFormValues) => {
    setFormError(null);
    try {
      await onSubmit(values);
      draft.clear();
      rememberLastAccount(values.accountId);
    } catch (error) {
      setFormError(getActionErrorMessage(error));
    }
  };

  return (
    <SlideOverForm
      title={mode === 'create' ? 'Add expense' : 'Edit expense'}
      formId="expense-form"
      submitLabel={mode === 'create' ? 'Add expense' : 'Save changes'}
      submitting={isSubmitting}
      error={formError}
      draft={draft}
      onSubmit={handleSubmit(submit)}
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <FormTextField
          name="amount"
          control={control}
          label="Amount"
          type="number"
          autoFocus
        />
        <FormDatePicker name="date" control={control} label="Date" />
      </Stack>
      <FormSelect name="accountId" control={control} label="Account" options={accountOptions} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <FormSelect
          name="category"
          control={control}
          label="Category"
          options={categoryOptions}
          // Switching category invalidates whatever subcategory was
          // selected under the previous one — reset it right in this
          // change handler (not a useEffect watching category, which
          // would just re-render a second time to undo a value that's
          // already wrong for one frame).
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
        placeholder="e.g. Restaurant XYZ"
      />
      <FormSelect
        name="paymentMethod"
        control={control}
        label="Payment method"
        options={paymentMethodOptions}
      />
      <FormTextField name="description" control={control} label="Description (optional)" />
      <FormTextField name="notes" control={control} label="Notes (optional)" multiline minRows={2} />
      <FormTagsInput name="tags" control={control} label="Tags (optional)" options={tagOptions} />
    </SlideOverForm>
  );
}
