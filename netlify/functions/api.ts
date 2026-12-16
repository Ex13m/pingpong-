import crypto from 'node:crypto';
import {
  getDailyAgentStatus,
  hydrateForgedGamesFromFirestoreOnce,
  mergeExternalForgedGames,
  runDailyGameForgeAgent,
} from '../../server/dailyGameAgent.ts';
import {
  checkGitHubConnection,
  renderAutoChangelogMarkdown,
  renderForgedArchiveMarkdown,
} from '../../server/githubAutoPublish.ts';
import { verifyAdminRequestHeader } from '../../server/adminAuth.ts';

const CAPTCHA_HMAC_SECRET = process.env.CAPTCHA_SECRET || crypto.randomBytes(32).toString('hex');
const CAPTCHA_TTL_MS = 5 * 60 * 1000;
const CAPTCHA_TOLERANCE_DEG = 18;
const FORCE_COOLDOWN_MS = 10 * 60 * 1000;
const MAX_BODY_BYTES = 256 * 1024;

type CaptchaShape = 'fighter' | 'mech_head' | 'prism';

const lastForceRunByIp = new Map<string, number>();

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getClientIp(req: Request): string {
  const nfIp = req.headers.get('x-nf-client-connection-ip');
  if (nfIp && nfIp.trim()) return nfIp.trim();
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd && fwd.trim()) return fwd.split(',')[0].trim();
  return 'netlify-client';
}

async function parseJsonBody(req: Request): Promise<Record<string, unknown> | null> {
  const raw = await req.text();
  if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) {
    return null;
  }
  if (!raw.trim()) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function hmacSign(payload: string): string {
  return crypto.createHmac('sha256', CAPTCHA_HMAC_SECRET).update(payload).digest('hex').slice(0, 32);
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function angularDiffDeg(a: number, b: number): number {
  const diff = (((a - b) % 360) + 540) % 360 - 180;
  return Math.abs(diff);
}

function createStatelessChallengeId(targetAngleDeg: number, createdAt: number, expiresAt: number): string {
  const nonce = crypto.randomBytes(6).toString('hex');
  const payload = `${nonce}.${targetAngleDeg}.${createdAt}.${expiresAt}`;
  const sig = hmacSign(payload);
  return `nfcap_${Buffer.from(`${payload}.${sig}`, 'utf8').toString('base64url')}`;
}

function verifyStatelessChallengeId(
  challengeId: string
): { targetAngleDeg: number; createdAt: number; expiresAt: number } | null {
  if (!challengeId.startsWith('nfcap_')) return null;
  try {
    const decoded = Buffer.from(challengeId.slice('nfcap_'.length), 'base64url').toString('utf8');
    const parts = decoded.split('.');
    if (parts.length !== 5) return null;
    const [nonce, targetStr, createdStr, expiresStr, sig] = parts;
    if (!nonce || !sig) return null;
    const payload = `${nonce}.${targetStr}.${createdStr}.${expiresStr}`;
    const expectedSig = hmacSign(payload);
    if (!timingSafeHexEqual(sig, expectedSig)) return null;
    const targetAngleDeg = Number(targetStr);
    const createdAt = Number(createdStr);
    const expiresAt = Number(expiresStr);
    if (!Number.isFinite(targetAngleDeg) || !Number.isFinite(createdAt) || !Number.isFinite(expiresAt)) {
      return null;
    }
    return { targetAngleDeg, createdAt, expiresAt };
  } catch {
    return null;
  }
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const pathname = url.pathname.replace(/\/+$/, '');
  const method = req.method.toUpperCase();

  // --- Pseudo-3D Atari Human Verification CAPTCHA ---
  if (pathname === '/api/captcha/challenge' && method === 'GET') {
    const now = Date.now();
    const shapes: CaptchaShape[] = ['fighter', 'mech_head', 'prism'];
    const shape = shapes[crypto.randomInt(0, shapes.length)];
    const targetAngleDeg = crypto.randomInt(0, 24) * 15;
    const offset = 75 + crypto.randomInt(0, 210);
    const startAngleDeg = (targetAngleDeg + offset) % 360;
    const expiresAt = now + CAPTCHA_TTL_MS;
    const challengeId = createStatelessChallengeId(targetAngleDeg, now, expiresAt);

    return jsonResponse({
      challengeId,
      targetAngleDeg,
      startAngleDeg,
      shape,
      expiresAt,
    });
  }

  if (pathname === '/api/captcha/verify' && method === 'POST') {
    const body = await parseJsonBody(req);
    if (!body) {
      return jsonResponse({ verified: false, error: 'Некорректные данные проверки.' }, 400);
    }
    const challengeId = typeof body.challengeId === 'string' ? body.challengeId.trim() : '';
    const angleDeg = Number(body.angleDeg);
    const elapsedMs = Number(body.elapsedMs);

    if (!challengeId || !Number.isFinite(angleDeg)) {
      return jsonResponse({ verified: false, error: 'Некорректные данные проверки.' }, 400);
    }

    const parsed = verifyStatelessChallengeId(challengeId);
    const now = Date.now();
    if (!parsed || now > parsed.expiresAt) {
      return jsonResponse(
        { verified: false, error: 'Код проверки истёк. Обновите 3D-сцену.' },
        410
      );
    }

    const serverElapsed = now - parsed.createdAt;
    if (serverElapsed < 350 || (Number.isFinite(elapsedMs) && elapsedMs < 300)) {
      return jsonResponse(
        { verified: false, error: 'Слишком быстро! Поверните 3D-модель вручную.' },
        429
      );
    }

    const diff = angularDiffDeg(angleDeg, parsed.targetAngleDeg);
    if (diff > CAPTCHA_TOLERANCE_DEG) {
      return jsonResponse(
        {
          verified: false,
          error: `Отклонение ${Math.round(diff)}° — наведите нос корабля точно на зелёный маяк!`,
        },
        400
      );
    }

    const tokenPayload = `${challengeId.slice(0, 24)}.${now}`;
    const token = `${tokenPayload}.${hmacSign(tokenPayload)}`;
    return jsonResponse({ verified: true, token, verifiedAt: now });
  }

  // --- Daily Arcade Scout & Game Forge Agent ---
  if (pathname === '/api/daily-agent/games' && method === 'GET') {
    await hydrateForgedGamesFromFirestoreOnce();
    return jsonResponse(getDailyAgentStatus());
  }

  if (pathname === '/api/daily-agent/docs' && method === 'GET') {
    await hydrateForgedGamesFromFirestoreOnce();
    const status = getDailyAgentStatus();
    return jsonResponse({
      count: status.games.length,
      archiveMarkdown: renderForgedArchiveMarkdown(status.games),
      changelogMarkdown: renderAutoChangelogMarkdown(status.games),
      githubAutoPublishEnabled: status.githubAutoPublishEnabled,
      lastGitHubPushAt: status.lastGitHubPushAt,
      lastGitHubCommitUrl: status.lastGitHubCommitUrl,
    });
  }

  if (pathname === '/api/daily-agent/health' && method === 'GET') {
    await hydrateForgedGamesFromFirestoreOnce();
    const status = getDailyAgentStatus();
    const github = await checkGitHubConnection();
    return jsonResponse({
      ok: true,
      runtime: 'netlify-functions',
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      archivedGamesCount: status.games.length,
      intervalDays: status.intervalDays,
      monthlyCreatedCount: status.monthlyCreatedCount,
      monthlyLimit: status.monthlyLimit,
      dailyCreatedCount: status.dailyCreatedCount,
      dailyLimit: status.dailyLimit,
      nextScheduledRunAt: status.nextScheduledRunAt,
      quotaCooldownUntil: status.quotaCooldownUntil,
      lastError: status.lastError,
      github,
    });
  }

  if (pathname === '/api/daily-agent/sync' && method === 'POST') {
    const authCheck = await verifyAdminRequestHeader(req.headers.get('authorization'));
    if (!authCheck.ok) {
      return jsonResponse({ ok: false, error: authCheck.error }, authCheck.status);
    }
    await hydrateForgedGamesFromFirestoreOnce();
    const body = await parseJsonBody(req);
    const incoming = body && Array.isArray(body.games) ? body.games.slice(0, 100) : [];
    mergeExternalForgedGames(incoming);
    return jsonResponse(getDailyAgentStatus());
  }

  if (pathname === '/api/daily-agent/run' && method === 'POST') {
    const authCheck = await verifyAdminRequestHeader(req.headers.get('authorization'));
    if (!authCheck.ok) {
      return jsonResponse(
        { ok: false, error: authCheck.error, status: getDailyAgentStatus() },
        authCheck.status
      );
    }
    const body = await parseJsonBody(req);
    if (!body) {
      return jsonResponse({ ok: false, error: 'Некорректный JSON-запрос.' }, 400);
    }

    try {
      const force = body.force === true;
      const hint = typeof body.hint === 'string' ? body.hint.slice(0, 80) : '';

      const ip = getClientIp(req);
      const now = Date.now();
      if (force) {
        const prev = lastForceRunByIp.get(ip) ?? 0;
        if (now - prev < FORCE_COOLDOWN_MS) {
          const waitSec = Math.ceil((FORCE_COOLDOWN_MS - (now - prev)) / 1000);
          return jsonResponse(
            {
              ok: false,
              error: `Подождите ${waitSec}с перед новым запуском агента.`,
              status: getDailyAgentStatus(),
            },
            429
          );
        }
      }

      const game = await runDailyGameForgeAgent({ force, hint });
      if (force) {
        lastForceRunByIp.set(ip, Date.now());
      }
      return jsonResponse({
        ok: true,
        game,
        status: getDailyAgentStatus(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Daily agent failed';
      const statusCode = message.includes('GEMINI_API_KEY') ? 503 : 500;
      return jsonResponse(
        {
          ok: false,
          error: message,
          status: getDailyAgentStatus(),
        },
        statusCode
      );
    }
  }

  return jsonResponse({ ok: false, error: 'API route not found' }, 404);
}

export const config = {
  path: '/api/*',
};
