/**
 * Payload-First Security TDD specification for EEMP Brand Studio Firestore rules.
 * Verifies the "Dirty Dozen" adversarial payloads against expected PERMISSION_DENIED outcomes.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated tenant read is denied',
    operation: 'get',
    path: 'tenants/tenant-a',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified admin email spoof is denied',
    operation: 'get',
    path: 'tenants/tenant-a',
    auth: { uid: 'spoof-uid', email: 'awadh.a.1987@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-tenant integration config read is denied',
    operation: 'get',
    path: 'tenants/tenant-a/integrations/eemp',
    auth: { uid: 'user-b', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity spoofing via mismatched ownerId on create is denied',
    operation: 'create',
    path: 'tenants/tenant-spoof',
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-b', slug: 'spoof', name: 'Spoof Studio' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow ghost field injection is denied by hasOnly',
    operation: 'create',
    path: 'tenants/tenant-ghost',
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-a', slug: 'ghost', name: 'Ghost', isSuperAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Oversized invalid document ID poisoning is denied',
    operation: 'create',
    path: 'tenants/' + 'x'.repeat(160),
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-a', slug: 'ok', name: 'Too Long ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Backdated client timestamp tampering is denied',
    operation: 'create',
    path: 'tenants/tenant-a/briefs/brief-1',
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { tenantId: 'tenant-a', ownerId: 'user-a', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphaned subcollection write without parent tenant is denied',
    operation: 'create',
    path: 'tenants/nonexistent-tenant/briefs/brief-orphan',
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { tenantId: 'nonexistent-tenant', ownerId: 'user-a', title: 'Orphan' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable ownerId modification on update is denied',
    operation: 'update',
    path: 'tenants/tenant-a',
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user-b' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Non-admin mutation of terminal archived brief is denied',
    operation: 'update',
    path: 'tenants/tenant-a/briefs/brief-archived',
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { status: 'draft' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Invalid EEMP module allowlist injection is denied',
    operation: 'update',
    path: 'tenants/tenant-a/integrations/eemp',
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { enabledModules: ['crm_leads', 'unauthorized_module'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Non-HTTPS integration URL injection is denied',
    operation: 'update',
    path: 'tenants/tenant-a/integrations/eemp',
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { eempBaseUrl: 'http://169.254.169.254/latest/meta-data' },
    expected: 'PERMISSION_DENIED',
  },
];
