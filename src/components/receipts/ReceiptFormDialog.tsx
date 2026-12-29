import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import { IconAction } from '../common/IconAction';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { useFormDraft } from '../../hooks/useFormDraft';
import { FormTextField } from '../common/form/FormTextField';
import { FormDatePicker } from '../common/form/FormDatePicker';
import { FormSelect, type FormSelectOption } from '../common/form/FormSelect';
import {
  receiptFormSchema,
  defaultReceiptFormValues,
  RECEIPT_ACCEPTED_FILE_TYPES,
  RECEIPT_MAX_FILE_SIZE_BYTES,
  type ReceiptFormValues,
} from '../../schemas/receiptSchemas';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import type { Transaction } from '../../types/transaction';
import { getActionErrorMessage } from '../../utils/errorMessages';

interface ReceiptFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialValues?: ReceiptFormValues;
  /** Shown read-only in edit mode instead of the file picker — a receipt's
   * file can't be replaced, only the receipt deleted and re-added. */
  existingFileName?: string;
  transactions: Transaction[];
  onClose: () => void;
  onSubmit: (values: ReceiptFormValues, file: File | null) => Promise<void>;
}

export function ReceiptFormDialog({
  open,
  mode,
  initialValues,
  existingFileName,
  transactions,
  onClose,
  onSubmit,
}: ReceiptFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && (
        <ReceiptFormFields
          mode={mode}
          initialValues={initialValues}
          existingFileName={existingFileName}
          transactions={transactions}
          onSubmit={onSubmit}
        />
      )}
    </SlideOver>
  );
}

type ReceiptFormFieldsProps = Omit<ReceiptFormDialogProps, 'open' | 'onClose'>;

function ReceiptFormFields({
  mode,
  initialValues,
  existingFileName,
  transactions,
  onSubmit,
}: ReceiptFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  const form = useForm<ReceiptFormValues>({
    mode: 'onTouched',
    // See the matching comment in ExpenseFormDialog.tsx — zod v4's
    // z.coerce.number() has an `unknown` input type that doesn't quite fit
    // a plain Resolver<ReceiptFormValues>. The coercion still happens
    // correctly at runtime.
    resolver: zodResolver(receiptFormSchema) as Resolver<ReceiptFormValues>,
    defaultValues: initialValues ?? defaultReceiptFormValues,
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = form;
  const draft = useFormDraft(form, mode === 'create' ? 'receipt' : null);

  const transactionOptions: FormSelectOption[] = useMemo(
    () => [
      { value: '', label: 'No linked transaction' },
      ...transactions.map((t) => ({
        value: t.id,
        label: `${formatDate(t.date)} · ${t.description || t.merchant || t.type} · ${formatCurrency(t.amount)}`,
      })),
    ],
    [transactions],
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    setFormError(null);
    if (!selected) {
      setFile(null);
      return;
    }
    if (!RECEIPT_ACCEPTED_FILE_TYPES.includes(selected.type)) {
      setFormError('Choose a JPEG, PNG, WebP, or PDF file.');
      event.target.value = '';
      return;
    }
    // `storage.rules` allows a file only when its size is strictly *less
    // than* 5 MB (`request.resource.size < 5 * 1024 * 1024`), so a file of
    // exactly 5 MB must be rejected here too — otherwise it'd pass this
    // check only to fail the upload with a raw Storage permission error.
    if (selected.size >= RECEIPT_MAX_FILE_SIZE_BYTES) {
      setFormError('That file is larger than 5 MB. Choose a smaller one.');
      event.target.value = '';
      return;
    }
    setFile(selected);
  };

  const submit = async (values: ReceiptFormValues) => {
    setFormError(null);
    if (mode === 'create' && !file) {
      setFormError('Choose a receipt file to upload.');
      return;
    }
    try {
      await onSubmit(values, file);
      draft.clear();
    } catch (error) {
      setFormError(getActionErrorMessage(error));
    }
  };

  return (
    <SlideOverForm
      title={mode === 'create' ? 'Add receipt' : 'Edit receipt'}
      formId="receipt-form"
      submitLabel={mode === 'create' ? 'Add receipt' : 'Save changes'}
      submitting={isSubmitting}
      error={formError}
      draft={draft}
      onSubmit={handleSubmit(submit)}
    >
      {mode === 'create' ? (
        <Box>
          <Typography variant="subtitle2" component="p">
            Receipt file
          </Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.5 }}>
            <Button
              variant="outlined"
              startIcon={<CloudUploadOutlinedIcon />}
              onClick={() => fileInputRef.current?.click()}
              sx={{ flexShrink: 0 }}
            >
              {file ? 'Replace file' : 'Choose file'}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept={RECEIPT_ACCEPTED_FILE_TYPES.join(',')}
              onChange={handleFileChange}
            />
            {file && (
              <>
                <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }}>
                  {file.name}
                </Typography>
                <IconAction label="Remove file" ariaLabel="Remove selected file" onClick={() => setFile(null)}>
                  <CloseOutlinedIcon fontSize="small" />
                </IconAction>
              </>
            )}
          </Stack>
          <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 0.5 }}>
            JPEG, PNG, WebP or PDF, under 5 MB.
          </Typography>
        </Box>
      ) : (
        existingFileName && (
          <Typography variant="body2" color="textSecondary">
            File: {existingFileName}. To change the file, delete this receipt and add it again.
          </Typography>
        )
      )}

      <FormTextField name="merchant" control={control} label="Merchant" autoFocus={mode === 'edit'} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <FormTextField name="amount" control={control} label="Amount" type="number" />
        <FormDatePicker name="date" control={control} label="Date" />
      </Stack>
      <FormSelect
        name="transactionId"
        control={control}
        label="Link to transaction (optional)"
        options={transactionOptions}
      />
      <FormTextField name="notes" control={control} label="Notes (optional)" multiline minRows={2} />
    </SlideOverForm>
  );
}
