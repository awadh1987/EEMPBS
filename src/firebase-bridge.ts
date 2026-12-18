import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import './platform-charts';
import './creative-lab';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

/* ---------- Sanitization helpers aligned with firestore.rules ---------- */
const VALID_PLANS = new Set(['starter', 'growth', 'enterprise']);
const VALID_TENANT_STATUS = new Set(['active', 'sandbox', 'archived']);
const VALID_ROLES = new Set(['owner', 'strategist', 'operator', 'viewer']);
const VALID_MEMBER_STATUS = new Set(['active', 'revoked']);
const VALID_ENVS = new Set(['production', 'staging', 'sandbox']);
const VALID_SYNC_MODES = new Set(['realtime', 'batch', 'manual']);
const VALID_SYNC_HEALTH = new Set(['connected', 'pending', 'paused']);
const VALID_MODULES = new Set([
  'crm_leads',
  'campaign_builder',
  'brand_dam',
  'attribution_analytics',
  'brief_pipeline',
  'scope_billing',
]);
const VALID_WEBHOOKS = new Set([
  'brief.created',
  'brief.approved',
  'scope.estimated',
  'inquiry.submitted',
  'asset.published',
]);
const VALID_BRIEF_SOURCES = new Set(['brief_assistant', 'scope_estimator', 'inquiry_letter']);
const VALID_BRIEF_STATUS = new Set(['draft', 'approved', 'synced', 'archived']);
const VALID_SYNC_EVENTS = new Set([
  'brief.synced',
  'scope.synced',
  'brandkit.published',
  'connection.verified',
  'tenant.provisioned',
]);

function clampStr(value: unknown, maxLen: number, fallback = ''): string {
  const s = typeof value === 'string' ? value.trim() : '';
  return (s || fallback).slice(0, maxLen);
}

function sanitizeId(value: unknown, fallbackPrefix = 'id'): string {
  const cleaned = (typeof value === 'string' ? value : '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (cleaned.length >= 2) return cleaned;
  const rand = Math.random().toString(36).slice(2, 10);
  return `${fallbackPrefix}-${Date.now().toString(36)}-${rand}`.slice(0, 64);
}

function sanitizeSlug(value: unknown): string {
  const cleaned = (typeof value === 'string' ? value : '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56);
  return cleaned.length >= 2 ? cleaned : `tenant-${Math.random().toString(36).slice(2, 7)}`;
}

function sanitizeCode(value: unknown, maxLen: number): string {
  return (typeof value === 'string' ? value : '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '')
    .slice(0, maxLen);
}

function sanitizeHexColor(value: unknown): string {
  const s = typeof value === 'string' ? value.trim() : '';
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : '#221F20';
}

function sanitizeHttpsUrl(value: unknown): string {
  const s = typeof value === 'string' ? value.trim().slice(0, 240) : '';
  if (!s) return '';
  if (/^https:\/\/[a-zA-Z0-9.\-/:_%?=&]+$/.test(s)) return s;
  return '';
}

function sanitizeStringList(value: unknown, maxItems: number, maxLen: number, allowSet?: Set<string>): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxLen);
    if (!trimmed) continue;
    if (allowSet && !allowSet.has(trimmed)) continue;
    if (!out.includes(trimmed)) out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

function tsToIso(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return '';
}

function serializeDoc(id: string, data: DocumentData): Record<string, unknown> {
  const out: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(data)) {
    if (k === 'createdAt' || k === 'updatedAt') {
      out[k] = tsToIso(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function requireUser(): User {
  const u = auth.currentUser;
  if (!u) {
    throw new Error('Please sign in with Google to manage tenants and EEMP integrations.');
  }
  return u;
}

function serializeUser(u: User | null) {
  if (!u) return null;
  return {
    uid: u.uid,
    email: u.email || '',
    displayName: u.displayName || u.email || 'Studio Owner',
    photoURL: u.photoURL || '',
    emailVerified: u.emailVerified,
  };
}

/* ---------- Multi-Tenant & EEMP Firestore API ---------- */

async function listTenants() {
  const u = requireUser();
  const path = 'tenants';
  try {
    const q = query(collection(db, path), where('ownerId', '==', u.uid), limit(25));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => serializeDoc(d.id, d.data()));
    rows.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

async function createTenant(input: Record<string, unknown>) {
  const u = requireUser();
  const slug = sanitizeSlug(input.slug || input.name);
  const tenantId = sanitizeId(`${slug}-${Math.random().toString(36).slice(2, 6)}`, 'tenant');
  const tenantPath = `tenants/${tenantId}`;

  const name = clampStr(input.name, 100, 'Untitled Studio');
  const specialty = clampStr(input.specialty, 160, 'Brand Strategy, Identity & EEMP Campaigns');
  const tagline = clampStr(input.tagline, 200, 'End-to-end brand craft wired directly into EEMP growth workflows.');
  const primaryCity = clampStr(input.primaryCity, 60, 'Montreal');
  const secondaryCity = clampStr(input.secondaryCity, 60, 'Milan');
  const accentColor = sanitizeHexColor(input.accentColor);
  const customDomain = clampStr(input.customDomain, 120, '');
  const plan = VALID_PLANS.has(String(input.plan)) ? String(input.plan) : 'growth';
  const status = VALID_TENANT_STATUS.has(String(input.status)) ? String(input.status) : 'active';
  const eempOrgId = sanitizeCode(input.eempOrgId || `eemp_org_${slug.replace(/-/g, '_')}`, 80);

  const tenantPayload = {
    ownerId: u.uid,
    slug,
    name: name.length >= 2 ? name : 'New Studio',
    specialty: specialty.length >= 2 ? specialty : 'Brand & Marketing Systems',
    tagline,
    primaryCity: primaryCity.length >= 2 ? primaryCity : 'Montreal',
    secondaryCity: secondaryCity.length >= 2 ? secondaryCity : 'Milan',
    accentColor,
    customDomain,
    plan,
    status,
    eempOrgId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    // Commit parent tenant document first so subcollection security rules can verify ownership
    await setDoc(doc(db, 'tenants', tenantId), tenantPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, tenantPath);
  }

  // Provision default EEMP integration, owner membership, and initial audit log
  const integrationPath = `tenants/${tenantId}/integrations/default`;
  const memberPath = `tenants/${tenantId}/members/${u.uid}`;
  const logId = sanitizeId(`log-${Date.now().toString(36)}`, 'log');
  const logPath = `tenants/${tenantId}/syncLogs/${logId}`;

  const defaultModules = Array.isArray(input.enabledModules)
    ? sanitizeStringList(input.enabledModules, 6, 40, VALID_MODULES)
    : ['crm_leads', 'campaign_builder', 'brand_dam', 'brief_pipeline'];

  const integrationPayload = {
    tenantId,
    ownerId: u.uid,
    eempBaseUrl: sanitizeHttpsUrl(input.eempBaseUrl || 'https://api.eemp.example/v1/ingest'),
    eempWorkspaceKey: sanitizeCode(input.eempWorkspaceKey || `eemp_ws_${slug.replace(/-/g, '_')}`, 80),
    environment: VALID_ENVS.has(String(input.environment)) ? String(input.environment) : 'sandbox',
    syncMode: VALID_SYNC_MODES.has(String(input.syncMode)) ? String(input.syncMode) : 'realtime',
    enabledModules: defaultModules,
    webhookEvents: ['brief.created', 'scope.estimated', 'inquiry.submitted'],
    defaultPipelineStage: clampStr(input.defaultPipelineStage, 80, 'Qualified Studio Lead'),
    utmSource: sanitizeCode(input.utmSource || `studio_${slug.replace(/-/g, '_')}`, 64),
    autoSyncBriefs: true,
    syncHealth: 'connected',
    lastSyncedAt: new Date().toISOString().slice(0, 40),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const memberPayload = {
    tenantId,
    userId: u.uid,
    ownerId: u.uid,
    displayName: clampStr(u.displayName || u.email || 'Workspace Owner', 100, 'Workspace Owner'),
    role: 'owner',
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const logPayload = {
    tenantId,
    ownerId: u.uid,
    eventType: 'tenant.provisioned',
    targetModule: 'brief_pipeline',
    payloadSummary: clampStr(`Provisioned ${tenantPayload.name} (${slug}) for EEMP Org ${eempOrgId || 'unassigned'}`, 240, 'Tenant provisioned'),
    httpStatus: 200,
    eempRef: sanitizeCode(`eemp_init_${tenantId.slice(0, 12)}`, 80),
    createdAt: serverTimestamp(),
  };

  try {
    await Promise.all([
      setDoc(doc(db, integrationPath), integrationPayload),
      setDoc(doc(db, memberPath), memberPayload),
      setDoc(doc(db, logPath), logPayload),
    ]);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, integrationPath);
  }

  return {
    id: tenantId,
    ...tenantPayload,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

async function updateTenant(tenantId: string, patch: Record<string, unknown>) {
  requireUser();
  const path = `tenants/${tenantId}`;
  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.name !== undefined) updatePayload.name = clampStr(patch.name, 100, 'EEMP Brand Studio');
  if (patch.specialty !== undefined) updatePayload.specialty = clampStr(patch.specialty, 160, 'Brand & Marketing Systems');
  if (patch.tagline !== undefined) updatePayload.tagline = clampStr(patch.tagline, 200, '');
  if (patch.primaryCity !== undefined) updatePayload.primaryCity = clampStr(patch.primaryCity, 60, 'Montreal');
  if (patch.secondaryCity !== undefined) updatePayload.secondaryCity = clampStr(patch.secondaryCity, 60, 'Milan');
  if (patch.accentColor !== undefined) updatePayload.accentColor = sanitizeHexColor(patch.accentColor);
  if (patch.customDomain !== undefined) updatePayload.customDomain = clampStr(patch.customDomain, 120, '');
  if (patch.plan !== undefined && VALID_PLANS.has(String(patch.plan))) updatePayload.plan = String(patch.plan);
  if (patch.status !== undefined && VALID_TENANT_STATUS.has(String(patch.status))) updatePayload.status = String(patch.status);
  if (patch.eempOrgId !== undefined) updatePayload.eempOrgId = sanitizeCode(patch.eempOrgId, 80);

  try {
    await updateDoc(doc(db, 'tenants', tenantId), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

async function deleteTenant(tenantId: string) {
  requireUser();
  const path = `tenants/${tenantId}`;
  try {
    await deleteDoc(doc(db, 'tenants', tenantId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

async function getIntegration(tenantId: string) {
  requireUser();
  const path = `tenants/${tenantId}/integrations/default`;
  try {
    const snap = await getDoc(doc(db, path));
    return snap.exists() ? serializeDoc(snap.id, snap.data()) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

async function saveIntegration(tenantId: string, input: Record<string, unknown>) {
  const u = requireUser();
  const path = `tenants/${tenantId}/integrations/default`;
  const ref = doc(db, path);

  const fields = {
    eempBaseUrl: sanitizeHttpsUrl(input.eempBaseUrl),
    eempWorkspaceKey: sanitizeCode(input.eempWorkspaceKey, 80),
    environment: VALID_ENVS.has(String(input.environment)) ? String(input.environment) : 'sandbox',
    syncMode: VALID_SYNC_MODES.has(String(input.syncMode)) ? String(input.syncMode) : 'realtime',
    enabledModules: sanitizeStringList(input.enabledModules, 6, 40, VALID_MODULES),
    webhookEvents: sanitizeStringList(input.webhookEvents, 6, 40, VALID_WEBHOOKS),
    defaultPipelineStage: clampStr(input.defaultPipelineStage, 80, 'Qualified Studio Lead'),
    utmSource: sanitizeCode(input.utmSource, 64),
    autoSyncBriefs: Boolean(input.autoSyncBriefs),
    syncHealth: VALID_SYNC_HEALTH.has(String(input.syncHealth)) ? String(input.syncHealth) : 'connected',
    lastSyncedAt: clampStr(input.lastSyncedAt, 40, new Date().toISOString()),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, fields);
    } else {
      await setDoc(ref, {
        tenantId,
        ownerId: u.uid,
        ...fields,
        createdAt: serverTimestamp(),
      });
    }
    return { id: 'default', tenantId, ownerId: u.uid, ...fields, updatedAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function listMembers(tenantId: string) {
  requireUser();
  const path = `tenants/${tenantId}/members`;
  try {
    const q = query(collection(db, path), where('tenantId', '==', tenantId), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => serializeDoc(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

async function addMember(tenantId: string, input: Record<string, unknown>) {
  const u = requireUser();
  const memberId = sanitizeId(input.userId || input.displayName, 'member');
  const path = `tenants/${tenantId}/members/${memberId}`;
  const payload = {
    tenantId,
    userId: memberId,
    ownerId: u.uid,
    displayName: clampStr(input.displayName, 100, 'Studio Collaborator'),
    role: VALID_ROLES.has(String(input.role)) ? String(input.role) : 'strategist',
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, path), payload);
    return { id: memberId, ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

async function updateMember(tenantId: string, memberId: string, patch: Record<string, unknown>) {
  requireUser();
  const path = `tenants/${tenantId}/members/${memberId}`;
  const updatePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.displayName !== undefined) updatePayload.displayName = clampStr(patch.displayName, 100, 'Collaborator');
  if (patch.role !== undefined && VALID_ROLES.has(String(patch.role))) updatePayload.role = String(patch.role);
  if (patch.status !== undefined && VALID_MEMBER_STATUS.has(String(patch.status))) updatePayload.status = String(patch.status);
  try {
    await updateDoc(doc(db, path), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

async function removeMember(tenantId: string, memberId: string) {
  requireUser();
  const path = `tenants/${tenantId}/members/${memberId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

async function listBriefs(tenantId: string) {
  requireUser();
  const path = `tenants/${tenantId}/briefs`;
  try {
    const q = query(collection(db, path), where('tenantId', '==', tenantId), limit(25));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => serializeDoc(d.id, d.data()));
    rows.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

async function saveBrief(tenantId: string, input: Record<string, unknown>) {
  const u = requireUser();
  const briefId = sanitizeId(input.id || `brief-${Date.now().toString(36)}`, 'brief');
  const path = `tenants/${tenantId}/briefs/${briefId}`;
  const title = clampStr(input.title, 140, 'Brand Studio Brief');
  const payload = {
    tenantId,
    ownerId: u.uid,
    title: title.length >= 2 ? title : 'Brand Brief',
    clientCompany: clampStr(input.clientCompany, 120, ''),
    summary: clampStr(input.summary, 1200, ''),
    positioningAngle: clampStr(input.positioningAngle, 400, ''),
    disciplines: sanitizeStringList(input.disciplines, 6, 60),
    deliverables: sanitizeStringList(input.deliverables, 16, 120),
    timelineLabel: clampStr(input.timelineLabel, 120, ''),
    budgetTier: clampStr(input.budgetTier, 60, '$65–160k'),
    source: VALID_BRIEF_SOURCES.has(String(input.source)) ? String(input.source) : 'brief_assistant',
    status: VALID_BRIEF_STATUS.has(String(input.status)) ? String(input.status) : 'draft',
    eempRecordId: sanitizeCode(input.eempRecordId, 80),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, path), payload);
    return { id: briefId, ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

async function updateBriefStatus(tenantId: string, briefId: string, status: string, eempRecordId = '') {
  requireUser();
  const path = `tenants/${tenantId}/briefs/${briefId}`;
  const nextStatus = VALID_BRIEF_STATUS.has(status) ? status : 'draft';
  const payload: Record<string, unknown> = {
    status: nextStatus,
    eempRecordId: sanitizeCode(eempRecordId, 80),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

async function deleteBrief(tenantId: string, briefId: string) {
  requireUser();
  const path = `tenants/${tenantId}/briefs/${briefId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

async function listSyncLogs(tenantId: string) {
  requireUser();
  const path = `tenants/${tenantId}/syncLogs`;
  try {
    const q = query(collection(db, path), where('tenantId', '==', tenantId), limit(25));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => serializeDoc(d.id, d.data()));
    rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

async function recordSyncLog(tenantId: string, input: Record<string, unknown>) {
  const u = requireUser();
  const logId = sanitizeId(`sync-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, 'sync');
  const path = `tenants/${tenantId}/syncLogs/${logId}`;
  const rawStatus = Number(input.httpStatus);
  const httpStatus = Number.isInteger(rawStatus) && rawStatus >= 100 && rawStatus <= 599 ? rawStatus : 200;
  const payload = {
    tenantId,
    ownerId: u.uid,
    eventType: VALID_SYNC_EVENTS.has(String(input.eventType)) ? String(input.eventType) : 'connection.verified',
    targetModule: clampStr(input.targetModule, 60, 'brief_pipeline'),
    payloadSummary: clampStr(input.payloadSummary, 240, 'EEMP event dispatched'),
    httpStatus,
    eempRef: sanitizeCode(input.eempRef, 80),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, path), payload);
    return { id: logId, ...payload, createdAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

async function seedSampleTenants() {
  requireUser();
  const samples = [
    {
      slug: 'eemp-flagship',
      name: 'EEMP Brand Studio',
      specialty: 'Flagship Brand Systems, Spatial Identity & End-to-End Campaigns',
      tagline: 'Full-funnel brand craft wired directly into the End-to-End Marketing Platform.',
      primaryCity: 'Montreal',
      secondaryCity: 'Milan',
      accentColor: '#221F20',
      customDomain: 'studio.eemp.example',
      plan: 'enterprise',
      status: 'active',
      eempOrgId: 'eemp_org_flagship_01',
      eempBaseUrl: 'https://api.eemp.example/v1/webhooks/flagship',
      eempWorkspaceKey: 'ws_eemp_flagship_prod',
      environment: 'production',
      syncMode: 'realtime',
      defaultPipelineStage: 'Executive Brand Discovery',
      utmSource: 'eemp_brand_studio',
      enabledModules: ['crm_leads', 'campaign_builder', 'brand_dam', 'attribution_analytics', 'brief_pipeline', 'scope_billing'],
    },
    {
      slug: 'solare-hospitality',
      name: 'Solare Hospitality Desk',
      specialty: 'Boutique Hotels, Dining & Direct-Booking EEMP Journeys',
      tagline: 'Multi-property hospitality identity and direct-reservation campaigns across Europe.',
      primaryCity: 'Milan',
      secondaryCity: 'Zurich',
      accentColor: '#6E2F2A',
      customDomain: 'brand.solare-hotels.example',
      plan: 'growth',
      status: 'active',
      eempOrgId: 'eemp_org_solare_eu',
      eempBaseUrl: 'https://api.eemp.example/v1/webhooks/solare',
      eempWorkspaceKey: 'ws_solare_eu_growth',
      environment: 'staging',
      syncMode: 'realtime',
      defaultPipelineStage: 'Property Launch Brief',
      utmSource: 'solare_studio',
      enabledModules: ['crm_leads', 'campaign_builder', 'brand_dam', 'brief_pipeline'],
    },
    {
      slug: 'nordic-retail-lab',
      name: 'Nordic Makers Collective',
      specialty: 'DTC Craft Packaging, Editorial Film & Lifecycle Attribution',
      tagline: 'Packaging architecture and omnichannel retail drops connected to EEMP analytics.',
      primaryCity: 'Montreal',
      secondaryCity: 'Copenhagen',
      accentColor: '#2F4858',
      customDomain: 'studio.nordicmakers.example',
      plan: 'starter',
      status: 'sandbox',
      eempOrgId: 'eemp_org_nordic_dtc',
      eempBaseUrl: 'https://api.eemp.example/v1/webhooks/nordic',
      eempWorkspaceKey: 'ws_nordic_sandbox',
      environment: 'sandbox',
      syncMode: 'batch',
      defaultPipelineStage: 'Seasonal Campaign Intake',
      utmSource: 'nordic_collective',
      enabledModules: ['campaign_builder', 'brand_dam', 'attribution_analytics', 'scope_billing'],
    },
  ];

  const created: Record<string, unknown>[] = [];
  for (const sample of samples) {
    const t = await createTenant(sample);
    created.push(t);
  }

  // Seed one sample brief on the first tenant so users can test one-click EEMP sync immediately
  if (created[0] && typeof created[0].id === 'string') {
    await saveBrief(created[0].id, {
      title: 'Q3 Direct-Booking Brand System & Campaign Launch',
      clientCompany: 'Albergo Solare Verona',
      summary: 'Reposition a 68-room heritage courtyard hotel with tactile brass wayfinding, dawn editorial photography, and an EEMP-attributed direct booking flagship.',
      positioningAngle: 'A private Milanese apartment held in afternoon light, booked without intermediaries.',
      disciplines: ['Spatial Identity', 'Material Systems', 'Digital Flagship'],
      deliverables: [
        'Positioning & Verbal Architecture',
        'Core Visual Identity & Typography',
        'Editorial Website & CMS',
        'EEMP Campaign Attribution Kit',
      ],
      timelineLabel: '14–18 weeks across Discovery, Craft, and EEMP Launch',
      budgetTier: '$65–160k',
      source: 'brief_assistant',
      status: 'approved',
      eempRecordId: '',
    });
  }

  return created;
}

const EEMPFirebase = {
  getUser: () => serializeUser(auth.currentUser),
  onAuthChange: (cb: (user: ReturnType<typeof serializeUser>) => void) =>
    onAuthStateChanged(auth, (u) => cb(serializeUser(u))),
  signInWithGoogle: async () => {
    const res = await signInWithPopup(auth, googleProvider);
    return serializeUser(res.user);
  },
  signOutUser: async () => {
    await signOut(auth);
  },
  listTenants,
  createTenant,
  updateTenant,
  deleteTenant,
  seedSampleTenants,
  getIntegration,
  saveIntegration,
  listMembers,
  addMember,
  updateMember,
  removeMember,
  listBriefs,
  saveBrief,
  updateBriefStatus,
  deleteBrief,
  listSyncLogs,
  recordSyncLog,
};

declare global {
  interface Window {
    EEMPFirebase?: typeof EEMPFirebase;
  }
}

window.EEMPFirebase = EEMPFirebase;
window.dispatchEvent(new CustomEvent('eemp-firebase-ready'));
