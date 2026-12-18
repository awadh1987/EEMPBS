import React, { useEffect, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';

export interface AccountPanelProps {
  mode: 'client' | 'tenant';
  lang?: 'ar' | 'en';
  tenantName?: string;
  onUserUpdated?: () => void;
}

interface ThemeMeta {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  mode: string;
  swatches: string[];
}

interface WindowWithBridge {
  EEMPFirebase?: {
    getUser: () => {
      uid: string;
      email: string;
      displayName: string;
      photoURL: string;
      emailVerified: boolean;
      providerIds?: string[];
    } | null;
    getUserProfile: () => Promise<Record<string, unknown> | null>;
    saveUserProfile: (patch: Record<string, unknown>) => Promise<Record<string, unknown>>;
    sendPasswordReset: (email: string) => Promise<{ sent: boolean; email: string }>;
    changePassword: (cur: string, next: string) => Promise<{ updated: boolean }>;
    resendVerificationEmail: () => Promise<{ sent: boolean }>;
    reloadCurrentUser: () => Promise<{
      uid: string;
      email: string;
      displayName: string;
      photoURL: string;
      emailVerified: boolean;
      providerIds?: string[];
    } | null>;
    signOutUser: () => Promise<void>;
  };
  EEMP_THEME?: {
    THEMES: ThemeMeta[];
    getTheme: () => string;
    setTheme: (id: string) => string;
  };
  EEMP_I18N?: {
    getLang: () => 'ar' | 'en';
    setLang: (lang: 'ar' | 'en') => string;
  };
  EEMPAccountPanel?: {
    mount: (el: HTMLElement, props: AccountPanelProps) => void;
    unmount: (el: HTMLElement) => void;
  };
}

function getWin(): WindowWithBridge {
  return window as unknown as WindowWithBridge;
}

function parseErr(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'Operation failed.');
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === 'string') return parsed.error;
  } catch {
    /* plain text */
  }
  return raw;
}

async function compressAvatarFile(file: File): Promise<string> {
  const allowed = new Set(['image/png', 'image/jpeg', 'image/webp']);
  if (!allowed.has(file.type)) {
    throw new Error('Please choose a PNG, JPEG, or WebP profile picture.');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Image exceeds 8 MB limit.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image format.'));
    el.src = dataUrl;
  });

  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  const minSide = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = (img.naturalWidth - minSide) / 2;
  const sy = (img.naturalHeight - minSide) / 2;
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

  let quality = 0.8;
  let out = canvas.toDataURL('image/jpeg', quality);
  while (out.length > 34000 && quality > 0.35) {
    quality -= 0.1;
    out = canvas.toDataURL('image/jpeg', quality);
  }
  if (out.length > 36000) {
    throw new Error('Compressed avatar still exceeded profile limit. Try a simpler image.');
  }
  return out;
}

function passwordStrength(pwd: string): number {
  let score = 0;
  if (pwd.length >= 8) score += 25;
  if (pwd.length >= 12) score += 15;
  if (/[A-Z]/.test(pwd)) score += 20;
  if (/[0-9]/.test(pwd)) score += 20;
  if (/[^a-zA-Z0-9]/.test(pwd)) score += 20;
  return Math.min(100, score);
}

export function AccountControlPanel({ mode, lang: initialLang, tenantName, onUserUpdated }: AccountPanelProps) {
  const win = getWin();
  const fb = win.EEMPFirebase;
  const [lang, setLang] = useState<'ar' | 'en'>(initialLang || win.EEMP_I18N?.getLang() || 'ar');
  const [activeTheme, setActiveTheme] = useState<string>(win.EEMP_THEME?.getTheme() || 'editorial');
  const isAr = lang === 'ar';

  const [user, setUser] = useState(() => fb?.getUser() || null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [avatarData, setAvatarData] = useState(user?.photoURL || '');
  const [emailNotifications, setEmailNotifications] = useState(true);

  const [curPassword, setCurPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [secBusy, setSecBusy] = useState(false);

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onLang = (e: Event) => {
      const next = (e as CustomEvent<{ lang?: 'ar' | 'en' }>).detail?.lang;
      if (next === 'ar' || next === 'en') setLang(next);
    };
    const onTheme = (e: Event) => {
      const next = (e as CustomEvent<{ theme?: string }>).detail?.theme;
      if (next) setActiveTheme(next);
    };
    window.addEventListener('eemp-lang-change', onLang);
    window.addEventListener('eemp-theme-change', onTheme);
    return () => {
      window.removeEventListener('eemp-lang-change', onLang);
      window.removeEventListener('eemp-theme-change', onTheme);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const u = fb?.getUser() || null;
    setUser(u);
    if (!fb || !u) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fb.getUserProfile()
      .then((prof) => {
        if (!alive) return;
        if (prof) {
          setDisplayName(String(prof.displayName || u.displayName || ''));
          setJobTitle(String(prof.jobTitle || ''));
          setCompany(String(prof.company || ''));
          setPhone(String(prof.phone || ''));
          setBio(String(prof.bio || ''));
          setAvatarData(String(prof.avatarData || u.photoURL || ''));
          setEmailNotifications(prof.emailNotifications !== false);
        } else {
          setDisplayName(u.displayName || '');
          setAvatarData(u.photoURL || '');
        }
      })
      .catch(() => {
        if (!alive) return;
        setDisplayName(u.displayName || '');
        setAvatarData(u.photoURL || '');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [fb]);

  const themes = win.EEMP_THEME?.THEMES || [];
  const hasPasswordProvider = (user?.providerIds || []).includes('password');
  const initials = (displayName || user?.email || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setNotice('');
    try {
      const compressed = await compressAvatarFile(file);
      setAvatarData(compressed);
      setNotice(
        isAr
          ? 'تم تجهيز الصورة الشخصية. اضغط «حفظ الملف الشخصي» لتأكيدها.'
          : 'Profile photo cropped and ready. Click "Save profile" to persist.'
      );
    } catch (err) {
      setError(parseErr(err));
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!fb || !user) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await fb.saveUserProfile({
        displayName: displayName.trim() || user.email || 'Studio User',
        jobTitle: jobTitle.trim(),
        company: company.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
        avatarData,
        preferredLang: lang,
        preferredTheme: activeTheme,
        accountType: mode === 'tenant' ? 'tenant_member' : 'client',
        emailNotifications,
      });
      setUser(fb.getUser());
      setNotice(isAr ? 'تم حفظ الملف الشخصي وتفضيلات الحساب بنجاح.' : 'Profile and account preferences saved.');
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      setError(parseErr(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleSelfReset() {
    if (!fb || !user?.email) return;
    setSecBusy(true);
    setError('');
    setNotice('');
    try {
      await fb.sendPasswordReset(user.email);
      setNotice(
        isAr
          ? `تم إرسال رابط إعادة تعيين كلمة المرور إلى ${user.email}.`
          : `Password reset email sent to ${user.email}. Check your inbox.`
      );
    } catch (err) {
      setError(parseErr(err));
    } finally {
      setSecBusy(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!fb) return;
    setError('');
    setNotice('');
    if (newPassword.length < 8) {
      setError(isAr ? 'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.' : 'New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(isAr ? 'تأكيد كلمة المرور غير متطابق.' : 'Password confirmation does not match.');
      return;
    }
    setSecBusy(true);
    try {
      await fb.changePassword(curPassword, newPassword);
      setCurPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice(isAr ? 'تم تحديث كلمة المرور بنجاح.' : 'Password updated successfully.');
    } catch (err) {
      setError(parseErr(err));
    } finally {
      setSecBusy(false);
    }
  }

  async function handleResendVerify() {
    if (!fb) return;
    setSecBusy(true);
    setError('');
    setNotice('');
    try {
      await fb.resendVerificationEmail();
      setNotice(isAr ? 'تم إرسال رسالة تأكيد البريد الإلكتروني.' : 'Verification email dispatched.');
    } catch (err) {
      setError(parseErr(err));
    } finally {
      setSecBusy(false);
    }
  }

  async function handleRefreshStatus() {
    if (!fb) return;
    setSecBusy(true);
    setError('');
    setNotice('');
    try {
      const fresh = await fb.reloadCurrentUser();
      setUser(fresh);
      setNotice(
        fresh?.emailVerified
          ? isAr
            ? 'تم التحقق من البريد الإلكتروني بنجاح.'
            : 'Email address verified.'
          : isAr
            ? 'لم يكتمل التحقق بعد — افتح الرابط في بريدك ثم أعد المحاولة.'
            : 'Not verified yet — click the link in your inbox, then refresh.'
      );
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      setError(parseErr(err));
    } finally {
      setSecBusy(false);
    }
  }

  function handleSelectTheme(id: string) {
    setActiveTheme(id);
    win.EEMP_THEME?.setTheme(id);
  }

  function handleSelectLang(nextLang: 'ar' | 'en') {
    setLang(nextLang);
    win.EEMP_I18N?.setLang(nextLang);
  }

  if (!user) {
    return (
      <div className="cp-card">
        <div className="pl-card-head">
          <h2 className="disp pl-card-title">
            {isAr ? 'لوحة التحكم بحساب المستخدم' : 'User Account Control Panel'}
          </h2>
          <span className="cap-r">{mode === 'tenant' ? (isAr ? 'لوحة المستأجر' : 'Tenant Desk') : (isAr ? 'بوابة العميل' : 'Client Portal')}</span>
        </div>
        <p className="est-note">
          {isAr
            ? 'سجّل الدخول لإدارة صورتك الشخصية، وتحديث بياناتك، وتعيين القالب المفضل، وإعادة تعيين كلمة المرور ذاتياً.'
            : 'Sign in to manage your profile photo, personal details, theme template, and self-service password reset.'}
        </p>
      </div>
    );
  }

  const strength = passwordStrength(newPassword);

  return (
    <div className="cp-shell">
      {!user.emailVerified && (
        <div className="cp-verify-bar">
          <div>
            <div className="cap">{isAr ? 'تأكيد البريد الإلكتروني مطلوب لاعتماد المراحل' : 'Email verification required for milestone sign-off'}</div>
            <div className="est-note">
              {isAr
                ? `تم إرسال رابط التفعيل إلى ${user.email}. قم بتأكيد بريدك ثم اضغط «تحديث الحالة».`
                : `A verification link was sent to ${user.email}. Verify your inbox, then refresh status.`}
            </div>
          </div>
          <div className="pl-actions">
            <button type="button" className="est-ctrl-btn" disabled={secBusy} onClick={handleResendVerify}>
              {isAr ? 'إعادة إرسال رابط التفعيل' : 'Resend verification email'}
            </button>
            <button type="button" className="est-ctrl-btn is-active-dark" disabled={secBusy} onClick={handleRefreshStatus}>
              {isAr ? 'تحديث الحالة' : 'Refresh status'}
            </button>
          </div>
        </div>
      )}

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

      <div className="acct-grid">
        {/* Left: Profile & Picture */}
        <div className="cp-card">
          <div className="pl-card-head">
            <h2 className="disp pl-card-title">
              {isAr ? 'الملف الشخصي والصورة' : 'User Profile & Picture'}
            </h2>
            <span className="cap-r">
              {mode === 'tenant'
                ? isAr
                  ? `تحكم المستأجر · ${tenantName || 'EEMP'}`
                  : `Tenant Account · ${tenantName || 'EEMP'}`
                : isAr
                  ? 'حساب عميل موثّق'
                  : 'Client Account'}
            </span>
          </div>

          <div className="acct-avatar-row">
            <div className="acct-avatar-box" aria-label={isAr ? 'الصورة الشخصية' : 'Profile photo'}>
              {avatarData ? (
                <img src={avatarData} alt={displayName || 'Profile'} referrerPolicy="no-referrer" />
              ) : (
                <span>{initials || 'U'}</span>
              )}
            </div>
            <div className="acct-avatar-actions">
              <div className="cap">{displayName || user.email}</div>
              <div className="cap-r" style={{ color: 'var(--ink-2)' }}>
                {user.email} ·{' '}
                <span className={`cp-status-txt ${user.emailVerified ? 'is-ok' : 'is-warn'}`}>
                  {user.emailVerified
                    ? isAr
                      ? 'بريد موثّق'
                      : 'Verified'
                    : isAr
                      ? 'بانتظار التفعيل'
                      : 'Unverified'}
                </span>
              </div>
              <div className="acct-avatar-btns">
                <label className="est-ctrl-btn lab-file-btn">
                  {isAr ? 'رفع صورة شخصية' : 'Upload photo'}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    style={{ display: 'none' }}
                    onChange={handleAvatarChange}
                  />
                </label>
                {avatarData && (
                  <button
                    type="button"
                    className="cap-r ul"
                    onClick={() => setAvatarData('')}
                  >
                    {isAr ? 'إزالة الصورة' : 'Remove photo'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <form className="pl-form" onSubmit={handleSaveProfile}>
            <div className="pl-form-2">
              <label className="ba-field">
                <span className="cap">{isAr ? 'الاسم الكامل' : 'Display name'}</span>
                <input
                  className="ba-in"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={100}
                  required
                />
              </label>
              <label className="ba-field">
                <span className="cap">{isAr ? 'المسمى الوظيفي' : 'Job title'}</span>
                <input
                  className="ba-in"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  maxLength={100}
                  placeholder={isAr ? 'مثال: مدير العلامة التجارية' : 'e.g. Brand Director'}
                />
              </label>
            </div>
            <div className="pl-form-2">
              <label className="ba-field">
                <span className="cap">{isAr ? 'الشركة أو المؤسسة' : 'Organization'}</span>
                <input
                  className="ba-in"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  maxLength={120}
                  placeholder={isAr ? 'اسم المؤسسة' : 'Company name'}
                />
              </label>
              <label className="ba-field">
                <span className="cap">{isAr ? 'رقم التواصل' : 'Phone'}</span>
                <input
                  className="ba-in"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={40}
                  placeholder="+971 / +1 ..."
                />
              </label>
            </div>
            <label className="ba-field">
              <span className="cap">{isAr ? 'نبذة مختصرة' : 'Bio / Stakeholder Notes'}</span>
              <textarea
                className="ba-textarea"
                rows={3}
                maxLength={400}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={isAr ? 'دورك في مراجعة واعتماد مخرجات العلامة التجارية...' : 'Your role in brand review and milestone approvals...'}
              />
            </label>

            <label className="pl-toggle-row">
              <span>
                <span className="cap" style={{ display: 'block' }}>
                  {isAr ? 'إشعارات المراحل والموافقات عبر البريد' : 'Milestone & approval email alerts'}
                </span>
                <span className="pl-check-detail">
                  {isAr
                    ? 'استلام تنبيه عند جاهزية مخرجات جديدة للمراجعة أو الاعتماد.'
                    : 'Receive updates when deliverables enter review or require sign-off.'}
                </span>
              </span>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                style={{ width: 18, height: 18, accentColor: 'var(--accent)' }}
              />
            </label>

            <div className="pl-actions">
              <button type="submit" className="ab ab-pill" disabled={saving || loading}>
                <span className="ab-t">
                  {saving
                    ? isAr
                      ? 'جارٍ الحفظ…'
                      : 'Saving…'
                    : isAr
                      ? 'حفظ الملف الشخصي'
                      : 'Save profile'}
                </span>
              </button>
              <div className="est-seg" role="group" aria-label={isAr ? 'اللغة المفضلة' : 'Preferred language'}>
                <button
                  type="button"
                  className={`est-seg-btn ${lang === 'ar' ? 'is-on' : ''}`}
                  onClick={() => handleSelectLang('ar')}
                >
                  العربية
                </button>
                <button
                  type="button"
                  className={`est-seg-btn ${lang === 'en' ? 'is-on' : ''}`}
                  onClick={() => handleSelectLang('en')}
                >
                  English
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Right: Security, Self Password Reset & Session Controls */}
        <div className="cp-shell">
          <div className="cp-card">
            <div className="pl-card-head">
              <h2 className="disp pl-card-title">
                {isAr ? 'إعادة تعيين كلمة المرور والأمان' : 'Password Reset & Security'}
              </h2>
              <span className="cap-r">{isAr ? 'خدمة ذاتية' : 'Self-Service'}</span>
            </div>

            <p className="est-note">
              {isAr
                ? 'يمكنك إرسال رابط آمن لإعادة تعيين كلمة المرور إلى بريدك المسجل في أي وقت.'
                : 'Send a secure password reset link directly to your registered email address at any time.'}
            </p>

            <div className="pl-actions">
              <button
                type="button"
                className="est-ctrl-btn is-active-dark"
                disabled={secBusy || !user.email}
                onClick={handleSelfReset}
              >
                {isAr ? 'إرسال رابط إعادة تعيين كلمة المرور' : 'Send self password reset email'}
              </button>
            </div>

            {hasPasswordProvider && (
              <form className="pl-form" onSubmit={handleChangePassword} style={{ paddingTop: 14, borderTop: 'var(--hair-soft)' }}>
                <div className="cap">{isAr ? 'تغيير كلمة المرور مباشرة' : 'Update password directly'}</div>
                <label className="ba-field">
                  <span className="cap-r">{isAr ? 'كلمة المرور الحالية' : 'Current password'}</span>
                  <input
                    className="ba-in"
                    type="password"
                    autoComplete="current-password"
                    value={curPassword}
                    onChange={(e) => setCurPassword(e.target.value)}
                    required
                  />
                </label>
                <label className="ba-field">
                  <span className="cap-r">{isAr ? 'كلمة المرور الجديدة (8+ أحرف)' : 'New password (8+ chars)'}</span>
                  <input
                    className="ba-in"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                  {newPassword && (
                    <div className="acct-pwd-meter" aria-hidden="true">
                      <div className="acct-pwd-fill" style={{ width: `${strength}%` }} />
                    </div>
                  )}
                </label>
                <label className="ba-field">
                  <span className="cap-r">{isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm new password'}</span>
                  <input
                    className="ba-in"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                </label>
                <div className="pl-actions">
                  <button type="submit" className="est-ctrl-btn" disabled={secBusy}>
                    {isAr ? 'تحديث كلمة المرور' : 'Update password'}
                  </button>
                </div>
              </form>
            )}

            <div className="acct-meta-list">
              <div className="acct-meta-row">
                <span className="cap-r" style={{ color: 'var(--ink-2)' }}>{isAr ? 'معرّف الحساب' : 'Account UID'}</span>
                <span className="cap-r num">{user.uid.slice(0, 14)}…</span>
              </div>
              <div className="acct-meta-row">
                <span className="cap-r" style={{ color: 'var(--ink-2)' }}>{isAr ? 'طرق الدخول المرتبطة' : 'Auth providers'}</span>
                <span className="cap-r">{(user.providerIds || []).join(' · ') || 'firebase'}</span>
              </div>
              <div className="acct-meta-row">
                <span className="cap-r" style={{ color: 'var(--ink-2)' }}>{isAr ? 'حالة التحقق' : 'Verification'}</span>
                <span className={`cp-status-txt ${user.emailVerified ? 'is-ok' : 'is-warn'}`}>
                  {user.emailVerified ? (isAr ? 'موثّق' : 'Verified') : (isAr ? 'غير موثّق' : 'Pending')}
                </span>
              </div>
            </div>

            <div className="pl-actions">
              <button
                type="button"
                className="cap-r ul"
                onClick={() => {
                  fb?.signOutUser().then(() => {
                    setUser(null);
                    if (onUserUpdated) onUserUpdated();
                  });
                }}
              >
                {isAr ? 'تسجيل الخروج من الجلسة' : 'Sign out of session'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Theme Templates Selector */}
      <div className="cp-card">
        <div className="pl-card-head">
          <h2 className="disp pl-card-title">
            {isAr ? 'قوالب السمات المتعددة (الداكن، الشفاف، والأتيليه)' : 'Multi-Theme Templates (Dark, Transparent & Editorial)'}
          </h2>
          <span className="cap-r">{themes.length} {isAr ? 'قوالب جاهزة' : 'templates'}</span>
        </div>
        <div className="theme-gallery">
          {themes.map((th) => {
            const on = activeTheme === th.id;
            return (
              <button
                key={th.id}
                type="button"
                className={`theme-card ${on ? 'is-on' : ''}`}
                onClick={() => handleSelectTheme(th.id)}
                aria-pressed={on}
              >
                <div className="theme-card-preview">
                  <span style={{ background: th.swatches[0] }} />
                  <span style={{ background: th.swatches[1] }} />
                  <span style={{ background: th.swatches[2] }} />
                </div>
                <div className="theme-card-meta">
                  <span className="theme-opt-name">{isAr ? th.nameAr : th.nameEn}</span>
                  <span className="theme-opt-desc">{isAr ? th.descAr : th.descEn}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const roots = new WeakMap<HTMLElement, Root>();

getWin().EEMPAccountPanel = {
  mount(el: HTMLElement, props: AccountPanelProps) {
    let root = roots.get(el);
    if (!root) {
      root = createRoot(el);
      roots.set(el, root);
    }
    root.render(<AccountControlPanel {...props} />);
  },
  unmount(el: HTMLElement) {
    const root = roots.get(el);
    if (root) {
      root.unmount();
      roots.delete(el);
    }
  },
};

window.dispatchEvent(new CustomEvent('eemp-account-panel-ready'));
