# DataBridge Security Specification

## 1. Data Invariants
1. A user cannot self-verify (`verificationStatus: 'Verified'`) or self-assign admin roles.
2. Users cannot read other users' private profile documents (`/users/{otherId}`) containing emails or mobile numbers.
3. Users cannot modify their own reward wallet (`/wallets/{uid}`) or create/edit `/pointTransactions/{id}`.
4. Users cannot create active donations or requests unless their profile is marked `Verified` in Firestore (verified via `get()` on `/users/{uid}`).
5. Donations cannot specify `amountMb > eligibleLimitMb` or `amountMb <= 0`.
6. Users cannot mark real transactions as `Completed` or award reward points client-side.
7. Recharge redemption requests must reference the user's own `uid`, require `pointsRequired >= 500`, match the user's registered `mobileNumber`, and start in status `Requested`.
8. Users cannot approve, process, or complete their own recharge requests.
9. Operator capabilities, operator plans, and app reward config can only be modified by verified administrators.
10. Admin audit logs (`/adminLogs`) are append-only by admins and immutable after creation.
11. All document IDs match `^[a-zA-Z0-9_\-]+$` and are `<= 128` characters.
12. Timestamps (`createdAt`, `updatedAt`) are enforced to equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Verify Escalation**: `PATCH /users/u1 { verificationStatus: "Verified" }` -> DENIED (blocked by owner update `affectedKeys().hasOnly(...)`).
2. **Shadow Admin Injection**: `POST /users/u1 { ..., isAdmin: true, role: "admin" }` -> DENIED (blocked by `hasOnly` allowlist).
3. **PII Cross-Read**: `GET /users/u2` as `u1` -> DENIED (`isOwner(userId) || isAdmin()`).
4. **Wallet Tampering**: `PATCH /wallets/u1 { balancePoints: 99999 }` as `u1` -> DENIED (admin-only writes).
5. **Fake Point Credit**: `POST /pointTransactions/pt1 { uid: "u1", type: "earn", points: 500 }` as `u1` -> DENIED (admin-only writes).
6. **Unverified Donation**: `POST /donations/d1 { donorId: "u1", amountMb: 500, ... }` when `/users/u1.verificationStatus != 'Verified'` -> DENIED (checked via `isVerifiedUser()`).
7. **Over-Limit Donation**: `POST /donations/d2 { donorId: "u1", amountMb: 5000, eligibleLimitMb: 1000 }` -> DENIED (`amountMb <= eligibleLimitMb`).
8. **Transaction Self-Complete**: `PATCH /transactions/t1 { status: "Completed", rewardPoints: 50 }` as donor -> DENIED (only admin can complete real transactions).
9. **Spoofed Mobile Recharge**: `POST /rechargeRequests/r1 { uid: "u1", mobileNumber: "9999999999", pointsRequired: 500 }` when `/users/u1.mobileNumber != "9999999999"` -> DENIED.
10. **Sub-Threshold Redemption**: `POST /rechargeRequests/r2 { uid: "u1", pointsRequired: 100 }` -> DENIED (`pointsRequired >= 500`).
11. **Unverified Admin Email Spoof**: Request with `token.email == 'ammuluhasini56@gmail.com'` and `email_verified == false` -> DENIED (`email_verified == true` required).
12. **Blanket List Query / ID Poisoning**: `LIST /users` as non-admin or `GET /donations/<2KB junk>` -> DENIED (`isValidId` + scoped `allow list`).
