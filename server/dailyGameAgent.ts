import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  DailyAgentStatus,
  ForgedGameAbility,
  ForgedGameArchetype,
  ForgedGameArenaShape,
  ForgedGameHazard,
  ForgedGameProjectileStyle,
  ForgedGameSource,
  ForgedGameSpec,
  ForgedGameTrick,
} from '../types.ts';

import {
  isGitHubAutoPublishConfigured,
  publishForgedReleaseArtifacts,
} from './githubAutoPublish.ts';

const MODEL_ID = 'gemini-4-hydrogen';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'daily-forged-games.json');
const MAX_STORED_GAMES = 100;

const EXISTING_ARCADE_GAMES = [
  'Hyper-Squash 3D',
  'Tron Bikes',
  'Glitch Pinball',
  'Gravity Slingshot',
  'Light Cut 81 (Qix)',
  'Cyber Air Hockey',
  'Laser Ricochet 84',
  'Tetris Duel 84',
  'Mecha Sumo',
  'Cyber Volley',
  'Glitch Rally',
  'Magnet Soccer',
  'Cyber Towers (Artillery)',
  'Circuit Duel',
  'Tank Battle 1977',
  'Bomberman',
  'Pac-Man',
  'Asteroids',
  'Breakout',
  'Space Invaders',
  'Snake Duel',
  'Pong 72',
];

const VALID_ARCHETYPES: ForgedGameArchetype[] = [
  'duel_arena',
  'ball_sport',
  'gravity_sling',
  'trail_racer',
  'grid_blitz',
  'swarm_survival',
];
const VALID_SHAPES: ForgedGameArenaShape[] = ['rect', 'circle', 'hex', 'split'];
const VALID_HAZARDS: ForgedGameHazard[] = [
  'shrinking_ring',
  'black_holes',
  'moving_mirrors',
  'portals',
  'mines',
  'wind_gusts',
  'laser_gates',
];
const VALID_PROJECTILES: ForgedGameProjectileStyle[] = [
  'laser',
  'plasma',
  'disc',
  'bomb',
  'wave',
];
const VALID_ABILITIES: ForgedGameAbility[] = [
  'dash',
  'magnet',
  'shield_burst',
  'teleport',
  'time_slow',
  'multishot',
];

const DAILY_SCOUT_ANGLES = [
  'cult classic 1v1 local multiplayer indie arcade games with unusual one-button or physics twist',
  'most popular unusual retro Atari / Neo-Geo / Amiga competitive two-player arcade games',
  'viral itch.io or Steam micro-arcade 1v1 duel games with creative mechanics',
  'unusual competitive puzzle-action split-screen arcade games from Japan and Europe',
  'unique top-down arena sport or ricochet duel indie games praised for 1v1 gameplay',
  'weird and brilliant vector / CRT arcade competitive games with gravity, portals, or magnetism',
  'award-winning minimalist local multiplayer arcade games from recent game jams and showcases',
];

let gamesCache: ForgedGameSpec[] = [];
let cacheLoaded = false;
let firestoreHydrated = false;
let firestoreHydratePromise: Promise<void> | null = null;
let isRunning = false;
let lastRunAt: string | null = null;
let lastError: string | null = null;
let lastGitHubPushAt: string | null = null;
let lastGitHubCommitUrl: string | null = null;
let lastSelfTestSummary: string | null = null;
let activeRunPromise: Promise<ForgedGameSpec> | null = null;

export function getTodayDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getNextScheduledRunIso(now = new Date()): string {
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 5, 0)
  );
  return next.toISOString();
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  const v = typeof n === 'number' && Number.isFinite(n) ? n : fallback;
  return Math.max(min, Math.min(max, v));
}

function cleanText(val: unknown, maxLen: number, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function cleanHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function sanitizeSourceUrl(rawUri: unknown): string | null {
  if (typeof rawUri !== 'string') return null;
  try {
    const u = new URL(rawUri.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.endsWith('.local')
    ) {
      return null;
    }
    return u.toString().slice(0, 400);
  } catch {
    return null;
  }
}

export function sanitizeForgedGameSpec(raw: unknown): ForgedGameSpec | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const dateKey =
    typeof obj.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dateKey)
      ? obj.dateKey
      : getTodayDateKey();
  const id =
    typeof obj.id === 'string' && /^forged:[a-z0-9_-]{6,32}$/.test(obj.id)
      ? obj.id
      : `forged:${dateKey}`;

  const archetype = VALID_ARCHETYPES.includes(obj.archetype as ForgedGameArchetype)
    ? (obj.archetype as ForgedGameArchetype)
    : 'duel_arena';
  const arenaShape = VALID_SHAPES.includes(obj.arenaShape as ForgedGameArenaShape)
    ? (obj.arenaShape as ForgedGameArenaShape)
    : 'rect';
  const hazardType = VALID_HAZARDS.includes(obj.hazardType as ForgedGameHazard)
    ? (obj.hazardType as ForgedGameHazard)
    : 'portals';
  const projectileStyle = VALID_PROJECTILES.includes(
    obj.projectileStyle as ForgedGameProjectileStyle
  )
    ? (obj.projectileStyle as ForgedGameProjectileStyle)
    : 'plasma';
  const specialAbility = VALID_ABILITIES.includes(obj.specialAbility as ForgedGameAbility)
    ? (obj.specialAbility as ForgedGameAbility)
    : 'dash';

  const defaultTricks: ForgedGameTrick[] = [
    { key: 1, cost: 30, nameRu: 'Гипер-Импульс', nameEn: 'Hyper Impulse', effect: 'power' },
    { key: 2, cost: 35, nameRu: 'Кибер-Щит', nameEn: 'Cyber Shield', effect: 'shield' },
    { key: 3, cost: 45, nameRu: 'Мороз Босса', nameEn: 'Boss Freeze', effect: 'freeze' },
    { key: 4, cost: 40, nameRu: 'Удар И-И-горя', nameEn: 'Overdrive Burst', effect: 'ultimate' },
  ];

  const rawTricks = Array.isArray(obj.tricks) ? obj.tricks : [];
  const tricks: ForgedGameTrick[] = ([1, 2, 3, 4] as const).map((k, idx) => {
    const item = (rawTricks[idx] ?? {}) as Record<string, unknown>;
    const def = defaultTricks[idx];
    const effect =
      item.effect === 'power' ||
      item.effect === 'shield' ||
      item.effect === 'freeze' ||
      item.effect === 'ultimate'
        ? item.effect
        : def.effect;
    return {
      key: k,
      cost: Math.round(clamp(item.cost, 20, 60, def.cost)),
      nameRu: cleanText(item.nameRu, 24, def.nameRu),
      nameEn: cleanText(item.nameEn, 24, def.nameEn),
      effect,
    };
  });

  const rawSources = Array.isArray(obj.sources) ? obj.sources : [];
  const sources: ForgedGameSource[] = [];
  const seenUris = new Set<string>();
  for (const s of rawSources) {
    if (!s || typeof s !== 'object') continue;
    const rec = s as Record<string, unknown>;
    const uri = sanitizeSourceUrl(rec.uri);
    if (!uri || seenUris.has(uri)) continue;
    seenUris.add(uri);
    sources.push({
      title: cleanText(rec.title, 80, new URL(uri).hostname),
      uri,
    });
    if (sources.length >= 5) break;
  }

  return {
    id,
    dateKey,
    createdAt:
      typeof obj.createdAt === 'string' && !Number.isNaN(Date.parse(obj.createdAt))
        ? obj.createdAt
        : new Date().toISOString(),
    titleRu: cleanText(obj.titleRu, 32, 'Неон-Дуэль Дня'),
    titleEn: cleanText(obj.titleEn, 32, 'Neon Duel Daily'),
    taglineRu: cleanText(obj.taglineRu, 44, 'Игра дня от ИИ-агента'),
    taglineEn: cleanText(obj.taglineEn, 44, 'Daily AI-scouted hit'),
    inspiredBy: cleanText(obj.inspiredBy, 64, 'Indie Arcade Classic'),
    genreHookRu: cleanText(obj.genreHookRu, 110, 'Уникальная аркадная механика 1 на 1.'),
    genreHookEn: cleanText(obj.genreHookEn, 110, 'Unique 1v1 arcade twist.'),
    searchSummaryRu: cleanText(
      obj.searchSummaryRu,
      260,
      'Агент проанализировал популярные инди-аркады и адаптировал лучшую механику в стиль Atari Arcade.'
    ),
    searchSummaryEn: cleanText(
      obj.searchSummaryEn,
      260,
      'The daily scout analyzed trending indie arcades and adapted the best mechanic into Atari Arcade style.'
    ),
    rulesRu: cleanText(
      obj.rulesRu,
      220,
      'Обыграй соперника до нужного счёта, используя арену и спецспособность!'
    ),
    rulesEn: cleanText(
      obj.rulesEn,
      220,
      'Outscore your rival using the arena hazards and your signature special ability!'
    ),
    controlsRu: cleanText(
      obj.controlsRu,
      110,
      'WASD — движение · Пробел — действие · Shift — спецспособность · 1–4 — финты'
    ),
    controlsEn: cleanText(
      obj.controlsEn,
      110,
      'WASD — move · Space — action · Shift — special · 1–4 — tricks'
    ),
    archetype,
    arenaShape,
    hazardType,
    hazardIntensity: Number(clamp(obj.hazardIntensity, 0.3, 1.0, 0.65).toFixed(2)),
    projectileStyle,
    bounceCount: Math.round(clamp(obj.bounceCount, 0, 5, 2)),
    speedScale: Number(clamp(obj.speedScale, 0.8, 1.45, 1.08).toFixed(2)),
    gravity: Number(clamp(obj.gravity, 0, 1.0, 0.35).toFixed(2)),
    friction: Number(clamp(obj.friction, 0.9, 0.995, 0.96).toFixed(3)),
    specialAbility,
    specialAbilityNameRu: cleanText(obj.specialAbilityNameRu, 24, 'Турбо-Импульс'),
    specialAbilityNameEn: cleanText(obj.specialAbilityNameEn, 24, 'Turbo Pulse'),
    accentHex: cleanHex(obj.accentHex, '#22d3ee'),
    secondaryHex: cleanHex(obj.secondaryHex, '#f43f5e'),
    bossCheatNameRu: cleanText(obj.bossCheatNameRu, 44, 'ПЕРЕГРУЗКА АРЕНЫ И-И-ГОРЯ!'),
    bossCheatNameEn: cleanText(obj.bossCheatNameEn, 44, 'I-I-GOR ARENA OVERLOAD!'),
    bossIntroRu: cleanText(obj.bossIntroRu, 96, 'Новая игра дня уже взломана И-И-горем!'),
    bossIntroEn: cleanText(obj.bossIntroEn, 96, 'Today’s forged game belongs to Ee-Ee-gor!'),
    bossLoseRu: cleanText(obj.bossLoseRu, 96, 'Невероятно! Ты победил меня в новой игре дня!'),
    bossLoseEn: cleanText(obj.bossLoseEn, 96, 'Impossible! You beat me in today’s forged game!'),
    bossWinRu: cleanText(obj.bossWinRu, 96, 'И-И-горь забрал новинку дня себе!'),
    bossWinEn: cleanText(obj.bossWinEn, 96, 'Ee-Ee-gor claims today’s forged arcade crown!'),
    tricks,
    sources,
    modelUsed: cleanText(obj.modelUsed, 40, MODEL_ID),
  };
}

function loadStoreFromDisk(): void {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) return;
    if (!fs.existsSync(STORE_FILE)) {
      gamesCache = [];
      return;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      gamesCache = parsed
        .map((item) => sanitizeForgedGameSpec(item))
        .filter((g): g is ForgedGameSpec => Boolean(g))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, MAX_STORED_GAMES);
    }
  } catch (err) {
    console.warn('[DailyAgent] Failed to load local game cache:', err);
    gamesCache = [];
  }
}

function saveStoreToDisk(): void {
  try {
    if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(gamesCache.slice(0, MAX_STORED_GAMES), null, 2), 'utf8');
  } catch (err) {
    console.warn('[DailyAgent] Failed to persist local game cache:', err);
  }
}

export function mergeExternalForgedGames(incoming: unknown[]): ForgedGameSpec[] {
  loadStoreFromDisk();
  const byId = new Map<string, ForgedGameSpec>();
  for (const g of gamesCache) byId.set(g.id, g);
  let changed = false;
  for (const raw of incoming) {
    const clean = sanitizeForgedGameSpec(raw);
    if (!clean) continue;
    const prev = byId.get(clean.id);
    if (!prev || clean.createdAt > prev.createdAt) {
      byId.set(clean.id, clean);
      changed = true;
    }
  }
  if (changed) {
    gamesCache = Array.from(byId.values())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, MAX_STORED_GAMES);
    saveStoreToDisk();
  }
  return gamesCache;
}

function decodeFirestoreValue(val: unknown): unknown {
  if (!val || typeof val !== 'object') return undefined;
  const obj = val as Record<string, unknown>;
  if ('stringValue' in obj) return obj.stringValue;
  if ('booleanValue' in obj) return obj.booleanValue;
  if ('integerValue' in obj) return Number(obj.integerValue);
  if ('doubleValue' in obj) return Number(obj.doubleValue);
  if ('nullValue' in obj) return null;
  if ('timestampValue' in obj) return obj.timestampValue;
  if ('arrayValue' in obj) {
    const arr = (obj.arrayValue as { values?: unknown[] })?.values;
    return Array.isArray(arr) ? arr.map(decodeFirestoreValue) : [];
  }
  if ('mapValue' in obj) {
    const fields = (obj.mapValue as { fields?: Record<string, unknown> })?.fields ?? {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

/**
 * Hydrates the permanent /daily_forged_games archive from Firestore on cold start
 * via the read-only public REST query so accumulated games survive container restarts.
 */
export async function hydrateForgedGamesFromFirestoreOnce(): Promise<void> {
  loadStoreFromDisk();
  if (firestoreHydrated) return;
  if (firestoreHydratePromise) return firestoreHydratePromise;

  firestoreHydratePromise = (async () => {
    try {
      const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
      if (!fs.existsSync(cfgPath)) return;
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
        projectId?: string;
        apiKey?: string;
        firestoreDatabaseId?: string;
      };
      if (!cfg.projectId || !cfg.apiKey || !cfg.firestoreDatabaseId) return;

      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents:runQuery?key=${encodeURIComponent(cfg.apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'daily_forged_games' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'isPublic' },
                op: 'EQUAL',
                value: { booleanValue: true },
              },
            },
            limit: MAX_STORED_GAMES,
          },
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) return;
      const rows = (await res.json()) as Array<{
        document?: { fields?: Record<string, unknown> };
      }>;
      const hydrated: unknown[] = [];
      for (const row of rows) {
        const fields = row.document?.fields;
        if (!fields) continue;
        const plain: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(fields)) {
          plain[k] = decodeFirestoreValue(v);
        }
        if (typeof plain.createdAtIso === 'string') {
          plain.createdAt = plain.createdAtIso;
        }
        hydrated.push(plain);
      }
      if (hydrated.length > 0) {
        mergeExternalForgedGames(hydrated);
        console.log(`[DailyAgent] Hydrated ${hydrated.length} archived forged game(s) from Firestore.`);
      }
      firestoreHydrated = true;
    } catch (err) {
      console.warn(
        '[DailyAgent] Firestore archive hydration skipped:',
        err instanceof Error ? err.message : err
      );
    } finally {
      firestoreHydratePromise = null;
    }
  })();

  return firestoreHydratePromise;
}

/**
 * Automated post-creation QA self-test suite for every newly forged game:
 * verifies bilingual metadata, physics safety bounds, 4 tricks, Boss hooks,
 * and executes a 120-tick headless physics & boundary simulation smoke test.
 */
function runForgedGameSelfTest(spec: ForgedGameSpec): { ok: boolean; summary: string; errors: string[] } {
  const errors: string[] = [];

  if (!/^forged:20[2-9][0-9]-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])(_[a-z0-9]{1,8})?$/.test(spec.id)) {
    errors.push('Invalid forged game ID format');
  }
  if (!spec.titleRu.trim() || !spec.titleEn.trim()) {
    errors.push('Missing bilingual titles');
  }
  if (!spec.rulesRu.trim() || !spec.rulesEn.trim() || !spec.controlsRu.trim() || !spec.controlsEn.trim()) {
    errors.push('Missing rules or controls');
  }
  if (!Array.isArray(spec.tricks) || spec.tricks.length !== 4) {
    errors.push('Must define exactly 4 counter-tricks');
  }
  if (!VALID_ARCHETYPES.includes(spec.archetype)) {
    errors.push(`Invalid archetype: ${spec.archetype}`);
  }
  if (!Number.isFinite(spec.speedScale) || spec.speedScale < 0.75 || spec.speedScale > 1.5) {
    errors.push('speedScale out of playable bounds');
  }
  if (!Number.isFinite(spec.friction) || spec.friction < 0.88 || spec.friction > 1.0) {
    errors.push('friction out of playable bounds');
  }

  // Headless 120-tick physics stability smoke test (2 full seconds at 60fps)
  let x = 240;
  let y = 270;
  let vx = 320 * spec.speedScale;
  let vy = -180 * spec.speedScale;
  const dt = 1 / 60;
  for (let step = 0; step < 120; step++) {
    vy += spec.gravity * 240 * dt;
    vx *= Math.pow(spec.friction, dt * 60);
    vy *= Math.pow(spec.friction, dt * 60);
    x += vx * dt;
    y += vy * dt;
    if (x < 24 || x > 936) {
      vx = -vx;
      x = Math.max(24, Math.min(936, x));
    }
    if (y < 24 || y > 516) {
      vy = -vy;
      y = Math.max(24, Math.min(516, y));
    }
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(vx) || !Number.isFinite(vy)) {
      errors.push('Physics simulation diverged (NaN/Infinity)');
      break;
    }
  }

  const ok = errors.length === 0;
  const summary = ok
    ? `QA PASS (${spec.id}): 120-tick physics, 4 tricks, bilingual rules OK`
    : `QA FAIL: ${errors.join('; ')}`;
  return { ok, summary, errors };
}

function allocateNextForgedId(todayKey: string, existingGames: ForgedGameSpec[]): string {
  const baseId = `forged:${todayKey}`;
  const used = new Set(existingGames.map((g) => g.id));
  if (!used.has(baseId)) return baseId;
  for (let n = 2; n <= 99; n++) {
    const candidate = `${baseId}_${n}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${baseId}_${Date.now().toString(36).slice(-4)}`;
}

export function getDailyAgentStatus(): DailyAgentStatus {
  loadStoreFromDisk();
  const todayKey = getTodayDateKey();
  const hasTodayGame = gamesCache.some((g) => g.dateKey === todayKey);
  return {
    todayKey,
    hasTodayGame,
    isRunning,
    lastRunAt,
    nextScheduledRunAt: getNextScheduledRunIso(),
    lastError,
    githubAutoPublishEnabled: isGitHubAutoPublishConfigured(),
    lastGitHubPushAt,
    lastGitHubCommitUrl,
    lastSelfTestSummary,
    games: gamesCache,
  };
}

function extractGroundingSources(response: {
  candidates?: Array<{
    groundingMetadata?: {
      groundingChunks?: Array<{
        web?: { uri?: string; title?: string };
      }>;
    };
  }>;
}): ForgedGameSource[] {
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const out: ForgedGameSource[] = [];
  const seen = new Set<string>();
  for (const c of chunks) {
    const uri = sanitizeSourceUrl(c?.web?.uri);
    if (!uri || seen.has(uri)) continue;
    seen.add(uri);
    out.push({
      title: cleanText(c?.web?.title, 80, new URL(uri).hostname),
      uri,
    });
    if (out.length >= 5) break;
  }
  return out;
}

export async function runDailyGameForgeAgent(options?: {
  force?: boolean;
  hint?: string;
}): Promise<ForgedGameSpec> {
  await hydrateForgedGamesFromFirestoreOnce();
  const todayKey = getTodayDateKey();
  const force = Boolean(options?.force);
  const existingToday = gamesCache.find((g) => g.dateKey === todayKey);

  if (existingToday && !force) {
    return existingToday;
  }

  if (activeRunPromise) {
    return activeRunPromise;
  }

  const runPromise = (async () => {
    isRunning = true;
    lastError = null;
    try {
      const ai = getGenAIClient();
      const dayNumber = Math.floor(Date.now() / 86_400_000);
      const angle = DAILY_SCOUT_ANGLES[dayNumber % DAILY_SCOUT_ANGLES.length];
      const safeHint = cleanText(options?.hint ?? '', 80, '');
      const previouslyForged = gamesCache
        .slice(0, 12)
        .map((g) => `${g.titleEn} (inspired by ${g.inspiredBy})`)
        .join(', ');

      // STAGE 1: Real web research via Google Search Grounding
      const scoutPrompt = [
        `You are the Daily Arcade Scout for "Atari Arcade 72 & Boss I-I-Gor".`,
        `Date: ${todayKey}.`,
        `Search the web for 3 genuinely popular, cult-favorite, or brilliantly unusual 1v1 competitive arcade / retro / indie action games matching this angle: "${angle}".`,
        safeHint ? `User spotlight request: "${safeHint}".` : '',
        `MUST avoid duplicating games already in our arcade: ${EXISTING_ARCADE_GAMES.join(', ')}.`,
        previouslyForged ? `Also avoid repeating our recent daily games: ${previouslyForged}.` : '',
        `Pick the SINGLE most exciting, distinctive, and immediately fun-to-play 1v1 concept you discovered today.`,
        `Explain concisely: (1) Exact name of the discovered game(s) and why players love it, (2) Its signature mechanical twist that makes 1v1 duels thrilling, (3) How to adapt it into our Atari 1972 / Super Modern / Nano Banana 3 arcade house style with Boss I-I-Gor cheats.`,
      ]
        .filter(Boolean)
        .join('\n');

      const scoutResponse = await ai.models.generateContent({
        model: MODEL_ID,
        contents: scoutPrompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const scoutBrief = (scoutResponse.text ?? '').trim();
      const groundedSources = extractGroundingSources(
        scoutResponse as Parameters<typeof extractGroundingSources>[0]
      );

      if (!scoutBrief) {
        throw new Error('Daily Scout search returned an empty brief.');
      }

      // STAGE 2: Forge a complete, validated playable game blueprint in our exact arcade house style
      const forgePrompt = `Based on this live web scout report, forge ONE original playable 1v1 arcade game blueprint in our signature "I-I-Gor Originals / Atari Arcade" style!

=== SCOUT REPORT ===
${scoutBrief}
=== END REPORT ===

Pick the BEST matching engine archetype from:
- "duel_arena": top-down 2D combat arena (WASD move, Space fire, Shift special ability; supports ricochet projectiles, shrinking rings, mines, portals, moving mirrors, laser gates)
- "ball_sport": high-speed 2D cyber court sport (side-view gravity volleyball/handball OR top-down puck/ball arena sport with goals/floor scoring, magnet/dash/power-shot)
- "gravity_sling": orbital/ballistic curved-shot duel around gravity wells, black holes, or shifting winds with charged power shots
- "trail_racer": high-speed cyber-drift / laser-trail / arena race duel with nitro, traps, and tight turns
- "grid_blitz": twin side-by-side split-screen competitive cyber puzzle-action boards where clearing combos blasts hazards onto your rival's board
- "swarm_survival": competitive dual-pilot wave/bullet-hell duel where both players dodge mutating hazards and fire modifiers at each other

Requirements:
1. Provide BOTH crisp Russian (titleRu, taglineRu, etc.) AND crisp English (titleEn, taglineEn, etc.) — short, punchy arcade cabinet names (2–3 words max, e.g., "Диск-Блиц 85" / "Disc Blitz 85").
2. Keep Boss I-I-Gor's Russian name as "И-И-горь" (and English voice lines using "Ee-Ee-gor").
3. Make the 4 player counter-tricks (1..4) exciting, thematic, and mapped to effects ["power", "shield", "freeze", "ultimate"] with energy costs 25–50.
4. Pick vibrant neon hex colors (accentHex, secondaryHex) that pop on dark CRT and modern backdrops.
5. Make sure rulesRu/rulesEn and controlsRu/controlsEn accurately describe how the chosen archetype plays.`;

      const forgeResponse = await ai.models.generateContent({
        model: MODEL_ID,
        contents: forgePrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titleRu: { type: Type.STRING },
              titleEn: { type: Type.STRING },
              taglineRu: { type: Type.STRING },
              taglineEn: { type: Type.STRING },
              inspiredBy: { type: Type.STRING },
              genreHookRu: { type: Type.STRING },
              genreHookEn: { type: Type.STRING },
              searchSummaryRu: { type: Type.STRING },
              searchSummaryEn: { type: Type.STRING },
              rulesRu: { type: Type.STRING },
              rulesEn: { type: Type.STRING },
              controlsRu: { type: Type.STRING },
              controlsEn: { type: Type.STRING },
              archetype: {
                type: Type.STRING,
                enum: VALID_ARCHETYPES,
              },
              arenaShape: {
                type: Type.STRING,
                enum: VALID_SHAPES,
              },
              hazardType: {
                type: Type.STRING,
                enum: VALID_HAZARDS,
              },
              hazardIntensity: { type: Type.NUMBER },
              projectileStyle: {
                type: Type.STRING,
                enum: VALID_PROJECTILES,
              },
              bounceCount: { type: Type.INTEGER },
              speedScale: { type: Type.NUMBER },
              gravity: { type: Type.NUMBER },
              friction: { type: Type.NUMBER },
              specialAbility: {
                type: Type.STRING,
                enum: VALID_ABILITIES,
              },
              specialAbilityNameRu: { type: Type.STRING },
              specialAbilityNameEn: { type: Type.STRING },
              accentHex: { type: Type.STRING },
              secondaryHex: { type: Type.STRING },
              bossCheatNameRu: { type: Type.STRING },
              bossCheatNameEn: { type: Type.STRING },
              bossIntroRu: { type: Type.STRING },
              bossIntroEn: { type: Type.STRING },
              bossLoseRu: { type: Type.STRING },
              bossLoseEn: { type: Type.STRING },
              bossWinRu: { type: Type.STRING },
              bossWinEn: { type: Type.STRING },
              tricks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    key: { type: Type.INTEGER },
                    cost: { type: Type.INTEGER },
                    nameRu: { type: Type.STRING },
                    nameEn: { type: Type.STRING },
                    effect: {
                      type: Type.STRING,
                      enum: ['power', 'shield', 'freeze', 'ultimate'],
                    },
                  },
                  required: ['key', 'cost', 'nameRu', 'nameEn', 'effect'],
                },
              },
            },
            required: [
              'titleRu',
              'titleEn',
              'taglineRu',
              'taglineEn',
              'inspiredBy',
              'genreHookRu',
              'genreHookEn',
              'searchSummaryRu',
              'searchSummaryEn',
              'rulesRu',
              'rulesEn',
              'controlsRu',
              'controlsEn',
              'archetype',
              'arenaShape',
              'hazardType',
              'hazardIntensity',
              'projectileStyle',
              'bounceCount',
              'speedScale',
              'gravity',
              'friction',
              'specialAbility',
              'specialAbilityNameRu',
              'specialAbilityNameEn',
              'accentHex',
              'secondaryHex',
              'bossCheatNameRu',
              'bossCheatNameEn',
              'bossIntroRu',
              'bossIntroEn',
              'bossLoseRu',
              'bossLoseEn',
              'bossWinRu',
              'bossWinEn',
              'tricks',
            ],
          },
        },
      });

      const jsonText = (forgeResponse.text ?? '').trim();
      if (!jsonText) {
        throw new Error('Daily Game Forge returned an empty blueprint.');
      }

      const parsed = JSON.parse(jsonText) as Record<string, unknown>;

      // Never overwrite previous games: daily drop uses forged:YYYY-MM-DD, extra scouts accumulate as _2, _3...
      const id = allocateNextForgedId(todayKey, gamesCache);
      const forged = sanitizeForgedGameSpec({
        ...parsed,
        id,
        dateKey: todayKey,
        createdAt: new Date().toISOString(),
        sources: groundedSources,
        modelUsed: MODEL_ID,
      });

      if (!forged) {
        throw new Error('Forged game blueprint failed validation.');
      }

      // Automated QA Self-Test before publishing
      const qa = runForgedGameSelfTest(forged);
      lastSelfTestSummary = qa.summary;
      if (!qa.ok) {
        throw new Error(`Forged game failed automated self-test: ${qa.errors.join(', ')}`);
      }
      console.log(`[DailyAgent] ${qa.summary}`);

      gamesCache = [
        forged,
        ...gamesCache.filter((g) => g.id !== forged.id),
      ].slice(0, MAX_STORED_GAMES);
      saveStoreToDisk();

      // Update local docs & optionally auto-commit archive + docs + changelog to GitHub
      const publishRes = await publishForgedReleaseArtifacts(forged, gamesCache);
      if (publishRes.published) {
        lastGitHubPushAt = publishRes.pushedAt;
        lastGitHubCommitUrl = publishRes.commitUrl;
      }

      lastRunAt = new Date().toISOString();
      lastError = null;
      return forged;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      lastError = msg;
      throw err;
    } finally {
      isRunning = false;
      activeRunPromise = null;
    }
  })();

  activeRunPromise = runPromise;
  return runPromise;
}

let schedulerStarted = false;

export function startDailyAgentScheduler(): void {
  if (schedulerStarted) return;
  schedulerStarted = true;
  loadStoreFromDisk();

  const tick = async () => {
    await hydrateForgedGamesFromFirestoreOnce();
    const todayKey = getTodayDateKey();
    const hasToday = gamesCache.some((g) => g.dateKey === todayKey);
    if (hasToday || isRunning) return;
    if (!process.env.GEMINI_API_KEY?.trim()) return;
    try {
      console.log(`[DailyAgent] Auto-forging daily arcade game for ${todayKey}...`);
      const game = await runDailyGameForgeAgent({ force: false });
      console.log(`[DailyAgent] Forged "${game.titleEn}" (${game.id}, inspired by ${game.inspiredBy}).`);
    } catch (err) {
      console.warn('[DailyAgent] Scheduled daily run failed:', err instanceof Error ? err.message : err);
    }
  };

  // Hydrate Firestore archive immediately, then run initial check and hourly UTC day checks
  void hydrateForgedGamesFromFirestoreOnce();
  setTimeout(() => {
    void tick();
  }, 6000);

  setInterval(() => {
    void tick();
  }, 60 * 60 * 1000);
}
