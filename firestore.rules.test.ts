/**
 * Phase 0 Security Verification Specification for Atari Pong 72 Online.
 * All 12 Dirty Dozen payloads must yield PERMISSION_DENIED against firestore.rules.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  collection: 'players' | 'rooms' | 'scores';
  operation: 'create' | 'update' | 'delete';
  actorUid: string;
  emailVerified: boolean;
  targetPath: string;
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Player Create',
    collection: 'players',
    operation: 'create',
    actorUid: 'attacker_uid',
    emailVerified: true,
    targetPath: 'players/victim_uid',
    payload: { uid: 'victim_uid', callsign: 'HACK', isPublic: true, status: 'lobby', roomId: '', wins: 0, losses: 0, bestRally: 0 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Player Create',
    collection: 'players',
    operation: 'create',
    actorUid: 'attacker_uid',
    emailVerified: true,
    targetPath: 'players/attacker_uid',
    payload: { uid: 'attacker_uid', callsign: 'NEO', isPublic: true, status: 'lobby', roomId: '', wins: 0, losses: 0, bestRally: 0, isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    collection: 'players',
    operation: 'create',
    actorUid: 'unverified_uid',
    emailVerified: false,
    targetPath: 'players/unverified_uid',
    payload: { uid: 'unverified_uid', callsign: 'GHOST', isPublic: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Client Timestamp Forgery on Room Create',
    collection: 'rooms',
    operation: 'create',
    actorUid: 'host_uid',
    emailVerified: true,
    targetPath: 'rooms/room_forged_ts',
    payload: { roomId: 'room_forged_ts', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Oversized Document ID Poisoning',
    collection: 'rooms',
    operation: 'create',
    actorUid: 'host_uid',
    emailVerified: true,
    targetPath: `rooms/${'a'.repeat(200)}`,
    payload: { roomId: 'a'.repeat(200) },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Out-of-bounds Paddle Coordinate Poisoning',
    collection: 'rooms',
    operation: 'update',
    actorUid: 'host_uid',
    emailVerified: true,
    targetPath: 'rooms/room_active',
    payload: { hostY: 999999 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Guest Hijacking Ball, Stake, or Score',
    collection: 'rooms',
    operation: 'update',
    actorUid: 'guest_uid',
    emailVerified: true,
    targetPath: 'rooms/room_active',
    payload: { guestScore: 7, ballX: 0, stake: 999999 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Host Self-Join Exploit',
    collection: 'rooms',
    operation: 'update',
    actorUid: 'host_uid',
    emailVerified: true,
    targetPath: 'rooms/room_waiting',
    payload: { guestUid: 'host_uid', guestName: 'HOST', status: 'playing' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'State Shortcutting on Room Create',
    collection: 'rooms',
    operation: 'create',
    actorUid: 'host_uid',
    emailVerified: true,
    targetPath: 'rooms/room_shortcut',
    payload: { roomId: 'room_shortcut', status: 'finished', winnerUid: 'host_uid' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Terminal State Tampering After Finish',
    collection: 'rooms',
    operation: 'update',
    actorUid: 'host_uid',
    emailVerified: true,
    targetPath: 'rooms/room_finished',
    payload: { winnerUid: 'host_uid', hostScore: 9 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Negative Token Balance or Score Rollback Tampering',
    collection: 'players',
    operation: 'update',
    actorUid: 'host_uid',
    emailVerified: true,
    targetPath: 'players/host_uid',
    payload: { tokens: -500 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Inflated Starting Tokens on Profile Create',
    collection: 'players',
    operation: 'create',
    actorUid: 'attacker_uid',
    emailVerified: true,
    targetPath: 'players/attacker_uid',
    payload: { uid: 'attacker_uid', callsign: 'WHALE', isPublic: true, status: 'lobby', roomId: '', wins: 0, losses: 0, bestRally: 0, tokens: 9999999, desiredStake: 1000 },
    expectedResult: 'PERMISSION_DENIED',
  },
];
