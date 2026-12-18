import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { AccountControlPanel } from './account-panel';
import { BrandExportStudio } from './brand-export';

interface PortalUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  emailVerified: boolean;
  providerIds?: string[];
}

interface PortalInviteDoc {
  id: string;
  inviteCode: string;
  tenantId: string;
  tenantName: string;
  ownerId: string;
  stakeholderName: string;
  stakeholderEmail: string;
  stakeholderRole: 'approver' | 'reviewer' | 'executive';
  status: 'pending' | 'active' | 'revoked';
  claimedByUid: string;
}

interface DeliverableDoc {
  id: string;
  tenantId: string;
  ownerId: string;
  milestoneCode: string;
  title: string;
  phase: 'discovery' | 'identity' | 'production' | 'launch';
  deliverableType: string;
  version: string;
  dueDate: string;
  summary: string;
  previewUrl: string;
  status: 'in_progress' | 'in_review' | 'changes_requested' | 'approved';
  signOffByUid: string;
  signOffByName: string;
  signOffNote: string;
  signedOffAt: string;
}

interface TenantDoc {
  id: string;
  slug: string;
  name: string;
  specialty: string;
  tagline: string;
  primaryCity: string;
  secondaryCity: string;
  accentColor: string;
  eempOrgId: string;
}

export interface ClientPortalProps {
  lang?: 'ar' | 'en';
  initialInviteCode?: string;
}

interface WindowWithPortal {
  EEMPFirebase?: {
    getUser: () => PortalUser | null;
    onAuthChange: (cb: (u: PortalUser | null) => void) => () => void;
    signInWithGoogle: () => Promise<PortalUser | null>;
    signUpWithEmail: (e: string, p: string, name: string, type?: 'client' | 'tenant_member') => Promise<PortalUser | null>;
    signInWithEmail: (e: string, p: string) => Promise<PortalUser | null>;
    sendPasswordReset: (e: string) => Promise<{ sent: boolean; email: string }>;
    resendVerificationEmail: () => Promise<{ sent: boolean }>;
    reloadCurrentUser: () => Promise<PortalUser | null>;
    signOutUser: () => Promise<void>;
    listTenants: () => Promise<TenantDoc[]>;
    listMyPortalInvites: () => Promise<PortalInviteDoc[]>;
    claimPortalInvite: (code: string) => Promise<PortalInviteDoc>;
    getTenantForPortal: (tenantId: string) => Promise<TenantDoc | null>;
    listDeliverables: (tenantId: string) => Promise<DeliverableDoc[]>;
    createDeliverable: (tenantId: string, input: Record<string, unknown>) => Promise<DeliverableDoc>;
    signOffDeliverable: (
      tenantId: string,
      deliverableId: string,
      decision: 'approved' | 'changes_requested',
      note?: string
    ) => Promise<Record<string, unknown>>;
    seedSampleDeliverables: (tenantId: string) => Promise<DeliverableDoc[]>;
  };
  EEMP_I18N?: { getLang: () => 'ar' | 'en' };
  EEMPClientPortal?: {
    mount: (el: HTMLElement, props: ClientPortalProps) => void;
    unmount: (el: HTMLElement) => void;
  };
}

function getWin(): WindowWithPortal {
  return window as unknown as WindowWithPortal;
}

function friendlyAuthError(err: unknown, isAr: boolean): string {
  const raw = err instanceof Error ? err.message : String(err || 'Operation failed.');
  let msg = raw;
  try {
    const p = JSON.parse(raw);
    if (p && typeof p.error === 'string') msg = p.error;
  } catch {
    /* plain */
  }
  if (/auth\/operation-not-allowed/i.test(msg)) {
    return isAr
      ? 'تسجيل البريد وكلمة المرور غير مفعّل بعد في Firebase Console (Authentication → Sign-in method → Email/Password). يمكنك الدخول فوراً عبر Google أو تفعيل Email/Password من لوحة Firebase.'
      : 'Email/Password sign-in is not yet enabled in your Firebase Console (Authentication → Sign-in method → Email/Password). Use Google Sign-In now or enable Email/Password in Firebase Console.';
  }
  if (/auth\/invalid-credential|auth\/wrong-password|auth\/user-not-found/i.test(msg)) {
    return isAr
      ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة. يمكنك استخدام «نسيت كلمة المرور؟» لإعادة تعيينها ذاتياً.'
      : 'Invalid email or password. Use "Forgot password?" for a self-service reset.';
  }
  if (/auth\/email-already-in-use/i.test(msg)) {
    return isAr
      ? 'هذا البريد مسجل بالفعل. قم بتسجيل الدخول أو استخدم إعادة تعيين كلمة المرور.'
      : 'An account with this email already exists. Sign in or reset your password.';
  }
  return msg;
}

function phaseLabel(phase: string, isAr: boolean): string {
  const map: Record<string, [string, string]> = {
    discovery: ['الاكتشاف والاستراتيجية', 'Discovery'],
    identity: ['الهوية البصرية', 'Identity'],
    production: ['الإنتاج والحملات', 'Production'],
    launch: ['الإطلاق و EEMP', 'Launch'],
  };
  const pair = map[phase];
  return pair ? (isAr ? pair[0] : pair[1]) : phase;
}

function statusMeta(status: string, isAr: boolean): { label: string; cls: string } {
  if (status === 'approved') {
    return { label: isAr ? 'معتمد ومغلق' : 'Approved & Locked', cls: 'is-ok' };
  }
  if (status === 'in_review') {
    return { label: isAr ? 'جاهز للمراجعة والاعتماد' : 'Ready for Sign-Off', cls: 'is-warn' };
  }
  if (status === 'changes_requested') {
    return { label: isAr ? 'مطلوب تعديلات' : 'Revisions Requested', cls: 'is-err' };
  }
  return { label: isAr ? 'قيد التنفيذ' : 'In Progress', cls: '' };
}

function ClientPortalApp({ lang: initialLang, initialInviteCode }: ClientPortalProps) {
  const win = getWin();
  const fb = win.EEMPFirebase;
  const [lang, setLang] = useState<'ar' | 'en'>(initialLang || win.EEMP_I18N?.getLang() || 'ar');
  const isAr = lang === 'ar';

  const [user, setUser] = useState<PortalUser | null>(() => fb?.getUser() || null);
  const [authTab, setAuthTab] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [portalTab, setPortalTab] = useState<'deliverables' | 'export' | 'account'>('deliverables');
  const [invites, setInvites] = useState<PortalInviteDoc[]>([]);
  const [ownedTenants, setOwnedTenants] = useState<TenantDoc[]>([]);
  const [activeTenantId, setActiveTenantId] = useState('');
  const [activeTenant, setActiveTenant] = useState<TenantDoc | null>(null);
  const [deliverables, setDeliverables] = useState<DeliverableDoc[]>([]);
  const [loadingPortal, setLoadingPortal] = useState(false);

  const [inviteInput, setInviteInput] = useState(initialInviteCode || '');
  const [phaseFilter, setPhaseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [signingId, setSigningId] = useState('');

  // Quick add deliverable for tenant owners previewing portal
  const [showAddDeliv, setShowAddDeliv] = useState(false);
  const [newCode, setNewCode] = useState('M5');
  const [newTitle, setNewTitle] = useState('');
  const [newPhase, setNewPhase] = useState<'discovery' | 'identity' | 'production' | 'launch'>('identity');
  const [newVersion, setNewVersion] = useState('v1.0');
  const [newDue, setNewDue] = useState('2027-02-01');
  const [newSummary, setNewSummary] = useState('');

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const onLang = (e: Event) => {
      const next = (e as CustomEvent<{ lang?: 'ar' | 'en' }>).detail?.lang;
      if (next === 'ar' || next === 'en') setLang(next);
    };
    window.addEventListener('eemp-lang-change', onLang);
    return () => window.removeEventListener('eemp-lang-change', onLang);
  }, []);

  useEffect(() => {
    if (!fb) return;
    return fb.onAuthChange((u) => {
      setUser(u);
    });
  }, [fb]);

  const loadPortalContext = useCallback(async () => {
    if (!fb || !user) {
      setInvites([]);
      setOwnedTenants([]);
      setActiveTenant(null);
      setDeliverables([]);
      return;
    }
    if (!user.emailVerified) {
      return;
    }
    setLoadingPortal(true);
    setError('');
    try {
      const [myInvites, myOwned] = await Promise.all([
        fb.listMyPortalInvites().catch(() => []),
        fb.listTenants().catch(() => []),
      ]);
      setInvites(myInvites || []);
      setOwnedTenants(myOwned || []);

      const activeInvite = (myInvites || []).find((i) => i.status === 'active');
      const nextTenantId =
        activeTenantId ||
        activeInvite?.tenantId ||
        (myOwned && myOwned[0]?.id) ||
        '';
      setActiveTenantId(nextTenantId);

      if (nextTenantId) {
        const [tenantDoc, delivs] = await Promise.all([
          fb.getTenantForPortal(nextTenantId).catch(() => null),
          fb.listDeliverables(nextTenantId).catch(() => []),
        ]);
        setActiveTenant(tenantDoc);
        setDeliverables(delivs || []);
      } else {
        setActiveTenant(null);
        setDeliverables([]);
      }
    } catch (err) {
      setError(friendlyAuthError(err, isAr));
    } finally {
      setLoadingPortal(false);
    }
  }, [fb, user, activeTenantId, isAr]);

  useEffect(() => {
    void loadPortalContext();
  }, [loadPortalContext]);

  const activeStakeholderInvite = useMemo(
    () => invites.find((i) => i.tenantId === activeTenantId && i.status === 'active') || null,
    [invites, activeTenantId]
  );
  const isOwnerOfActive = useMemo(
    () => ownedTenants.some((t) => t.id === activeTenantId),
    [ownedTenants, activeTenantId]
  );
  const canSignOff = useMemo(() => {
    if (!user?.emailVerified) return false;
    if (
      activeStakeholderInvite &&
      (activeStakeholderInvite.stakeholderRole === 'approver' ||
        activeStakeholderInvite.stakeholderRole === 'executive')
    ) {
      return true;
    }
    return false;
  }, [user?.emailVerified, activeStakeholderInvite]);

  const portalChoices = useMemo(() => {
    const map = new Map<string, { id: string; name: string; role: string }>();
    for (const inv of invites) {
      if (inv.status === 'active') {
        map.set(inv.tenantId, {
          id: inv.tenantId,
          name: inv.tenantName,
          role: inv.stakeholderRole,
        });
      }
    }
    for (const t of ownedTenants) {
      if (!map.has(t.id)) {
        map.set(t.id, { id: t.id, name: t.name, role: 'owner' });
      }
    }
    return Array.from(map.values());
  }, [invites, ownedTenants]);

  const filteredDeliverables = useMemo(() => {
    return deliverables.filter((d) => {
      if (phaseFilter !== 'all' && d.phase !== phaseFilter) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      return true;
    });
  }, [deliverables, phaseFilter, statusFilter]);

  const kpis = useMemo(() => {
    const total = deliverables.length;
    const approved = deliverables.filter((d) => d.status === 'approved').length;
    const inReview = deliverables.filter((d) => d.status === 'in_review').length;
    const pct = total ? Math.round((approved / total) * 100) : 0;
    return { total, approved, inReview, pct };
  }, [deliverables]);

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    if (!fb) return;
    setAuthBusy(true);
    setError('');
    setNotice('');
    try {
      if (authTab === 'signin') {
        const u = await fb.signInWithEmail(email, password);
        setUser(u);
      } else if (authTab === 'signup') {
        const u = await fb.signUpWithEmail(email, password, fullName, 'client');
        setUser(u);
        setNotice(
          isAr
            ? 'تم إنشاء حساب العميل وإرسال رسالة تفعيل البريد الإلكتروني.'
            : 'Client account created. Please check your inbox to verify your email.'
        );
      } else {
        await fb.sendPasswordReset(email);
        setNotice(
          isAr
            ? `تم إرسال رابط إعادة تعيين كلمة المرور إلى ${email.trim()}.`
            : `Password reset email sent to ${email.trim()}.`
        );
      }
    } catch (err) {
      setError(friendlyAuthError(err, isAr));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleGoogleAuth() {
    if (!fb) return;
    setAuthBusy(true);
    setError('');
    setNotice('');
    try {
      const u = await fb.signInWithGoogle();
      setUser(u);
    } catch (err) {
      setError(friendlyAuthError(err, isAr));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleClaimInvite(code: string) {
    if (!fb || !code.trim()) return;
    setError('');
    setNotice('');
    try {
      const claimed = await fb.claimPortalInvite(code.trim());
      setInviteInput('');
      setActiveTenantId(claimed.tenantId);
      setNotice(
        isAr
          ? `تم تفعيل دعوتك لبوابة ${claimed.tenantName} بنجاح.`
          : `Access granted to ${claimed.tenantName} Client Portal.`
      );
      await loadPortalContext();
    } catch (err) {
      setError(friendlyAuthError(err, isAr));
    }
  }

  async function handleSignOff(deliv: DeliverableDoc, decision: 'approved' | 'changes_requested') {
    if (!fb || !activeTenantId) return;
    setSigningId(deliv.id);
    setError('');
    setNotice('');
    try {
      const note = notesById[deliv.id] || '';
      await fb.signOffDeliverable(activeTenantId, deliv.id, decision, note);
      setNotice(
        decision === 'approved'
          ? isAr
            ? `تم اعتماد المرحلة ${deliv.milestoneCode} وقفلها بسجل توقيع موثّق.`
            : `Milestone ${deliv.milestoneCode} approved and locked with your sign-off record.`
          : isAr
            ? `تم إرسال ملاحظات التعديل للمرحلة ${deliv.milestoneCode}.`
            : `Revision notes recorded for milestone ${deliv.milestoneCode}.`
      );
      await loadPortalContext();
    } catch (err) {
      setError(friendlyAuthError(err, isAr));
    } finally {
      setSigningId('');
    }
  }

  async function handleCreateDeliverable(e: React.FormEvent) {
    e.preventDefault();
    if (!fb || !activeTenantId) return;
    setError('');
    setNotice('');
    try {
      await fb.createDeliverable(activeTenantId, {
        milestoneCode: newCode,
        title: newTitle,
        phase: newPhase,
        version: newVersion,
        dueDate: newDue,
        summary: newSummary,
        status: 'in_review',
      });
      setNewTitle('');
      setNewSummary('');
      setShowAddDeliv(false);
      setNotice(isAr ? 'تم نشر المخرج الجديد للمراجعة في البوابة.' : 'New deliverable published to client portal.');
      await loadPortalContext();
    } catch (err) {
      setError(friendlyAuthError(err, isAr));
    }
  }

  async function handleSeedDeliverables() {
    if (!fb || !activeTenantId) return;
    setError('');
    setNotice('');
    try {
      await fb.seedSampleDeliverables(activeTenantId);
      setNotice(isAr ? 'تم تحميل 4 مراحل ومخرجات نموذجية في البوابة.' : 'Loaded 4 sample brand milestones into this portal.');
      await loadPortalContext();
    } catch (err) {
      setError(friendlyAuthError(err, isAr));
    }
  }

  /* ================= UNAUTHENTICATED CLIENT GATE ================= */
  if (!user) {
    return (
      <div className="cp-shell">
        <div className="cp-auth-grid">
          <div className="cp-card">
            <div className="cp-auth-tabs" role="tablist">
              <button
                type="button"
                className={`pl-tab ${authTab === 'signin' ? 'is-on' : ''}`}
                onClick={() => {
                  setAuthTab('signin');
                  setError('');
                  setNotice('');
                }}
              >
                {isAr ? 'تسجيل دخول العميل' : 'Client Sign In'}
              </button>
              <button
                type="button"
                className={`pl-tab ${authTab === 'signup' ? 'is-on' : ''}`}
                onClick={() => {
                  setAuthTab('signup');
                  setError('');
                  setNotice('');
                }}
              >
                {isAr ? 'إنشاء حساب عميل' : 'Create Client Account'}
              </button>
              <button
                type="button"
                className={`pl-tab ${authTab === 'reset' ? 'is-on' : ''}`}
                onClick={() => {
                  setAuthTab('reset');
                  setError('');
                  setNotice('');
                }}
              >
                {isAr ? 'استعادة كلمة المرور' : 'Self Password Reset'}
              </button>
            </div>

            {error && (
              <div className="pl-msg is-err" role="alert">
                {error}
              </div>
            )}
            {notice && (
              <div className="pl-msg" role="status">
                {notice}
              </div>
            )}

            <form className="pl-form" onSubmit={handleEmailAuth}>
              {authTab === 'signup' && (
                <label className="ba-field">
                  <span className="cap">{isAr ? 'الاسم الكامل' : 'Full name'}</span>
                  <input
                    className="ba-in"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    maxLength={100}
                    required
                    placeholder={isAr ? 'مثال: سارة المنصور' : 'e.g. Sara Al-Mansour'}
                  />
                </label>
              )}

              <label className="ba-field">
                <span className="cap">{isAr ? 'البريد الإلكتروني المدعو' : 'Invited email address'}</span>
                <input
                  className="ba-in"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="stakeholder@company.com"
                />
              </label>

              {authTab !== 'reset' && (
                <label className="ba-field">
                  <span className="cap">{isAr ? 'كلمة المرور' : 'Password'}</span>
                  <input
                    className="ba-in"
                    type="password"
                    autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                    placeholder={isAr ? '8 أحرف على الأقل' : 'At least 8 characters'}
                  />
                </label>
              )}

              <div className="pl-actions">
                <button type="submit" className="ab ab-pill" disabled={authBusy}>
                  <span className="ab-t">
                    {authTab === 'signin'
                      ? isAr
                        ? 'دخول إلى بوابة العميل'
                        : 'Sign in to portal'
                      : authTab === 'signup'
                        ? isAr
                          ? 'إنشاء الحساب'
                          : 'Create client account'
                        : isAr
                          ? 'إرسال رابط إعادة التعيين'
                          : 'Send password reset link'}
                  </span>
                </button>
                {authTab === 'signin' && (
                  <button
                    type="button"
                    className="cap-r ul"
                    onClick={() => setAuthTab('reset')}
                  >
                    {isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
                  </button>
                )}
              </div>
            </form>

            <div className="cp-divider">{isAr ? 'أو الدخول الموحد السريع' : 'or quick verified sign-in'}</div>

            <div className="pl-actions">
              <button
                type="button"
                className="est-ctrl-btn is-active-dark"
                disabled={authBusy}
                onClick={handleGoogleAuth}
              >
                {isAr ? 'المتابعة عبر حساب Google الموثّق' : 'Continue with verified Google account'}
              </button>
            </div>
          </div>

          <div className="cp-card">
            <div className="pl-card-head">
              <h2 className="disp pl-card-title">
                {isAr ? 'بوابة أصحاب المصلحة الآمنة' : 'Secure Stakeholder Portal'}
              </h2>
              <span className="cap-r">RBAC · Master Gate</span>
            </div>
            <p className="est-note">
              {isAr
                ? 'هذه المساحة مخصصة لأصحاب المصلحة المدعوين من قبل المستأجرين لمراجعة مخرجات العلامة التجارية الجارية واعتماد المراحل رسمياً بسجل موثّق.'
                : 'This workspace is reserved for invited client stakeholders to review ongoing deliverables, leave structured revision notes, and sign off on project milestones.'}
            </p>
            <div className="acct-meta-list">
              <div className="acct-meta-row">
                <span className="cap-r">{isAr ? '01 مراجعة المخرجات' : '01 Deliverable Review'}</span>
                <span className="cap-r" style={{ color: 'var(--ink-2)' }}>{isAr ? 'إصدارات وملاحظات منظمة' : 'Versioned milestone cards'}</span>
              </div>
              <div className="acct-meta-row">
                <span className="cap-r">{isAr ? '02 اعتماد المراحل' : '02 Milestone Sign-Off'}</span>
                <span className="cap-r" style={{ color: 'var(--ink-2)' }}>{isAr ? 'قفل تلقائي بعد الاعتماد' : 'Locked record on approval'}</span>
              </div>
              <div className="acct-meta-row">
                <span className="cap-r">{isAr ? '03 حساب وصورة شخصية' : '03 Client Account Panel'}</span>
                <span className="cap-r" style={{ color: 'var(--ink-2)' }}>{isAr ? 'صورة شخصية واستعادة كلمة المرور' : 'Profile photo & self-reset'}</span>
              </div>
              <div className="acct-meta-row">
                <span className="cap-r">{isAr ? '04 تصدير حزمة العلامة' : '04 Brand Kit Export'}</span>
                <span className="cap-r" style={{ color: 'var(--ink-2)' }}>ZIP · PDF · PNG · SVG · CSS</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ================= AUTHENTICATED CLIENT PORTAL ================= */
  const pendingInvites = invites.filter((i) => i.status === 'pending');

  return (
    <div className="cp-shell">
      {/* Auth Status & Portal Switcher Bar */}
      <div className="pl-auth-bar">
        <div className="pl-auth-info">
          <span className="cap">
            {isAr ? 'بوابة العميل' : 'Client Portal'} · {user.displayName}
          </span>
          <span className="cap-r" style={{ color: 'var(--ink-2)' }}>
            {user.email}
            {activeStakeholderInvite
              ? ` · ${isAr ? 'الدور' : 'Role'}: ${activeStakeholderInvite.stakeholderRole}`
              : isOwnerOfActive
                ? ` · ${isAr ? 'معاينة مالك المستأجر' : 'Tenant Owner View'}`
                : ''}
          </span>
        </div>
        <div className="pl-auth-actions">
          {portalChoices.length > 1 && (
            <select
              className="pl-select"
              style={{ width: 'auto', minHeight: 38, padding: '6px 12px' }}
              value={activeTenantId}
              onChange={(e) => setActiveTenantId(e.target.value)}
              aria-label={isAr ? 'اختر مساحة العميل' : 'Switch client portal'}
            >
              {portalChoices.map((pc) => (
                <option key={pc.id} value={pc.id}>
                  {pc.name} ({pc.role})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className="cap-r ul"
            onClick={() => fb?.signOutUser()}
          >
            {isAr ? 'تسجيل الخروج' : 'Sign out'}
          </button>
        </div>
      </div>

      {/* Email Verification Gate */}
      {!user.emailVerified && (
        <div className="cp-verify-bar">
          <div>
            <div className="cap">
              {isAr
                ? 'يرجى تأكيد بريدك الإلكتروني لفتح الدعوات واعتماد المراحل'
                : 'Verify your email address to unlock invitations & milestone sign-off'}
            </div>
            <div className="est-note">
              {isAr
                ? `لأمان بوابة العملاء، تتطلب قواعد الحماية بريداً موثّقاً (${user.email}).`
                : `Portal security rules require a verified email (${user.email}) before reading or approving milestones.`}
            </div>
          </div>
          <div className="pl-actions">
            <button
              type="button"
              className="est-ctrl-btn"
              onClick={() =>
                fb?.resendVerificationEmail().then(() =>
                  setNotice(isAr ? 'تم إعادة إرسال رابط التفعيل.' : 'Verification email resent.')
                )
              }
            >
              {isAr ? 'إعادة إرسال التفعيل' : 'Resend link'}
            </button>
            <button
              type="button"
              className="est-ctrl-btn is-active-dark"
              onClick={() =>
                fb?.reloadCurrentUser().then((fresh) => {
                  setUser(fresh);
                  void loadPortalContext();
                })
              }
            >
              {isAr ? 'تحقق من التفعيل' : 'I verified — refresh'}
            </button>
          </div>
        </div>
      )}

      {/* Pending Invitations addressed to this user */}
      {pendingInvites.length > 0 && (
        <div className="cp-card">
          <div className="pl-card-head">
            <h2 className="disp pl-card-title">
              {isAr ? 'دعوات بوابة بانتظار القبول' : 'Pending Stakeholder Invitations'}
            </h2>
            <span className="cap-r num">{pendingInvites.length}</span>
          </div>
          {pendingInvites.map((inv) => (
            <div key={inv.id} className="cp-invite-card">
              <div>
                <div className="cap">{inv.tenantName}</div>
                <div className="cap-r" style={{ color: 'var(--ink-2)' }}>
                  {inv.inviteCode} · {isAr ? 'الدور الممنوح' : 'Assigned role'}: {inv.stakeholderRole}
                </div>
              </div>
              <button
                type="button"
                className="ab ab-pill"
                onClick={() => handleClaimInvite(inv.inviteCode)}
              >
                <span className="ab-t">{isAr ? 'قبول الدعوة ودخول البوابة' : 'Accept & enter portal'}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="pl-kpis">
        <div className="pl-kpi">
          <span className="cap">{isAr ? 'مساحة العميل النشطة' : 'Active Workspace'}</span>
          <span className="pl-kpi-val">{activeTenant?.name || (isAr ? 'بانتظار الدعوة' : 'Awaiting Invite')}</span>
          <span className="cap-r pl-kpi-sub">{activeTenant?.eempOrgId || 'EEMP Portal'}</span>
        </div>
        <div className="pl-kpi">
          <span className="cap">{isAr ? 'إجمالي المخرجات' : 'Deliverables'}</span>
          <span className="pl-kpi-val num">{String(kpis.total).padStart(2, '0')}</span>
          <span className="cap-r pl-kpi-sub">{kpis.inReview} {isAr ? 'جاهز للاعتماد' : 'ready for review'}</span>
        </div>
        <div className="pl-kpi">
          <span className="cap">{isAr ? 'المراحل المعتمدة' : 'Signed Off'}</span>
          <span className="pl-kpi-val num">{String(kpis.approved).padStart(2, '0')}</span>
          <span className="cap-r pl-kpi-sub num">{kpis.pct}% {isAr ? 'نسبة الإنجاز' : 'completion'}</span>
        </div>
        <div className="pl-kpi">
          <span className="cap">{isAr ? 'صلاحية الاعتماد' : 'Sign-Off Authority'}</span>
          <span className="pl-kpi-val">
            {canSignOff
              ? isAr
                ? 'معتمد رسمي'
                : 'Approver'
              : isOwnerOfActive
                ? isAr
                  ? 'مالك المساحة'
                  : 'Tenant Owner'
                : isAr
                  ? 'مراجع'
                  : 'Reviewer'}
          </span>
          <span className="cap-r pl-kpi-sub">
            {canSignOff
              ? isAr
                ? 'يمكنك التوقيع وطلب التعديلات'
                : 'Can approve & request revisions'
              : isOwnerOfActive
                ? isAr
                  ? 'يمكنك نشر المخرجات ودعوة العملاء'
                  : 'Can publish & invite stakeholders'
                : isAr
                  ? 'عرض وتحميل الحزم'
                  : 'Read & export access'}
          </span>
        </div>
      </div>

      {/* Portal Navigation Tabs */}
      <div className="pl-tabs" role="tablist">
        <button
          type="button"
          className={`pl-tab ${portalTab === 'deliverables' ? 'is-on' : ''}`}
          onClick={() => setPortalTab('deliverables')}
        >
          {isAr ? '01 المخرجات واعتماد المراحل' : '01 Deliverables & Sign-Off'}
        </button>
        <button
          type="button"
          className={`pl-tab ${portalTab === 'export' ? 'is-on' : ''}`}
          onClick={() => setPortalTab('export')}
        >
          {isAr ? '02 تصدير حزمة العلامة (.ZIP / .PDF / .PNG)' : '02 Brand Kit Export (.ZIP / .PDF / .PNG)'}
        </button>
        <button
          type="button"
          className={`pl-tab ${portalTab === 'account' ? 'is-on' : ''}`}
          onClick={() => setPortalTab('account')}
        >
          {isAr ? '03 لوحة حساب العميل والأمان والسمات' : '03 Client Account & Theme Control Panel'}
        </button>
      </div>

      {error && (
        <div className="pl-msg is-err" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="pl-msg" role="status">
          {notice}
        </div>
      )}

      {/* TAB 01: DELIVERABLES & MILESTONE SIGN-OFF */}
      {portalTab === 'deliverables' && (
        <div className="cp-shell">
          {/* Invite Code Redemption Row */}
          <div className="cp-card">
            <div className="pl-card-head">
              <h2 className="disp pl-card-title">
                {isAr ? 'ربط دعوة بوابة عميل برمز الدعوة' : 'Redeem Stakeholder Invite Code'}
              </h2>
              <span className="cap-r">{isAr ? 'موثّق بالبريد الإلكتروني' : 'Email-verified binding'}</span>
            </div>
            <form
              className="pl-actions"
              onSubmit={(e) => {
                e.preventDefault();
                void handleClaimInvite(inviteInput);
              }}
            >
              <input
                className="ba-in"
                style={{ maxWidth: 320 }}
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                placeholder="INV-XXXXX-XXXXX"
                aria-label={isAr ? 'رمز الدعوة' : 'Invite code'}
              />
              <button type="submit" className="est-ctrl-btn is-active-dark" disabled={!inviteInput.trim()}>
                {isAr ? 'تفعيل رمز الدعوة' : 'Activate invite'}
              </button>
              {isOwnerOfActive && (
                <>
                  <button
                    type="button"
                    className="est-ctrl-btn"
                    onClick={() => setShowAddDeliv((v) => !v)}
                  >
                    {showAddDeliv
                      ? isAr
                        ? 'إلغاء إضافة مخرج'
                        : 'Close new deliverable'
                      : isAr
                        ? '+ نشر مخرج للمراجعة'
                        : '+ Publish deliverable'}
                  </button>
                  {deliverables.length === 0 && (
                    <button
                      type="button"
                      className="est-ctrl-btn"
                      onClick={handleSeedDeliverables}
                    >
                      {isAr ? 'تحميل 4 مراحل نموذجية' : 'Load 4 sample milestones'}
                    </button>
                  )}
                </>
              )}
            </form>

            {showAddDeliv && isOwnerOfActive && (
              <form className="pl-form" onSubmit={handleCreateDeliverable} style={{ paddingTop: 16, borderTop: 'var(--hair-soft)' }}>
                <div className="pl-form-3">
                  <label className="ba-field">
                    <span className="cap">{isAr ? 'رمز المرحلة' : 'Milestone code'}</span>
                    <input className="ba-in" value={newCode} onChange={(e) => setNewCode(e.target.value)} maxLength={24} required />
                  </label>
                  <label className="ba-field">
                    <span className="cap">{isAr ? 'المرحلة' : 'Phase'}</span>
                    <select className="pl-select" value={newPhase} onChange={(e) => setNewPhase(e.target.value as 'discovery' | 'identity' | 'production' | 'launch')}>
                      <option value="discovery">{phaseLabel('discovery', isAr)}</option>
                      <option value="identity">{phaseLabel('identity', isAr)}</option>
                      <option value="production">{phaseLabel('production', isAr)}</option>
                      <option value="launch">{phaseLabel('launch', isAr)}</option>
                    </select>
                  </label>
                  <label className="ba-field">
                    <span className="cap">{isAr ? 'الإصدار / الاستحقاق' : 'Version / Due'}</span>
                    <div className="pl-form-2">
                      <input className="ba-in" value={newVersion} onChange={(e) => setNewVersion(e.target.value)} maxLength={24} />
                      <input className="ba-in" type="date" value={newDue} onChange={(e) => setNewDue(e.target.value)} />
                    </div>
                  </label>
                </div>
                <label className="ba-field">
                  <span className="cap">{isAr ? 'عنوان المخرج' : 'Deliverable title'}</span>
                  <input className="ba-in" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} maxLength={140} required placeholder={isAr ? 'مثال: دليل الهوية البصرية والخطوط' : 'e.g. Visual Identity & Typography System'} />
                </label>
                <label className="ba-field">
                  <span className="cap">{isAr ? 'ملخص المخرج للمراجعة' : 'Review summary'}</span>
                  <textarea className="ba-textarea" rows={3} value={newSummary} onChange={(e) => setNewSummary(e.target.value)} maxLength={1200} />
                </label>
                <div className="pl-actions">
                  <button type="submit" className="ab ab-pill">
                    <span className="ab-t">{isAr ? 'نشر في بوابة العميل' : 'Publish to portal'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Filter Bar */}
          <div className="rc-toolbar">
            <div className="est-seg" role="group" aria-label={isAr ? 'تصفية حسب المرحلة' : 'Filter by phase'}>
              {['all', 'discovery', 'identity', 'production', 'launch'].map((ph) => (
                <button
                  key={ph}
                  type="button"
                  className={`est-seg-btn ${phaseFilter === ph ? 'is-on' : ''}`}
                  onClick={() => setPhaseFilter(ph)}
                >
                  {ph === 'all' ? (isAr ? 'جميع المراحل' : 'All phases') : phaseLabel(ph, isAr)}
                </button>
              ))}
            </div>
            <div className="est-seg" role="group" aria-label={isAr ? 'تصفية حسب الحالة' : 'Filter by status'}>
              {['all', 'in_review', 'approved', 'changes_requested', 'in_progress'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`est-seg-btn ${statusFilter === st ? 'is-on' : ''}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === 'all' ? (isAr ? 'الكل' : 'All') : statusMeta(st, isAr).label}
                </button>
              ))}
            </div>
          </div>

          {/* Deliverables List */}
          <div className="cp-deliv-list">
            {loadingPortal ? (
              <div className="cp-card">
                <p className="est-note">{isAr ? 'جارٍ تحميل مخرجات البوابة…' : 'Loading portal deliverables…'}</p>
              </div>
            ) : filteredDeliverables.length === 0 ? (
              <div className="cp-card">
                <p className="est-note">
                  {activeTenantId
                    ? isAr
                      ? 'لا توجد مخرجات مطابقة حالياً. يمكن لمالك المساحة نشر مخرجات أو تحميل 4 مراحل نموذجية أعلاه.'
                      : 'No deliverables match this filter yet. Tenant owners can publish deliverables or load 4 sample milestones above.'
                    : isAr
                      ? 'أدخل رمز الدعوة المرسل إليك من الاستوديو أو أنشئ مساحة مستأجر من صفحة المنصة.'
                      : 'Redeem your studio invite code above, or create a tenant workspace in Platform to preview deliverables.'}
                </p>
              </div>
            ) : (
              filteredDeliverables.map((d) => {
                const st = statusMeta(d.status, isAr);
                const reviewable = d.status === 'in_review' || d.status === 'changes_requested';
                const canAct = (canSignOff || isOwnerOfActive) && reviewable;
                return (
                  <article key={d.id} className="cp-deliv-item">
                    <div className="cp-deliv-head">
                      <div>
                        <div className="cp-deliv-meta num">
                          <strong>{d.milestoneCode}</strong>
                          <span aria-hidden="true">·</span>
                          <span>{phaseLabel(d.phase, isAr)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{d.version}</span>
                          {d.dueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                {isAr ? 'الاستحقاق' : 'Due'} {d.dueDate}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="cp-deliv-title">{d.title}</h3>
                      </div>
                      <span className={`cp-status-txt ${st.cls}`}>{st.label}</span>
                    </div>

                    {d.summary && <p className="cp-deliv-summary">{d.summary}</p>}

                    {d.signOffByName && (
                      <div className="cp-signoff-record">
                        <div>
                          <div className="cap">
                            {d.status === 'approved'
                              ? isAr
                                ? `تم الاعتماد بواسطة ${d.signOffByName}`
                                : `Signed off by ${d.signOffByName}`
                              : isAr
                                ? `ملاحظات تعديل من ${d.signOffByName}`
                                : `Revision request by ${d.signOffByName}`}
                          </div>
                          {d.signOffNote && (
                            <div className="est-note" style={{ marginTop: 4 }}>
                              {d.signOffNote}
                            </div>
                          )}
                        </div>
                        <span className="cap-r num" style={{ color: 'var(--ink-2)' }}>
                          {d.signedOffAt ? d.signedOffAt.slice(0, 16).replace('T', ' ') : ''}
                        </span>
                      </div>
                    )}

                    {canAct && (
                      <div className="cp-signoff-box">
                        <label className="ba-field">
                          <span className="cap-r">
                            {isAr ? 'ملاحظة التوقيع أو طلب التعديل (اختياري)' : 'Sign-off note or revision comment (optional)'}
                          </span>
                          <input
                            className="ba-in"
                            value={notesById[d.id] || ''}
                            onChange={(e) =>
                              setNotesById((prev) => ({ ...prev, [d.id]: e.target.value }))
                            }
                            maxLength={600}
                            placeholder={
                              isAr
                                ? 'مثال: معتمد للإطلاق في حملة الربع القادم...'
                                : 'e.g. Approved for production and EEMP launch...'
                            }
                          />
                        </label>
                        <div className="pl-actions">
                          <button
                            type="button"
                            className="ab ab-pill"
                            disabled={signingId === d.id || !canSignOff}
                            title={
                              !canSignOff
                                ? isAr
                                  ? 'ادعُ بريدك كـ Approver لتفعيل التوقيع بصلاحية العميل'
                                  : 'Invite your email as an Approver to test stakeholder sign-off'
                                : ''
                            }
                            onClick={() => handleSignOff(d, 'approved')}
                          >
                            <span className="ab-t">
                              {signingId === d.id
                                ? isAr
                                  ? 'جارٍ التوقيع…'
                                  : 'Signing…'
                                : isAr
                                  ? 'اعتماد المرحلة والتوقيع'
                                  : 'Approve & Sign Off Milestone'}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="est-ctrl-btn"
                            disabled={signingId === d.id || !canSignOff}
                            onClick={() => handleSignOff(d, 'changes_requested')}
                          >
                            {isAr ? 'طلب تعديلات' : 'Request revisions'}
                          </button>
                          {!canSignOff && isOwnerOfActive && (
                            <span className="cap-r" style={{ color: 'var(--ink-2)' }}>
                              {isAr
                                ? 'للتوقيع كعميل: أنشئ دعوة لبريدك من لوحة المستأجر واقبلها أعلاه.'
                                : 'To sign off as a stakeholder, invite your email in Platform and accept it above.'}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 02: BRAND KIT EXPORT */}
      {portalTab === 'export' && (
        <BrandExportStudio
          lang={lang}
          tenant={activeTenant || undefined}
          deliverables={deliverables}
        />
      )}

      {/* TAB 03: CLIENT ACCOUNT CONTROL PANEL */}
      {portalTab === 'account' && (
        <AccountControlPanel
          mode="client"
          lang={lang}
          tenantName={activeTenant?.name}
          onUserUpdated={() => {
            setUser(fb?.getUser() || null);
            void loadPortalContext();
          }}
        />
      )}
    </div>
  );
}

const roots = new WeakMap<HTMLElement, Root>();

getWin().EEMPClientPortal = {
  mount(el: HTMLElement, props: ClientPortalProps) {
    let root = roots.get(el);
    if (!root) {
      root = createRoot(el);
      roots.set(el, root);
    }
    root.render(<ClientPortalApp {...props} />);
  },
  unmount(el: HTMLElement) {
    const root = roots.get(el);
    if (root) {
      root.unmount();
      roots.delete(el);
    }
  },
};

window.dispatchEvent(new CustomEvent('eemp-portal-ready'));
