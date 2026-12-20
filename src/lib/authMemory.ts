export interface RememberedAuthHint {
  email: string;
  fullName: string;
  authProvider: 'google' | 'password';
  lastUsedAt: string;
}

const LEGACY_STORAGE_KEY = 'bw_last_auth';
const ACCOUNTS_STORAGE_KEY = 'bw_remembered_accounts';
const MAX_REMEMBERED_ACCOUNTS = 10;

function normalizeHint(raw: unknown): RememberedAuthHint | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<RememberedAuthHint>;
  if (typeof parsed.email !== 'string') return null;
  const email = parsed.email.trim().toLowerCase();
  if (!email || !email.includes('@')) return null;
  return {
    email,
    fullName: typeof parsed.fullName === 'string' ? parsed.fullName.trim().slice(0, 100) : '',
    authProvider: parsed.authProvider === 'google' ? 'google' : 'password',
    lastUsedAt: typeof parsed.lastUsedAt === 'string' ? parsed.lastUsedAt : '',
  };
}

/**
 * Returns saved non-sensitive account hints (email, display name, auth provider)
 * ordered most-recent first. Never stores passwords or session tokens.
 */
export function getRememberedAccounts(): RememberedAuthHint[] {
  if (typeof window === 'undefined') return [];
  const collected: RememberedAuthHint[] = [];
  const seen = new Set<string>();

  try {
    const rawList = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (rawList) {
      const parsed = JSON.parse(rawList);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          const hint = normalizeHint(item);
          if (hint && !seen.has(hint.email)) {
            seen.add(hint.email);
            collected.push(hint);
          }
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }

  try {
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyHint = normalizeHint(JSON.parse(legacyRaw));
      if (legacyHint && !seen.has(legacyHint.email)) {
        seen.add(legacyHint.email);
        collected.push(legacyHint);
      }
    }
  } catch {
    // Ignore legacy read errors
  }

  return collected.slice(0, MAX_REMEMBERED_ACCOUNTS);
}

export function getRememberedAuthHint(): RememberedAuthHint | null {
  const list = getRememberedAccounts();
  return list[0] || null;
}

export function saveRememberedAuthHint(hint: {
  email: string;
  fullName?: string;
  authProvider: 'google' | 'password';
}): void {
  if (typeof window === 'undefined') return;
  const email = hint.email.trim().toLowerCase();
  if (!email || !email.includes('@')) return;

  try {
    const existing = getRememberedAccounts();
    const previous = existing.find((item) => item.email === email);
    const entry: RememberedAuthHint = {
      email,
      fullName: (hint.fullName || previous?.fullName || '').trim().slice(0, 100),
      authProvider: hint.authProvider,
      lastUsedAt: new Date().toISOString(),
    };
    const nextList = [entry, ...existing.filter((item) => item.email !== email)].slice(
      0,
      MAX_REMEMBERED_ACCOUNTS,
    );
    window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(nextList));
    window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function removeRememberedAccount(emailToRemove: string): RememberedAuthHint[] {
  if (typeof window === 'undefined') return [];
  const clean = emailToRemove.trim().toLowerCase();
  try {
    const remaining = getRememberedAccounts().filter((item) => item.email !== clean);
    if (remaining.length > 0) {
      window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(remaining));
      window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(remaining[0]));
    } else {
      window.localStorage.removeItem(ACCOUNTS_STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    return remaining;
  } catch {
    return [];
  }
}

export function clearRememberedAuthHint(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ACCOUNTS_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
