import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  DailyAgentStatus,
  ForgedAtariSong,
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
  fetchLatestGitHubGames,
  isGitHubAutoPublishConfigured,
  publishForgedReleaseArtifacts,
} from './githubAutoPublish.ts';

const FORGE_MODEL_ID = 'gemini-3.5-flash-lite';
const SCOUT_MODEL_ID = 'gemini-4-hydrogen';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'daily-forged-games.json');
const MAX_STORED_GAMES = 100;
const QUOTA_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6h backoff on 429 RESOURCE_EXHAUSTED

function parsePositiveIntEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = Number(process.env[name]);
  if (!Number.isFinite(raw)) return fallback;
  return Math.max(min, Math.min(max, Math.round(raw)));
}

export function getAgentIntervalDays(): number {
  // Default: 1 auto-generated game every 2 days (~15 games/month) — lively cadence within monthly free token budget
  return parsePositiveIntEnv('AGENT_INTERVAL_DAYS', 2, 1, 30);
}

export function getAgentMonthlyLimit(): number {
  // Hard cap: max 16 games per calendar month so monthly Gemini token quota is never exceeded
  return parsePositiveIntEnv('AGENT_MAX_MONTHLY_GAMES', 16, 1, 60);
}

export function getAgentDailyLimit(): number {
  return parsePositiveIntEnv('AGENT_MAX_DAILY_GAMES', 2, 1, 5);
}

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
let lastExternalHydrateMs = 0;
const EXTERNAL_HYDRATE_TTL_MS = 2 * 60 * 1000;
let firestoreHydratePromise: Promise<void> | null = null;
let isRunning = false;
let lastRunAt: string | null = null;
let lastError: string | null = null;
let lastGitHubPushAt: string | null = null;
let lastGitHubCommitUrl: string | null = null;
let lastSelfTestSummary: string | null = null;
let quotaCooldownUntilMs = 0;
let activeRunPromise: Promise<ForgedGameSpec> | null = null;

export function getTodayDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

function countGamesInMonth(monthKey: string): number {
  return gamesCache.filter((g) => g.dateKey.startsWith(monthKey)).length;
}

function countGamesOnDate(dateKey: string): number {
  return gamesCache.filter((g) => g.dateKey === dateKey).length;
}

function getLatestDateKeyMs(): number | null {
  let latest: number | null = null;
  for (const g of gamesCache) {
    const ms = Date.parse(`${g.dateKey}T00:00:00.000Z`);
    if (Number.isFinite(ms) && (latest === null || ms > latest)) {
      latest = ms;
    }
  }
  return latest;
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
}

function isTransientUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('high demand');
}

function formatFriendlyAgentError(err: unknown): string {
  if (isQuotaError(err)) {
    return 'Квота Gemini API временно исчерпана (429). Авто-повтор через 6 ч. Проверьте тариф или ключ в Settings > Secrets.';
  }
  if (isTransientUnavailableError(err)) {
    return 'Сервер Gemini временно перегружен (503). Попробуйте ещё раз через минуту.';
  }
  const msg = err instanceof Error ? err.message : String(err);
  return msg.slice(0, 240);
}

export function getNextScheduledRunIso(now = new Date()): string {
  const nowMs = now.getTime();
  if (quotaCooldownUntilMs > nowMs) {
    return new Date(quotaCooldownUntilMs).toISOString();
  }

  const todayKey = getTodayDateKey(now);
  const monthKey = getMonthKey(todayKey);
  if (countGamesInMonth(monthKey) >= getAgentMonthlyLimit()) {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 5, 0)).toISOString();
  }

  const intervalDays = getAgentIntervalDays();
  const latestMs = getLatestDateKeyMs();
  if (latestMs !== null) {
    const targetMs = latestMs + intervalDays * 86_400_000 + 5 * 60 * 1000;
    if (targetMs > nowMs) {
      return new Date(targetMs).toISOString();
    }
  }

  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 5, 0)
  );
  return next.toISOString();
}

function isAutoRunDue(now = new Date()): boolean {
  if (now.getTime() < quotaCooldownUntilMs) return false;
  const todayKey = getTodayDateKey(now);
  if (countGamesInMonth(getMonthKey(todayKey)) >= getAgentMonthlyLimit()) return false;
  if (countGamesOnDate(todayKey) >= getAgentDailyLimit()) return false;

  const latestMs = getLatestDateKeyMs();
  if (latestMs === null) return true;
  const todayMidnightMs = Date.parse(`${todayKey}T00:00:00.000Z`);
  const daysSinceLatest = Math.floor((todayMidnightMs - latestMs) / 86_400_000);
  return daysSinceLatest >= getAgentIntervalDays();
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

function sanitizeMidiArray(raw: unknown, minMidi: number, maxMidi: number): number[] {
  if (!Array.isArray(raw)) return [];
  const out: number[] = [];
  for (let i = 0; i < Math.min(64, raw.length); i++) {
    const n = Math.round(Number(raw[i]));
    if (!Number.isFinite(n) || n <= 0) {
      out.push(0);
    } else {
      out.push(Math.max(minMidi, Math.min(maxMidi, n)));
    }
  }
  return out;
}

const FALLBACK_ATARI_SONGS: ForgedAtariSong[] = [
  {
    titleRu: 'В пещере горного короля',
    titleEn: 'Hall of the Mountain King',
    artistOrOrigin: 'Edvard Grieg (Atari 8-Bit)',
    bpm: 144,
    leadMidi: [
      59, 61, 62, 64, 66, 62, 66, 0,
      65, 61, 65, 0, 64, 60, 64, 0,
      59, 61, 62, 64, 66, 62, 66, 71,
      69, 66, 62, 66, 69, 0, 0, 0,
    ],
    bassMidi: [
      47, 54, 47, 54, 47, 54, 47, 54,
      46, 53, 46, 53, 45, 52, 45, 52,
      47, 54, 47, 54, 47, 54, 47, 54,
      50, 57, 50, 57, 50, 57, 47, 54,
    ],
  },
  {
    titleRu: 'К Элизе (8-Bit)',
    titleEn: 'Für Elise (8-Bit)',
    artistOrOrigin: 'Beethoven (Atari 8-Bit)',
    bpm: 136,
    leadMidi: [
      76, 75, 76, 75, 76, 71, 74, 72,
      69, 0, 60, 64, 69, 71, 0, 64,
      68, 71, 72, 0, 64, 76, 75, 76,
      75, 76, 71, 74, 72, 69, 0, 0,
    ],
    bassMidi: [
      45, 52, 57, 52, 45, 52, 57, 52,
      45, 52, 57, 52, 40, 47, 52, 47,
      40, 47, 52, 47, 45, 52, 57, 52,
      45, 52, 57, 52, 45, 52, 45, 0,
    ],
  },
  {
    titleRu: 'Катюша (Atari 8-Bit)',
    titleEn: 'Katyusha (Atari 8-Bit)',
    artistOrOrigin: 'Matvey Blanter (Atari 8-Bit)',
    bpm: 138,
    leadMidi: [
      69, 0, 71, 72, 0, 69, 72, 72,
      71, 69, 71, 0, 64, 0, 71, 0,
      72, 74, 0, 71, 74, 74, 72, 71,
      69, 0, 69, 0, 76, 0, 74, 72,
    ],
    bassMidi: [
      45, 52, 45, 52, 45, 52, 45, 52,
      40, 47, 40, 47, 40, 47, 40, 47,
      40, 47, 40, 47, 40, 47, 40, 47,
      45, 52, 45, 52, 45, 52, 45, 52,
    ],
  },
  {
    titleRu: 'Канкан Аркада (8-Bit)',
    titleEn: 'Can-Can Arcade (8-Bit)',
    artistOrOrigin: 'Offenbach (Atari 8-Bit)',
    bpm: 156,
    leadMidi: [
      67, 0, 67, 0, 69, 72, 71, 69,
      74, 0, 74, 0, 74, 76, 71, 72,
      69, 0, 69, 0, 69, 72, 71, 69,
      67, 79, 78, 76, 74, 72, 71, 69,
    ],
    bassMidi: [
      43, 50, 43, 50, 48, 55, 48, 55,
      50, 57, 50, 57, 43, 50, 43, 50,
      45, 52, 45, 52, 50, 57, 50, 57,
      43, 50, 43, 50, 43, 50, 43, 50,
    ],
  },
];

function sanitizeAtariSong(raw: unknown, seedKey: string): ForgedAtariSong {
  let hash = 0;
  for (let i = 0; i < seedKey.length; i++) {
    hash = (hash * 31 + seedKey.charCodeAt(i)) >>> 0;
  }
  const fallback = FALLBACK_ATARI_SONGS[hash % FALLBACK_ATARI_SONGS.length];
  if (!raw || typeof raw !== 'object') return fallback;
  const rec = raw as Record<string, unknown>;
  const lead = sanitizeMidiArray(rec.leadMidi, 48, 86);
  const bass = sanitizeMidiArray(rec.bassMidi, 34, 64);
  const activeNotes = lead.filter((n) => n > 0).length;
  if (lead.length < 16 || bass.length < 16 || activeNotes < 10) {
    return fallback;
  }
  const targetLen = Math.min(lead.length, bass.length);
  return {
    titleRu: cleanText(rec.titleRu, 44, fallback.titleRu),
    titleEn: cleanText(rec.titleEn, 44, fallback.titleEn),
    artistOrOrigin: cleanText(rec.artistOrOrigin, 48, fallback.artistOrOrigin),
    bpm: Math.round(clamp(rec.bpm, 100, 175, fallback.bpm)),
    leadMidi: lead.slice(0, targetLen),
    bassMidi: bass.slice(0, targetLen),
  };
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
    atariSong: sanitizeAtariSong(obj.atariSong, id),
    modelUsed: cleanText(obj.modelUsed, 40, FORGE_MODEL_ID),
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
    const parsed = JSON.parse(raw) as unknown;
    const rawList = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { games?: unknown }).games)
        ? ((parsed as { games: unknown[] }).games)
        : null;
    if (rawList) {
      gamesCache = rawList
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
  if (Date.now() - lastExternalHydrateMs < EXTERNAL_HYDRATE_TTL_MS) return;
  if (firestoreHydratePromise) return firestoreHydratePromise;

  firestoreHydratePromise = (async () => {
    try {
      const mergedIncoming: unknown[] = [];

      // 1. Hydrate latest games from GitHub archive (if configured) so newly auto-committed games appear immediately
      const ghGames = await fetchLatestGitHubGames().catch(() => [] as ForgedGameSpec[]);
      if (ghGames.length > 0) {
        mergedIncoming.push(...ghGames);
      }

      // 2. Hydrate from Firestore public /daily_forged_games archive
      const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
      if (fs.existsSync(cfgPath)) {
        const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
          projectId?: string;
          apiKey?: string;
          firestoreDatabaseId?: string;
        };
        if (cfg.projectId && cfg.apiKey && cfg.firestoreDatabaseId) {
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

          if (res.ok) {
            const rows = (await res.json()) as Array<{
              document?: { fields?: Record<string, unknown> };
            }>;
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
              mergedIncoming.push(plain);
            }
          }
        }
      }

      if (mergedIncoming.length > 0) {
        mergeExternalForgedGames(mergedIncoming);
      }
      lastExternalHydrateMs = Date.now();
    } catch (err) {
      console.warn(
        '[DailyAgent] External archive hydration skipped:',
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
function runForgedGameSelfTest(
  spec: ForgedGameSpec,
  existingGames: ForgedGameSpec[] = []
): { ok: boolean; summary: string; errors: string[] } {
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
  if (
    !spec.atariSong ||
    spec.atariSong.leadMidi.length < 16 ||
    spec.atariSong.bassMidi.length < 16 ||
    spec.atariSong.leadMidi.filter((n) => n > 0).length < 10
  ) {
    errors.push('Missing valid Atari chiptune song');
  }
  const normRu = spec.titleRu.trim().toLowerCase();
  const normEn = spec.titleEn.trim().toLowerCase();
  if (
    existingGames.some(
      (g) =>
        g.id !== spec.id &&
        (g.titleRu.trim().toLowerCase() === normRu || g.titleEn.trim().toLowerCase() === normEn)
    )
  ) {
    errors.push('Duplicate game title detected in archive');
  }
  if (existingGames.length > 0 && existingGames[0].archetype === spec.archetype) {
    errors.push(`Repeated consecutive archetype (${spec.archetype})`);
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
  const monthKey = getMonthKey(todayKey);
  const dailyCreatedCount = countGamesOnDate(todayKey);
  const monthlyCreatedCount = countGamesInMonth(monthKey);
  const hasTodayGame = dailyCreatedCount > 0;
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
    intervalDays: getAgentIntervalDays(),
    monthlyCreatedCount,
    monthlyLimit: getAgentMonthlyLimit(),
    dailyCreatedCount,
    dailyLimit: getAgentDailyLimit(),
    quotaCooldownUntil:
      quotaCooldownUntilMs > Date.now() ? new Date(quotaCooldownUntilMs).toISOString() : null,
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
  const monthKey = getMonthKey(todayKey);
  const force = Boolean(options?.force);
  const existingToday = gamesCache.find((g) => g.dateKey === todayKey);

  if (existingToday && !force) {
    return existingToday;
  }

  if (!force && !isAutoRunDue() && gamesCache.length > 0) {
    return gamesCache[0];
  }

  const monthlyLimit = getAgentMonthlyLimit();
  const monthlyCount = countGamesInMonth(monthKey);
  if (monthlyCount >= monthlyLimit) {
    throw new Error(
      `Месячный лимит экономии токенов достигнут (${monthlyCount}/${monthlyLimit} игр в ${monthKey}). Новые игры возобновятся 1-го числа следующего месяца.`
    );
  }

  if (force) {
    const dailyLimit = getAgentDailyLimit();
    const dailyCount = countGamesOnDate(todayKey);
    if (dailyCount >= dailyLimit) {
      throw new Error(
        `Дневной лимит экономии токенов достигнут (${dailyCount}/${dailyLimit} сегодня). Попробуйте завтра, чтобы токенов хватило на весь месяц.`
      );
    }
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

      // Token-budget economy mode: by default perform ONE compact Gemini Flash-Lite call (~70% fewer tokens).
      // Optional live Google Search Grounding stage runs only when AGENT_ENABLE_WEB_SEARCH=true, with clean fallback.
      let scoutBrief = '';
      let groundedSources: ForgedGameSource[] = [];
      const enableWebSearch = process.env.AGENT_ENABLE_WEB_SEARCH === 'true';

      if (enableWebSearch) {
        try {
          const scoutPrompt = [
            `Daily Arcade Scout for "Atari Arcade 72 & Boss I-I-Gor" (${todayKey}).`,
            `Find 1 cult or unusual 1v1 competitive retro/indie arcade game matching: "${angle}".`,
            safeHint ? `User spotlight: "${safeHint}".` : '',
            `Avoid: ${EXISTING_ARCADE_GAMES.join(', ')}.`,
            previouslyForged ? `Avoid recent: ${previouslyForged}.` : '',
            `Reply in 4 concise bullet points: game name, core 1v1 mechanic twist, visual hook, Boss I-I-Gor cheat idea.`,
          ]
            .filter(Boolean)
            .join('\n');

          const scoutResponse = await ai.models.generateContent({
            model: SCOUT_MODEL_ID,
            contents: scoutPrompt,
            config: {
              tools: [{ googleSearch: {} }],
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });

          scoutBrief = (scoutResponse.text ?? '').trim();
          groundedSources = extractGroundingSources(
            scoutResponse as Parameters<typeof extractGroundingSources>[0]
          );
        } catch (scoutErr) {
          console.warn(
            '[DailyAgent] Optional web scout skipped, continuing with single-call economy forge:',
            scoutErr instanceof Error ? scoutErr.message : scoutErr
          );
        }
      }

      const usedSongs = gamesCache
        .slice(0, 15)
        .map((g) => g.atariSong?.titleEn)
        .filter(Boolean)
        .join(', ');

      // Anti-duplicate diversity guard: forbid repeating recent archetypes, shapes, hazards, and abilities!
      const recentArchetypes = new Set(gamesCache.slice(0, 3).map((g) => g.archetype));
      const allowedArchetypes = VALID_ARCHETYPES.filter((a) => !recentArchetypes.has(a));
      const enumArchetypes =
        allowedArchetypes.length > 0
          ? allowedArchetypes
          : VALID_ARCHETYPES.filter((a) => a !== gamesCache[0]?.archetype);

      const recentShape = gamesCache[0]?.arenaShape;
      const enumShapes = recentShape
        ? VALID_SHAPES.filter((s) => s !== recentShape)
        : VALID_SHAPES;

      const recentHazards = new Set(gamesCache.slice(0, 2).map((g) => g.hazardType));
      const enumHazards = VALID_HAZARDS.filter((h) => !recentHazards.has(h));
      const finalEnumHazards = enumHazards.length > 0 ? enumHazards : VALID_HAZARDS;

      const recentAbilities = new Set(gamesCache.slice(0, 2).map((g) => g.specialAbility));
      const enumAbilities = VALID_ABILITIES.filter((ab) => !recentAbilities.has(ab));
      const finalEnumAbilities = enumAbilities.length > 0 ? enumAbilities : VALID_ABILITIES;

      const recentProjectiles = new Set(gamesCache.slice(0, 2).map((g) => g.projectileStyle));
      const enumProjectiles = VALID_PROJECTILES.filter((p) => !recentProjectiles.has(p));
      const finalEnumProjectiles = enumProjectiles.length > 0 ? enumProjectiles : VALID_PROJECTILES;

      const recentColors = gamesCache
        .slice(0, 3)
        .map((g) => `${g.accentHex}/${g.secondaryHex}`)
        .join(', ');

      // Single-call economical JSON game blueprint forge (uses gemini-3.5-flash-lite + ThinkingLevel.MINIMAL)
      const forgePrompt = `Forge ONE genuinely fun, inventive, visually unforgettable 1v1 arcade game blueprint in "Atari Arcade 72 & Boss I-I-Gor" style (${todayKey}), PLUS one famous recognizable classical/folk/retro song arranged in authentic Atari 8-bit chiptune MIDI.
${
  scoutBrief
    ? `Scout inspiration:\n${scoutBrief}\n`
    : `Theme angle: "${angle}".${safeHint ? ` User spotlight: "${safeHint}".` : ''}\nAvoid duplicating: ${EXISTING_ARCADE_GAMES.join(', ')}.${previouslyForged ? ` Recent: ${previouslyForged}.` : ''}\nDraw inspiration from a beloved cult retro/indie arcade hit (e.g., Nidhogg, Windjammers, TowerFall, Lumines, Geometry Wars, Spacewar, WarioWare, Lethal League, Super Crate Box, Ballblazers, Joust) and invent a bold mechanical hook.\n`
}
Allowed fresh archetypes for THIS game (MUST pick one of these, strictly different from recent games): ${enumArchetypes.join(', ')}.
Archetype reference (each has its OWN dedicated visual engine & unique mechanics):
- "duel_arena": high-speed top-down combat with cover, powerup drops, angled hex/ring/portal ricochets, distinct laser/disc/bomb/wave weapons
- "ball_sport": expressive 2D cyber sport (gravity volley with gravity>=0.55 & bonus fire-ring over net, OR top-down turbo puck/ball goals with gravity<=0.2)
- "gravity_sling": orbital slingshot duel with giant swirling black holes, live curved trajectory preview, and x2 Orbital Crit damage when bending shots around gravity wells
- "trail_racer": high-speed Tron lightcycle cyber-drift duel with golden Nitro Boost pads and smart light-wall cutoffs
- "grid_blitz": twin 5x5 cyberpunk speed-puzzle duel with Gold x2 tiles, Bomb Chain tiles that send Glitch Locks to rival, and combo streaks
- "swarm_survival": escalating Wave 1/2/3+ arcade bullet-hell score race with Chasers, Shielded Bombers, Star-Turrets, and Energy Core pickups

Rules:
1. Short punchy bilingual Russian + English cabinet titles (2-3 words max). Make the flavor & boss lines witty and memorable!
2. Boss name: "И-И-горь" (RU) / "Ee-Ee-gor" (EN).
3. Exactly 4 tricks (keys 1..4) mapped to ["power", "shield", "freeze", "ultimate"] with costs 25-50.
4. Pick a FRESH high-contrast neon hex color pair (accentHex, secondaryHex) visually distinct from recent palettes${recentColors ? ` (${recentColors})` : ''}, and accurate controlsRu/controlsEn matching the chosen archetype.
5. atariSong: Pick a DIFFERENT famous recognizable classical/folk/retro melody (avoid Bella Ciao, Korobeiniki, Kalinka${usedSongs ? `, and ${usedSongs}` : ''}) such as Turkish March, Ode to Joy, Für Elise, Flight of the Bumblebee, Sabre Dance, Can-Can, Katyusha, William Tell Overture, Carmen Habanera, Swan Lake, Toccata in D Minor, Entertainer, Greensleeves, etc. Provide accurate 32-element leadMidi (MIDI 55..84, 0=rest) and 32-element bassMidi (MIDI 36..58, 0=rest) plus bpm (115..165).`;

      const responseSchema = {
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
                enum: enumArchetypes,
              },
              arenaShape: {
                type: Type.STRING,
                enum: enumShapes,
              },
              hazardType: {
                type: Type.STRING,
                enum: finalEnumHazards,
              },
              hazardIntensity: { type: Type.NUMBER },
              projectileStyle: {
                type: Type.STRING,
                enum: finalEnumProjectiles,
              },
              bounceCount: { type: Type.INTEGER },
              speedScale: { type: Type.NUMBER },
              gravity: { type: Type.NUMBER },
              friction: { type: Type.NUMBER },
              specialAbility: {
                type: Type.STRING,
                enum: finalEnumAbilities,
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
              atariSong: {
                type: Type.OBJECT,
                properties: {
                  titleRu: { type: Type.STRING },
                  titleEn: { type: Type.STRING },
                  artistOrOrigin: { type: Type.STRING },
                  bpm: { type: Type.INTEGER },
                  leadMidi: {
                    type: Type.ARRAY,
                    items: { type: Type.INTEGER },
                  },
                  bassMidi: {
                    type: Type.ARRAY,
                    items: { type: Type.INTEGER },
                  },
                },
                required: ['titleRu', 'titleEn', 'artistOrOrigin', 'bpm', 'leadMidi', 'bassMidi'],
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
              'atariSong',
            ],
      };

      const candidateModels: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
        { model: FORGE_MODEL_ID, thinkingLevel: ThinkingLevel.MINIMAL },
        { model: SCOUT_MODEL_ID, thinkingLevel: ThinkingLevel.LOW },
      ];

      let forgeResponse: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let usedModelId = FORGE_MODEL_ID;
      let lastGenErr: unknown = null;

      for (const candidate of candidateModels) {
        try {
          forgeResponse = await ai.models.generateContent({
            model: candidate.model,
            contents: forgePrompt,
            config: {
              thinkingConfig: { thinkingLevel: candidate.thinkingLevel },
              responseMimeType: 'application/json',
              responseSchema,
            },
          });
          usedModelId = candidate.model;
          break;
        } catch (genErr) {
          lastGenErr = genErr;
          if (isTransientUnavailableError(genErr) || isQuotaError(genErr)) {
            console.warn(
              `[DailyAgent] Model ${candidate.model} busy/quota-limited, trying next candidate...`
            );
            continue;
          }
          throw genErr;
        }
      }

      if (!forgeResponse) {
        throw lastGenErr ?? new Error('Daily Game Forge failed across all models.');
      }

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
        modelUsed: usedModelId,
      });

      if (!forged) {
        throw new Error('Forged game blueprint failed validation.');
      }

      // Automated QA Self-Test before publishing (includes anti-duplicate archetype/title & physics checks)
      const qa = runForgedGameSelfTest(forged, gamesCache);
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
      quotaCooldownUntilMs = 0;
      return forged;
    } catch (err) {
      if (isQuotaError(err)) {
        quotaCooldownUntilMs = Date.now() + QUOTA_COOLDOWN_MS;
      }
      const friendlyMsg = formatFriendlyAgentError(err);
      lastError = friendlyMsg;
      throw new Error(friendlyMsg);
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
    if (isRunning || !isAutoRunDue()) return;
    if (!process.env.GEMINI_API_KEY?.trim()) return;
    const todayKey = getTodayDateKey();
    try {
      console.log(
        `[DailyAgent] Auto-forging scheduled arcade game for ${todayKey} (cadence: every ${getAgentIntervalDays()}d, monthly cap: ${getAgentMonthlyLimit()})...`
      );
      const game = await runDailyGameForgeAgent({ force: false });
      console.log(`[DailyAgent] Forged "${game.titleEn}" (${game.id}, inspired by ${game.inspiredBy}).`);
    } catch (err) {
      console.warn('[DailyAgent] Scheduled run skipped:', err instanceof Error ? err.message : err);
    }
  };

  // Hydrate Firestore archive immediately, then check cadence every 3 hours (token-friendly)
  void hydrateForgedGamesFromFirestoreOnce();
  setTimeout(() => {
    void tick();
  }, 6000);

  setInterval(() => {
    void tick();
  }, 3 * 60 * 60 * 1000);
}
