import { useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { useFormDraft } from '../../hooks/useFormDraft';
import { FormTextField } from '../common/form/FormTextField';
import { FormSelect } from '../common/form/FormSelect';
import { FormDatePicker } from '../common/form/FormDatePicker';
import {
  liabilityFormSchema,
  defaultLiabilityFormValues,
  type LiabilityFormValues,
} from '../../schemas/liabilitySchemas';
import { liabilityTypeOptions } from '../../config/liabilityTypes';
import { getActionErrorMessage } from '../../utils/errorMessages';

interface LiabilityFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialValues?: LiabilityFormValues;
  onClose: () => void;
  onSubmit: (values: LiabilityFormValues) => Promise<void>;
}

/** Adds/edits a manually-tracked liability — the debt-side mirror of
 * `AssetFormDialog`, same shape. */
export function LiabilityFormDialog({
  open,
  mode,
  initialValues,
  onClose,
  onSubmit,
}: LiabilityFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <LiabilityFormFields mode={mode} initialValues={initialValues} onSubmit={onSubmit} />
      )}
    </SlideOver>
  );
}

type LiabilityFormFieldsProps = Omit<LiabilityFormDialogProps, 'open' | 'onClose'>;

function LiabilityFormFields({ mode, initialValues, onSubmit }: LiabilityFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<LiabilityFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(liabilityFormSchema) as Resolver<LiabilityFormValues>,
    defaultValues: initialValues ?? defaultLiabilityFormValues,
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = form;
  const draft = useFormDraft(form, mode === 'create' ? 'liability' : null);

  const submit = async (values: LiabilityFormValues) => {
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
      title={mode === 'create' ? 'Add liability' : 'Edit liability'}
      formId="liability-form"
      submitLabel={mode === 'create' ? 'Add liability' : 'Save changes'}
      submitting={isSubmitting}
      error={formError}
      draft={draft}
      onSubmit={handleSubmit(submit)}
    >
      <FormSelect name="type" control={control} label="Type" options={liabilityTypeOptions} />
      <FormTextField name="label" control={control} label="Label" placeholder="e.g. Back taxes" autoFocus />
      <FormTextField name="value" control={control} label="Amount owed" type="number" />
      <FormDatePicker name="asOf" control={control} label="As of" />
    </SlideOverForm>
  );
}
