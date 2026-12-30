# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Default-Deny Baseline**: Every path not explicitly matched is denied for both read and write.
2. **Public Showroom / Admin Isolation**: `vehicles` contains zero PII and is publicly readable so windshield QR buyers never see a login prompt. Only the verified administrator (`tmoneycpt@gmail.com` with `email_verified == true`, or a document in `/admins/{uid}`) may create, update, or delete vehicles.
3. **Lead PII Protection**: `leads` contains buyer names and WhatsApp numbers. Unauthenticated buyers may ONLY `create` a valid lead for an existing vehicle with initial `status == "New"` and server timestamp `request.time`. Only verified admins may `get`, `list`, `update`, or `delete` leads.
4. **Strict Keys & Types**: Every `create` verifies `keys().hasAll(...)` and `keys().hasOnly(...)` and enforces string length, numeric bounds, regex ID patterns, and safe URL prefixes (blocking `javascript:` and `data:`).
5. **Immutability & Timestamps**: `id`, `vehicleId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
6. **Zero Self-Promotion**: `/admins/{adminUid}` denies all client writes.

## 2. The "Dirty Dozen" Rejected Payloads
1. Unauthenticated `create` on `/vehicles/evil-car` — DENIED (admin-only write).
2. Authenticated non-admin `update` on `/vehicles/vw-polo-10-tsi-2021` — DENIED.
3. Spoofed admin email (`tmoneycpt@gmail.com` with `email_verified: false`) writing `/vehicles/...` — DENIED.
4. Shadow field injection (`isFeatured: true`) on `/vehicles/...` create — DENIED (`hasOnly`).
5. XSS image URL (`javascript:alert(1)`) on `/vehicles/...` — DENIED (safe URL regex).
6. Poisoned 1KB document ID on `/vehicles/<1024-char-id>` — DENIED (`isValidId`).
7. Unauthenticated `list` or `get` on `/leads` — DENIED (PII isolation).
8. Authenticated non-admin `list` on `/leads` — DENIED (PII isolation).
9. Public `create` on `/leads/bad-1` with `status: "Contacted"` — DENIED (must start as `"New"`).
10. Public `create` on `/leads/bad-2` referencing a non-existent `vehicleId` — DENIED (`exists(...)` check).
11. Public `create` on `/leads/bad-3` with spoofed `createdAt` client timestamp — DENIED (`request.time` check).
12. Public `create` on `/leads/bad-4` with invalid `financeSnapshot.termMonths: 99` or negative deposit — DENIED.
