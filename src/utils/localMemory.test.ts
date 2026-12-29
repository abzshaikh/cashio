import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearDraft,
  clearMemoryFor,
  loadDraft,
  pickAccountId,
  rememberLastAccount,
  saveDraft,
  setMemoryScope,
} from './localMemory';

afterEach(() => {
  setMemoryScope(null);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('drafts', () => {
  it('round-trips values, with dates as Date objects', () => {
    const date = new Date('2026-03-04T10:00:00.000Z');
    saveDraft('expense', { amount: 250, merchant: 'Cafe', date });
    const draft = loadDraft<{ amount: number; merchant: string; date: Date }>('expense');
    expect(draft?.data).toEqual({ amount: 250, merchant: 'Cafe', date });
    expect(draft?.data.date).toBeInstanceOf(Date);
  });

  it('keeps each user’s drafts to themselves', () => {
    setMemoryScope('ada');
    saveDraft('expense', { amount: 1 });
    setMemoryScope('grace');
    expect(loadDraft('expense')).toBeNull();
    setMemoryScope('ada');
    expect(loadDraft('expense')).not.toBeNull();
  });

  it('forgets a draft once cleared, and after 30 days', () => {
    saveDraft('expense', { amount: 1 });
    clearDraft('expense');
    expect(loadDraft('expense')).toBeNull();

    vi.useFakeTimers();
    vi.setSystemTime('2026-01-01');
    saveDraft('expense', { amount: 1 });
    vi.setSystemTime('2026-02-05');
    expect(loadDraft('expense')).toBeNull();
  });

  it('ignores something unreadable in storage', () => {
    window.localStorage.setItem('coinlo:anon:draft:expense', '{not json');
    expect(loadDraft('expense')).toBeNull();
  });

  it('carries on quietly when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(() => saveDraft('expense', { amount: 1 })).not.toThrow();
  });
});

describe('pickAccountId', () => {
  it('prefers the saved default, then the last used, then the first', () => {
    expect(pickAccountId(null, ['a', 'b', 'c'])).toBe('a');
    rememberLastAccount('b');
    expect(pickAccountId(null, ['a', 'b', 'c'])).toBe('b');
    expect(pickAccountId('c', ['a', 'b', 'c'])).toBe('c');
  });

  it('never picks an account that no longer exists', () => {
    rememberLastAccount('gone');
    expect(pickAccountId('also-gone', ['a'])).toBe('a');
    expect(pickAccountId('also-gone', [])).toBe('');
  });
});

describe('clearMemoryFor', () => {
  it('wipes one user and leaves everything else', () => {
    setMemoryScope('ada');
    saveDraft('expense', { amount: 1 });
    setMemoryScope('grace');
    saveDraft('expense', { amount: 2 });
    window.localStorage.setItem('unrelated', 'x');

    clearMemoryFor('ada');

    expect(loadDraft('expense')).not.toBeNull();
    expect(window.localStorage.getItem('unrelated')).toBe('x');
    setMemoryScope('ada');
    expect(loadDraft('expense')).toBeNull();
  });
});
