import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import { TagSwatch } from '../common/TagLabel';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { FormTextField } from '../common/form/FormTextField';
import { tagFormSchema, defaultTagFormValues, type TagFormValues } from '../../schemas/tagSchemas';
import { TAG_COLORS } from '../../types/tag';
import { getActionErrorMessage } from '../../utils/errorMessages';

const COLOR_LABELS: Record<(typeof TAG_COLORS)[number], string> = {
  default: 'Gray',
  primary: 'Blue',
  secondary: 'Purple',
  success: 'Green',
  error: 'Red',
  warning: 'Orange',
  info: 'Teal',
};

interface TagFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialValues?: TagFormValues;
  onClose: () => void;
  onSubmit: (values: TagFormValues) => Promise<void>;
}

export function TagFormDialog({ open, mode, initialValues, onClose, onSubmit }: TagFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <TagFormFields mode={mode} initialValues={initialValues} onSubmit={onSubmit} />
      )}
    </SlideOver>
  );
}

type TagFormFieldsProps = Omit<TagFormDialogProps, 'open' | 'onClose'>;

function TagFormFields({ mode, initialValues, onSubmit }: TagFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<TagFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(tagFormSchema),
    defaultValues: initialValues ?? defaultTagFormValues,
  });

  const submit = async (values: TagFormValues) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      setFormError(getActionErrorMessage(error));
    }
  };

  return (
    <SlideOverForm
      title={mode === 'create' ? 'Add tag' : 'Edit tag'}
      formId="tag-form"
      submitLabel={mode === 'create' ? 'Add tag' : 'Save changes'}
      submitting={isSubmitting}
      error={formError}
      onSubmit={handleSubmit(submit)}
    >
      <FormTextField
        name="name"
        control={control}
        label="Tag name"
        placeholder="e.g. Vacation"
        autoFocus
      />
      <Box>
        <Typography id="tag-color-label" variant="subtitle2" component="p" sx={{ mb: 0.5 }}>
          Color
        </Typography>
        <Controller
          name="color"
          control={control}
          render={({ field }) => (
            <RadioGroup
              aria-labelledby="tag-color-label"
              value={field.value}
              onChange={field.onChange}
              sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(128px, 1fr))' }}
            >
              {TAG_COLORS.map((color) => (
                <FormControlLabel
                  key={color}
                  value={color}
                  control={<Radio size="small" />}
                  label={
                    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                      <TagSwatch color={color} size={12} />
                      {COLOR_LABELS[color]}
                    </Box>
                  }
                />
              ))}
            </RadioGroup>
          )}
        />
      </Box>
    </SlideOverForm>
  );
}
