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
  transferFormSchema,
  defaultTransferFormValues,
  type TransferFormValues,
} from '../../schemas/transferSchemas';
import { toTagOptions } from '../../utils/tagLookup';
import type { Tag } from '../../types/tag';
import { getActionErrorMessage } from '../../utils/errorMessages';
import { pickAccountId } from '../../utils/localMemory';

interface TransferFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialValues?: TransferFormValues;
  accountOptions: FormSelectOption[];
  tags: Tag[];
  onClose: () => void;
  onSubmit: (values: TransferFormValues) => Promise<void>;
}

export function TransferFormDialog({
  open,
  mode,
  initialValues,
  accountOptions,
  tags,
  onClose,
  onSubmit,
}: TransferFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <TransferFormFields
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

/** A new transfer starts from the account used last to the first other one. */
function startingTransfer(accountOptions: FormSelectOption[]): TransferFormValues {
  const ids = accountOptions.map((option) => option.value);
  const fromAccountId = pickAccountId(null, ids);
  return {
    ...defaultTransferFormValues,
    fromAccountId,
    toAccountId: ids.find((id) => id !== fromAccountId) ?? '',
  };
}

type TransferFormFieldsProps = Omit<TransferFormDialogProps, 'open' | 'onClose'>;

function TransferFormFields({
  mode,
  initialValues,
  accountOptions,
  tags,
  onSubmit,
}: TransferFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const tagOptions = useMemo(() => toTagOptions(tags), [tags]);

  const form = useForm<TransferFormValues>({
    mode: 'onTouched',
    // See the matching comment in ExpenseFormDialog.tsx — zod v4's
    // z.coerce.number() has an `unknown` input type that doesn't quite fit
    // a plain Resolver<TransferFormValues>. The coercion still happens
    // correctly at runtime.
    resolver: zodResolver(transferFormSchema) as Resolver<TransferFormValues>,
    defaultValues: initialValues ?? startingTransfer(accountOptions),
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = form;
  const draft = useFormDraft(form, mode === 'create' ? 'transfer' : null);

  const fromAccountId = useWatch({ control, name: 'fromAccountId' });
  const toAccountId = useWatch({ control, name: 'toAccountId' });

  // Each side excludes whatever the other side currently has selected, so
  // the user can't even pick the same account for both — a friendlier,
  // earlier backstop than waiting for the schema's `.refine` to reject it
  // on submit.
  const fromAccountOptions = useMemo(
    () => accountOptions.filter((option) => option.value !== toAccountId),
    [accountOptions, toAccountId],
  );
  const toAccountOptions = useMemo(
    () => accountOptions.filter((option) => option.value !== fromAccountId),
    [accountOptions, fromAccountId],
  );

  const submit = async (values: TransferFormValues) => {
    setFormError(null);
    try {
      await onSubmit(values);
      draft.clear();
    } catch (error) {
      setFormError(getActionErrorMessage(error));
    }
  };

  return (
    <SlideOverForm
      title={mode === 'create' ? 'Add transfer' : 'Edit transfer'}
      formId="transfer-form"
      submitLabel={mode === 'create' ? 'Add transfer' : 'Save changes'}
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
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <FormSelect
          name="fromAccountId"
          control={control}
          label="From account"
          options={fromAccountOptions}
        />
        <FormSelect
          name="toAccountId"
          control={control}
          label="To account"
          options={toAccountOptions}
        />
      </Stack>
      <FormTextField name="description" control={control} label="Description (optional)" />
      <FormTextField name="notes" control={control} label="Notes (optional)" multiline minRows={2} />
      <FormTagsInput name="tags" control={control} label="Tags (optional)" options={tagOptions} />
    </SlideOverForm>
  );
}
