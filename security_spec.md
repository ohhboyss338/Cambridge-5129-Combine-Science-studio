# Firestore Security Specification (Cambridge 5129 Combined Science Studio)

## Data Invariants
1. **Owner-Only PII Isolation (`/students/{studentId}`)**: Only the authenticated Firebase Auth user (`request.auth.uid == studentId`) may read (`get`), create, or update their own `/students/{studentId}` profile containing their `email`. Listing `/students` is completely forbidden to prevent user directory or email scraping.
2. **Identity & Immutability**: Every `/students/{studentId}` document must have `uid == request.auth.uid`, immutable `uid` and `createdAt`, and server-enforced timestamps (`request.time`).
3. **Quiz Attempt Integrity (`/attempts/{attemptId}`)**: Every quiz attempt must reference `studentId == request.auth.uid` and an existing `/students/{request.auth.uid}` profile, contain zero email/PII, enforce valid section (`biology` | `chemistry` | `physics`), valid format, bounded score (`0 <= score <= total <= 15`), bounded percentage (`0..100`), bounded time (`0..300`), and remain strictly immutable after creation (`update` and `delete` denied).

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/students/uid123` -> `PERMISSION_DENIED`.
2. Authenticated user B reading user A's `/students/uidA` (PII email leak) -> `PERMISSION_DENIED`.
3. Authenticated user running `list` on `/students` -> `PERMISSION_DENIED`.
4. User A creating `/students/uidA` with `uid: "uidB"` (identity spoofing) -> `PERMISSION_DENIED`.
5. User A creating `/students/uidA` with extra ghost field `isAdmin: true` -> `PERMISSION_DENIED`.
6. User A creating `/students/uidA` with oversized 10KB `name` -> `PERMISSION_DENIED`.
7. User A updating `/students/uidA` to change `uid` or `createdAt` -> `PERMISSION_DENIED`.
8. User A updating `/students/uidA` with `seenQuestionIds` containing > 300 elements -> `PERMISSION_DENIED`.
9. User A creating `/attempts/att1` with `studentId: "uidB"` -> `PERMISSION_DENIED`.
10. User A creating `/attempts/att1` with invalid `section: "astronomy"` or `score: 999` -> `PERMISSION_DENIED`.
11. User A updating `/attempts/att1` to inflate their `score` or `percentage` -> `PERMISSION_DENIED`.
12. User A creating `/students/bad..id` with invalid path characters -> `PERMISSION_DENIED`.
