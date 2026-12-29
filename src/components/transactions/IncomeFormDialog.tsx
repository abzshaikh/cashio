import { useMemo, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Stack from '@mui/material/Stack';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { useFormDraft } from '../../hooks/useFormDraft';
import { FormTextField } from '../common/form/FormTextField';
import { FormSelect, type FormSelectOption } from '../common/form/FormSelect';
import { FormDatePicker } from '../common/form/FormDatePicker';
import { FormSwitch } from '../common/form/FormSwitch';
import { FormTagsInput } from '../common/form/FormTagsInput';
import {
  incomeFormSchema,
  defaultIncomeFormValues,
  type IncomeFormValues,
} from '../../schemas/incomeSchemas';
import { incomeCategoryOptions } from '../../config/incomeCategories';
import { toTagOptions } from '../../utils/tagLookup';
import type { Tag } from '../../types/tag';
import { getActionErrorMessage } from '../../utils/errorMessages';
import { withStartingAccount } from '../../utils/startingAccount';
import { rememberLastAccount } from '../../utils/localMemory';

interface IncomeFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialValues?: IncomeFormValues;
  accountOptions: FormSelectOption[];
  tags: Tag[];
  onClose: () => void;
  onSubmit: (values: IncomeFormValues) => Promise<void>;
}

export function IncomeFormDialog({
  open,
  mode,
  initialValues,
  accountOptions,
  tags,
  onClose,
  onSubmit,
}: IncomeFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <IncomeFormFields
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

type IncomeFormFieldsProps = Omit<IncomeFormDialogProps, 'open' | 'onClose'>;

function IncomeFormFields({
  mode,
  initialValues,
  accountOptions,
  tags,
  onSubmit,
}: IncomeFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const tagOptions = useMemo(() => toTagOptions(tags), [tags]);

  const form = useForm<IncomeFormValues>({
    mode: 'onTouched',
    // See the matching comment in AccountFormDialog.tsx — zod v4's
    // z.coerce.number() has an `unknown` input type that doesn't quite fit
    // a plain Resolver<IncomeFormValues>. The coercion still happens
    // correctly at runtime.
    resolver: zodResolver(incomeFormSchema) as Resolver<IncomeFormValues>,
    defaultValues: withStartingAccount(
      initialValues ?? defaultIncomeFormValues,
      mode,
      accountOptions,
    ),
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = form;
  const draft = useFormDraft(form, mode === 'create' ? 'income' : null);

  const submit = async (values: IncomeFormValues) => {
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
      title={mode === 'create' ? 'Add income' : 'Edit income'}
      formId="income-form"
      submitLabel={mode === 'create' ? 'Add income' : 'Save changes'}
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
        name="category"
        control={control}
        label="Category"
        options={incomeCategoryOptions}
      />
      <FormTextField
        name="source"
        control={control}
        label="Source (optional)"
        placeholder="e.g. Acme Corp, a client's name, tenant name"
      />
      <FormTextField name="description" control={control} label="Description (optional)" />
      <FormTextField name="notes" control={control} label="Notes (optional)" multiline minRows={2} />
      <FormSwitch
        name="isRecurring"
        control={control}
        label="Recurring income"
        helperText="A label only. To have it added for you each time, set it up on the Recurring page."
      />
      <FormTagsInput name="tags" control={control} label="Tags (optional)" options={tagOptions} />
    </SlideOverForm>
  );
}
