# Security Specification — Atari Pong 72 Online

## 1. Data Invariants

1. **Zero PII Exposure**: Public collections (`/players`, `/rooms`, `/scores`) never store email addresses, phone numbers, or private account data.
2. **Verified Identity Ownership**: Every write requires `request.auth != null && request.auth.token.email_verified == true`. Players may only create or modify their own `/players/{uid}` and `/scores/{uid}` documents where `uid == request.auth.uid`.
3. **Immutable Ownership, Stake & Timestamps**: `uid`, `hostUid`, `roomId`, `roomCode`, `winScore`, `crazyMode`, `stake`, and `createdAt` are immutable after creation. All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`.
4. **Action-Based Pong Room Isolation**:
   - Guest may join a `'waiting'` room with empty `guestUid` and `hostUid != request.auth.uid`, mutating ONLY `['guestUid', 'guestName', 'status', 'updatedAt']` (cannot tamper with `stake`).
   - During `'playing'`, Host mutates ONLY `['hostY', 'ballX', 'ballY', 'ballVx', 'ballVy', 'hostScore', 'guestScore', 'rally', 'ballEffect', 'updatedAt']` (plus `'status', 'winnerUid'` when finishing).
   - During `'playing'`, Guest mutates ONLY `['guestY', 'updatedAt']` (or forfeits with `['guestY', 'status', 'winnerUid', 'updatedAt']` awarding victory to `existing().hostUid`).
5. **Terminal State Lock**: Once `existing().status == 'finished'`, all subsequent updates to the room document are denied.
6. **Strict Schema, Token & Stake Bounds**: New players must initialize with exactly `tokens: 10000`, bounded `tokens (0..99999999)`, `desiredStake (0..1000000)`, room `stake (0..1000000)`, normalized coordinates (`0..1000`), velocities (`-3000..3000`), scores (`0..99`), callsign (`1..24`), and `isValidId()` regex are enforced on every create and update.

## 2. Dirty Dozen Adversarial Payloads

1. Identity spoofing creating `/players/victim` as attacker.
2. Shadow field injection (`isAdmin: true`) on `/players/{uid}`.
3. Unverified email write (`email_verified: false`).
4. Forged client timestamp on room creation.
5. Oversized document ID poisoning (>128 chars).
6. Out-of-bounds paddle coordinate (`hostY: 999999`).
7. Guest attempting to overwrite `ballX`, `stake`, or `guestScore` directly.
8. Host self-join exploit (`guestUid == hostUid`).
9. State shortcutting creating a room already in `status: 'finished'`.
10. Terminal state tampering after `status == 'finished'`.
11. Score rollback (`hostScore < existing().hostScore`) or negative token balance (`tokens: -500`).
12. Cross-user leaderboard tampering on `/scores/victim` or inflated starting tokens (`tokens: 9999999` on create).
