const SAVE_FALLBACK = 'We couldn’t save this. Check your connection and try again.';

/**
 * Turns a caught error into something worth reading. Our own services throw
 * plain sentences ("The selected account no longer exists."), which pass
 * through. Firebase errors carry a `code` and a message written for
 * developers, so those become the fallback instead.
 */
export function getActionErrorMessage(error: unknown, fallback: string = SAVE_FALLBACK): string {
  if (!(error instanceof Error) || 'code' in error || !error.message) return fallback;
  return error.message;
}
