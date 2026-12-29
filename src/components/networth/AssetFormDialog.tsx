import { useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { useFormDraft } from '../../hooks/useFormDraft';
import { FormTextField } from '../common/form/FormTextField';
import { FormSelect } from '../common/form/FormSelect';
import { FormDatePicker } from '../common/form/FormDatePicker';
import { assetFormSchema, defaultAssetFormValues, type AssetFormValues } from '../../schemas/assetSchemas';
import { assetTypeOptions } from '../../config/assetTypes';
import { getActionErrorMessage } from '../../utils/errorMessages';

interface AssetFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialValues?: AssetFormValues;
  onClose: () => void;
  onSubmit: (values: AssetFormValues) => Promise<void>;
}

/** Adds/edits a manually-tracked asset — same shape as `GoalFormDialog`,
 * just three fields (type, label, value) plus an `asOf` date. */
export function AssetFormDialog({ open, mode, initialValues, onClose, onSubmit }: AssetFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <AssetFormFields mode={mode} initialValues={initialValues} onSubmit={onSubmit} />
      )}
    </SlideOver>
  );
}

type AssetFormFieldsProps = Omit<AssetFormDialogProps, 'open' | 'onClose'>;

function AssetFormFields({ mode, initialValues, onSubmit }: AssetFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<AssetFormValues>({
    mode: 'onTouched',
    // See the matching comment in BudgetFormDialog.tsx — zod v4's
    // z.coerce.number() input type doesn't quite fit a plain Resolver.
    resolver: zodResolver(assetFormSchema) as Resolver<AssetFormValues>,
    defaultValues: initialValues ?? defaultAssetFormValues,
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = form;
  const draft = useFormDraft(form, mode === 'create' ? 'asset' : null);

  const submit = async (values: AssetFormValues) => {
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
      title={mode === 'create' ? 'Add asset' : 'Edit asset'}
      formId="asset-form"
      submitLabel={mode === 'create' ? 'Add asset' : 'Save changes'}
      submitting={isSubmitting}
      error={formError}
      draft={draft}
      onSubmit={handleSubmit(submit)}
    >
      <FormSelect name="type" control={control} label="Type" options={assetTypeOptions} />
      <FormTextField name="label" control={control} label="Label" placeholder="e.g. Family home" autoFocus />
      <FormTextField name="value" control={control} label="Current value" type="number" />
      <FormDatePicker name="asOf" control={control} label="As of" />
    </SlideOverForm>
  );
}
