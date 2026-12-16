import fs from 'node:fs';
import path from 'node:path';

export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'ex333m@gmail.com').trim().toLowerCase();

let cachedFirebaseApiKey: string | null = null;

function getFirebaseWebApiKey(): string {
  if (cachedFirebaseApiKey !== null) return cachedFirebaseApiKey;
  const fromEnv = process.env.FIREBASE_WEB_API_KEY?.trim();
  if (fromEnv) {
    cachedFirebaseApiKey = fromEnv;
    return cachedFirebaseApiKey;
  }
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(cfgPath, 'utf8');
    const parsed = JSON.parse(raw) as { apiKey?: unknown };
    if (typeof parsed.apiKey === 'string' && parsed.apiKey.trim()) {
      cachedFirebaseApiKey = parsed.apiKey.trim();
      return cachedFirebaseApiKey;
    }
  } catch {
    // Fallback below
  }
  cachedFirebaseApiKey = '';
  return '';
}

export interface AdminAuthResult {
  ok: boolean;
  status: number;
  email?: string;
  uid?: string;
  error?: string;
}

/**
 * Verifies a Firebase Auth ID token via Firebase Identity Toolkit `accounts:lookup`
 * and confirms the caller is the verified Boss/Admin account (`ex333m@gmail.com`).
 */
export async function verifyAdminRequestHeader(
  authHeader: string | null | undefined
): Promise<AdminAuthResult> {
  const raw = typeof authHeader === 'string' ? authHeader.trim() : '';
  if (!raw.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      error: 'Требуется вход в аккаунт Босса (Google Auth).',
    };
  }

  const idToken = raw.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192 || !/^[A-Za-z0-9._-]+$/.test(idToken)) {
    return {
      ok: false,
      status: 401,
      error: 'Недействительный токен авторизации.',
    };
  }

  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      error: 'Серверная проверка авторизации временно недоступна.',
    };
  }

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(8_000),
      }
    );

    if (!res.ok) {
      return {
        ok: false,
        status: 401,
        error: 'Сессия истекла — войдите через Google заново.',
      };
    }

    const data = (await res.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        disabled?: boolean;
      }>;
    };

    const account = Array.isArray(data.users) ? data.users[0] : undefined;
    if (!account || account.disabled) {
      return {
        ok: false,
        status: 401,
        error: 'Аккаунт не найден или отключён.',
      };
    }

    const email = typeof account.email === 'string' ? account.email.trim().toLowerCase() : '';
    if (!account.emailVerified || email !== ADMIN_EMAIL) {
      return {
        ok: false,
        status: 403,
        error: 'Запускать генерацию игр может только администратор (Босс).',
      };
    }

    return {
      ok: true,
      status: 200,
      email,
      uid: account.localId || '',
    };
  } catch {
    return {
      ok: false,
      status: 503,
      error: 'Не удалось проверить права администратора. Попробуйте ещё раз.',
    };
  }
}
