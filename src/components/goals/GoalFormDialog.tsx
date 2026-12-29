import { useState } from 'react';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Stack from '@mui/material/Stack';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { useFormDraft } from '../../hooks/useFormDraft';
import { FormTextField } from '../common/form/FormTextField';
import { FormSelect } from '../common/form/FormSelect';
import { FormDatePicker } from '../common/form/FormDatePicker';
import { FormSwitch } from '../common/form/FormSwitch';
import {
  savingsGoalFormSchema,
  defaultSavingsGoalFormValues,
  type SavingsGoalFormValues,
} from '../../schemas/savingsGoalSchemas';
import { savingsGoalCategoryOptions } from '../../config/savingsGoalCategories';
import { getActionErrorMessage } from '../../utils/errorMessages';

interface GoalFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialValues?: SavingsGoalFormValues;
  onClose: () => void;
  onSubmit: (values: SavingsGoalFormValues) => Promise<void>;
}

export function GoalFormDialog({
  open,
  mode,
  initialValues,
  onClose,
  onSubmit,
}: GoalFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <GoalFormFields mode={mode} initialValues={initialValues} onSubmit={onSubmit} />
      )}
    </SlideOver>
  );
}

type GoalFormFieldsProps = Omit<GoalFormDialogProps, 'open' | 'onClose'>;

function GoalFormFields({ mode, initialValues, onSubmit }: GoalFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<SavingsGoalFormValues>({
    mode: 'onTouched',
    // See the matching comment in ExpenseFormDialog.tsx — zod v4's
    // z.coerce.number() has an `unknown` input type that doesn't quite fit
    // a plain Resolver<SavingsGoalFormValues>. The coercion still happens
    // correctly at runtime.
    resolver: zodResolver(savingsGoalFormSchema) as Resolver<SavingsGoalFormValues>,
    defaultValues: initialValues ?? defaultSavingsGoalFormValues,
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = form;
  const draft = useFormDraft(form, mode === 'create' ? 'goal' : null);

  const hasTargetDate = useWatch({ control, name: 'hasTargetDate' });

  const submit = async (values: SavingsGoalFormValues) => {
    setFormError(null);
    try {
      // `targetDate` only means something when `hasTargetDate` is true —
      // clear it here rather than trusting a stale picker value, same
      // defensive clearing `RecurringTransactionFormDialog` does for
      // `endDate` when its "Repeats indefinitely" switch is on.
      await onSubmit({ ...values, targetDate: values.hasTargetDate ? values.targetDate : null });
      draft.clear();
    } catch (error) {
      setFormError(getActionErrorMessage(error));
    }
  };

  return (
    <SlideOverForm
      title={mode === 'create' ? 'Add savings goal' : 'Edit savings goal'}
      formId="goal-form"
      submitLabel={mode === 'create' ? 'Add goal' : 'Save changes'}
      submitting={isSubmitting}
      error={formError}
      draft={draft}
      onSubmit={handleSubmit(submit)}
    >
      <FormTextField name="name" control={control} label="Goal name" autoFocus />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <FormSelect
          name="category"
          control={control}
          label="Category"
          options={savingsGoalCategoryOptions}
        />
        <FormTextField
          name="targetAmount"
          control={control}
          label="Target amount"
          type="number"
        />
      </Stack>

      <FormSwitch
        name="hasTargetDate"
        control={control}
        label="Set a target date"
        helperText="Shows the days left, and flags the goal as the date gets close."
      />
      {hasTargetDate && (
        <FormDatePicker name="targetDate" control={control} label="Target date" />
      )}

      <FormTextField name="notes" control={control} label="Notes (optional)" multiline minRows={2} />
    </SlideOverForm>
  );
}
