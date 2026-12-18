# EEMP Brand Studio — Firestore Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **Owner-Only Profile PII**: `/userProfiles/{userId}` can ONLY be read, created, or updated by `request.auth.uid == userId` or `isAdmin()`. No blanket `isSignedIn()` reads. Avatar data is strictly capped at 36,000 characters and must be either empty, an `https://` URL, or a `data:image/(jpeg|png|webp);base64,...` image string.
2. **Invite-Bound Portal Access**: `/portalInvites/{inviteCode}` can only be created/revoked by the parent tenant owner or admin. An invited user can only read or claim an invite if their verified email matches `stakeholderEmail` (lowercased) and `status == 'pending'`. Claiming locks `claimedByUid == request.auth.uid` and transitions `status` to `'active'`.
3. **Master Gate Revocability**: `/tenants/{tenantId}/portalMembers/{memberId}` is verified against `/portalInvites/{inviteCode}` on stakeholder claim (or created by tenant owner). If the tenant owner revokes `status` to `'revoked'` or deletes the record, stakeholder access to `/tenants/{tenantId}/deliverables/{deliverableId}` terminates immediately.
4. **Tiered Deliverable Sign-Off & Terminal Lock**:
   - Tenant owners/admins can create, edit, and delete deliverables.
   - Active portal stakeholders with `role in ['approver', 'executive']` can ONLY update `['status', 'signOffByUid', 'signOffByName', 'signOffNote', 'signedOffAt', 'updatedAt']` when `existing().status in ['in_review', 'changes_requested']` and `incoming().status in ['approved', 'changes_requested']`.
   - Once `existing().status == 'approved'`, the milestone is terminally locked against further stakeholder edits (admin override only).
   - Reviewers (`role == 'reviewer'`) have read-only access to deliverables and cannot approve milestones.
5. **Multi-Tenant Isolation**: All tenant subcollections (`members`, `portalMembers`, `deliverables`, `integrations`, `briefs`, `syncLogs`) enforce parent path binding (`tenantId == tenantId`), strict `isValidId()` path validation, strict `hasAll`/`hasOnly` blueprints, and `request.time` server timestamps.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: Read `/userProfiles/user-a` with `auth == null`.
2. **Cross-User PII Read**: Read `/userProfiles/user-b` as `user-a`.
3. **Profile Shadow Field Injection**: Update `/userProfiles/user-a` adding `isAdmin: true`.
4. **Oversized Avatar DoW**: Write `/userProfiles/user-a` with 50KB `avatarData` or `javascript:` URI.
5. **Uninvited Stakeholder Claim**: Claim `/portalInvites/inv-123` as `mallory@example.com` when `stakeholderEmail` is `client@example.com`.
6. **Spoofed Unverified Email Admin/Stakeholder**: Access `/portalInvites/inv-123` with `email_verified: false`.
7. **Self-Granted Portal Membership Without Valid Invite**: Create `/tenants/t1/portalMembers/mallory` with a fake `inviteCode`.
8. **Reviewer Escalating to Approve Deliverable**: Stakeholder with `role: 'reviewer'` updates deliverable `status: 'approved'`.
9. **Stakeholder Editing Deliverable Title/Owner**: Approver updates `title` or `ownerId` during milestone sign-off.
10. **Post-Approval Tampering (Terminal Lock Bypass)**: Approver changes an already `'approved'` deliverable back to `'changes_requested'`.
11. **Revoked Stakeholder Deliverable Read**: Stakeholder with `portalMembers/{uid}.status == 'revoked'` reads `/tenants/t1/deliverables/d1`.
12. **Blanket List Query Scraping**: List `/portalInvites` or `/tenants/t1/deliverables` without matching owner/stakeholder constraints.
