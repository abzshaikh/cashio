import type { PaymentMethod } from '../types/transaction';

export const paymentMethodMeta: Record<PaymentMethod, { label: string }> = {
  cash: { label: 'Cash' },
  debit_card: { label: 'Debit card' },
  credit_card: { label: 'Credit card' },
  upi: { label: 'UPI' },
  net_banking: { label: 'Net banking' },
  wallet: { label: 'Wallet' },
  cheque: { label: 'Cheque' },
  other: { label: 'Other' },
};

export const paymentMethodOptions = (Object.keys(paymentMethodMeta) as PaymentMethod[]).map(
  (value) => ({ value, label: paymentMethodMeta[value].label }),
);
