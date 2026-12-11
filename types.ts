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
export type MusicTrack = 'arcade72' | 'korobeiniki' | 'kalinka';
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

