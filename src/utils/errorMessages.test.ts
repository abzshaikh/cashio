import { describe, expect, it } from 'vitest';
import { FirebaseError } from 'firebase/app';
import { getActionErrorMessage } from './errorMessages';

describe('getActionErrorMessage', () => {
  it('passes on sentences written by our own services', () => {
    expect(getActionErrorMessage(new Error('The selected account no longer exists.'))).toBe(
      'The selected account no longer exists.',
    );
  });

  it('never shows a Firebase message', () => {
    const error = new FirebaseError('permission-denied', 'Missing or insufficient permissions.');
    expect(getActionErrorMessage(error)).toMatch(/^We couldn’t save this/);
    expect(getActionErrorMessage(error, 'We couldn’t delete the tag.')).toBe('We couldn’t delete the tag.');
  });

  it('falls back for anything that isn’t an error', () => {
    expect(getActionErrorMessage('nope')).toMatch(/^We couldn’t save this/);
  });
});
