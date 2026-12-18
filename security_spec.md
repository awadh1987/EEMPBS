# Security Specification — EEMP Brand Studio Multi-Tenant Rules

## 1. Data Invariants
1. **Tenant Isolation**: A tenant workspace (`/tenants/{tenantId}`) can only be read, updated, or deleted by its `ownerId` (with verified email) or the platform admin (`awadh.a.1987@gmail.com` or `/admins/{uid}`).
2. **Master Gate Relational Sync**: Every subcollection document (`members`, `integrations`, `briefs`, `syncLogs`) MUST verify parent `/tenants/{tenantId}` ownership via `get()` and match `tenantId == path.tenantId`.
3. **Immutable Ownership & Timestamps**: `ownerId`, `tenantId`, and `createdAt` cannot change after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
4. **No PII Leakage**: Tenant workspaces never expose personal emails or contact lists publicly; all reads require verified authentication and explicit ownership/membership checks.
5. **Terminal State Locking**: Once a `TenantWorkspace` or `TenantBrief` reaches `status == 'archived'`, non-admin clients cannot mutate it further.
6. **Strict Schema & Array Bounds**: Every write validates exact allowed keys (`hasAll` + `hasOnly`), string length bounds, hex/slug/HTTPS URL regexes, and bounded arrays.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Tenant Read**: `GET /tenants/t1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: `GET /tenants/t1` with `email == 'awadh.a.1987@gmail.com'`, `email_verified == false` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Read**: User B attempts `GET /tenants/t1/integrations/eemp` owned by User A -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User A attempts `CREATE /tenants/t2` with `ownerId: 'user_b'` -> `PERMISSION_DENIED`.
5. **Shadow Ghost Field Injection**: User A creates `/tenants/t2` adding `isSuperAdmin: true` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: User A attempts `CREATE /tenants/<200-char-invalid-id>` -> `PERMISSION_DENIED`.
7. **Client Timestamp Tampering**: User A creates `/tenants/t1/briefs/b1` with backdated `createdAt` -> `PERMISSION_DENIED`.
8. **Orphaned Subcollection Write**: User A creates `/tenants/nonexistent/briefs/b1` -> `PERMISSION_DENIED`.
9. **Immutable Field Hijack**: User A updates `/tenants/t1` attempting to modify `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
10. **Terminal Archive Mutation**: Non-admin User A updates an `'archived'` brief back to `'draft'` -> `PERMISSION_DENIED`.
11. **Unbounded Array / Invalid Module Poisoning**: User A sets `enabledModules` with 25 elements or unknown module name -> `PERMISSION_DENIED`.
12. **Insecure Webhook URL Scheme**: User A sets `eempBaseUrl: 'javascript:alert(1)'` or `'http://169.254.169.254'` -> `PERMISSION_DENIED`.
