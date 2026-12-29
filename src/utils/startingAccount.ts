import { pickAccountId } from './localMemory';

/**
 * Fills in the account on a new entry so nobody starts from a blank picker.
 * An existing record being edited is left exactly as it is.
 */
export function withStartingAccount<T extends { accountId: string }>(
  values: T,
  mode: 'create' | 'edit',
  accountOptions: { value: string }[],
): T {
  if (mode === 'edit') return values;
  return { ...values, accountId: pickAccountId(values.accountId, accountOptions.map((option) => option.value)) };
}
