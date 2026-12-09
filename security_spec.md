# Security Specification — CASH ING KU

## 1. Data Invariants
1. **No PII in Reviews**: Documents in `/reviews/{reviewId}` must NEVER contain `email`, `phone`, `telepon`, `alamat`, or `address`. Only `namaPanggilan`, `tipeHpDibeli`, `bintang`, `komentar`, `waktuKirim`, and `authorUid` are allowed.
2. **Author Integrity**: A review can only be created by a signed-in user with a verified email (`request.auth.token.email_verified == true`), and `authorUid` must equal `request.auth.uid`.
3. **Immutable Review Content**: Reviews cannot be updated (`allow update: if false`). They can only be deleted by their original author (`existing().authorUid == request.auth.uid`) or the single Admin UID.
4. **Server Timestamps**: `waktuKirim`, `createdAt`, and `updatedAt` must strictly equal `request.time`.
5. **Single Admin UID**: Only the single account matching the configured Admin UID (`[ISI NANTI]` until filled with the real UID) with verified email can create, update, or delete `/catalogCases/{caseId}` or delete another user's review. Email strings are never used to authorize admin operations.
6. **Bounded Strings & Arrays**: All strings enforce `.size()` limits, `daftarTipeHp` is bounded to `1..30` items, and document IDs match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
7. **Bounded List Queries**: `allow list` requires `request.query.limit <= 50`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Review Create**: Unauthenticated user tries to create `/reviews/rev1` -> `PERMISSION_DENIED`.
2. **Unverified Email Review Create**: Signed-in user with `email_verified: false` tries to create `/reviews/rev1` -> `PERMISSION_DENIED`.
3. **Spoofed `authorUid`**: User `uid-A` submits review with `authorUid: "uid-B"` -> `PERMISSION_DENIED`.
4. **PII Injection in Review**: User submits review with extra key `phone: "08123456789"` or `email: "a@b.com"` -> `PERMISSION_DENIED` (blocked by `keys().hasOnly(...)`).
5. **Out-of-Range Rating**: User submits review with `bintang: 6` or `bintang: 0` or `bintang: 4.5` -> `PERMISSION_DENIED`.
6. **Forged Timestamp on Review**: User submits `waktuKirim` as a client timestamp or string instead of `request.time` -> `PERMISSION_DENIED`.
7. **Review Update Tampering**: Author or non-author attempts `update` on `/reviews/rev1` -> `PERMISSION_DENIED`.
8. **Deleting Another User's Review**: Non-admin user `uid-B` attempts to delete review owned by `uid-A` -> `PERMISSION_DENIED`.
9. **Non-Admin Catalog Create**: Authenticated non-admin user tries to create `/catalogCases/case1` -> `PERMISSION_DENIED`.
10. **Non-Admin Catalog Update/Delete**: Authenticated non-admin user tries to update price or delete `/catalogCases/case1` -> `PERMISSION_DENIED`.
11. **Oversized ID Poisoning**: User tries `get` or `create` with a 200-char or invalid-character document ID (`../bad`) -> `PERMISSION_DENIED`.
12. **Unbounded List Query**: Client issues `list` on `/reviews` or `/catalogCases` without `limit` or with `limit(500)` -> `PERMISSION_DENIED`.
