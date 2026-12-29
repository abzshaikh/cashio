/**
 * Small things remembered on this device for the signed-in user: unfinished
 * forms and the last account used. Every key is scoped to a user id so two
 * people sharing a browser never see each other's entries, and signing out
 * wipes that user's scope.
 */
const PREFIX = 'coinlo';
const SCHEMA_VERSION = 1;
const DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

let scope = 'anon';

export function setMemoryScope(userId: string | null): void {
  scope = userId ?? 'anon';
}

function keyFor(kind: 'draft' | 'last', id: string): string {
  return `${PREFIX}:${scope}:${kind}:${id}`;
}

// Storage can be missing or full (private windows, blocked site data). None
// of this is worth an error, so every access fails quietly.
function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Not remembered this time; nothing else depends on it.
  }
}

function remove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Same as above.
  }
}

export interface Draft<T> {
  data: T;
  updatedAt: number;
}

export function saveDraft<T>(id: string, data: T): void {
  write(keyFor('draft', id), JSON.stringify({ data, updatedAt: Date.now(), schemaVersion: SCHEMA_VERSION }));
}

/** Dates come back as `Date` objects, since that's what the forms hold. */
export function loadDraft<T>(id: string): Draft<T> | null {
  const key = keyFor('draft', id);
  const raw = read(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw, (_key, value: unknown) =>
      typeof value === 'string' && ISO_DATE_TIME.test(value) ? new Date(value) : value,
    ) as Draft<T> & { schemaVersion: number };
    const expired = Date.now() - parsed.updatedAt > DRAFT_MAX_AGE_MS;
    if (parsed.schemaVersion !== SCHEMA_VERSION || expired) {
      remove(key);
      return null;
    }
    return { data: parsed.data, updatedAt: parsed.updatedAt };
  } catch {
    remove(key);
    return null;
  }
}

export function clearDraft(id: string): void {
  remove(keyFor('draft', id));
}

export function rememberLastAccount(accountId: string): void {
  if (accountId) write(keyFor('last', 'account'), accountId);
}

/**
 * The account to preselect on a new entry: the saved default, then the one
 * used last on this device, then the first in the list. Ids that no longer
 * match a real account are skipped, so a deleted account is never picked.
 */
export function pickAccountId(preferredId: string | null | undefined, availableIds: string[]): string {
  const candidates = [preferredId, read(keyFor('last', 'account'))];
  return candidates.find((id): id is string => Boolean(id) && availableIds.includes(id as string)) ?? availableIds[0] ?? '';
}

/** Forgets everything stored for a user on this device. */
export function clearMemoryFor(userId: string): void {
  try {
    const prefix = `${PREFIX}:${userId}:`;
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Storage unavailable means there was nothing to forget.
  }
}
