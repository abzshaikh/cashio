import { useState } from 'react';
import type { FieldError } from 'react-hook-form';

/**
 * Decides when a field's error is on show. Forms here validate on first
 * blur (`mode: 'onTouched'`). After that, the first keystroke of a
 * correction hides the message straight away, and it only returns if the
 * value is still wrong when the field is left or the form is submitted.
 */
export function useFieldError(error: FieldError | undefined, submitCount: number) {
  // The submit attempt during which this field was last typed in, if it
  // hasn't been left since.
  const [editingDuring, setEditingDuring] = useState<number | null>(null);
  const isHidden = editingDuring === submitCount;

  return {
    message: isHidden ? undefined : error?.message,
    onEdit: () => setEditingDuring(submitCount),
    onLeave: () => setEditingDuring(null),
  };
}
