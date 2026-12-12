import type { Timestamp } from 'firebase/firestore';

export type ArcadeGameId =
  | 'squash3d'
  | 'tron'
  | 'pinball'
  | 'orbit'
  | 'qix'
  | 'airhockey'
  | 'laserduel'
  | 'tetrisduel'
  | 'mechasumo'
  | 'cybervolley'
  | 'glitchrally'
  | 'magnetsoccer'
  | 'cybertowers'
  | 'circuitduel'
  | 'tanks'
  | 'bomberman'
  | 'pacman'
  | 'asteroids'
  | 'breakout'
  | 'invaders'
  | 'snake'
  | 'pong';
export type VisualTheme = 'atari' | 'modern' | 'nano';
export type MusicTrack = 'bellaciao' | 'arcade72' | 'korobeiniki' | 'kalinka' | `forged:${string}`;
export type GameMode = 'cpu' | 'local2p' | 'online';
export type CpuDifficulty = 'easy' | 'pro' | 'master' | 'iigor';
export type BallEffect = 'normal' | 'fire' | 'curve';
export type PlayState = 'idle' | 'countdown' | 'playing' | 'paused' | 'gameover';

export type ModernCourtPattern =
  | 'stadium'
  | 'hexmesh'
  | 'perspective'
  | 'artdeco'
  | 'starfield'
  | 'blueprint'
  | 'chevrons'
  | 'monolith';

export type ModernPaddleStyle = 'capsule' | 'beveled' | 'segmented' | 'blade';
export type ModernBallStyle = 'plasma' | 'comet' | 'prism' | 'ring';

export interface ModernDesignConfig {
  id: string;
  signature: string;
  name: string;
  subtitle: string;
  pattern: ModernCourtPattern;
  paddleStyle: ModernPaddleStyle;
  ballStyle: ModernBallStyle;
  // Page & cabinet atmospheric palette
  pageBgGradient: string;
  cabinetBg: string;
  cabinetBorder: string;
  innerBg: string;
  accentHex: string;
  accentTextHex: string;
  // Court canvas colors
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  gridColor: string;
  lineColor: string;
  scoreColor: string;
  leftPaddleColor: string;
  rightPaddleColor: string;
  ballCoreColor: string;
  ballGlowColor: string;
  trailColor: string;
  wallSparkColor: string;
  // Deterministic procedural seed for stars/geometry
  seed: number;
  // Optional Nano Banana 3 generated studio artwork backdrop
  artworkUrl?: string;
  nanoIndex?: number;
}

export interface PlayerProfile {
  uid: string;
  callsign: string;
  avatar: string;
  isPublic: boolean;
  status: 'lobby' | 'in_match';
  roomId: string;
  wins: number;
  losses: number;
  bestRally: number;
  tokens: number;
  desiredStake: number;
  desiredGame: ArcadeGameId;
  favoriteGames?: string[];
  gdprAccepted: boolean;
  lastSeenAt?: { toMillis: () => number } | null;
  createdAt?: { toMillis: () => number } | null;
  updatedAt?: { toMillis: () => number } | null;
}

export type RoomFinishReason = '' | 'score' | 'forfeit' | 'disconnect';

export interface MatchRoom {
  roomId: string;
  roomCode: string;
  isPublic: boolean;
  status: 'waiting' | 'playing' | 'finished';
  gameId: ArcadeGameId;
  hostUid: string;
  hostName: string;
  guestUid: string;
  guestName: string;
  targetUid: string;
  winScore: number;
  crazyMode: boolean;
  stake: number;
  winnerUid: string;
  finishReason?: RoomFinishReason;
  hostY: number;
  guestY: number;
  ballX: number;
  ballY: number;
  ballVx: number;
  ballVy: number;
  hostScore: number;
  guestScore: number;
  rally: number;
  ballEffect: BallEffect;
  hostHeartbeatAt?: { toMillis: () => number } | null;
  guestHeartbeatAt?: { toMillis: () => number } | null;
  createdAt?: { toMillis: () => number } | null;
  updatedAt?: { toMillis: () => number } | null;
}

export interface ScoreRecord {
  uid: string;
  callsign: string;
  avatar?: string;
  isPublic: boolean;
  rating: number;
  wins: number;
  igorWins: number;
  bestRally: number;
  createdAt?: { toMillis: () => number } | null;
  updatedAt?: { toMillis: () => number } | null;
}

export interface RichListEntry {
  uid: string;
  callsign: string;
  avatar: string;
  tokens: number;
  rating: number;
  wins: number;
  losses: number;
  igorWins: number;
  bestRally: number;
  isOnline: boolean;
  desiredGame?: ArcadeGameId;
}

export interface TokenLedgerEntry {
  id: string;
  type: 'win' | 'loss' | 'wager_win' | 'wager_loss' | 'topup' | 'sim_loss' | 'igor_fx';
  delta: number;
  balanceAfter: number;
  label: string;
  createdAt: number;
}

export interface RegisteredUserRecord {
  uid: string;
  email: string;
  displayName: string;
  callsign: string;
  avatar: string;
  visitCount: number;
  lastLang: 'en' | 'ru';
  lastDevice: 'mobile' | 'desktop';
  firstSeenAt?: { toMillis: () => number } | null;
  lastSeenAt?: { toMillis: () => number } | null;
  updatedAt?: { toMillis: () => number } | null;
}

export interface VisitEventRecord {
  visitId: string;
  visitorId: string;
  dayKey: string;
  isAuthenticated: boolean;
  uid: string;
  lang: 'en' | 'ru';
  device: 'mobile' | 'desktop';
  createdAt?: { toMillis: () => number } | null;
}

export interface AdminDailyVisitPoint {
  dayKey: string;
  total: number;
  authenticated: number;
  guest: number;
}

export interface AdminAnalyticsSummary {
  totalRegisteredUsers: number;
  totalVisits: number;
  uniqueVisitorsSampled: number;
  visitsToday: number;
  visitsLast7Days: number;
  sampledVisitCount: number;
  authenticatedVisitsSampled: number;
  guestVisitsSampled: number;
  mobileVisitsSampled: number;
  desktopVisitsSampled: number;
  enVisitsSampled: number;
  ruVisitsSampled: number;
  dailySeries: AdminDailyVisitPoint[];
  registeredUsers: RegisteredUserRecord[];
  loadedAt: number;
}

export type ForgedGameArchetype =
  | 'duel_arena'
  | 'ball_sport'
  | 'gravity_sling'
  | 'trail_racer'
  | 'grid_blitz'
  | 'swarm_survival';

export type ForgedGameArenaShape = 'rect' | 'circle' | 'hex' | 'split';

export type ForgedGameHazard =
  | 'shrinking_ring'
  | 'black_holes'
  | 'moving_mirrors'
  | 'portals'
  | 'mines'
  | 'wind_gusts'
  | 'laser_gates';

export type ForgedGameProjectileStyle = 'laser' | 'plasma' | 'disc' | 'bomb' | 'wave';

export type ForgedGameAbility =
  | 'dash'
  | 'magnet'
  | 'shield_burst'
  | 'teleport'
  | 'time_slow'
  | 'multishot';

export interface ForgedGameSource {
  title: string;
  uri: string;
}

export interface ForgedGameTrick {
  key: 1 | 2 | 3 | 4;
  cost: number;
  nameRu: string;
  nameEn: string;
  effect: 'power' | 'shield' | 'freeze' | 'ultimate';
}

export interface ForgedGameSpec {
  id: string; // e.g. "forged:2026-12-11"
  dateKey: string; // YYYY-MM-DD
  createdAt: string; // ISO timestamp
  titleRu: string;
  titleEn: string;
  taglineRu: string;
  taglineEn: string;
  inspiredBy: string;
  genreHookRu: string;
  genreHookEn: string;
  searchSummaryRu: string;
  searchSummaryEn: string;
  rulesRu: string;
  rulesEn: string;
  controlsRu: string;
  controlsEn: string;
  archetype: ForgedGameArchetype;
  arenaShape: ForgedGameArenaShape;
  hazardType: ForgedGameHazard;
  hazardIntensity: number; // 0.3..1.0
  projectileStyle: ForgedGameProjectileStyle;
  bounceCount: number; // 0..5
  speedScale: number; // 0.8..1.45
  gravity: number; // 0..1.0
  friction: number; // 0.90..0.995
  specialAbility: ForgedGameAbility;
  specialAbilityNameRu: string;
  specialAbilityNameEn: string;
  accentHex: string;
  secondaryHex: string;
  bossCheatNameRu: string;
  bossCheatNameEn: string;
  bossIntroRu: string;
  bossIntroEn: string;
  bossLoseRu: string;
  bossLoseEn: string;
  bossWinRu: string;
  bossWinEn: string;
  tricks: ForgedGameTrick[];
  sources: ForgedGameSource[];
  atariSong?: ForgedAtariSong;
  modelUsed: string;
}

export interface ForgedAtariSong {
  titleRu: string;
  titleEn: string;
  artistOrOrigin: string;
  bpm: number;
  leadMidi: number[];
  bassMidi: number[];
}

export interface DailyAgentStatus {
  todayKey: string;
  hasTodayGame: boolean;
  isRunning: boolean;
  lastRunAt: string | null;
  nextScheduledRunAt: string;
  lastError: string | null;
  githubAutoPublishEnabled?: boolean;
  lastGitHubPushAt?: string | null;
  lastGitHubCommitUrl?: string | null;
  lastSelfTestSummary?: string | null;
  intervalDays?: number;
  monthlyCreatedCount?: number;
  monthlyLimit?: number;
  dailyCreatedCount?: number;
  dailyLimit?: number;
  quotaCooldownUntil?: string | null;
  games: ForgedGameSpec[];
}

export interface GameComment {
  commentId: string;
  gameId: string;
  authorUid: string;
  authorName: string;
  authorAvatar: string;
  authorIsBoss: boolean;
  text: string;
  bossReplyText: string;
  bossReplyAuthor: string;
  bossReplyAt?: Timestamp | null;
  isPublic: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}
