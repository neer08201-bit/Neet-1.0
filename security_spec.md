# Security Specification — NEET Compass Firestore Rules

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`chapters`, `tasks`, `sessions`, `revisions`, `tests`, `mistakes`, `resources`) is strictly private to the authenticated, non-anonymous user whose `request.auth.uid == userId`.
2. Zero cross-user reads or writes are permitted. `allow list` on `/users` is explicitly forbidden; `allow list` on subcollections explicitly requires `isOwner(userId) && resource.data.userId == request.auth.uid`.
3. Every single-document operation validates `isValidId(id)` (`^[a-zA-Z0-9_\\-]+$`, <= 128 chars).
4. Every write requires `isAuthorizedOwner(userId)` (`request.auth.uid == userId`, non-anonymous, and either `email_verified == true` or Firebase `password` registration/sign-in) and passes an explicit `isValid[Entity](incoming())` validator checking required keys, allowed keys (`hasOnly`), exact data types, string length bounds, and server timestamps (`request.time`).
5. Subcollection creates and updates verify parent `/users/{userId}` exists (Master Gate) on single-doc operations, while `allow list` avoids `get()`/`exists()` per cost-optimization rules.
6. Immutable ownership (`userId`/`uid`), `email`, and `createdAt` fields cannot be altered on update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Be Rejected)
1. **Unauthenticated read/write**: `auth = null` (or anonymous auth) attempting `get` on `/users/u1` or `create` on `/users/u1/tasks/t1` -> `PERMISSION_DENIED`.
2. **Cross-user read**: `auth = u2` attempting `get` on `/users/u1` or `list` on `/users/u1/chapters` -> `PERMISSION_DENIED`.
3. **Unverified non-password email write**: `auth = { uid: 'u1', token: { email_verified: false, firebase: { sign_in_provider: 'google.com' } } }` attempting `create` on `/users/u1` -> `PERMISSION_DENIED`.
4. **UID spoofing in body**: `auth = u1` creating `/users/u1/tasks/t1` with `userId: 'u2'` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost field injection**: `auth = u1` creating `/users/u1` with extra `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Path ID poisoning**: `auth = u1` creating `/users/u1/tasks/bad..id!` (non-alphanumeric or >128 chars) -> `PERMISSION_DENIED`.
7. **Forged client timestamp**: `auth = u1` creating task with `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Immutable field mutation**: `auth = u1` updating task `userId`, `email`, or `createdAt` -> `PERMISSION_DENIED`.
9. **Type poisoning**: `auth = u1` updating `dailyStudyGoalHours` to `"10 hours"` (string instead of number) -> `PERMISSION_DENIED`.
10. **String exhaustion / Denial of Wallet**: `auth = u1` creating mistake with `explanation` > 2000 chars or `photoURL` > 2000 chars -> `PERMISSION_DENIED`.
11. **Unbounded array injection**: `auth = u1` updating `revisionIntervals` with 50 items (max 10) -> `PERMISSION_DENIED`.
12. **Terminal state bypass**: `auth = u1` updating a `RevisionItem` whose existing `status == 'completed'` back to `pending` -> `PERMISSION_DENIED`.
