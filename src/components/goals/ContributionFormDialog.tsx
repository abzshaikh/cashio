import { useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { useFormDraft } from '../../hooks/useFormDraft';
import { FormTextField } from '../common/form/FormTextField';
import { FormDatePicker } from '../common/form/FormDatePicker';
import {
  goalContributionFormSchema,
  defaultGoalContributionFormValues,
  type GoalContributionFormValues,
} from '../../schemas/goalContributionSchemas';
import { getActionErrorMessage } from '../../utils/errorMessages';

interface ContributionFormDialogProps {
  open: boolean;
  /** Name of the goal this contribution is for, shown in the dialog title. */
  goalName: string;
  onClose: () => void;
  onSubmit: (values: GoalContributionFormValues) => Promise<void>;
}

export function ContributionFormDialog({
  open,
  goalName,
  onClose,
  onSubmit,
}: ContributionFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && <ContributionFormFields goalName={goalName} onSubmit={onSubmit} />}
    </SlideOver>
  );
}

type ContributionFormFieldsProps = Omit<ContributionFormDialogProps, 'open' | 'onClose'>;

function ContributionFormFields({ goalName, onSubmit }: ContributionFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<GoalContributionFormValues>({
    mode: 'onTouched',
    // See the matching comment in ExpenseFormDialog.tsx — zod v4's
    // z.coerce.number() has an `unknown` input type that doesn't quite fit
    // a plain Resolver<GoalContributionFormValues>. The coercion still
    // happens correctly at runtime.
    resolver: zodResolver(goalContributionFormSchema) as Resolver<GoalContributionFormValues>,
    defaultValues: defaultGoalContributionFormValues,
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = form;
  const draft = useFormDraft(form, `contribution:${goalName}`);

  const submit = async (values: GoalContributionFormValues) => {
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
      title={`Add money to “${goalName}”`}
      formId="contribution-form"
      submitLabel="Add money"
      submitting={isSubmitting}
      error={formError}
      draft={draft}
      onSubmit={handleSubmit(submit)}
    >
      <FormTextField name="amount" control={control} label="Amount" type="number" autoFocus />
      <FormDatePicker name="date" control={control} label="Date" />
      <FormTextField name="note" control={control} label="Note (optional)" />
    </SlideOverForm>
  );
}
