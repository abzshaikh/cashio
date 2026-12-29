import type { BudgetStatus } from '../utils/budgetCalculations';

/** What each budget status is called, everywhere one is shown. */
export const BUDGET_STATUS_LABELS: Record<BudgetStatus, string> = {
  safe: 'On track',
  warning: 'Warning',
  nearLimit: 'Near limit',
  over: 'Over budget',
};
