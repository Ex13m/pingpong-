export type ArcadeGameId = 'pong' | 'tanks' | 'bomberman' | 'breakout' | 'invaders';
export type VisualTheme = 'atari' | 'modern';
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
}

export interface PlayerProfile {
  uid: string;
  callsign: string;
  isPublic: boolean;
  status: 'lobby' | 'in_match';
  roomId: string;
  wins: number;
  losses: number;
  bestRally: number;
  lastSeenAt?: { toMillis: () => number } | null;
  createdAt?: { toMillis: () => number } | null;
  updatedAt?: { toMillis: () => number } | null;
}

export interface MatchRoom {
  roomId: string;
  roomCode: string;
  isPublic: boolean;
  status: 'waiting' | 'playing' | 'finished';
  hostUid: string;
  hostName: string;
  guestUid: string;
  guestName: string;
  winScore: number;
  crazyMode: boolean;
  winnerUid: string;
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
  createdAt?: { toMillis: () => number } | null;
  updatedAt?: { toMillis: () => number } | null;
}

export interface ScoreRecord {
  uid: string;
  callsign: string;
  isPublic: boolean;
  rating: number;
  wins: number;
  igorWins: number;
  bestRally: number;
  createdAt?: { toMillis: () => number } | null;
  updatedAt?: { toMillis: () => number } | null;
}
