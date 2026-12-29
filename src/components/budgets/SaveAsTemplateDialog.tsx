import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Typography from '@mui/material/Typography';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { FormTextField } from '../common/form/FormTextField';
import {
  saveAsTemplateFormSchema,
  type SaveAsTemplateFormValues,
} from '../../schemas/budgetTemplateSchemas';
import type { Budget } from '../../types/budget';
import { getActionErrorMessage } from '../../utils/errorMessages';

interface SaveAsTemplateDialogProps {
  open: boolean;
  budget: Budget | null;
  onClose: () => void;
  onSubmit: (values: SaveAsTemplateFormValues) => Promise<void>;
}

/**
 * A single-field dialog for naming a new template from an existing budget
 * — same minimal shape as `TagFormDialog`, just one field instead of two.
 * Everything besides the name comes from `budget` via
 * `budgetToTemplateInput` in the caller (`BudgetsPage`), not from this form.
 */
export function SaveAsTemplateDialog({ open, budget, onClose, onSubmit }: SaveAsTemplateDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && budget && (
        <SaveAsTemplateFields budget={budget} onSubmit={onSubmit} />
      )}
    </SlideOver>
  );
}

interface SaveAsTemplateFieldsProps {
  budget: Budget;
  onSubmit: (values: SaveAsTemplateFormValues) => Promise<void>;
}

function SaveAsTemplateFields({ budget, onSubmit }: SaveAsTemplateFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<SaveAsTemplateFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(saveAsTemplateFormSchema),
    defaultValues: { name: budget.name },
  });

  const submit = async (values: SaveAsTemplateFormValues) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      setFormError(getActionErrorMessage(error));
    }
  };

  return (
    <SlideOverForm
      title="Save as template"
      formId="save-as-template-form"
      submitLabel="Save template"
      submitting={isSubmitting}
      error={formError}
      onSubmit={handleSubmit(submit)}
    >
      <Typography variant="body2" color="textSecondary">
        Keeps the amount, alert levels and category limits from “{budget.name}”. You pick new dates each time
        you use it.
      </Typography>
      <FormTextField
        name="name"
        control={control}
        label="Template name"
        placeholder="e.g. Standard month"
        autoFocus
      />
    </SlideOverForm>
  );
}
