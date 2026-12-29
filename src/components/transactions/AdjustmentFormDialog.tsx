import { useMemo, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Stack from '@mui/material/Stack';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { useFormDraft } from '../../hooks/useFormDraft';
import { FormTextField } from '../common/form/FormTextField';
import { FormSelect, type FormSelectOption } from '../common/form/FormSelect';
import { FormDatePicker } from '../common/form/FormDatePicker';
import { FormTagsInput } from '../common/form/FormTagsInput';
import {
  adjustmentFormSchema,
  defaultAdjustmentFormValues,
  type AdjustmentFormValues,
} from '../../schemas/adjustmentSchemas';
import { toTagOptions } from '../../utils/tagLookup';
import type { Tag } from '../../types/tag';
import { getActionErrorMessage } from '../../utils/errorMessages';
import { withStartingAccount } from '../../utils/startingAccount';
import { rememberLastAccount } from '../../utils/localMemory';

const directionOptions: FormSelectOption[] = [
  { value: 'increase', label: 'Increase balance' },
  { value: 'decrease', label: 'Decrease balance' },
];

interface AdjustmentFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialValues?: AdjustmentFormValues;
  accountOptions: FormSelectOption[];
  tags: Tag[];
  onClose: () => void;
  onSubmit: (values: AdjustmentFormValues) => Promise<void>;
}

export function AdjustmentFormDialog({
  open,
  mode,
  initialValues,
  accountOptions,
  tags,
  onClose,
  onSubmit,
}: AdjustmentFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <AdjustmentFormFields
          mode={mode}
          initialValues={initialValues}
          accountOptions={accountOptions}
          tags={tags}
          onSubmit={onSubmit}
        />
      )}
    </SlideOver>
  );
}

type AdjustmentFormFieldsProps = Omit<AdjustmentFormDialogProps, 'open' | 'onClose'>;

function AdjustmentFormFields({
  mode,
  initialValues,
  accountOptions,
  tags,
  onSubmit,
}: AdjustmentFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const tagOptions = useMemo(() => toTagOptions(tags), [tags]);

  const form = useForm<AdjustmentFormValues>({
    mode: 'onTouched',
    // See the matching comment in AccountFormDialog.tsx — zod v4's
    // z.coerce.number() has an `unknown` input type that doesn't quite fit
    // a plain Resolver<AdjustmentFormValues>. The coercion still happens
    // correctly at runtime.
    resolver: zodResolver(adjustmentFormSchema) as Resolver<AdjustmentFormValues>,
    defaultValues: withStartingAccount(
      initialValues ?? defaultAdjustmentFormValues,
      mode,
      accountOptions,
    ),
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = form;
  const draft = useFormDraft(form, mode === 'create' ? 'adjustment' : null);

  const submit = async (values: AdjustmentFormValues) => {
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
      title={mode === 'create' ? 'Add adjustment' : 'Edit adjustment'}
      formId="adjustment-form"
      submitLabel={mode === 'create' ? 'Add adjustment' : 'Save changes'}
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
      <FormSelect
        name="direction"
        control={control}
        label="Direction"
        options={directionOptions}
      />
      <FormTextField
        name="reason"
        control={control}
        label="Reason"
        placeholder="e.g. Reconciled cash count, corrected a bank error"
      />
      <FormTextField name="description" control={control} label="Description (optional)" />
      <FormTextField name="notes" control={control} label="Notes (optional)" multiline minRows={2} />
      <FormTagsInput name="tags" control={control} label="Tags (optional)" options={tagOptions} />
    </SlideOverForm>
  );
}
