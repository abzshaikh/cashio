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
  refundFormSchema,
  defaultRefundFormValues,
  type RefundFormValues,
} from '../../schemas/refundSchemas';
import { getSubcategoryOptionsFor, toCategoryOptions } from '../../utils/expenseCategoryLookup';
import { toTagOptions } from '../../utils/tagLookup';
import type { ExpenseCategoryRecord } from '../../types/category';
import type { Tag } from '../../types/tag';
import { getActionErrorMessage } from '../../utils/errorMessages';
import { withStartingAccount } from '../../utils/startingAccount';
import { rememberLastAccount } from '../../utils/localMemory';

interface RefundFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialValues?: RefundFormValues;
  accountOptions: FormSelectOption[];
  categories: ExpenseCategoryRecord[];
  tags: Tag[];
  onClose: () => void;
  onSubmit: (values: RefundFormValues) => Promise<void>;
}

export function RefundFormDialog({
  open,
  mode,
  initialValues,
  accountOptions,
  categories,
  tags,
  onClose,
  onSubmit,
}: RefundFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <RefundFormFields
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

type RefundFormFieldsProps = Omit<RefundFormDialogProps, 'open' | 'onClose'>;

function RefundFormFields({
  mode,
  initialValues,
  accountOptions,
  categories,
  tags,
  onSubmit,
}: RefundFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const categoryOptions = useMemo(() => toCategoryOptions(categories), [categories]);
  const tagOptions = useMemo(() => toTagOptions(tags), [tags]);

  const form = useForm<RefundFormValues>({
    mode: 'onTouched',
    // See the matching comment in ExpenseFormDialog.tsx — zod v4's
    // z.coerce.number() has an `unknown` input type that doesn't quite fit
    // a plain Resolver<RefundFormValues>. The coercion still happens
    // correctly at runtime.
    resolver: zodResolver(refundFormSchema) as Resolver<RefundFormValues>,
    // Same reasoning as ExpenseFormDialog.tsx: reuses the same live,
    // per-user category list, so default a new entry to the first one.
    defaultValues: withStartingAccount(
      initialValues ?? { ...defaultRefundFormValues, category: categories[0]?.slug ?? '' },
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
  const draft = useFormDraft(form, mode === 'create' ? 'refund' : null);

  const selectedCategory = useWatch({ control, name: 'category' });
  const subcategoryOptions = useMemo(
    () => getSubcategoryOptionsFor(categories, selectedCategory),
    [categories, selectedCategory],
  );

  const submit = async (values: RefundFormValues) => {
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
      title={mode === 'create' ? 'Add refund' : 'Edit refund'}
      formId="refund-form"
      submitLabel={mode === 'create' ? 'Add refund' : 'Save changes'}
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
      <FormTextField name="description" control={control} label="Description (optional)" />
      <FormTextField name="notes" control={control} label="Notes (optional)" multiline minRows={2} />
      <FormTagsInput name="tags" control={control} label="Tags (optional)" options={tagOptions} />
    </SlideOverForm>
  );
}
