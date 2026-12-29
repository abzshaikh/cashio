import { describe, expect, it } from 'vitest';
import { getSignedAmount, getTransactionAccount, getTransactionName } from './transactionDisplay';
import type { Account } from '../types/account';
import type { Transaction } from '../types/transaction';

const base = {
  id: 't',
  userId: 'u',
  date: '2026-01-01',
  description: '',
  notes: '',
  merchant: '',
  tags: [],
  createdAt: '',
  updatedAt: '',
  amount: 500,
};
const expense = {
  ...base,
  type: 'expense',
  accountId: 'a',
  category: 'food',
  subcategory: '',
  paymentMethod: 'cash',
} as Transaction;
const transfer = { ...base, type: 'transfer', fromAccountId: 'a', toAccountId: 'gone' } as Transaction;
const accounts = { a: { name: 'Cash' } as Account };

describe('getTransactionName', () => {
  it('uses the merchant, then the description, then the category', () => {
    const named = { ...expense, merchant: 'Cafe', description: 'Lunch' } as Transaction;
    expect(getTransactionName(named, [])).toBe('Cafe');
    expect(getTransactionName({ ...named, merchant: '' } as Transaction, [])).toBe('Lunch');
    expect(getTransactionName(expense, [])).toMatch(/food/i);
  });
});

describe('getTransactionAccount', () => {
  it('names both ends of a transfer, even when one is gone', () => {
    expect(getTransactionAccount(transfer, accounts)).toBe('Cash to Deleted account');
  });
});

describe('getSignedAmount', () => {
  it('signs money out and leaves transfers unsigned', () => {
    expect(getSignedAmount(expense)).toBe(-500);
    expect(getSignedAmount(transfer)).toBe(500);
  });
});
