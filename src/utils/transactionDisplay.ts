import { incomeCategoryMeta } from '../config/incomeCategories';
import { TRANSACTION_TYPE_CHIP_META } from '../config/transactionTypeMeta';
import { getCategoryLabel, getSubcategoryLabel } from './expenseCategoryLookup';
import { getBalanceEffect } from './transactionBalance';
import type { Account } from '../types/account';
import type { ExpenseCategoryRecord } from '../types/category';
import type { Transaction } from '../types/transaction';

/** The category as shown in lists, or null for types that don't have one. */
export function getTransactionCategory(
  transaction: Transaction,
  categories: ExpenseCategoryRecord[],
): string | null {
  switch (transaction.type) {
    case 'income':
      return incomeCategoryMeta[transaction.category]?.label ?? transaction.category;
    case 'expense':
    case 'refund': {
      const category = getCategoryLabel(categories, transaction.category);
      if (!transaction.subcategory) return category;
      return `${category} · ${getSubcategoryLabel(categories, transaction.category, transaction.subcategory)}`;
    }
    default:
      return null;
  }
}

/**
 * What to call a transaction in a list. People recognise who they paid or
 * who paid them first, then their own description; the category is only
 * used when there's nothing better, so a row is never "(No description)".
 */
export function getTransactionName(transaction: Transaction, categories: ExpenseCategoryRecord[]): string {
  if (transaction.type === 'transfer') return transaction.description || 'Account transfer';
  if (transaction.type === 'adjustment') return transaction.reason || transaction.description || 'Balance adjustment';
  const who = transaction.type === 'income' ? transaction.source : transaction.merchant;
  return (
    who ||
    transaction.description ||
    getTransactionCategory(transaction, categories) ||
    TRANSACTION_TYPE_CHIP_META[transaction.type].label
  );
}

export function getTransactionAccount(transaction: Transaction, accountsById: Record<string, Account>): string {
  if (transaction.type === 'transfer') {
    const from = accountsById[transaction.fromAccountId]?.name ?? 'Deleted account';
    const to = accountsById[transaction.toAccountId]?.name ?? 'Deleted account';
    return `${from} to ${to}`;
  }
  return accountsById[transaction.accountId]?.name ?? 'Deleted account';
}

/** The amount with its effect on the balance: minus for money out, plus for
 * money in. A transfer is neither, so it carries no sign. */
export function getSignedAmount(transaction: Transaction): number {
  if (transaction.type === 'transfer') return transaction.amount;
  return getBalanceEffect(
    transaction.type,
    transaction.amount,
    transaction.type === 'adjustment' ? transaction.direction : undefined,
  );
}

export function getTransactionCurrency(
  transaction: Transaction,
  accountsById: Record<string, Account>,
): string | undefined {
  const accountId = transaction.type === 'transfer' ? transaction.fromAccountId : transaction.accountId;
  return accountsById[accountId]?.currency;
}
