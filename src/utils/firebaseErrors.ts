import { FirebaseError } from 'firebase/app';

/**
 * Centralized mapping from Firebase Auth error codes to user-facing
 * messages. Firebase intentionally reports both "wrong password" and
 * "no such user" as the single `auth/invalid-credential` code (to avoid
 * leaking which emails are registered), so both are handled together here.
 */
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'That email and password don’t match. Check both, or reset your password.',
  'auth/invalid-email': 'Enter an email address like name@example.com.',
  'auth/user-disabled': 'This account is turned off, so it can’t be used to sign in.',
  'auth/user-not-found': 'That email and password don’t match. Check both, or reset your password.',
  'auth/wrong-password': 'That email and password don’t match. Check both, or reset your password.',
  'auth/email-already-in-use': 'There’s already an account with this email. Sign in instead.',
  'auth/weak-password': 'Choose a longer password with a mix of letters and numbers.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes, then try again.',
  'auth/network-request-failed': 'We couldn’t reach Coinlo. Check your connection and try again.',
  'auth/popup-closed-by-user': 'Sign-in was cancelled.',
  'auth/requires-recent-login': 'Sign in again to finish this.',
};

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    return AUTH_ERROR_MESSAGES[error.code] ?? 'Something went wrong on our end. Try again.';
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong on our end. Try again.';
}
