import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';

export interface BrandExportDeliverable {
  milestoneCode?: string;
  title?: string;
  status?: string;
  version?: string;
}

export interface BrandExportProps {
  lang?: 'ar' | 'en';
  tenant?: {
    slug?: string;
    name?: string;
    specialty?: string;
    tagline?: string;
    primaryCity?: string;
    secondaryCity?: string;
    accentColor?: string;
    eempOrgId?: string;
  };
  deliverables?: BrandExportDeliverable[];
}

interface PaletteConfig {
  id: string;
  labelAr: string;
  labelEn: string;
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  border: string;
}

const EXPORT_PALETTES: Record<string, PaletteConfig> = {
  editorial: {
    id: 'editorial',
    labelAr: 'التحريري الفاتح',
    labelEn: 'Editorial Light',
    bg: '#FFFFFF',
    surface: '#E8E4E1',
    ink: '#221F20',
    muted: '#696264',
    accent: '#221F20',
    border: '#D1CAC5',
  },
  dark: {
    id: 'dark',
    labelAr: 'الداكن الأوبسيديان',
    labelEn: 'Dark Obsidian',
    bg: '#141213',
    surface: '#231F21',
    ink: '#EDE6E2',
    muted: '#ABA29D',
    accent: '#EDE6E2',
    border: '#3A3437',
  },
  transparent: {
    id: 'transparent',
    labelAr: 'الشفاف الزجاجي',
    labelEn: 'Transparent Glass',
    bg: '#E8EFF6',
    surface: '#F4F7FB',
    ink: '#161F2C',
    muted: '#4E5D70',
    accent: '#1E3A5F',
    border: '#C5D3E3',
  },
  sand: {
    id: 'sand',
    labelAr: 'رمال الأتيليه',
    labelEn: 'Atelier Sand',
    bg: '#F5EFE6',
    surface: '#EAE0D2',
    ink: '#291F1A',
    muted: '#6E5E54',
    accent: '#5C3A28',
    border: '#D5C6B3',
  },
  cobalt: {
    id: 'cobalt',
    labelAr: 'أزرق منتصف الليل',
    labelEn: 'Midnight Blueprint',
    bg: '#0C1424',
    surface: '#152238',
    ink: '#EEF3FA',
    muted: '#9FB1C8',
    accent: '#7FB2F0',
    border: '#263B5E',
  },
};

interface WindowWithTheme extends Window {
  EEMP_THEME?: { getTheme: () => string };
  EEMP_I18N?: { getLang: () => 'ar' | 'en' };
  EEMPBrandExport?: {
    mount: (el: HTMLElement, props: BrandExportProps) => void;
    unmount: (el: HTMLElement) => void;
  };
}

function safeHex(val: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim().toUpperCase() : fallback;
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function monogramFromName(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (name.trim().slice(0, 2) || 'EE').toUpperCase();
}

function buildLogoSvg(name: string, specialty: string, fg: string, bg: string, accent: string): string {
  const mono = escapeXml(monogramFromName(name));
  const safeName = escapeXml(name || 'EEMP Brand Studio');
  const safeSpec = escapeXml((specialty || 'Brand Identity & EEMP System').slice(0, 68));
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 420" width="1200" height="420">`,
    `  <g id="background">`,
    bg === 'transparent'
      ? `    <rect width="1200" height="420" fill="none"/>`
      : `    <rect width="1200" height="420" fill="${bg}"/>`,
    `  </g>`,
    `  <g id="monogram">`,
    `    <rect x="72" y="100" width="220" height="220" rx="8" fill="${accent}"/>`,
    `    <rect x="86" y="114" width="192" height="192" rx="4" fill="none" stroke="${bg === 'transparent' ? '#FFFFFF' : bg}" stroke-opacity="0.35" stroke-width="2"/>`,
    `    <text x="182" y="232" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="86" font-weight="400" fill="${bg === 'transparent' ? '#FFFFFF' : bg}">${mono}</text>`,
    `  </g>`,
    `  <g id="wordmark">`,
    `    <text x="342" y="196" font-family="Georgia, 'Times New Roman', serif" font-size="68" font-weight="400" fill="${fg}">${safeName}</text>`,
    `    <line x1="342" y1="226" x2="1120" y2="226" stroke="${fg}" stroke-opacity="0.28" stroke-width="1.5"/>`,
    `    <text x="342" y="268" font-family="'Helvetica Neue', Arial, sans-serif" font-size="22" letter-spacing="2" fill="${fg}" fill-opacity="0.72">${safeSpec}</text>`,
    `  </g>`,
    `</svg>`,
  ].join('\n');
}

function buildCssTokens(
  brandName: string,
  pal: PaletteConfig,
  accentColor: string,
  slug: string
): string {
  return [
    `/* ${brandName} — Brand Theme CSS Tokens (${pal.labelEn}) */`,
    `:root, [data-brand="${slug}"] {`,
    `  --brand-ground: ${pal.bg};`,
    `  --brand-surface: ${pal.surface};`,
    `  --brand-ink: ${pal.ink};`,
    `  --brand-ink-muted: ${pal.muted};`,
    `  --brand-accent: ${accentColor};`,
    `  --brand-border: ${pal.border};`,
    `  --brand-font-display-ar: 'Noto Naskh Arabic', Georgia, serif;`,
    `  --brand-font-sans-ar: 'IBM Plex Sans Arabic', system-ui, sans-serif;`,
    `  --brand-font-display-en: 'Newsreader', Georgia, serif;`,
    `  --brand-font-sans-en: 'Instrument Sans', system-ui, sans-serif;`,
    `}`,
    '',
  ].join('\n');
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let drawn = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + drawn * lineHeight);
      drawn++;
      line = words[i];
      if (drawn >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line && drawn < maxLines) {
    ctx.fillText(line, x, y + drawn * lineHeight);
  }
}

function renderBrandSheetCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    brandName: string;
    specialty: string;
    tagline: string;
    accentColor: string;
    pal: PaletteConfig;
    eempOrgId: string;
    cities: string;
    deliverables: BrandExportDeliverable[];
    page: 1 | 2;
    isAr: boolean;
  }
) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { brandName, specialty, tagline, accentColor, pal, eempOrgId, cities, deliverables, page, isAr } = opts;
  const serifFont = isAr ? "'Noto Naskh Arabic', Georgia, serif" : "'Newsreader', Georgia, serif";
  const sansFont = isAr ? "'IBM Plex Sans Arabic', sans-serif" : "'Instrument Sans', sans-serif";

  // Background
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid lines
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = Math.max(1, W / 1600);
  ctx.strokeRect(W * 0.04, H * 0.06, W * 0.92, H * 0.88);

  // Header strip
  ctx.fillStyle = pal.muted;
  ctx.font = `600 ${Math.round(W * 0.013)}px ${sansFont}`;
  ctx.textAlign = 'left';
  ctx.fillText(`EEMP BRAND KIT · ${pal.labelEn.toUpperCase()}`, W * 0.065, H * 0.115);
  ctx.textAlign = 'right';
  ctx.fillText(
    page === 1
      ? `${cities} · ${eempOrgId || 'EEMP-READY'}`
      : `SHEET 02 / 02 · DELIVERABLES & TOKENS`,
    W * 0.935,
    H * 0.115
  );

  ctx.beginPath();
  ctx.moveTo(W * 0.065, H * 0.14);
  ctx.lineTo(W * 0.935, H * 0.14);
  ctx.stroke();

  if (page === 1) {
    // Monogram mark
    const mSize = Math.round(W * 0.125);
    const mX = W * 0.065;
    const mY = H * 0.2;
    ctx.fillStyle = accentColor;
    ctx.fillRect(mX, mY, mSize, mSize);
    ctx.fillStyle = pal.bg;
    ctx.font = `400 ${Math.round(mSize * 0.44)}px ${serifFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(monogramFromName(brandName), mX + mSize / 2, mY + mSize * 0.54);
    ctx.textBaseline = 'alphabetic';

    // Brand Title & Tagline
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.ink;
    ctx.font = `400 ${Math.round(W * 0.048)}px ${serifFont}`;
    ctx.fillText(brandName.slice(0, 34), mX + mSize + W * 0.035, mY + mSize * 0.42);

    ctx.fillStyle = pal.muted;
    ctx.font = `500 ${Math.round(W * 0.016)}px ${sansFont}`;
    wrapCanvasText(ctx, specialty, mX + mSize + W * 0.035, mY + mSize * 0.72, W * 0.62, W * 0.024, 2);

    ctx.fillStyle = pal.ink;
    ctx.font = `300 ${Math.round(W * 0.019)}px ${serifFont}`;
    wrapCanvasText(ctx, tagline, W * 0.065, H * 0.49, W * 0.84, W * 0.028, 2);

    // Color Swatches Row
    const swatches = [
      { label: 'GROUND', hex: pal.bg },
      { label: 'SURFACE', hex: pal.surface },
      { label: 'INK', hex: pal.ink },
      { label: 'MUTED', hex: pal.muted },
      { label: 'BRAND ACCENT', hex: accentColor },
    ];
    const swGap = W * 0.018;
    const swW = (W * 0.87 - swGap * (swatches.length - 1)) / swatches.length;
    const swY = H * 0.6;
    const swH = H * 0.19;

    swatches.forEach((sw, idx) => {
      const sx = W * 0.065 + idx * (swW + swGap);
      ctx.fillStyle = sw.hex;
      ctx.fillRect(sx, swY, swW, swH);
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(sx, swY, swW, swH);

      ctx.fillStyle = pal.ink;
      ctx.font = `600 ${Math.round(W * 0.0115)}px ${sansFont}`;
      ctx.textAlign = 'left';
      ctx.fillText(sw.label, sx, swY + swH + H * 0.042);

      ctx.fillStyle = pal.muted;
      ctx.font = `400 ${Math.round(W * 0.011)}px monospace`;
      ctx.fillText(sw.hex.toUpperCase(), sx, swY + swH + H * 0.072);
    });
  } else {
    // Page 2: Typography Specimen & Approved Milestones
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.ink;
    ctx.font = `600 ${Math.round(W * 0.015)}px ${sansFont}`;
    ctx.fillText('TYPOGRAPHY & BILINGUAL SYSTEM', W * 0.065, H * 0.22);

    ctx.fillStyle = pal.surface;
    ctx.fillRect(W * 0.065, H * 0.25, W * 0.4, H * 0.27);
    ctx.strokeStyle = pal.border;
    ctx.strokeRect(W * 0.065, H * 0.25, W * 0.4, H * 0.27);

    ctx.fillStyle = pal.ink;
    ctx.font = `400 ${Math.round(W * 0.046)}px ${serifFont}`;
    ctx.fillText('Aa أبجد', W * 0.09, H * 0.37);
    ctx.fillStyle = pal.muted;
    ctx.font = `500 ${Math.round(W * 0.013)}px ${sansFont}`;
    ctx.fillText('Noto Naskh Arabic · Newsreader Display', W * 0.09, H * 0.43);
    ctx.fillText('IBM Plex Sans Arabic · Instrument Sans UI', W * 0.09, H * 0.475);

    // Deliverables Ledger on right
    ctx.fillStyle = pal.ink;
    ctx.font = `600 ${Math.round(W * 0.015)}px ${sansFont}`;
    ctx.fillText('PORTAL MILESTONES & DELIVERABLES', W * 0.51, H * 0.22);

    const list = deliverables.length
      ? deliverables.slice(0, 6)
      : [
          { milestoneCode: 'M1', title: 'Brand Positioning & Verbal Architecture', status: 'approved', version: 'v2.0' },
          { milestoneCode: 'M2', title: 'Visual Identity & Multi-Theme Tokens', status: 'in_review', version: 'v1.4' },
          { milestoneCode: 'M3', title: 'EEMP Campaign & Launch Asset Kit', status: 'in_progress', version: 'v1.1' },
        ];

    list.forEach((d, idx) => {
      const ry = H * 0.29 + idx * H * 0.095;
      ctx.fillStyle = pal.surface;
      ctx.fillRect(W * 0.51, ry - H * 0.038, W * 0.425, H * 0.074);
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(W * 0.51, ry - H * 0.038, W * 0.425, H * 0.074);

      ctx.fillStyle = accentColor;
      ctx.font = `700 ${Math.round(W * 0.012)}px monospace`;
      ctx.fillText(`${d.milestoneCode || `M${idx + 1}`}`, W * 0.525, ry + H * 0.008);

      ctx.fillStyle = pal.ink;
      ctx.font = `500 ${Math.round(W * 0.013)}px ${sansFont}`;
      ctx.fillText(String(d.title || '').slice(0, 36), W * 0.575, ry + H * 0.008);

      ctx.textAlign = 'right';
      ctx.fillStyle = pal.muted;
      ctx.font = `600 ${Math.round(W * 0.0105)}px monospace`;
      ctx.fillText(`${String(d.status || '').toUpperCase()} · ${d.version || 'v1.0'}`, W * 0.92, ry + H * 0.008);
      ctx.textAlign = 'left';
    });

    // Bottom EEMP metadata bar
    ctx.fillStyle = pal.muted;
    ctx.font = `400 ${Math.round(W * 0.012)}px monospace`;
    ctx.fillText(
      `Generated by EEMP Brand Studio · Theme: ${pal.id} · Accent: ${accentColor} · ${new Date().toISOString().slice(0, 10)}`,
      W * 0.065,
      H * 0.895
    );
  }
}

function renderMonogramPngCanvas(brandName: string, accentColor: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 1024, 1024);
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(96, 96, 832, 832, 48);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(140, 140, 744, 744, 28);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `400 340px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(monogramFromName(brandName), 512, 540);
  }
  return canvas;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function BrandExportStudio({ lang: initialLang, tenant, deliverables = [] }: BrandExportProps) {
  const win = window as unknown as WindowWithTheme;
  const [lang, setLang] = useState<'ar' | 'en'>(initialLang || win.EEMP_I18N?.getLang() || 'ar');
  const [themeId, setThemeId] = useState<string>(win.EEMP_THEME?.getTheme() || 'editorial');
  const isAr = lang === 'ar';

  const [brandName, setBrandName] = useState(tenant?.name || 'EEMP Brand Studio');
  const [specialty, setSpecialty] = useState(
    tenant?.specialty || 'Flagship Brand Systems, Spatial Identity & EEMP Growth'
  );
  const [tagline, setTagline] = useState(
    tenant?.tagline || 'End-to-end brand craft wired directly into EEMP campaigns and attribution.'
  );
  const [accentColor, setAccentColor] = useState(safeHex(tenant?.accentColor || '#221F20', '#221F20'));
  const [previewPage, setPreviewPage] = useState<1 | 2>(1);
  const [busyFormat, setBusyFormat] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (tenant?.name) setBrandName(tenant.name);
    if (tenant?.specialty) setSpecialty(tenant.specialty);
    if (tenant?.tagline) setTagline(tenant.tagline);
    if (tenant?.accentColor) setAccentColor(safeHex(tenant.accentColor, '#221F20'));
  }, [tenant?.name, tenant?.specialty, tenant?.tagline, tenant?.accentColor]);

  useEffect(() => {
    const onLang = (e: Event) => {
      const next = (e as CustomEvent<{ lang?: 'ar' | 'en' }>).detail?.lang;
      if (next === 'ar' || next === 'en') setLang(next);
    };
    const onTheme = (e: Event) => {
      const next = (e as CustomEvent<{ theme?: string }>).detail?.theme;
      if (next && EXPORT_PALETTES[next]) setThemeId(next);
    };
    window.addEventListener('eemp-lang-change', onLang);
    window.addEventListener('eemp-theme-change', onTheme);
    return () => {
      window.removeEventListener('eemp-lang-change', onLang);
      window.removeEventListener('eemp-theme-change', onTheme);
    };
  }, []);

  const pal = useMemo(() => EXPORT_PALETTES[themeId] || EXPORT_PALETTES.editorial, [themeId]);
  const slug = useMemo(
    () =>
      (tenant?.slug || brandName)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'eemp-brand-kit',
    [tenant?.slug, brandName]
  );
  const cities = `${tenant?.primaryCity || 'Montreal'} / ${tenant?.secondaryCity || 'Milan'}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 1600;
    canvas.height = 900;
    renderBrandSheetCanvas(canvas, {
      brandName,
      specialty,
      tagline,
      accentColor,
      pal,
      eempOrgId: tenant?.eempOrgId || '',
      cities,
      deliverables,
      page: previewPage,
      isAr,
    });
  }, [brandName, specialty, tagline, accentColor, pal, tenant?.eempOrgId, cities, deliverables, previewPage, isAr]);

  function makeHiResPageDataUrl(page: 1 | 2): string {
    const c = document.createElement('canvas');
    c.width = 2400;
    c.height = 1350;
    renderBrandSheetCanvas(c, {
      brandName,
      specialty,
      tagline,
      accentColor,
      pal,
      eempOrgId: tenant?.eempOrgId || '',
      cities,
      deliverables,
      page,
      isAr,
    });
    return c.toDataURL('image/png');
  }

  function buildPdfBlob(): Blob {
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [1200, 675] });
    const p1 = makeHiResPageDataUrl(1);
    const p2 = makeHiResPageDataUrl(2);
    pdf.addImage(p1, 'PNG', 0, 0, 1200, 675);
    pdf.addPage([1200, 675], 'landscape');
    pdf.addImage(p2, 'PNG', 0, 0, 1200, 675);
    return pdf.output('blob');
  }

  function buildTokensJson(): string {
    return JSON.stringify(
      {
        brand: {
          name: brandName,
          slug,
          specialty,
          tagline,
          cities,
          eempOrgId: tenant?.eempOrgId || '',
        },
        themeTemplate: pal.id,
        colors: {
          ground: pal.bg,
          surface: pal.surface,
          ink: pal.ink,
          muted: pal.muted,
          accent: accentColor,
          border: pal.border,
        },
        typography: {
          arabicDisplay: 'Noto Naskh Arabic',
          arabicUi: 'IBM Plex Sans Arabic',
          latinDisplay: 'Newsreader',
          latinUi: 'Instrument Sans',
        },
        deliverables: deliverables.map((d) => ({
          milestone: d.milestoneCode || '',
          title: d.title || '',
          status: d.status || '',
          version: d.version || 'v1.0',
        })),
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
  }

  async function handleExport(format: 'zip' | 'pdf' | 'png' | 'monogram' | 'svg' | 'json' | 'css') {
    setBusyFormat(format);
    setStatusMsg('');
    try {
      if (format === 'png') {
        const dataUrl = makeHiResPageDataUrl(previewPage);
        const res = await fetch(dataUrl);
        triggerDownload(await res.blob(), `${slug}-brand-board-p${previewPage}.png`);
        setStatusMsg(isAr ? 'تم تصدير لوحة الهوية بدقة 2400×1350 بصيغة PNG.' : 'Exported 2400×1350 Brand Board PNG.');
      } else if (format === 'monogram') {
        const monoCanvas = renderMonogramPngCanvas(brandName, accentColor);
        const blob = await new Promise<Blob | null>((r) => monoCanvas.toBlob(r, 'image/png'));
        if (blob) triggerDownload(blob, `${slug}-monogram-transparent.png`);
        setStatusMsg(isAr ? 'تم تصدير شعار المونوغرام الشفاف بدقة 1024×1024 PNG.' : 'Exported transparent 1024×1024 Monogram PNG.');
      } else if (format === 'svg') {
        const svg = buildLogoSvg(brandName, specialty, pal.ink, pal.bg, accentColor);
        triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${slug}-logo.svg`);
        setStatusMsg(isAr ? 'تم تصدير الشعار المتجه القابل للتعديل بصيغة SVG.' : 'Exported editable vector logo SVG.');
      } else if (format === 'json') {
        triggerDownload(
          new Blob([buildTokensJson()], { type: 'application/json;charset=utf-8' }),
          `${slug}-design-tokens.json`
        );
        setStatusMsg(isAr ? 'تم تصدير ملف رموز التصميم JSON.' : 'Exported Design Tokens JSON.');
      } else if (format === 'css') {
        const css = buildCssTokens(brandName, pal, accentColor, slug);
        triggerDownload(new Blob([css], { type: 'text/css;charset=utf-8' }), `${slug}-theme.css`);
        setStatusMsg(isAr ? 'تم تصدير ملف متغيرات CSS للسمة.' : 'Exported Brand Theme CSS stylesheet.');
      } else if (format === 'pdf') {
        const pdfBlob = buildPdfBlob();
        triggerDownload(pdfBlob, `${slug}-brand-guidelines.pdf`);
        setStatusMsg(isAr ? 'تم تصدير دليل الهوية متعدد الصفحات بصيغة PDF.' : 'Exported multi-page Brand Guidelines PDF.');
      } else if (format === 'zip') {
        const zip = new JSZip();
        const root = zip.folder(`${slug}-brand-kit`) || zip;

        // 1. Multi-page Brand Guidelines PDF
        root.file('brand-guidelines.pdf', buildPdfBlob());

        // 2. High-res Brand Boards (PNG)
        const p1Base64 = makeHiResPageDataUrl(1).split(',')[1];
        const p2Base64 = makeHiResPageDataUrl(2).split(',')[1];
        root.file('brand-board-cover.png', p1Base64, { base64: true });
        root.file('brand-board-system.png', p2Base64, { base64: true });

        // 3. Transparent Monogram PNG
        const monoBase64 = renderMonogramPngCanvas(brandName, accentColor)
          .toDataURL('image/png')
          .split(',')[1];
        root.file('logo-monogram-transparent.png', monoBase64, { base64: true });

        // 4. Vector SVGs (light, dark, transparent)
        root.file('logo-primary.svg', buildLogoSvg(brandName, specialty, pal.ink, pal.bg, accentColor));
        root.file('logo-dark.svg', buildLogoSvg(brandName, specialty, '#EDE6E2', '#141213', accentColor));
        root.file('logo-transparent.svg', buildLogoSvg(brandName, specialty, pal.ink, 'transparent', accentColor));

        // 5. Design Tokens JSON & CSS
        root.file('design-tokens.json', buildTokensJson());
        root.file('brand-theme.css', buildCssTokens(brandName, pal, accentColor, slug));

        // 6. Bilingual README
        root.file(
          'README.txt',
          [
            `${brandName} — Brand Kit Package (EEMP Brand Studio)`,
            `Theme Template: ${pal.labelEn} (${pal.labelAr})`,
            `Accent Color: ${accentColor}`,
            `Included files:`,
            `- brand-guidelines.pdf (2-page high-DPI brand sheet)`,
            `- brand-board-cover.png & brand-board-system.png (2400x1350 PNG)`,
            `- logo-monogram-transparent.png (1024x1024 transparent PNG)`,
            `- logo-primary.svg, logo-dark.svg, logo-transparent.svg`,
            `- design-tokens.json & brand-theme.css`,
          ].join('\n')
        );

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        triggerDownload(zipBlob, `${slug}-brand-kit.zip`);
        setStatusMsg(
          isAr
            ? 'تم إنشاء وتحميل حزمة العلامة التجارية الكاملة (.zip) متضمنة PDF و PNG و SVG و JSON و CSS.'
            : 'Exported complete Brand Kit archive (.zip) containing PDF, PNGs, SVGs, JSON tokens & CSS.'
        );
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusyFormat('');
    }
  }

  return (
    <div className="bx-card">
      <div className="pl-card-head">
        <div>
          <h2 className="disp pl-card-title">
            {isAr ? 'استوديو تصدير العلامة التجارية (.zip · .pdf · .png · .svg)' : 'Brand Kit Export Studio (.zip · .pdf · .png · .svg)'}
          </h2>
          <p className="est-note" style={{ marginTop: 6 }}>
            {isAr
              ? 'صدّر حزمة الهوية الكاملة مع دليل العلامة التجارية والشعارات المتجهة والصور عالية الدقة وملفات السمات بضغطة واحدة.'
              : 'Export a complete multi-format brand kit including guidelines PDF, high-res PNG boards, transparent monogram, editable SVGs, and CSS/JSON design tokens.'}
          </p>
        </div>
        <div className="est-seg" role="group" aria-label={isAr ? 'معاينة الصفحة' : 'Preview sheet'}>
          <button
            type="button"
            className={`est-seg-btn ${previewPage === 1 ? 'is-on' : ''}`}
            onClick={() => setPreviewPage(1)}
          >
            {isAr ? 'صفحة 01 · الهوية والألوان' : 'Sheet 01 · Identity'}
          </button>
          <button
            type="button"
            className={`est-seg-btn ${previewPage === 2 ? 'is-on' : ''}`}
            onClick={() => setPreviewPage(2)}
          >
            {isAr ? 'صفحة 02 · الخطوط والمراحل' : 'Sheet 02 · System'}
          </button>
        </div>
      </div>

      <div className="bx-grid">
        {/* Live Canvas Brand Board Preview */}
        <div className="cp-shell">
          <div className="bx-canvas-wrap">
            <canvas ref={canvasRef} aria-label={isAr ? 'معاينة لوحة العلامة التجارية' : 'Brand board preview'} />
          </div>

          <div className="pl-form-2">
            <label className="ba-field">
              <span className="cap">{isAr ? 'اسم العلامة في التصدير' : 'Brand name'}</span>
              <input
                className="ba-in"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                maxLength={100}
              />
            </label>
            <label className="ba-field">
              <span className="cap">{isAr ? 'قالب سمة التصدير' : 'Export theme template'}</span>
              <select
                className="pl-select"
                value={themeId}
                onChange={(e) => setThemeId(e.target.value)}
              >
                {Object.values(EXPORT_PALETTES).map((p) => (
                  <option key={p.id} value={p.id}>
                    {isAr ? `${p.labelAr} (${p.labelEn})` : p.labelEn}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="pl-form-2">
            <label className="ba-field">
              <span className="cap">{isAr ? 'التخصص' : 'Specialty'}</span>
              <input
                className="ba-in"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                maxLength={160}
              />
            </label>
            <label className="ba-field">
              <span className="cap">{isAr ? 'اللون المميز للعلامة' : 'Brand accent ink'}</span>
              <div className="pl-color-wrap">
                <input
                  type="color"
                  className="pl-color-in"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value.toUpperCase())}
                />
                <span className="cap-r num">{accentColor}</span>
              </div>
            </label>
          </div>
        </div>

        {/* Download Formats Grid */}
        <div className="cp-shell">
          <button
            type="button"
            className="bx-format-btn is-primary"
            disabled={!!busyFormat}
            onClick={() => handleExport('zip')}
          >
            <span className="cap">
              {busyFormat === 'zip'
                ? isAr
                  ? 'جارٍ حزم ملف ZIP…'
                  : 'Packaging ZIP Archive…'
                : isAr
                  ? 'تحميل حزمة العلامة الكاملة (.ZIP)'
                  : 'Download Complete Brand Kit (.ZIP)'}
            </span>
            <span className="bx-format-sub">
              {isAr
                ? 'يشمل PDF + لوحتي PNG + مونوغرام شفاف + 3 ملفات SVG + رموز JSON و CSS'
                : 'Bundles 2-page PDF + 2400px PNGs + transparent icon + 3 SVGs + JSON & CSS tokens'}
            </span>
          </button>

          <div className="bx-format-grid">
            <button
              type="button"
              className="bx-format-btn"
              disabled={!!busyFormat}
              onClick={() => handleExport('pdf')}
            >
              <span className="cap">{isAr ? 'دليل الهوية (.PDF)' : 'Brand Guidelines (.PDF)'}</span>
              <span className="bx-format-sub">
                {isAr ? 'ملف PDF عالي الدقة من صفحتين جاهز للطباعة' : '2-page print-ready retina landscape PDF'}
              </span>
            </button>

            <button
              type="button"
              className="bx-format-btn"
              disabled={!!busyFormat}
              onClick={() => handleExport('png')}
            >
              <span className="cap">{isAr ? 'لوحة الهوية (.PNG)' : 'Brand Board (.PNG)'}</span>
              <span className="bx-format-sub">
                {isAr ? 'صورة PNG بدقة 2400×1350 للصفحة المعروضة' : '2400×1350 high-resolution sheet PNG'}
              </span>
            </button>

            <button
              type="button"
              className="bx-format-btn"
              disabled={!!busyFormat}
              onClick={() => handleExport('monogram')}
            >
              <span className="cap">{isAr ? 'أيقونة شفافة (.PNG)' : 'Transparent Mark (.PNG)'}</span>
              <span className="bx-format-sub">
                {isAr ? 'شعار مونوغرام 1024×1024 بخلفية شفافة' : '1024×1024 transparent background monogram'}
              </span>
            </button>

            <button
              type="button"
              className="bx-format-btn"
              disabled={!!busyFormat}
              onClick={() => handleExport('svg')}
            >
              <span className="cap">{isAr ? 'شعار متجه (.SVG)' : 'Vector Wordmark (.SVG)'}</span>
              <span className="bx-format-sub">
                {isAr ? 'ملف SVG متعدد الطبقات قابل للتعديل' : 'Layered editable vector wordmark & mark'}
              </span>
            </button>

            <button
              type="button"
              className="bx-format-btn"
              disabled={!!busyFormat}
              onClick={() => handleExport('json')}
            >
              <span className="cap">{isAr ? 'رموز التصميم (.JSON)' : 'Design Tokens (.JSON)'}</span>
              <span className="bx-format-sub">
                {isAr ? 'الألوان والخطوط وبيانات EEMP والمراحل' : 'Palette, typography, EEMP & milestones JSON'}
              </span>
            </button>

            <button
              type="button"
              className="bx-format-btn"
              disabled={!!busyFormat}
              onClick={() => handleExport('css')}
            >
              <span className="cap">{isAr ? 'متغيرات القالب (.CSS)' : 'Theme Variables (.CSS)'}</span>
              <span className="bx-format-sub">
                {isAr ? 'ملف CSS جاهز للتضمين في المواقع والتطبيقات' : 'Drop-in CSS custom properties stylesheet'}
              </span>
            </button>
          </div>

          {statusMsg && (
            <div className="pl-msg" role="status">
              {statusMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const roots = new WeakMap<HTMLElement, Root>();

(window as unknown as WindowWithTheme).EEMPBrandExport = {
  mount(el: HTMLElement, props: BrandExportProps) {
    let root = roots.get(el);
    if (!root) {
      root = createRoot(el);
      roots.set(el, root);
    }
    root.render(<BrandExportStudio {...props} />);
  },
  unmount(el: HTMLElement) {
    const root = roots.get(el);
    if (root) {
      root.unmount();
      roots.delete(el);
    }
  },
};

window.dispatchEvent(new CustomEvent('eemp-brand-export-ready'));
