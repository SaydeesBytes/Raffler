# Security Specification — Raffler

## 1. Data Invariants
1. **Campaign Ownership**: Every campaign belongs to a single verified Firebase Auth `ownerId`. Only that owner or a bootstrapped verified admin can list, modify, or delete the campaign.
2. **Public Entry Portal Scoping**: Unauthenticated visitors may `get` a single campaign ONLY when `status == 'active'`, and may `create` an entry in `campaigns/{campaignId}/entries` ONLY when `channel == 'form'`, `isWinner == false`, and the parent campaign exists with `status == 'active'`.
3. **PII Isolation**: Entry documents contain participant `email`. `get`, `list`, `update`, and `delete` on `entries` are strictly forbidden to non-owners and unauthenticated users.
4. **Draw Integrity**: Only the campaign owner or admin can create or read draw records in `campaigns/{campaignId}/draws`. Draw records are immutable once written (except admin deletion/correction).
5. **Temporal Integrity**: `createdAt`, `updatedAt`, and `drawnAt` must equal `request.time`.
6. **Strict Schema & Size Bounds**: Every create/update runs through `isValidCampaign`, `isValidEntry`, or `isValidDrawRecord` with `hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update, and `.size()` limits on every string and array.

## 2. The Dirty Dozen Adversarial Payloads
1. **Identity Spoofing on Campaign Create**: Authenticated user attempts to create a campaign with `ownerId` set to another UID. → `PERMISSION_DENIED`.
2. **Shadow Field Injection on Entry Create**: Public visitor posts a valid form entry plus `"isAdmin": true` or `"extraField": "x"`. → `PERMISSION_DENIED`.
3. **Self-Awarded Winner on Public Entry**: Public visitor posts a form entry with `"isWinner": true`. → `PERMISSION_DENIED`.
4. **Spoofed Social Channel by Unauthenticated User**: Public visitor submits an entry with `channel: "social"` (only owner may import social comments). → `PERMISSION_DENIED`.
5. **Entry to Paused/Completed Campaign**: Public visitor submits a form entry to a campaign whose `status` is `"paused"` or `"completed"`. → `PERMISSION_DENIED`.
6. **PII Harvest / Blanket Entry List**: Non-owner authenticated user calls `list` on `/campaigns/{campaignId}/entries`. → `PERMISSION_DENIED`.
7. **PII Single-Doc Snooping**: Non-owner authenticated user calls `get` on `/campaigns/{campaignId}/entries/{entryId}`. → `PERMISSION_DENIED`.
8. **ID Poisoning Attack**: Attacker attempts `create` with a 200-character or special-character document ID. → `PERMISSION_DENIED`.
9. **Value Poisoning on Update**: Owner attempts to update `drawTemplate` to `"malicious_script"` or `title` to a 5,000-character string. → `PERMISSION_DENIED`.
10. **Owner Reassignment Attack**: Owner attempts to update `ownerId` or `campaignId` to transfer ownership. → `PERMISSION_DENIED`.
11. **Unverified Admin Email Spoof**: User signs in with `email == "falodunsadie2003@gmail.com"` and `email_verified == false`. → `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: User submits a campaign or entry with a backdated `createdAt` instead of `request.time`. → `PERMISSION_DENIED`.
