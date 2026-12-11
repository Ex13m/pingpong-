# Security Specification — Atari Pong 72 Online

## 1. Data Invariants

1. **Zero PII Exposure**: Public collections (`/players`, `/rooms`, `/scores`) never store email addresses, phone numbers, or private account data.
2. **Verified Identity Ownership**: Every write requires `request.auth != null && request.auth.token.email_verified == true`. Players may only create or modify their own `/players/{uid}` and `/scores/{uid}` documents where `uid == request.auth.uid`.
3. **Immutable Ownership, Stake & Timestamps**: `uid`, `hostUid`, `roomId`, `roomCode`, `winScore`, `crazyMode`, `stake`, and `createdAt` are immutable after creation. All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`.
4. **Action-Based Pong Room Isolation & Direct-Challenge Protection**:
   - Guest may join a `'waiting'` room with empty `guestUid`, `hostUid != request.auth.uid`, and `targetUid == '' || targetUid == request.auth.uid`, mutating ONLY `['guestUid', 'guestName', 'status', 'updatedAt']` (cannot hijack direct challenges or tamper with `stake`).
   - During `'playing'`, Host mutates ONLY `['hostY', 'ballX', 'ballY', 'ballVx', 'ballVy', 'hostScore', 'guestScore', 'rally', 'ballEffect', 'updatedAt']` with step-bounded score increments (`<= +2` per write).
   - Host declaring self-victory (`winnerUid == existing().hostUid`) MUST satisfy `incoming().hostScore >= existing().winScore` (blocking instant-win wager theft).
   - During `'playing'`, Guest mutates ONLY `['guestY', 'updatedAt']` (or forfeits with `['guestY', 'status', 'winnerUid', 'updatedAt']` awarding victory to `existing().hostUid`).
5. **Terminal State Lock**: Once `existing().status == 'finished'`, all subsequent updates to the room document are denied.
6. **Strict Schema, Avatar Host Allowlist, Token & Anti-Inflation Bounds**:
   - Avatar URLs are strictly restricted to built-in `preset:*`, Google OAuth photos (`https://lh*.googleusercontent.com/...`), or raster base64 thumbnails (`webp|jpeg|png`, `<= 8192` bytes) — blocking third-party IP-tracking URLs and SVG XSS.
   - New players must initialize with `tokens: 10000`, `wins <= 1`, `losses <= 1`, `bestRally <= 500`; updates cap per-write gains (`wins <= +1`, `losses <= +1`, `tokens <= +100000`, `desiredStake/stake <= 100000`).
   - New leaderboard records cap initial `rating <= 500`, `wins <= 1`, `igorWins <= 1`; updates cap per-write deltas (`rating <= +500`, `wins <= +1`, `igorWins <= +1`).

## 2. Adversarial Payloads (Dirty Dozen + Hardening Extensions)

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
13. Direct-challenge room hijacking by a third-party user when `targetUid != request.auth.uid`.
14. Tracking-pixel / arbitrary external HTTPS avatar injection (`https://evil.example/track.png`).
15. Instant leaderboard inflation on `/scores/{uid}` create/update (`rating: 9999999`, `wins: 999999`).
16. Host instant-win forgery (`status: 'finished', winnerUid: hostUid` while `hostScore < winScore`).
17. Non-admin attempting `list` or cross-user `get` on `/registered_users/{uid}` (PII isolation test).
18. Unverified token spoofing admin email `ex333m@gmail.com` with `email_verified: false` (Email spoofing test).
19. Non-admin attempting to read, update, or delete `/analytics_visits/{visitId}`.
20. Authenticated user attempting to spoof another user's `email` in `/registered_users/{uid}` or inflate `visitCount` by > +1.
21. Premature disconnect auto-win claim (`finishReason: 'disconnect'`) while opponent heartbeat is < 15 seconds old (including immediately after joining a waiting room).
22. Opponent heartbeat backdating forgery (`hostHeartbeatAt` / `guestHeartbeatAt` set to client-forged timestamp).


