import { useCallback, useEffect, useRef, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { clearDraft, loadDraft, saveDraft } from '../utils/localMemory';

const SAVE_DELAY_MS = 500;

export interface FormDraft {
  /** When the restored draft was last edited, or null if none was restored. */
  restoredAt: number | null;
  /** Throws the draft away and puts the form back to its defaults. */
  discard: () => void;
  /** Forgets the draft without touching the form: call on save or cancel. */
  clear: () => void;
}

/**
 * Keeps an unfinished form on this device, so closing the panel, refreshing
 * or losing the tab doesn't lose what was typed. Pass `null` as the id to
 * turn it off (editing an existing record, for example).
 */
export function useFormDraft<T extends FieldValues>(form: UseFormReturn<T>, id: string | null): FormDraft {
  const { reset, watch, getValues, formState } = form;
  const [initialDraft] = useState(() => (id ? loadDraft<T>(id) : null));
  const [restoredAt, setRestoredAt] = useState<number | null>(initialDraft?.updatedAt ?? null);
  const isDirty = useRef(false);
  const finished = useRef(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dirtyNow = formState.isDirty;
  useEffect(() => {
    isDirty.current = dirtyNow;
  }, [dirtyNow]);

  useEffect(() => {
    if (initialDraft) reset(initialDraft.data, { keepDefaultValues: true });
  }, [initialDraft, reset]);

  useEffect(() => {
    if (!id) return;
    finished.current = false;

    const save = () => {
      pending.current = null;
      if (!finished.current && isDirty.current) saveDraft(id, getValues());
    };
    const flush = () => {
      if (pending.current === null) return;
      clearTimeout(pending.current);
      save();
    };
    const subscription = watch(() => {
      if (pending.current !== null) clearTimeout(pending.current);
      pending.current = setTimeout(save, SAVE_DELAY_MS);
    });
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      subscription.unsubscribe();
      flush();
    };
  }, [id, watch, getValues]);

  const clear = useCallback(() => {
    finished.current = true;
    if (id) clearDraft(id);
  }, [id]);

  const discard = useCallback(() => {
    if (pending.current !== null) clearTimeout(pending.current);
    pending.current = null;
    if (id) clearDraft(id);
    reset();
    setRestoredAt(null);
  }, [id, reset]);

  return { restoredAt, discard, clear };
}
