import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import {
  getDailyAgentStatus,
  hydrateForgedGamesFromFirestoreOnce,
  mergeExternalForgedGames,
  runDailyGameForgeAgent,
  startDailyAgentScheduler,
} from './server/dailyGameAgent.ts';
import {
  checkGitHubConnection,
  renderAutoChangelogMarkdown,
  renderForgedArchiveMarkdown,
} from './server/githubAutoPublish.ts';
import { verifyAdminRequestHeader } from './server/adminAuth.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Per-IP rate limiter for forced agent runs (1 forced forge per 10 minutes to protect monthly token budget)
const lastForceRunByIp = new Map<string, number>();
const FORCE_COOLDOWN_MS = 10 * 60 * 1000;

// Pseudo-3D Atari Human Verification CAPTCHA store (bounded, single-use, 5-min TTL)
const CAPTCHA_HMAC_SECRET = process.env.CAPTCHA_SECRET || crypto.randomBytes(32).toString('hex');
const CAPTCHA_TTL_MS = 5 * 60 * 1000;
const CAPTCHA_MAX_ACTIVE = 500;
const CAPTCHA_TOLERANCE_DEG = 18;
type CaptchaShape = 'fighter' | 'mech_head' | 'prism';

interface CaptchaChallengeRecord {
  id: string;
  targetAngleDeg: number;
  startAngleDeg: number;
  shape: CaptchaShape;
  createdAt: number;
  expiresAt: number;
}

const captchaChallenges = new Map<string, CaptchaChallengeRecord>();

function pruneExpiredCaptchas(now = Date.now()): void {
  for (const [id, rec] of captchaChallenges.entries()) {
    if (now > rec.expiresAt) {
      captchaChallenges.delete(id);
    }
  }
  while (captchaChallenges.size >= CAPTCHA_MAX_ACTIVE) {
    const oldestKey = captchaChallenges.keys().next().value;
    if (!oldestKey) break;
    captchaChallenges.delete(oldestKey);
  }
}

function angularDiffDeg(a: number, b: number): number {
  const diff = (((a - b) % 360) + 540) % 360 - 180;
  return Math.abs(diff);
}

function signCaptchaToken(challengeId: string, issuedAt: number): string {
  const payload = `${challengeId}.${issuedAt}`;
  const sig = crypto.createHmac('sha256', CAPTCHA_HMAC_SECRET).update(payload).digest('hex').slice(0, 32);
  return `${payload}.${sig}`;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'local';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // --- API: Pseudo-3D Atari Human Verification CAPTCHA ---
  app.get('/api/captcha/challenge', (_req: Request, res: Response) => {
    const now = Date.now();
    pruneExpiredCaptchas(now);
    const id = `cap_${crypto.randomBytes(8).toString('hex')}`;
    const shapes: CaptchaShape[] = ['fighter', 'mech_head', 'prism'];
    const shape = shapes[crypto.randomInt(0, shapes.length)];
    // Target beacon angle in multiples of 15 degrees so alignment is crisp and readable
    const targetAngleDeg = crypto.randomInt(0, 24) * 15;
    // Start at least 60 degrees away from target so user must genuinely rotate the 3D craft
    const offset = 75 + crypto.randomInt(0, 210);
    const startAngleDeg = (targetAngleDeg + offset) % 360;
    const record: CaptchaChallengeRecord = {
      id,
      targetAngleDeg,
      startAngleDeg,
      shape,
      createdAt: now,
      expiresAt: now + CAPTCHA_TTL_MS,
    };
    captchaChallenges.set(id, record);
    res.json({
      challengeId: id,
      targetAngleDeg,
      startAngleDeg,
      shape,
      expiresAt: record.expiresAt,
    });
  });

  app.post('/api/captcha/verify', (req: Request, res: Response) => {
    const now = Date.now();
    pruneExpiredCaptchas(now);
    const challengeId = typeof req.body?.challengeId === 'string' ? req.body.challengeId.trim() : '';
    const angleDeg = Number(req.body?.angleDeg);
    const elapsedMs = Number(req.body?.elapsedMs);

    if (!challengeId || !Number.isFinite(angleDeg)) {
      res.status(400).json({ verified: false, error: 'Некорректные данные проверки.' });
      return;
    }

    const record = captchaChallenges.get(challengeId);
    if (!record || now > record.expiresAt) {
      captchaChallenges.delete(challengeId);
      res.status(410).json({ verified: false, error: 'Код проверки истёк. Обновите 3D-сцену.' });
      return;
    }

    // Consume challenge (single-use to prevent replay)
    captchaChallenges.delete(challengeId);

    const serverElapsed = now - record.createdAt;
    if (serverElapsed < 350 || (Number.isFinite(elapsedMs) && elapsedMs < 300)) {
      res.status(429).json({
        verified: false,
        error: 'Слишком быстро! Поверните 3D-модель вручную.',
      });
      return;
    }

    const diff = angularDiffDeg(angleDeg, record.targetAngleDeg);
    if (diff > CAPTCHA_TOLERANCE_DEG) {
      res.status(400).json({
        verified: false,
        error: `Отклонение ${Math.round(diff)}° — наведите нос корабля точно на зелёный маяк!`,
      });
      return;
    }

    const token = signCaptchaToken(challengeId, now);
    res.json({
      verified: true,
      token,
      verifiedAt: now,
    });
  });

  // --- API: Daily Arcade Scout & Game Forge Agent ---
  app.get('/api/daily-agent/games', async (_req: Request, res: Response) => {
    await hydrateForgedGamesFromFirestoreOnce();
    res.json(getDailyAgentStatus());
  });

  app.get('/api/daily-agent/docs', async (_req: Request, res: Response) => {
    await hydrateForgedGamesFromFirestoreOnce();
    const status = getDailyAgentStatus();
    res.json({
      count: status.games.length,
      archiveMarkdown: renderForgedArchiveMarkdown(status.games),
      changelogMarkdown: renderAutoChangelogMarkdown(status.games),
      githubAutoPublishEnabled: status.githubAutoPublishEnabled,
      lastGitHubPushAt: status.lastGitHubPushAt,
      lastGitHubCommitUrl: status.lastGitHubCommitUrl,
    });
  });

  app.get('/api/daily-agent/health', async (_req: Request, res: Response) => {
    await hydrateForgedGamesFromFirestoreOnce();
    const status = getDailyAgentStatus();
    const github = await checkGitHubConnection();
    res.json({
      ok: true,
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
  });

  app.post('/api/daily-agent/sync', async (req: Request, res: Response) => {
    const authCheck = await verifyAdminRequestHeader(req.headers.authorization);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ ok: false, error: authCheck.error });
      return;
    }
    await hydrateForgedGamesFromFirestoreOnce();
    const incoming = Array.isArray(req.body?.games) ? req.body.games.slice(0, 100) : [];
    mergeExternalForgedGames(incoming);
    res.json(getDailyAgentStatus());
  });

  app.post('/api/daily-agent/run', async (req: Request, res: Response) => {
    const authCheck = await verifyAdminRequestHeader(req.headers.authorization);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({
        ok: false,
        error: authCheck.error,
        status: getDailyAgentStatus(),
      });
      return;
    }

    try {
      const force = req.body?.force === true;
      const hint = typeof req.body?.hint === 'string' ? req.body.hint.slice(0, 80) : '';

      const ip = getClientIp(req);
      const now = Date.now();
      if (force) {
        const prev = lastForceRunByIp.get(ip) ?? 0;
        if (now - prev < FORCE_COOLDOWN_MS) {
          const waitSec = Math.ceil((FORCE_COOLDOWN_MS - (now - prev)) / 1000);
          res.status(429).json({
            error: `Подождите ${waitSec}с перед новым запуском агента.`,
            status: getDailyAgentStatus(),
          });
          return;
        }
      }

      const game = await runDailyGameForgeAgent({ force, hint });
      if (force) {
        lastForceRunByIp.set(ip, Date.now());
      }
      res.json({
        ok: true,
        game,
        status: getDailyAgentStatus(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Daily agent failed';
      const statusCode = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(statusCode).json({
        ok: false,
        error: message,
        status: getDailyAgentStatus(),
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Atari Arcade Server] Listening on http://0.0.0.0:${PORT}`);
    startDailyAgentScheduler();
  });
}

void startServer();
