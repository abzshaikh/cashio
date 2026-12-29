import type { IncomeCategory } from '../types/transaction';

export const incomeCategoryMeta: Record<IncomeCategory, { label: string }> = {
  salary: { label: 'Salary' },
  freelance_income: { label: 'Freelance income' },
  business_income: { label: 'Business income' },
  interest: { label: 'Interest' },
  rental_income: { label: 'Rental income' },
  bonus: { label: 'Bonus' },
  gift: { label: 'Gift' },
  refund: { label: 'Refund' },
  other_income: { label: 'Other income' },
};

export const incomeCategoryOptions = (Object.keys(incomeCategoryMeta) as IncomeCategory[]).map(
  (value) => ({ value, label: incomeCategoryMeta[value].label }),
);
