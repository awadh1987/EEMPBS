import React, { useEffect, useMemo, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface ChartTenant {
  id?: string;
  slug: string;
  name: string;
  plan?: string;
  accentColor?: string;
  eempOrgId?: string;
}

export interface ChartBrief {
  id?: string;
  title?: string;
  budgetTier?: string;
  source?: string;
  status?: string;
  createdAt?: string;
}

export interface ChartSyncLog {
  eventType?: string;
  httpStatus?: number;
  createdAt?: string;
}

export interface PlatformChartsProps {
  tenant: ChartTenant;
  tenants: ChartTenant[];
  briefs: ChartBrief[];
  syncLogs: ChartSyncLog[];
  hasLiveTenant: boolean;
  lang?: 'ar' | 'en';
  onSelectTenant?: (tenantId: string) => void;
}

type SourceFilter = 'all' | 'brief_assistant' | 'scope_estimator' | 'inquiry_letter';

interface MonthlyRow {
  key: string;
  month: string;
  fullLabel: string;
  recognizedK: number;
  pipelineK: number;
  totalRevenueK: number;
  avgDealK: number;
  briefsCount: number;
  approvedCount: number;
  syncedCount: number;
  approvalRate: number;
  syncRate: number;
}

interface SourceRow {
  source: string;
  label: string;
  revenueK: number;
  briefs: number;
  conversionRate: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function budgetTierValueK(tier?: string): number {
  const s = (tier || '').toLowerCase();
  if (s.includes('under') || s.includes('65k') && !s.includes('160')) return 48;
  if (s.includes('more') || s.includes('160k or')) return 215;
  return 112;
}

function safeAccentColor(c?: string): string {
  return typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c) ? c : '#221F20';
}

const SOURCE_LABELS: Record<'ar' | 'en', Record<Exclude<SourceFilter, 'all'>, string>> = {
  ar: {
    brief_assistant: 'مساعد الموجز',
    scope_estimator: 'حاسبة النطاق',
    inquiry_letter: 'رسالة التواصل',
  },
  en: {
    brief_assistant: 'Brief Assistant',
    scope_estimator: 'Scope Estimator',
    inquiry_letter: 'Inquiry Letter',
  },
};

const RC_COPY = {
  ar: {
    tenantLabel: 'مساحة العمل',
    liveBriefsNote: (n: number) => `تم دمج ${n} موجز مباشر من Firestore في الفترة النشطة`,
    previewNote: 'دفتر معاينة تجريبي · سجّل الدخول لدمج موجزات Firestore المباشرة',
    allIntake: 'كل القنوات',
    briefAssistant: 'مساعد الموجز',
    estimator: 'حاسبة النطاق',
    inquiry: 'رسالة التواصل',
    m6: '6 أشهر',
    m12: '12 شهراً',
    kpiRecognized: 'الإيرادات المتزامنة مع EEMP',
    kpiVsPrior: (d: string, r: number) => `${d}% مقارنة بالشهر السابق · نافذة ${r} شهراً`,
    kpiPipeline: 'قيمة المشاريع المعتمدة',
    kpiApprovedOf: (a: number, b: number) => `${a} معتمد من أصل ${b} موجز`,
    kpiApprovalRate: 'معدل التحويل: موجز ← معتمد',
    kpiBenchmark: 'معيار الاستوديو: 65.0%',
    kpiSyncRate: 'معدل التحويل: موجز ← مزامنة EEMP',
    kpiSyncedCount: (n: number) => `${n} مشروعاً متزامناً مع EEMP`,
    revKicker: 'دفتر الإيرادات',
    revTitle: 'إيرادات مشاريع المستأجر الشهرية',
    legSynced: 'متزامن مع EEMP ($k)',
    legPipeline: 'مشاريع معتمدة ($k)',
    legAvgDeal: 'متوسط الصفقة ($k)',
    convKicker: 'قمع التحويل',
    convTitle: 'معدلات تحويل الموجزات',
    legApprovedPct: 'نسبة الاعتماد %',
    legSyncedPct: 'نسبة المزامنة %',
    targetLabel: 'الهدف 65%',
    srcTitle: 'التحويل والعائد حسب قناة الاستقبال',
    srcAttribution: (r: number) => `إسناد ${r} شهراً`,
    convShort: 'تحويل',
    ledgerTitle: 'دفتر الأشهر الستة الأخيرة',
    colMonth: 'الشهر',
    colBriefs: 'الموجزات',
    colApproved: 'الاعتماد',
    colSync: 'مزامنة EEMP',
    colRevenue: 'الإيرادات',
    ttCommitted: 'متزامن مع EEMP',
    ttPipeline: 'مشاريع معتمدة',
    ttTotal: 'إجمالي القيمة الشهرية',
    ttAvgDeal: 'متوسط قيمة الصفقة',
    ttBriefs: 'الموجزات المستلمة',
    ttApproved: 'موجز ← معتمد',
    ttSynced: 'موجز ← متزامن',
    ttAttrRev: 'الإيرادات المنسوبة',
    ttConvRate: 'معدل التحويل',
    ttIntakeTotal: 'إجمالي الموجزات',
  },
  en: {
    tenantLabel: 'Tenant',
    liveBriefsNote: (n: number) => `${n} live Firestore briefs folded into active period`,
    previewNote: 'Preview tenant ledger · Sign in to overlay live Firestore briefs',
    allIntake: 'All Intake',
    briefAssistant: 'Brief Assistant',
    estimator: 'Estimator',
    inquiry: 'Inquiry',
    m6: '6M',
    m12: '12M',
    kpiRecognized: 'Recognized & EEMP synced',
    kpiVsPrior: (d: string, r: number) => `${d}% vs prior month · ${r}mo window`,
    kpiPipeline: 'Approved studio pipeline',
    kpiApprovedOf: (a: number, b: number) => `${a} approved of ${b} briefs`,
    kpiApprovalRate: 'Brief → Approved rate',
    kpiBenchmark: 'Studio benchmark: 65.0%',
    kpiSyncRate: 'Brief → EEMP sync rate',
    kpiSyncedCount: (n: number) => `${n} engagements synced to EEMP`,
    revKicker: 'Revenue Ledger',
    revTitle: 'Monthly tenant project revenue',
    legSynced: 'EEMP Synced ($k)',
    legPipeline: 'Approved Pipeline ($k)',
    legAvgDeal: 'Avg. Deal ($k)',
    convKicker: 'Conversion Funnel',
    convTitle: 'Brief conversion rates',
    legApprovedPct: 'Approved %',
    legSyncedPct: 'EEMP Synced %',
    targetLabel: '65% TARGET',
    srcTitle: 'Conversion & yield by intake channel',
    srcAttribution: (r: number) => `${r}M attribution`,
    convShort: 'conv',
    ledgerTitle: 'Trailing 6-month ledger',
    colMonth: 'Month',
    colBriefs: 'Briefs',
    colApproved: 'Approved',
    colSync: 'EEMP Sync',
    colRevenue: 'Revenue',
    ttCommitted: 'Committed & EEMP synced',
    ttPipeline: 'Approved pipeline',
    ttTotal: 'Total monthly value',
    ttAvgDeal: 'Average deal size',
    ttBriefs: 'Briefs received',
    ttApproved: 'Brief → Approved',
    ttSynced: 'Brief → EEMP Synced',
    ttAttrRev: 'Attributed revenue',
    ttConvRate: 'Conversion rate',
    ttIntakeTotal: 'Total intake briefs',
  },
} as const;

const SOURCE_WEIGHTS: Record<Exclude<SourceFilter, 'all'>, { rev: number; convBias: number }> = {
  brief_assistant: { rev: 0.46, convBias: 6 },
  scope_estimator: { rev: 0.34, convBias: 3 },
  inquiry_letter: { rev: 0.2, convBias: -5 },
};

function buildTenantAnalytics(
  tenant: ChartTenant,
  briefs: ChartBrief[],
  monthsCount: 6 | 12,
  sourceFilter: SourceFilter,
  lang: 'ar' | 'en'
): { monthly: MonthlyRow[]; bySource: SourceRow[] } {
  const now = new Date();
  const planMult =
    tenant.plan === 'enterprise' ? 1.55 : tenant.plan === 'starter' ? 0.68 : 1.05;
  const rand = seededRand(hashSeed(`${tenant.slug || 'eemp'}:${tenant.plan || 'growth'}`));

  // Build 12 trailing months so switching between 6M and 12M stays consistent
  const allMonths: MonthlyRow[] = [];
  const monthNames =
    lang === 'ar'
      ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
      : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Track source totals across the visible range
  const sourceAccum: Record<Exclude<SourceFilter, 'all'>, { rev: number; briefs: number; converted: number }> = {
    brief_assistant: { rev: 0, briefs: 0, converted: 0 },
    scope_estimator: { rev: 0, briefs: 0, converted: 0 },
    inquiry_letter: { rev: 0, briefs: 0, converted: 0 },
  };

  for (let offset = 11; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const seasonal = 1 + Math.sin(((11 - offset) / 11) * Math.PI * 1.4 - 0.3) * 0.18;
    const growth = 0.86 + ((11 - offset) / 11) * 0.28;

    const baseTotalBriefs = Math.max(5, Math.round((7 + rand() * 6) * planMult * seasonal));
    const baseApprovalPct = Math.min(88, Math.max(46, Math.round(58 + growth * 11 + (rand() - 0.45) * 14)));
    const baseSyncPct = Math.min(
      baseApprovalPct - 4,
      Math.max(32, Math.round(baseApprovalPct * (0.72 + rand() * 0.16)))
    );

    const sourceMult = sourceFilter === 'all' ? 1 : SOURCE_WEIGHTS[sourceFilter].rev;
    const convShift = sourceFilter === 'all' ? 0 : SOURCE_WEIGHTS[sourceFilter].convBias;

    const briefsCount = Math.max(2, Math.round(baseTotalBriefs * sourceMult));
    const effApproval = Math.min(94, Math.max(30, baseApprovalPct + convShift));
    const effSync = Math.min(effApproval, Math.max(22, baseSyncPct + Math.round(convShift * 0.8)));

    const approvedCount = Math.max(1, Math.round((briefsCount * effApproval) / 100));
    const syncedCount = Math.max(1, Math.min(approvedCount, Math.round((briefsCount * effSync) / 100)));

    const avgUnitK = Math.round((78 + rand() * 44) * (0.9 + planMult * 0.16));
    const recognizedK = Math.round(syncedCount * avgUnitK * 0.72);
    const pipelineK = Math.round(Math.max(1, approvedCount - syncedCount * 0.45) * avgUnitK * 0.48);

    allMonths.push({
      key,
      month: monthNames[d.getMonth()],
      fullLabel: `${monthNames[d.getMonth()]} ${d.getFullYear()}`,
      recognizedK,
      pipelineK,
      totalRevenueK: recognizedK + pipelineK,
      avgDealK: Math.round((recognizedK + pipelineK) / Math.max(1, approvedCount)),
      briefsCount,
      approvedCount,
      syncedCount,
      approvalRate: Math.round((approvedCount / Math.max(1, briefsCount)) * 100),
      syncRate: Math.round((syncedCount / Math.max(1, briefsCount)) * 100),
    });

    if (offset < monthsCount) {
      (['brief_assistant', 'scope_estimator', 'inquiry_letter'] as const).forEach((src) => {
        const w = SOURCE_WEIGHTS[src];
        const sb = Math.max(1, Math.round(baseTotalBriefs * w.rev));
        const sc = Math.min(sb, Math.max(1, Math.round((sb * Math.min(92, baseSyncPct + w.convBias)) / 100)));
        sourceAccum[src].briefs += sb;
        sourceAccum[src].converted += sc;
        sourceAccum[src].rev += Math.round(sc * avgUnitK * 0.75);
      });
    }
  }

  // Fold live Firestore briefs into their matching month (or current month if timestamp missing/recent)
  const monthByKey = new Map(allMonths.map((m) => [m.key, m]));
  const currentMonth = allMonths[allMonths.length - 1];

  briefs.forEach((b) => {
    const src = (b.source || 'brief_assistant') as Exclude<SourceFilter, 'all'>;
    const valK = budgetTierValueK(b.budgetTier);
    const isSynced = b.status === 'synced';
    const isApproved = b.status === 'approved' || isSynced;

    if (sourceAccum[src]) {
      sourceAccum[src].briefs += 1;
      if (isApproved) sourceAccum[src].converted += 1;
      sourceAccum[src].rev += isSynced ? valK : Math.round(valK * 0.45);
    }

    if (sourceFilter !== 'all' && src !== sourceFilter) return;

    let target = currentMonth;
    if (b.createdAt) {
      const dt = new Date(b.createdAt);
      if (!Number.isNaN(dt.getTime())) {
        const k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        target = monthByKey.get(k) || currentMonth;
      }
    }

    target.briefsCount += 1;
    if (isApproved) target.approvedCount += 1;
    if (isSynced) {
      target.syncedCount += 1;
      target.recognizedK += valK;
    } else if (isApproved) {
      target.pipelineK += valK;
    } else {
      target.pipelineK += Math.round(valK * 0.35);
    }
    target.totalRevenueK = target.recognizedK + target.pipelineK;
    target.avgDealK = Math.round(target.totalRevenueK / Math.max(1, target.approvedCount));
    target.approvalRate = Math.min(100, Math.round((target.approvedCount / Math.max(1, target.briefsCount)) * 100));
    target.syncRate = Math.min(100, Math.round((target.syncedCount / Math.max(1, target.briefsCount)) * 100));
  });

  const visibleMonthly = allMonths.slice(12 - monthsCount);
  const bySource: SourceRow[] = (['brief_assistant', 'scope_estimator', 'inquiry_letter'] as const).map((src) => {
    const row = sourceAccum[src];
    return {
      source: src,
      label: SOURCE_LABELS[lang][src],
      revenueK: row.rev,
      briefs: row.briefs,
      conversionRate: Math.round((row.converted / Math.max(1, row.briefs)) * 100),
    };
  });

  return { monthly: visibleMonthly, bySource };
}

function formatMoneyK(val: number): string {
  if (val >= 1000) return `$${(val / 1000).toFixed(2)}M`;
  return `$${val.toLocaleString('en-US')}k`;
}

interface TooltipPayloadEntry {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
  payload?: MonthlyRow & SourceRow;
}

function RevenueTooltip({
  active,
  payload,
  lang,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  lang: 'ar' | 'en';
}) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  const c = RC_COPY[lang];
  return (
    <div className="rc-tooltip">
      <div className="rc-tooltip-title">{row.fullLabel}</div>
      <div className="rc-tooltip-row">
        <span>{c.ttCommitted}</span>
        <strong className="num">{formatMoneyK(row.recognizedK)}</strong>
      </div>
      <div className="rc-tooltip-row">
        <span>{c.ttPipeline}</span>
        <strong className="num">{formatMoneyK(row.pipelineK)}</strong>
      </div>
      <div className="rc-tooltip-row rc-tooltip-sep">
        <span>{c.ttTotal}</span>
        <strong className="num">{formatMoneyK(row.totalRevenueK)}</strong>
      </div>
      <div className="rc-tooltip-row">
        <span>{c.ttAvgDeal}</span>
        <strong className="num">${row.avgDealK}k</strong>
      </div>
    </div>
  );
}

function ConversionTooltip({
  active,
  payload,
  lang,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  lang: 'ar' | 'en';
}) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  const c = RC_COPY[lang];
  return (
    <div className="rc-tooltip">
      <div className="rc-tooltip-title">{row.fullLabel}</div>
      <div className="rc-tooltip-row">
        <span>{c.ttBriefs}</span>
        <strong className="num">{row.briefsCount}</strong>
      </div>
      <div className="rc-tooltip-row">
        <span>{c.ttApproved}</span>
        <strong className="num">
          {row.approvalRate}% ({row.approvedCount})
        </strong>
      </div>
      <div className="rc-tooltip-row">
        <span>{c.ttSynced}</span>
        <strong className="num">
          {row.syncRate}% ({row.syncedCount})
        </strong>
      </div>
    </div>
  );
}

function SourceTooltip({
  active,
  payload,
  lang,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  lang: 'ar' | 'en';
}) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  const c = RC_COPY[lang];
  return (
    <div className="rc-tooltip">
      <div className="rc-tooltip-title">{row.label}</div>
      <div className="rc-tooltip-row">
        <span>{c.ttAttrRev}</span>
        <strong className="num">{formatMoneyK(row.revenueK)}</strong>
      </div>
      <div className="rc-tooltip-row">
        <span>{c.ttConvRate}</span>
        <strong className="num">{row.conversionRate}%</strong>
      </div>
      <div className="rc-tooltip-row">
        <span>{c.ttIntakeTotal}</span>
        <strong className="num">{row.briefs}</strong>
      </div>
    </div>
  );
}

function PlatformAnalyticsDeck({
  tenant,
  tenants,
  briefs,
  hasLiveTenant,
  lang = 'ar',
  onSelectTenant,
}: PlatformChartsProps) {
  const [range, setRange] = useState<6 | 12>(12);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark')
  );
  const c = RC_COPY[lang];

  useEffect(() => {
    const syncTheme = () => setIsDarkTheme(document.documentElement.classList.contains('dark'));
    window.addEventListener('eemp-theme-change', syncTheme);
    return () => window.removeEventListener('eemp-theme-change', syncTheme);
  }, []);

  const rawAccent = safeAccentColor(tenant.accentColor);
  const accent = isDarkTheme && rawAccent.toUpperCase() === '#221F20' ? '#EDE6E2' : rawAccent;
  const gridStroke = isDarkTheme ? 'rgba(237,230,226,0.14)' : 'rgba(34,31,32,0.12)';
  const tickInk = isDarkTheme ? 'rgba(237,230,226,0.72)' : 'rgba(34,31,32,0.64)';
  const tickMuted = isDarkTheme ? 'rgba(237,230,226,0.52)' : 'rgba(34,31,32,0.45)';
  const tickStrong = isDarkTheme ? '#EDE6E2' : '#221F20';
  const cursorFill = isDarkTheme ? 'rgba(237,230,226,0.06)' : 'rgba(34,31,32,0.05)';
  const { monthly, bySource } = useMemo(
    () => buildTenantAnalytics(tenant, briefs, range, sourceFilter, lang),
    [tenant, briefs, range, sourceFilter, lang]
  );

  const totals = useMemo(() => {
    const recognized = monthly.reduce((s, m) => s + m.recognizedK, 0);
    const pipeline = monthly.reduce((s, m) => s + m.pipelineK, 0);
    const totalBriefs = monthly.reduce((s, m) => s + m.briefsCount, 0);
    const totalApproved = monthly.reduce((s, m) => s + m.approvedCount, 0);
    const totalSynced = monthly.reduce((s, m) => s + m.syncedCount, 0);
    const prev = monthly[monthly.length - 2];
    const curr = monthly[monthly.length - 1];
    const momDelta =
      prev && curr && prev.totalRevenueK > 0
        ? Math.round(((curr.totalRevenueK - prev.totalRevenueK) / prev.totalRevenueK) * 100)
        : 0;

    return {
      recognized,
      pipeline,
      totalBriefs,
      totalApproved,
      totalSynced,
      avgApprovalRate: ((totalApproved / Math.max(1, totalBriefs)) * 100).toFixed(1),
      avgSyncRate: ((totalSynced / Math.max(1, totalBriefs)) * 100).toFixed(1),
      momDelta,
    };
  }, [monthly]);

  const recentLedger = monthly.slice(-6).reverse();

  return (
    <div className="rc-deck">
      <div className="rc-toolbar">
        <div className="rc-toolbar-left">
          {tenants.length > 1 && onSelectTenant ? (
            <div className="rc-switcher" role="group" aria-label={c.tenantLabel}>
              <span className="cap-r" style={{ color: 'var(--ink-2)' }}>
                {c.tenantLabel}
              </span>
              {tenants.map((tItem) => {
                const isOn = tItem.id === tenant.id;
                return (
                  <button
                    key={tItem.id || tItem.slug}
                    type="button"
                    className={`est-ctrl-btn${isOn ? ' is-active-dark' : ''}`}
                    onClick={() => tItem.id && onSelectTenant(tItem.id)}
                  >
                    <span
                      className="rc-swatch-inline"
                      style={{ background: safeAccentColor(tItem.accentColor) }}
                      aria-hidden="true"
                    />
                    {tItem.name}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rc-context-note">
              <span className="cap">{tenant.name}</span>
              <span className="cap-r" style={{ color: 'var(--ink-2)' }}>
                {hasLiveTenant ? c.liveBriefsNote(briefs.length) : c.previewNote}
              </span>
            </div>
          )}
        </div>

        <div className="rc-toolbar-right">
          <div className="est-seg" role="group" aria-label={c.allIntake}>
            {(
              [
                ['all', c.allIntake],
                ['brief_assistant', c.briefAssistant],
                ['scope_estimator', c.estimator],
                ['inquiry_letter', c.inquiry],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`est-seg-btn${sourceFilter === val ? ' is-on' : ''}`}
                onClick={() => setSourceFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="est-seg" role="group" aria-label="Timeframe">
            <button
              type="button"
              className={`est-seg-btn${range === 6 ? ' is-on' : ''}`}
              onClick={() => setRange(6)}
            >
              {c.m6}
            </button>
            <button
              type="button"
              className={`est-seg-btn${range === 12 ? ' is-on' : ''}`}
              onClick={() => setRange(12)}
            >
              {c.m12}
            </button>
          </div>
        </div>
      </div>

      <div className="rc-summary-strip">
        <div className="rc-stat">
          <span className="cap-r">{c.kpiRecognized}</span>
          <span className="disp h2 num rc-stat-val">{formatMoneyK(totals.recognized)}</span>
          <span className="cap-r num rc-stat-sub">
            {c.kpiVsPrior(`${totals.momDelta >= 0 ? '+' : ''}${totals.momDelta}`, range)}
          </span>
        </div>
        <div className="rc-stat">
          <span className="cap-r">{c.kpiPipeline}</span>
          <span className="disp h2 num rc-stat-val">{formatMoneyK(totals.pipeline)}</span>
          <span className="cap-r num rc-stat-sub">
            {c.kpiApprovedOf(totals.totalApproved, totals.totalBriefs)}
          </span>
        </div>
        <div className="rc-stat">
          <span className="cap-r">{c.kpiApprovalRate}</span>
          <span className="disp h2 num rc-stat-val">{totals.avgApprovalRate}%</span>
          <span className="cap-r num rc-stat-sub">{c.kpiBenchmark}</span>
        </div>
        <div className="rc-stat">
          <span className="cap-r">{c.kpiSyncRate}</span>
          <span className="disp h2 num rc-stat-val">{totals.avgSyncRate}%</span>
          <span className="cap-r num rc-stat-sub">{c.kpiSyncedCount(totals.totalSynced)}</span>
        </div>
      </div>

      <div className="pl-grid g12">
        <div className="rc-col-7">
          <div className="pl-card">
            <div className="pl-card-head">
              <div>
                <span className="cap paren">{c.revKicker}</span>
                <h2 className="disp pl-card-title" style={{ marginTop: 6 }}>
                  {c.revTitle}
                </h2>
              </div>
              <div className="rc-legend">
                <span className="cap-r">
                  <i className="rc-key" style={{ background: accent }} />
                  {c.legSynced}
                </span>
                <span className="cap-r">
                  <i className="rc-key" style={{ background: '#BEB1A4' }} />
                  {c.legPipeline}
                </span>
                <span className="cap-r">
                  <i className="rc-key is-line" style={{ background: '#7A3E35' }} />
                  {c.legAvgDeal}
                </span>
              </div>
            </div>

            <div className="rc-chart-box" dir="ltr" style={{ height: 310 }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={monthly} margin={{ top: 12, right: 10, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 4" vertical={false} stroke={gridStroke} />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: tickInk, fontSize: 11, fontFamily: 'IBM Plex Sans Arabic, Instrument Sans, sans-serif' }}
                  />
                  <YAxis
                    yAxisId="left"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${v}k`}
                    tick={{ fill: tickInk, fontSize: 11, fontFamily: 'Instrument Sans, sans-serif' }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${v}k`}
                    tick={{ fill: tickMuted, fontSize: 11, fontFamily: 'Instrument Sans, sans-serif' }}
                  />
                  <Tooltip content={<RevenueTooltip lang={lang} />} cursor={{ fill: cursorFill }} />
                  <Bar
                    yAxisId="left"
                    dataKey="recognizedK"
                    name={c.legSynced}
                    stackId="rev"
                    fill={accent}
                    maxBarSize={34}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="pipelineK"
                    name={c.legPipeline}
                    stackId="rev"
                    fill="#BEB1A4"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={34}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="avgDealK"
                    name={c.legAvgDeal}
                    stroke="#7A3E35"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#FFF', stroke: '#7A3E35', strokeWidth: 1.5 }}
                    activeDot={{ r: 5, fill: '#7A3E35' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="rc-col-5">
          <div className="pl-card">
            <div className="pl-card-head">
              <div>
                <span className="cap paren">{c.convKicker}</span>
                <h2 className="disp pl-card-title" style={{ marginTop: 6 }}>
                  {c.convTitle}
                </h2>
              </div>
              <div className="rc-legend">
                <span className="cap-r">
                  <i className="rc-key is-line" style={{ background: accent }} />
                  {c.legApprovedPct}
                </span>
                <span className="cap-r">
                  <i className="rc-key is-line" style={{ background: '#8D6B53' }} />
                  {c.legSyncedPct}
                </span>
              </div>
            </div>

            <div className="rc-chart-box" dir="ltr" style={{ height: 310 }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={monthly} margin={{ top: 12, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="eempConvGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={accent} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={accent} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 4" vertical={false} stroke={gridStroke} />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: tickInk, fontSize: 11, fontFamily: 'IBM Plex Sans Arabic, Instrument Sans, sans-serif' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: tickInk, fontSize: 11, fontFamily: 'Instrument Sans, sans-serif' }}
                  />
                  <Tooltip content={<ConversionTooltip lang={lang} />} />
                  <ReferenceLine
                    y={65}
                    stroke={tickMuted}
                    strokeDasharray="3 4"
                    label={{
                      value: c.targetLabel,
                      position: 'insideTopRight',
                      fill: tickInk,
                      fontSize: 10,
                      fontFamily: 'IBM Plex Sans Arabic, Instrument Sans, sans-serif',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="approvalRate"
                    name={c.legApprovedPct}
                    stroke={accent}
                    strokeWidth={2}
                    fill="url(#eempConvGrad)"
                    activeDot={{ r: 5, fill: accent }}
                  />
                  <Line
                    type="monotone"
                    dataKey="syncRate"
                    name={c.legSyncedPct}
                    stroke="#8D6B53"
                    strokeWidth={2}
                    strokeDasharray="5 3"
                    dot={{ r: 2.5, fill: '#FFF', stroke: '#8D6B53', strokeWidth: 1.5 }}
                    activeDot={{ r: 5, fill: '#8D6B53' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <div className="pl-grid g12" style={{ marginTop: 28 }}>
        <div className="pl-col-6a">
          <div className="pl-card">
            <div className="pl-card-head">
              <h3 className="disp pl-card-title">{c.srcTitle}</h3>
              <span className="cap-r">{c.srcAttribution(range)}</span>
            </div>
            <div className="rc-chart-box" dir="ltr" style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bySource} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 4" horizontal={false} stroke={gridStroke} />
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${v}k`}
                    tick={{ fill: tickInk, fontSize: 11, fontFamily: 'Instrument Sans, sans-serif' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={115}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: tickStrong, fontSize: 11.5, fontFamily: 'IBM Plex Sans Arabic, Instrument Sans, sans-serif' }}
                  />
                  <Tooltip content={<SourceTooltip lang={lang} />} cursor={{ fill: cursorFill }} />
                  <Bar dataKey="revenueK" fill={accent} radius={[0, 3, 3, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="rc-source-meta">
              {bySource.map((s) => (
                <div key={s.source} className="rc-source-item">
                  <span className="cap-r">{s.label}</span>
                  <span className="cap num">
                    {s.conversionRate}% {c.convShort} · {formatMoneyK(s.revenueK)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="pl-col-6b">
          <div className="pl-card">
            <div className="pl-card-head">
              <h3 className="disp pl-card-title">{c.ledgerTitle}</h3>
              <span className="cap-r num">{tenant.eempOrgId || tenant.slug}</span>
            </div>
            <div className="rc-ledger-table">
              <div className="rc-ledger-row is-head">
                <span className="cap-r">{c.colMonth}</span>
                <span className="cap-r num">{c.colBriefs}</span>
                <span className="cap-r num">{c.colApproved}</span>
                <span className="cap-r num">{c.colSync}</span>
                <span className="cap-r num">{c.colRevenue}</span>
              </div>
              {recentLedger.map((r) => (
                <div key={r.key} className="rc-ledger-row">
                  <span className="cap">{r.fullLabel}</span>
                  <span className="cap-r num">{r.briefsCount}</span>
                  <span className="cap-r num">{r.approvalRate}%</span>
                  <span className="cap-r num">{r.syncRate}%</span>
                  <span className="cap num">{formatMoneyK(r.totalRevenueK)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const roots = new WeakMap<HTMLElement, Root>();

export const EEMPCharts = {
  mount(container: HTMLElement, props: PlatformChartsProps) {
    let root = roots.get(container);
    if (!root) {
      root = createRoot(container);
      roots.set(container, root);
    }
    root.render(<PlatformAnalyticsDeck {...props} />);
  },
  unmount(container: HTMLElement) {
    const root = roots.get(container);
    if (root) {
      root.unmount();
      roots.delete(container);
    }
  },
};

declare global {
  interface Window {
    EEMPCharts?: typeof EEMPCharts;
  }
}

window.EEMPCharts = EEMPCharts;
window.dispatchEvent(new CustomEvent('eemp-charts-ready'));
