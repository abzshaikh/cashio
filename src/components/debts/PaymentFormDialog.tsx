import { useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SlideOver, SlideOverForm } from '../common/SlideOver';
import { useFormDraft } from '../../hooks/useFormDraft';
import { FormTextField } from '../common/form/FormTextField';
import { FormDatePicker } from '../common/form/FormDatePicker';
import {
  debtPaymentFormSchema,
  defaultDebtPaymentFormValues,
  type DebtPaymentFormValues,
} from '../../schemas/debtPaymentSchemas';
import { getActionErrorMessage } from '../../utils/errorMessages';

interface PaymentFormDialogProps {
  open: boolean;
  /** Name of the lender this payment is for, shown in the dialog title. */
  lenderName: string;
  onClose: () => void;
  onSubmit: (values: DebtPaymentFormValues) => Promise<void>;
}

export function PaymentFormDialog({ open, lenderName, onClose, onSubmit }: PaymentFormDialogProps) {
  return (
    <SlideOver open={open} onClose={onClose}>
      {open && <PaymentFormFields lenderName={lenderName} onSubmit={onSubmit} />}
    </SlideOver>
  );
}

type PaymentFormFieldsProps = Omit<PaymentFormDialogProps, 'open' | 'onClose'>;

function PaymentFormFields({ lenderName, onSubmit }: PaymentFormFieldsProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<DebtPaymentFormValues>({
    mode: 'onTouched',
    // See the matching comment in ExpenseFormDialog.tsx — zod v4's
    // z.coerce.number() has an `unknown` input type that doesn't quite fit
    // a plain Resolver<DebtPaymentFormValues>. The coercion still happens
    // correctly at runtime.
    resolver: zodResolver(debtPaymentFormSchema) as Resolver<DebtPaymentFormValues>,
    defaultValues: defaultDebtPaymentFormValues,
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = form;
  const draft = useFormDraft(form, `debt-payment:${lenderName}`);

  const submit = async (values: DebtPaymentFormValues) => {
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
      title={`Record a payment to “${lenderName}”`}
      formId="payment-form"
      submitLabel="Record payment"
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
