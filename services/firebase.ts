import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  AdminAnalyticsSummary,
  AdminDailyVisitPoint,
  ArcadeGameId,
  BallEffect,
  MatchRoom,
  PlayerProfile,
  RegisteredUserRecord,
  RichListEntry,
  ScoreRecord,
  VisitEventRecord,
} from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export const VALID_ARCADE_GAMES: ArcadeGameId[] = [
  'squash3d',
  'tron',
  'pinball',
  'orbit',
  'qix',
  'airhockey',
  'laserduel',
  'tetrisduel',
  'mechasumo',
  'cybervolley',
  'glitchrally',
  'magnetsoccer',
  'cybertowers',
  'circuitduel',
  'pong',
  'tanks',
  'bomberman',
  'pacman',
  'asteroids',
  'breakout',
  'invaders',
  'snake',
];

const AVATAR_PRESET_RE = /^preset:[a-z0-9_]{1,24}$/;
const AVATAR_HTTPS_RE = /^https:\/\/lh[0-9a-zA-Z-]*\.googleusercontent\.com\/[^\s"'<>]{1,460}$/;
const AVATAR_DATA_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

export function sanitizeAvatar(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 8192) return '';
  if (AVATAR_PRESET_RE.test(trimmed)) return trimmed;
  if (trimmed.length <= 512 && AVATAR_HTTPS_RE.test(trimmed)) return trimmed;
  if (AVATAR_DATA_RE.test(trimmed)) return trimmed;
  return '';
}

export function sanitizeGameId(raw: unknown, fallback: ArcadeGameId = 'pong'): ArcadeGameId {
  if (typeof raw === 'string' && VALID_ARCADE_GAMES.includes(raw as ArcadeGameId)) {
    return raw as ArcadeGameId;
  }
  return fallback;
}

/** Anti-spam nickname sanitizer: removes URLs, handles, spam repeats, and enforces length limits */
export function sanitizeCallsign(raw: string | null | undefined, fallback = 'PLAYER72'): string {
  const stripped = (raw || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\b(?:www\.|\S+\.(?:com|ru|net|org|io|gg|me|xyz|tv|tg))\b/gi, '')
    .replace(/@[a-zA-Z0-9_]+/g, '')
    .replace(/(.)\1{4,}/g, '$1$1$1')
    .replace(/[<>`{}[\]]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 24);
  return stripped.length >= 1 ? stripped : fallback;
}

export function sanitizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function completeRedirectSignIn(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    return result?.user ?? null;
  } catch {
    return null;
  }
}

export async function checkOnlineConnection(): Promise<{
  ok: boolean;
  latencyMs: number;
  message: string;
}> {
  const started = performance.now();
  try {
    await getDocFromServer(doc(db, 'players', auth.currentUser?.uid || '__ping__'));
    const latencyMs = Math.max(1, Math.round(performance.now() - started));
    return { ok: true, latencyMs, message: `Сервер онлайн доступен (${latencyMs} мс)` };
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(performance.now() - started));
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
      return {
        ok: true,
        latencyMs,
        message: `Сервер онлайн доступен (${latencyMs} мс) — войдите через Google`,
      };
    }
    return {
      ok: false,
      latencyMs,
      message: 'Нет связи с сервером Firebase. Проверьте интернет.',
    };
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export const DEFAULT_STARTING_TOKENS = 10000;
export const DEFAULT_DESIRED_STAKE = 1000;
export const DEFAULT_DESIRED_GAME: ArcadeGameId = 'pong';

// --- Player Presence & Profile (/players/{uid}) ---

export async function upsertPlayerPresence(
  user: User,
  callsign: string,
  status: 'lobby' | 'in_match',
  roomId = '',
  statsDelta?: {
    win?: boolean;
    loss?: boolean;
    rally?: number;
    tokensDelta?: number;
    desiredStake?: number;
    desiredGame?: ArcadeGameId;
    avatar?: string;
  }
): Promise<PlayerProfile> {
  const path = `players/${user.uid}`;
  const ref = doc(db, 'players', user.uid);
  const safeName = sanitizeCallsign(callsign || user.displayName, 'PLAYER72');
  const safeRoom = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const initialStake = clampInt(
        statsDelta?.desiredStake ?? DEFAULT_DESIRED_STAKE,
        0,
        100000
      );
      const initialGame = sanitizeGameId(statsDelta?.desiredGame, DEFAULT_DESIRED_GAME);
      const initialAvatar = sanitizeAvatar(
        statsDelta?.avatar !== undefined ? statsDelta.avatar : user.photoURL || ''
      );
      const initial = {
        uid: user.uid,
        callsign: safeName,
        avatar: initialAvatar,
        isPublic: true,
        status,
        roomId: safeRoom,
        wins: statsDelta?.win ? 1 : 0,
        losses: statsDelta?.loss ? 1 : 0,
        bestRally: clampInt(statsDelta?.rally || 0, 0, 500),
        tokens: DEFAULT_STARTING_TOKENS,
        desiredStake: initialStake,
        desiredGame: initialGame,
        gdprAccepted: true,
        lastSeenAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, initial);
      return { ...initial, lastSeenAt: null, createdAt: null, updatedAt: null };
    }

    const prev = snap.data() as Partial<PlayerProfile>;
    const prevTokens = typeof prev.tokens === 'number' ? prev.tokens : DEFAULT_STARTING_TOKENS;
    const prevStake = typeof prev.desiredStake === 'number' ? prev.desiredStake : DEFAULT_DESIRED_STAKE;
    const prevGame = sanitizeGameId(prev.desiredGame, DEFAULT_DESIRED_GAME);
    const prevAvatar = sanitizeAvatar(prev.avatar || '');
    const nextAvatar =
      statsDelta?.avatar !== undefined ? sanitizeAvatar(statsDelta.avatar) : prevAvatar;
    const nextWins = clampInt((prev.wins || 0) + (statsDelta?.win ? 1 : 0), 0, 999999);
    const nextLosses = clampInt((prev.losses || 0) + (statsDelta?.loss ? 1 : 0), 0, 999999);
    const nextRally = clampInt(Math.max(prev.bestRally || 0, statsDelta?.rally || 0), 0, 9999);
    const delta = statsDelta?.tokensDelta ?? 0;
    const cappedDelta = Math.max(-prevTokens, Math.min(100000, Math.round(delta)));
    const nextTokens = clampInt(prevTokens + cappedDelta, 0, 99999999);
    const nextStake =
      statsDelta?.desiredStake !== undefined
        ? clampInt(statsDelta.desiredStake, 0, 100000)
        : clampInt(prevStake, 0, 100000);
    const nextGame =
      statsDelta?.desiredGame !== undefined
        ? sanitizeGameId(statsDelta.desiredGame, prevGame)
        : prevGame;

    await updateDoc(ref, {
      callsign: safeName,
      avatar: nextAvatar,
      status,
      roomId: safeRoom,
      wins: nextWins,
      losses: nextLosses,
      bestRally: nextRally,
      tokens: nextTokens,
      desiredStake: nextStake,
      desiredGame: nextGame,
      gdprAccepted: true,
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid: user.uid,
      callsign: safeName,
      avatar: nextAvatar,
      isPublic: true,
      status,
      roomId: safeRoom,
      wins: nextWins,
      losses: nextLosses,
      bestRally: nextRally,
      tokens: nextTokens,
      desiredStake: nextStake,
      desiredGame: nextGame,
      gdprAccepted: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeMyPlayer(
  uid: string,
  onData: (profile: PlayerProfile | null) => void
): () => void {
  const path = `players/${uid}`;
  return onSnapshot(
    doc(db, 'players', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const raw = snap.data() as Partial<PlayerProfile>;
      onData({
        uid: raw.uid || uid,
        callsign: raw.callsign || 'PLAYER72',
        avatar: sanitizeAvatar(raw.avatar || ''),
        isPublic: raw.isPublic ?? true,
        status: raw.status === 'in_match' ? 'in_match' : 'lobby',
        roomId: raw.roomId || '',
        wins: raw.wins || 0,
        losses: raw.losses || 0,
        bestRally: raw.bestRally || 0,
        tokens: typeof raw.tokens === 'number' ? raw.tokens : DEFAULT_STARTING_TOKENS,
        desiredStake: typeof raw.desiredStake === 'number' ? raw.desiredStake : DEFAULT_DESIRED_STAKE,
        desiredGame: sanitizeGameId(raw.desiredGame, DEFAULT_DESIRED_GAME),
        gdprAccepted: Boolean(raw.gdprAccepted ?? true),
        lastSeenAt: raw.lastSeenAt ?? null,
        createdAt: raw.createdAt ?? null,
        updatedAt: raw.updatedAt ?? null,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Logged
      }
    }
  );
}

export async function updatePlayerAvatar(
  user: User,
  callsign: string,
  avatar: string,
  status: 'lobby' | 'in_match' = 'lobby',
  roomId = ''
): Promise<string> {
  const safeAvatar = sanitizeAvatar(avatar);
  await upsertPlayerPresence(user, callsign, status, roomId, { avatar: safeAvatar });
  try {
    const scoreRef = doc(db, 'scores', user.uid);
    const scoreSnap = await getDoc(scoreRef);
    if (scoreSnap.exists()) {
      await updateDoc(scoreRef, {
        avatar: safeAvatar,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-fatal if user has no score doc yet
  }
  return safeAvatar;
}

export async function adjustPlayerTokens(
  user: User,
  callsign: string,
  delta: number,
  status: 'lobby' | 'in_match' = 'lobby',
  roomId = ''
): Promise<number> {
  const updated = await upsertPlayerPresence(user, callsign, status, roomId, {
    tokensDelta: delta,
  });
  return updated.tokens;
}

export async function updatePlayerLobbyPrefs(
  user: User,
  callsign: string,
  desiredStake: number,
  desiredGame: ArcadeGameId,
  status: 'lobby' | 'in_match' = 'lobby',
  roomId = ''
): Promise<PlayerProfile> {
  return upsertPlayerPresence(user, callsign, status, roomId, {
    desiredStake,
    desiredGame,
  });
}

export async function updatePlayerDesiredStake(
  user: User,
  callsign: string,
  desiredStake: number,
  status: 'lobby' | 'in_match' = 'lobby',
  roomId = ''
): Promise<number> {
  const updated = await upsertPlayerPresence(user, callsign, status, roomId, {
    desiredStake,
  });
  return updated.desiredStake;
}

/** GDPR Right to Erasure: permanently deletes player presence, leaderboard record, and waiting rooms */
export async function deleteMyOnlineData(uid: string): Promise<void> {
  try {
    // Delete any waiting rooms owned by this user
    const q = query(collection(db, 'rooms'), where('hostUid', '==', uid), limit(15));
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const r = d.data() as Partial<MatchRoom>;
      if (r.status === 'waiting') {
        try {
          await deleteDoc(doc(db, 'rooms', d.id));
        } catch {
          // Ignore already removed room
        }
      }
    }
  } catch {
    // Continue erasing profile even if room query fails
  }
  try {
    await deleteDoc(doc(db, 'players', uid));
  } catch {
    // Ignore if doc does not exist
  }
  try {
    await deleteDoc(doc(db, 'scores', uid));
  } catch {
    // Ignore if score doc does not exist
  }
}

export const ONLINE_PRESENCE_TTL_MS = 45 * 1000;

export function subscribeOnlinePlayers(
  onData: (players: PlayerProfile[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'players';
  const q = query(collection(db, path), where('isPublic', '==', true), limit(50));
  let latestRawPlayers: PlayerProfile[] = [];

  const emitFreshPlayers = () => {
    const now = Date.now();
    const fresh = latestRawPlayers
      .filter((p) => {
        const ts = p.lastSeenAt?.toMillis?.() ?? now;
        return now - ts < ONLINE_PRESENCE_TTL_MS;
      })
      .sort((a, b) => (b.lastSeenAt?.toMillis?.() ?? 0) - (a.lastSeenAt?.toMillis?.() ?? 0));
    onData(fresh);
  };

  const unsubSnapshot = onSnapshot(
    q,
    (snapshot) => {
      latestRawPlayers = snapshot.docs.map((d) => {
        const raw = d.data() as Partial<PlayerProfile>;
        return {
          uid: raw.uid || d.id,
          callsign: raw.callsign || 'PLAYER72',
          avatar: sanitizeAvatar(raw.avatar || ''),
          isPublic: raw.isPublic ?? true,
          status: (raw.status === 'in_match' ? 'in_match' : 'lobby') as 'lobby' | 'in_match',
          roomId: raw.roomId || '',
          wins: raw.wins || 0,
          losses: raw.losses || 0,
          bestRally: raw.bestRally || 0,
          tokens: typeof raw.tokens === 'number' ? raw.tokens : DEFAULT_STARTING_TOKENS,
          desiredStake: typeof raw.desiredStake === 'number' ? raw.desiredStake : DEFAULT_DESIRED_STAKE,
          desiredGame: sanitizeGameId(raw.desiredGame, DEFAULT_DESIRED_GAME),
          gdprAccepted: Boolean(raw.gdprAccepted ?? true),
          lastSeenAt: raw.lastSeenAt ?? null,
          createdAt: raw.createdAt ?? null,
          updatedAt: raw.updatedAt ?? null,
        };
      });
      emitFreshPlayers();
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );

  // Periodically prune players whose heartbeats expired without requiring new Firestore writes/reads
  const pruneTimerId =
    typeof window !== 'undefined' ? window.setInterval(emitFreshPlayers, 10000) : null;

  return () => {
    unsubSnapshot();
    if (pruneTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(pruneTimerId);
    }
  };
}

// --- Online 1v1 Rooms (/rooms/{roomId}) ---

export function subscribePublicRooms(
  onData: (rooms: MatchRoom[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'rooms';
  const q = query(collection(db, path), where('isPublic', '==', true), limit(40));
  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const rooms: MatchRoom[] = snapshot.docs
        .map((d) => {
          const raw = d.data() as Partial<MatchRoom>;
          return {
            ...(raw as MatchRoom),
            gameId: sanitizeGameId(raw.gameId, 'pong'),
            targetUid: raw.targetUid || '',
            stake: typeof raw.stake === 'number' ? raw.stake : 0,
          };
        })
        .filter((r) => {
          if (r.status === 'finished') return false;
          const updatedMs = r.updatedAt?.toMillis?.() ?? now;
          return now - updatedMs < 30 * 60 * 1000;
        })
        .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
      onData(rooms);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );
}

export function subscribeRoom(
  roomId: string,
  onData: (room: MatchRoom | null) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = `rooms/${roomId}`;
  return onSnapshot(
    doc(db, 'rooms', roomId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const raw = snap.data() as Partial<MatchRoom>;
      onData({
        ...(raw as MatchRoom),
        gameId: sanitizeGameId(raw.gameId, 'pong'),
        targetUid: raw.targetUid || '',
        stake: typeof raw.stake === 'number' ? raw.stake : 0,
      });
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );
}

/** Anti-spam helper: closes any stale waiting rooms owned by this user before creating a new one */
export async function closeOwnWaitingRooms(uid: string): Promise<void> {
  try {
    const q = query(collection(db, 'rooms'), where('hostUid', '==', uid), limit(10));
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const r = d.data() as Partial<MatchRoom>;
      if (r.status === 'waiting') {
        await deleteDoc(doc(db, 'rooms', d.id));
      }
    }
  } catch {
    // Non-fatal cleanup
  }
}

export async function createPongRoom(
  user: User,
  hostName: string,
  winScore: number,
  crazyMode: boolean,
  stake = 0,
  gameId: ArcadeGameId = 'pong',
  targetUid = ''
): Promise<MatchRoom> {
  // Anti-spam: ensure max 1 open waiting table per player
  await closeOwnWaitingRooms(user.uid);

  const roomCode = generateRoomCode();
  const roomId = `pong_${roomCode}_${Date.now().toString(36)}`;
  const path = `rooms/${roomId}`;
  const safeHost = sanitizeCallsign(hostName || user.displayName, 'HOST72');
  const safeTarget = clampInt(winScore, 1, 99);
  const safeStake = clampInt(stake, 0, 100000);
  const safeGame = sanitizeGameId(gameId, 'pong');
  const rawTargetUid = targetUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const safeTargetUid = rawTargetUid === user.uid ? '' : rawTargetUid;

  const payload = {
    roomId,
    roomCode,
    isPublic: true,
    status: 'waiting' as const,
    gameId: safeGame,
    hostUid: user.uid,
    hostName: safeHost,
    guestUid: '',
    guestName: '',
    targetUid: safeTargetUid,
    winScore: safeTarget,
    crazyMode: Boolean(crazyMode),
    stake: safeStake,
    winnerUid: '',
    finishReason: '' as const,
    hostY: 500,
    guestY: 500,
    ballX: 500,
    ballY: 500,
    ballVx: 480,
    ballVy: 180,
    hostScore: 0,
    guestScore: 0,
    rally: 0,
    ballEffect: 'normal' as BallEffect,
    hostHeartbeatAt: serverTimestamp(),
    guestHeartbeatAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'rooms', roomId), payload);
    return {
      ...payload,
      hostHeartbeatAt: null,
      guestHeartbeatAt: null,
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinPongRoom(
  roomId: string,
  user: User,
  guestName: string
): Promise<void> {
  const path = `rooms/${roomId}`;
  const safeGuest = sanitizeCallsign(guestName || user.displayName, 'GUEST72');
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      guestUid: user.uid,
      guestName: safeGuest,
      status: 'playing',
      hostHeartbeatAt: serverTimestamp(),
      guestHeartbeatAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchRoomById(roomId: string): Promise<MatchRoom | null> {
  const safeId = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!safeId) return null;
  try {
    const snap = await getDoc(doc(db, 'rooms', safeId));
    if (!snap.exists()) return null;
    const raw = snap.data() as Partial<MatchRoom>;
    return {
      ...(raw as MatchRoom),
      gameId: sanitizeGameId(raw.gameId, 'pong'),
      targetUid: raw.targetUid || '',
      stake: typeof raw.stake === 'number' ? raw.stake : 0,
    };
  } catch {
    return null;
  }
}

export async function findWaitingRoomByCode(code: string): Promise<MatchRoom | null> {
  const cleanCode = sanitizeRoomCode(code);
  if (cleanCode.length < 4) return null;
  const path = 'rooms';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(30));
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const room = d.data() as MatchRoom;
      if (room.roomCode === cleanCode && room.status === 'waiting') {
        return room;
      }
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function pushHostPongState(
  roomId: string,
  state: {
    hostY: number;
    ballX: number;
    ballY: number;
    ballVx: number;
    ballVy: number;
    hostScore: number;
    guestScore: number;
    rally: number;
    ballEffect: BallEffect;
    winnerUid?: string;
    finishReason?: 'score' | 'forfeit';
  }
): Promise<void> {
  const path = `rooms/${roomId}`;
  const baseFields = {
    hostY: clampInt(state.hostY, 0, 1000),
    ballX: clampInt(state.ballX, 0, 1000),
    ballY: clampInt(state.ballY, 0, 1000),
    ballVx: clampInt(state.ballVx, -3000, 3000),
    ballVy: clampInt(state.ballVy, -3000, 3000),
    hostScore: clampInt(state.hostScore, 0, 99),
    guestScore: clampInt(state.guestScore, 0, 99),
    rally: clampInt(state.rally, 0, 999),
    ballEffect: state.ballEffect,
    hostHeartbeatAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const payload = state.winnerUid
    ? {
        ...baseFields,
        status: 'finished',
        winnerUid: state.winnerUid,
        finishReason: state.finishReason || 'score',
      }
    : baseFields;

  try {
    await updateDoc(doc(db, 'rooms', roomId), payload);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function pushGuestPaddleY(roomId: string, guestY: number): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      guestY: clampInt(guestY, 0, 1000),
      guestHeartbeatAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function forfeitHostPongRoom(
  roomId: string,
  guestUid: string,
  hostY: number,
  hostScore: number,
  guestScore: number
): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      hostY: clampInt(hostY, 0, 1000),
      ballX: 500,
      ballY: 500,
      ballVx: 0,
      ballVy: 0,
      hostScore: clampInt(hostScore, 0, 99),
      guestScore: clampInt(guestScore, 0, 99),
      rally: 0,
      ballEffect: 'normal' as BallEffect,
      status: 'finished',
      winnerUid: guestUid,
      finishReason: 'forfeit',
      hostHeartbeatAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function forfeitGuestPongRoom(
  roomId: string,
  hostUid: string,
  guestY: number
): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      guestY: clampInt(guestY, 0, 1000),
      status: 'finished',
      winnerUid: hostUid,
      finishReason: 'forfeit',
      guestHeartbeatAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Claims an automatic technical victory when the opponent has disconnected or stalled for >= 15s.
 * Enforced server-side in firestore.rules via request.time > opponentHeartbeatAt + duration(15s).
 */
export async function claimDisconnectVictory(
  roomId: string,
  myRole: 'host' | 'guest',
  winnerUid: string
): Promise<boolean> {
  try {
    if (myRole === 'host') {
      await updateDoc(doc(db, 'rooms', roomId), {
        status: 'finished',
        winnerUid,
        finishReason: 'disconnect',
        hostHeartbeatAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'rooms', roomId), {
        status: 'finished',
        winnerUid,
        finishReason: 'disconnect',
        guestHeartbeatAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch {
    // Rejected by Firestore if opponent just reconnected (< 15s) or room already finished
    return false;
  }
}

export async function cancelWaitingRoom(roomId: string): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await deleteDoc(doc(db, 'rooms', roomId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Global Arcade Leaderboard & Rich List (/scores/{uid} + /players/{uid}) ---

export async function submitPongScore(
  user: User,
  callsign: string,
  opts: {
    ratingDelta: number;
    won: boolean;
    beatIgor: boolean;
    rally: number;
    avatar?: string;
  }
): Promise<void> {
  const path = `scores/${user.uid}`;
  const ref = doc(db, 'scores', user.uid);
  const safeName = sanitizeCallsign(callsign || user.displayName, 'PLAYER72');
  const safeDelta = clampInt(opts.ratingDelta, 0, 500);
  const safeRally = clampInt(opts.rally, 0, 9999);
  const safeAvatar = sanitizeAvatar(opts.avatar ?? user.photoURL ?? '');

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        callsign: safeName,
        avatar: safeAvatar,
        isPublic: true,
        rating: safeDelta,
        wins: opts.won ? 1 : 0,
        igorWins: opts.beatIgor ? 1 : 0,
        bestRally: clampInt(safeRally, 0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const prev = snap.data() as ScoreRecord;
    const nextAvatar =
      opts.avatar !== undefined ? safeAvatar : sanitizeAvatar(prev.avatar || safeAvatar);
    await updateDoc(ref, {
      callsign: safeName,
      avatar: nextAvatar,
      rating: clampInt((prev.rating || 0) + safeDelta, 0, 9999999),
      wins: clampInt((prev.wins || 0) + (opts.won ? 1 : 0), 0, 999999),
      igorWins: clampInt((prev.igorWins || 0) + (opts.beatIgor ? 1 : 0), 0, 999999),
      bestRally: clampInt(Math.max(prev.bestRally || 0, safeRally), 0, 9999),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchLeaderboard(): Promise<ScoreRecord[]> {
  const path = 'scores';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data() as Partial<ScoreRecord>;
        return {
          uid: raw.uid || d.id,
          callsign: raw.callsign || 'PLAYER72',
          avatar: sanitizeAvatar(raw.avatar || ''),
          isPublic: raw.isPublic ?? true,
          rating: raw.rating || 0,
          wins: raw.wins || 0,
          igorWins: raw.igorWins || 0,
          bestRally: raw.bestRally || 0,
          createdAt: raw.createdAt ?? null,
          updatedAt: raw.updatedAt ?? null,
        };
      })
      .sort((a, b) => b.rating - a.rating || b.wins - a.wins);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Unified Rich List & Champions Leaderboard:
 * Merges public /players (money/tokens, avatars, live status) with /scores (rating, Boss II-Gor wins, rallies).
 */
export async function fetchRichLeaderboard(): Promise<RichListEntry[]> {
  try {
    const playersQuery = query(collection(db, 'players'), where('isPublic', '==', true), limit(100));
    const scoresQuery = query(collection(db, 'scores'), where('isPublic', '==', true), limit(100));
    const [playersSnap, scoresSnap] = await Promise.all([
      getDocs(playersQuery),
      getDocs(scoresQuery),
    ]);

    const now = Date.now();
    const merged = new Map<string, RichListEntry>();

    for (const d of playersSnap.docs) {
      const raw = d.data() as Partial<PlayerProfile>;
      const uid = raw.uid || d.id;
      const lastMs = raw.lastSeenAt?.toMillis?.() ?? 0;
      merged.set(uid, {
        uid,
        callsign: raw.callsign || 'PLAYER72',
        avatar: sanitizeAvatar(raw.avatar || ''),
        tokens: typeof raw.tokens === 'number' ? raw.tokens : DEFAULT_STARTING_TOKENS,
        rating: 0,
        wins: raw.wins || 0,
        losses: raw.losses || 0,
        igorWins: 0,
        bestRally: raw.bestRally || 0,
        isOnline: lastMs > 0 && now - lastMs < ONLINE_PRESENCE_TTL_MS,
        desiredGame: sanitizeGameId(raw.desiredGame, DEFAULT_DESIRED_GAME),
      });
    }

    for (const d of scoresSnap.docs) {
      const raw = d.data() as Partial<ScoreRecord>;
      const uid = raw.uid || d.id;
      const existing = merged.get(uid);
      if (existing) {
        existing.rating = raw.rating || 0;
        existing.wins = Math.max(existing.wins, raw.wins || 0);
        existing.igorWins = raw.igorWins || 0;
        existing.bestRally = Math.max(existing.bestRally, raw.bestRally || 0);
        if (!existing.avatar && raw.avatar) {
          existing.avatar = sanitizeAvatar(raw.avatar);
        }
      } else {
        merged.set(uid, {
          uid,
          callsign: raw.callsign || 'PLAYER72',
          avatar: sanitizeAvatar(raw.avatar || ''),
          tokens: DEFAULT_STARTING_TOKENS,
          rating: raw.rating || 0,
          wins: raw.wins || 0,
          losses: 0,
          igorWins: raw.igorWins || 0,
          bestRally: raw.bestRally || 0,
          isOnline: false,
        });
      }
    }

    return Array.from(merged.values()).sort(
      (a, b) => b.tokens - a.tokens || b.rating - a.rating || b.wins - a.wins
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'players');
  }
}

// --- Admin-Only User & Visit Analytics (Restricted strictly to ex333m@gmail.com) ---

export const ADMIN_EMAIL = 'ex333m@gmail.com';

export function isAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      typeof user.email === 'string' &&
      user.email.trim().toLowerCase() === ADMIN_EMAIL
  );
}

const VISITOR_ID_KEY = 'atari_arcade_visitor_id_v1';
const VISIT_SESSION_KEY = 'atari_arcade_visit_logged_v1';
let visitLoggedInMemory = false;
const registeredVisitLoggedInMemory = new Set<string>();

function getUtcDayKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getOrCreateVisitorId(): string {
  const validRe = /^[a-zA-Z0-9_-]{8,64}$/;
  try {
    const existing = localStorage.getItem(VISITOR_ID_KEY);
    if (existing && validRe.test(existing)) return existing;
  } catch {
    // Ignore storage error
  }
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 18)
      : `${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
  const generated = `vis_${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  try {
    localStorage.setItem(VISITOR_ID_KEY, generated);
  } catch {
    // Ignore storage error
  }
  return generated;
}

/**
 * Records a single site visit per browser tab session into write-only /analytics_visits/{visitId}.
 * Readable ONLY by verified admin ex333m@gmail.com via Firestore rules.
 */
export async function recordSiteVisit(opts: {
  user: User | null;
  lang: 'en' | 'ru';
  isMobile: boolean;
}): Promise<void> {
  if (visitLoggedInMemory) return;
  try {
    if (sessionStorage.getItem(VISIT_SESSION_KEY) === '1') {
      visitLoggedInMemory = true;
      return;
    }
  } catch {
    // Ignore storage error
  }

  visitLoggedInMemory = true;
  try {
    sessionStorage.setItem(VISIT_SESSION_KEY, '1');
  } catch {
    // Ignore storage error
  }

  const rand = Math.random().toString(36).slice(2, 10);
  const visitId = `v_${Date.now().toString(36)}_${rand}`;
  const isAuthenticated = Boolean(opts.user?.uid);
  const uid = isAuthenticated && opts.user?.uid ? opts.user.uid : '';

  try {
    await setDoc(doc(db, 'analytics_visits', visitId), {
      visitId,
      visitorId: getOrCreateVisitorId(),
      dayKey: getUtcDayKey(),
      isAuthenticated,
      uid,
      lang: opts.lang === 'en' ? 'en' : 'ru',
      device: opts.isMobile ? 'mobile' : 'desktop',
      createdAt: serverTimestamp(),
    });
  } catch {
    // Never interrupt gameplay on transient analytics write error
  }
}

/**
 * Records or updates a verified Google user in private /registered_users/{uid}.
 * Readable in full ONLY by verified admin ex333m@gmail.com via Firestore rules.
 */
export async function recordRegisteredUserVisit(
  user: User,
  opts: {
    callsign?: string;
    avatar?: string;
    lang: 'en' | 'ru';
    isMobile: boolean;
  }
): Promise<void> {
  if (!user.uid || !user.email || !user.emailVerified) return;

  const sessionKey = `atari_arcade_reg_visit_${user.uid}`;
  let alreadyCounted = registeredVisitLoggedInMemory.has(user.uid);
  if (!alreadyCounted) {
    try {
      if (sessionStorage.getItem(sessionKey) === '1') {
        alreadyCounted = true;
        registeredVisitLoggedInMemory.add(user.uid);
      }
    } catch {
      // Ignore storage error
    }
  }

  const ref = doc(db, 'registered_users', user.uid);
  const safeCallsign = sanitizeCallsign(opts.callsign || user.displayName, 'PLAYER72');
  const safeDisplayName = (user.displayName || '').trim().slice(0, 64);
  const safeAvatar = sanitizeAvatar(opts.avatar ?? user.photoURL ?? '');
  const safeLang: 'en' | 'ru' = opts.lang === 'en' ? 'en' : 'ru';
  const safeDevice: 'mobile' | 'desktop' = opts.isMobile ? 'mobile' : 'desktop';

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: user.email,
        displayName: safeDisplayName,
        callsign: safeCallsign,
        avatar: safeAvatar,
        visitCount: 1,
        lastLang: safeLang,
        lastDevice: safeDevice,
        firstSeenAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prev = snap.data() as Partial<RegisteredUserRecord>;
      const prevCount =
        typeof prev.visitCount === 'number' && prev.visitCount >= 1 ? prev.visitCount : 1;
      const nextCount = alreadyCounted ? prevCount : clampInt(prevCount + 1, 1, 999999);
      await updateDoc(ref, {
        email: user.email,
        displayName: safeDisplayName,
        callsign: safeCallsign,
        avatar: safeAvatar || sanitizeAvatar(prev.avatar || ''),
        visitCount: nextCount,
        lastLang: safeLang,
        lastDevice: safeDevice,
        lastSeenAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    registeredVisitLoggedInMemory.add(user.uid);
    try {
      sessionStorage.setItem(sessionKey, '1');
    } catch {
      // Ignore storage error
    }
  } catch {
    // Non-fatal: never block user sign-in or gameplay
  }
}

/**
 * Fetches full registered-user directory and visit statistics.
 * Enforced both client-side and server-side in Firestore rules exclusively for ex333m@gmail.com.
 */
export async function fetchAdminAnalytics(): Promise<AdminAnalyticsSummary> {
  if (!isAdminUser(auth.currentUser)) {
    throw new Error('ACCESS_DENIED');
  }

  const todayKey = getUtcDayKey();
  const last7Keys: string[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(Date.now() - offset * 24 * 60 * 60 * 1000);
    last7Keys.push(getUtcDayKey(d));
  }
  const last7Set = new Set(last7Keys);

  try {
    const usersCol = collection(db, 'registered_users');
    const visitsCol = collection(db, 'analytics_visits');

    const [usersCountSnap, visitsCountSnap, todayCountSnap, usersSnap, visitsSnap] =
      await Promise.all([
        getCountFromServer(usersCol),
        getCountFromServer(visitsCol),
        getCountFromServer(query(visitsCol, where('dayKey', '==', todayKey))),
        getDocs(query(usersCol, orderBy('lastSeenAt', 'desc'), limit(200))),
        getDocs(query(visitsCol, orderBy('createdAt', 'desc'), limit(500))),
      ]);

    const registeredUsers: RegisteredUserRecord[] = usersSnap.docs.map((d) => {
      const raw = d.data() as Partial<RegisteredUserRecord>;
      return {
        uid: raw.uid || d.id,
        email: raw.email || '',
        displayName: raw.displayName || '',
        callsign: raw.callsign || 'PLAYER72',
        avatar: sanitizeAvatar(raw.avatar || ''),
        visitCount: typeof raw.visitCount === 'number' ? raw.visitCount : 1,
        lastLang: raw.lastLang === 'en' ? 'en' : 'ru',
        lastDevice: raw.lastDevice === 'mobile' ? 'mobile' : 'desktop',
        firstSeenAt: raw.firstSeenAt ?? null,
        lastSeenAt: raw.lastSeenAt ?? null,
        updatedAt: raw.updatedAt ?? null,
      };
    });

    const dailyMap = new Map<string, AdminDailyVisitPoint>();
    for (const key of last7Keys) {
      dailyMap.set(key, { dayKey: key, total: 0, authenticated: 0, guest: 0 });
    }

    const uniqueVisitors = new Set<string>();
    let authenticatedVisitsSampled = 0;
    let guestVisitsSampled = 0;
    let mobileVisitsSampled = 0;
    let desktopVisitsSampled = 0;
    let enVisitsSampled = 0;
    let ruVisitsSampled = 0;
    let visitsLast7Days = 0;

    for (const d of visitsSnap.docs) {
      const raw = d.data() as Partial<VisitEventRecord>;
      if (raw.visitorId) uniqueVisitors.add(raw.visitorId);
      if (raw.isAuthenticated) authenticatedVisitsSampled += 1;
      else guestVisitsSampled += 1;
      if (raw.device === 'mobile') mobileVisitsSampled += 1;
      else desktopVisitsSampled += 1;
      if (raw.lang === 'en') enVisitsSampled += 1;
      else ruVisitsSampled += 1;

      if (raw.dayKey && last7Set.has(raw.dayKey)) {
        visitsLast7Days += 1;
        const point = dailyMap.get(raw.dayKey);
        if (point) {
          point.total += 1;
          if (raw.isAuthenticated) point.authenticated += 1;
          else point.guest += 1;
        }
      }
    }

    const todayExact = todayCountSnap.data().count;
    const todayPoint = dailyMap.get(todayKey);
    if (todayPoint && todayExact > todayPoint.total) {
      todayPoint.total = todayExact;
    }

    return {
      totalRegisteredUsers: usersCountSnap.data().count,
      totalVisits: visitsCountSnap.data().count,
      uniqueVisitorsSampled: uniqueVisitors.size,
      visitsToday: todayExact,
      visitsLast7Days: Math.max(visitsLast7Days, todayExact),
      sampledVisitCount: visitsSnap.size,
      authenticatedVisitsSampled,
      guestVisitsSampled,
      mobileVisitsSampled,
      desktopVisitsSampled,
      enVisitsSampled,
      ruVisitsSampled,
      dailySeries: last7Keys.map((k) => dailyMap.get(k)!),
      registeredUsers,
      loadedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'analytics_visits');
  }
}

