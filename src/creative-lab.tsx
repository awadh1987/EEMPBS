import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import DOMPurify from 'dompurify';

export type LabLang = 'ar' | 'en';

export interface LabTenant {
  id?: string;
  slug?: string;
  name?: string;
  accentColor?: string;
}

export interface CreativeLabProps {
  lang: LabLang;
  tenant?: LabTenant;
  initialTab?: 'layers' | 'animate' | 'text2video';
}

interface LayerInfo {
  uid: string;
  label: string;
  visible: boolean;
  opacity: number;
  colors: string[];
}

interface TextNodeInfo {
  uid: string;
  label: string;
  value: string;
}

const COPY = {
  ar: {
    tabLayers: '01 طبقات قابلة للتعديل',
    tabAnimate: '02 تحريك صورة إلى فيديو',
    tabTextVideo: '03 توليد فيديو من نص',
    layersKicker: 'نانو بنانا 3 · طبقات متجهة',
    layersTitle: 'إنشاء طبقات رسومية قابلة للتعديل',
    layersDesc:
      'ولّد رسوماً متجهة متعددة الطبقات بصيغة SVG مع تحكم كامل بإخفاء وترتيب الطبقات، تعديل النصوص مباشرة، إعادة تلوين العناصر، وتصدير ملف SVG جاهز للاستخدام.',
    promptLabel: 'وصف التصميم أو الشعار الطبقي',
    promptPlaceholder:
      'مثال: ملصق هوية معمارية أنيق لفندق ساحلي يتضمن طبقة خلفية هندسية، قوس معماري، وعنوان طباعي واضح...',
    refImageLabel: 'صورة مرجعية اختيارية (PNG / JPEG / WebP)',
    refImageChoose: 'إرفاق صورة مرجعية',
    refImageClear: 'إزالة الصورة',
    aspectLabel: 'نسبة الأبعاد',
    generateLayersBtn: 'توليد طبقات SVG قابلة للتعديل',
    generatingLayersBtn: 'جارٍ توليد الطبقات المتجهة…',
    startersLabel: 'أفكار جاهزة للتجربة',
    canvasTitle: 'لوحة المعاينة والتعديل المباشر',
    viewSvg: 'طبقات SVG حية',
    viewPreview: 'معاينة PNG',
    bgPaper: 'ورق',
    bgDark: 'داكن',
    bgGrid: 'شبكة',
    exportSvg: 'تصدير .SVG',
    resetEdits: 'استعادة الأصل',
    layersPanelTitle: 'طبقات الرسم (<g>)',
    noLayersYet:
      'ولّد تصميماً طبقياً أعلاه لعرض الطبقات والتحكم بترتيبها وألوانها ونصوصها مباشرة.',
    showLayer: 'إظهار',
    hideLayer: 'إخفاء',
    moveUp: 'أعلى',
    moveDown: 'أسفل',
    opacityLabel: 'الشفافية',
    colorsTitle: 'الألوان',
    textsTitle: 'النصوص الحية (<text>)',
    noTextsFound: 'لا توجد عناصر نصية قابلة للتعديل في هذا الرسم.',
    animateKicker: 'جيميني أومني فلاش · تحريك الصور',
    animateTitle: 'تحريك صورة ثابتة إلى فيديو سينمائي',
    animateDesc:
      'ارفع صورة فوتوغرافية أو لقطة منتج، وصف حركة الكاميرا والإضاءة، لتوليد مقطع فيديو عالي الدقة بنسبة 16:9 أفقية أو 9:16 عمودية.',
    uploadPhotoLabel: 'ارفع الصورة المراد تحريكها',
    uploadDropHint: 'اختر صورة (PNG أو JPEG أو WebP — بحد أقصى 8 ميجابايت)',
    uploadBtn: 'اختيار صورة من الجهاز',
    changePhotoBtn: 'تغيير الصورة',
    motionPromptLabel: 'توجيه الحركة والإخراج السينمائي',
    motionPromptPlaceholder:
      'مثال: حركة كاميرا بطيئة للأمام مع انعكاس ضوء الفجر الدافئ على السطح الحجري وحركة هواء خفيفة في الخلفية...',
    animateBtn: 'تحريك الصورة إلى فيديو',
    generatingVideoBtn: 'جارٍ إنتاج الفيديو… قد يستغرق دقيقة',
    textVideoKicker: 'جيميني أومني فلاش · فيديو من نص',
    textVideoTitle: 'توليد فيديو إبداعي من وصف نصي',
    textVideoDesc:
      'حوّل فكرة حملتك أو مشهد الهوية البصرية إلى فيلم قصير جاهز للعرض بنسبة أفقية 16:9 أو عمودية 9:16 عبر واجهة Interactions API.',
    textVideoPromptLabel: 'سيناريو المشهد البصري',
    textVideoPromptPlaceholder:
      'مثال: لقطة سينمائية قريبة لقارورة عطر زجاجية فوق رخام دافئ تحت ضوء شمس متسلل من نافذة خشبية، إخراج تحريري هادئ...',
    generateVideoBtn: 'توليد الفيديو',
    ratioLandscape: '16:9 أفقي',
    ratioPortrait: '9:16 عمودي',
    durationLabel: 'المدة',
    resolutionLabel: 'الدقة',
    videoStageTitle: 'مسرح العرض والتصدير',
    videoEmpty: 'سيظهر الفيديو المولّد هنا فور اكتمال المعالجة مع إمكانية التحميل بصيغة MP4.',
    videoGeneratingHint:
      'يعمل نموذج Gemini Omni Flash على إخراج الإطارات والحركة بدقة عالية، يرجى الانتظار قليلاً…',
    downloadMp4: 'تحميل الفيديو (.MP4)',
    errNeedPrompt: 'يرجى كتابة وصف واضح لا يقل عن 3 أحرف.',
    errNeedPhoto: 'يرجى رفع صورة أولاً قبل بدء التحريك.',
    errInvalidFile: 'الملف غير مدعوم. يرجى اختيار صورة بصيغة PNG أو JPEG أو WebP.',
    errTooLarge: 'حجم الصورة يتجاوز الحد الأقصى (8 ميجابايت).',
  },
  en: {
    tabLayers: '01 Editable Layers',
    tabAnimate: '02 Animate Image',
    tabTextVideo: '03 Text to Video',
    layersKicker: 'Nano Banana 3 · Layered SVG',
    layersTitle: 'Create editable vector layers',
    layersDesc:
      'Generate structured multi-layer SVG graphics where you can toggle and reorder <g> layers, edit <text> copy live, restyle colors, and export clean .svg artwork.',
    promptLabel: 'Layered graphic prompt',
    promptPlaceholder:
      'e.g. Minimalist editorial poster for a Mediterranean coastal hotel with geometric arch layers, warm mineral palette, and bold typographic title...',
    refImageLabel: 'Optional reference photo (PNG / JPEG / WebP)',
    refImageChoose: 'Attach reference image',
    refImageClear: 'Remove image',
    aspectLabel: 'Aspect ratio',
    generateLayersBtn: 'Generate editable SVG layers',
    generatingLayersBtn: 'Generating layered SVG…',
    startersLabel: 'Studio starters',
    canvasTitle: 'Live SVG Artboard',
    viewSvg: 'Editable SVG',
    viewPreview: 'PNG Preview',
    bgPaper: 'Paper',
    bgDark: 'Dark',
    bgGrid: 'Grid',
    exportSvg: 'Export .SVG',
    resetEdits: 'Reset edits',
    layersPanelTitle: 'Layers (<g>)',
    noLayersYet:
      'Generate a layered graphic above to inspect, toggle, reorder, recolor, and edit live text layers.',
    showLayer: 'Show',
    hideLayer: 'Hide',
    moveUp: 'Up',
    moveDown: 'Down',
    opacityLabel: 'Opacity',
    colorsTitle: 'Colors',
    textsTitle: 'Live Text (<text>)',
    noTextsFound: 'No editable <text> elements found in this graphic.',
    animateKicker: 'Gemini Omni Flash · Image to Video',
    animateTitle: 'Animate a photo into cinema-grade video',
    animateDesc:
      'Upload a brand photograph or product still and direct camera movement, lighting, and atmosphere in 16:9 landscape or 9:16 portrait.',
    uploadPhotoLabel: 'Source photograph',
    uploadDropHint: 'Choose a PNG, JPEG, or WebP image (up to 8 MB)',
    uploadBtn: 'Upload photo',
    changePhotoBtn: 'Replace photo',
    motionPromptLabel: 'Motion & camera direction',
    motionPromptPlaceholder:
      'e.g. Slow dolly forward as warm morning sunlight glides across travertine stone and gentle breeze moves linen curtains...',
    animateBtn: 'Animate photo into video',
    generatingVideoBtn: 'Rendering video… this may take ~1 min',
    textVideoKicker: 'Gemini Omni Flash · Text to Video',
    textVideoTitle: 'Generate editorial video from text',
    textVideoDesc:
      'Turn a campaign concept or spatial brand story into a high-definition 16:9 landscape or 9:16 portrait film using the Interactions API.',
    textVideoPromptLabel: 'Scene & direction prompt',
    textVideoPromptPlaceholder:
      'e.g. Editorial 35mm film close-up of a sculptural ceramic vessel on warm limestone bathed in golden hour shadows, subtle dust motes...',
    generateVideoBtn: 'Generate video',
    ratioLandscape: '16:9 Landscape',
    ratioPortrait: '9:16 Portrait',
    durationLabel: 'Duration',
    resolutionLabel: 'Resolution',
    videoStageTitle: 'Screening Stage',
    videoEmpty: 'Your rendered film will appear here with instant playback and MP4 download.',
    videoGeneratingHint:
      'Gemini Omni Flash is synthesizing frames and camera motion. Please keep this tab open…',
    downloadMp4: 'Download .MP4',
    errNeedPrompt: 'Please enter a prompt of at least 3 characters.',
    errNeedPhoto: 'Please upload a photo before animating.',
    errInvalidFile: 'Unsupported file type. Please choose a PNG, JPEG, or WebP image.',
    errTooLarge: 'Image exceeds the 8 MB limit.',
  },
} as const;

const LAYER_STARTERS: Record<LabLang, Array<{ label: string; prompt: string }>> = {
  ar: [
    {
      label: 'ملصق معماري',
      prompt:
        'Clean editorial Swiss architectural poster with distinct grouped vector layers: warm alabaster background, deep charcoal geometric arch, terracotta sun circle, and crisp typography reading "EEMP STUDIO 2026".',
    },
    {
      label: 'شعار تغليف فاخر',
      prompt:
        'Luxury apothecary brand crest label in flat layered SVG vectors: cream parchment frame, botanical olive branch motif, fine gold border lines, and central title text "ATELIER SOLARE".',
    },
    {
      label: 'بطاقة حملة رقمية',
      prompt:
        'Minimalist modern marketing campaign banner with clean separate SVG layers: structured grid lines, abstract architectural horizon shapes in espresso and sand, and bold headline "CRAFT & GROWTH".',
    },
  ],
  en: [
    {
      label: 'Architectural Poster',
      prompt:
        'Clean editorial Swiss architectural poster with distinct grouped vector layers: warm alabaster background, deep charcoal geometric arch, terracotta sun circle, and crisp typography reading "EEMP STUDIO 2026".',
    },
    {
      label: 'Packaging Crest',
      prompt:
        'Luxury apothecary brand crest label in flat layered SVG vectors: cream parchment frame, botanical olive branch motif, fine gold border lines, and central title text "ATELIER SOLARE".',
    },
    {
      label: 'Campaign Card',
      prompt:
        'Minimalist modern marketing campaign banner with clean separate SVG layers: structured grid lines, abstract architectural horizon shapes in espresso and sand, and bold headline "CRAFT & GROWTH".',
    },
  ],
};

const ANIMATE_STARTERS: Record<LabLang, Array<{ label: string; prompt: string }>> = {
  ar: [
    {
      label: 'حركة كاميرا بطيئة',
      prompt:
        'Subtle cinematic dolly-in camera movement with shifting warm daylight shadows and gentle natural atmospheric motion.',
    },
    {
      label: 'إضاءة فجرية متحركة',
      prompt:
        'Soft golden-hour sunlight slowly sweeping across the scene with delicate specular highlights and calm editorial pacing.',
    },
    {
      label: 'التفاف معماري ناعم',
      prompt:
        'Smooth subtle parallax orbit revealing depth and surface texture while keeping the primary subject crisp and poised.',
    },
  ],
  en: [
    {
      label: 'Slow Dolly-In',
      prompt:
        'Subtle cinematic dolly-in camera movement with shifting warm daylight shadows and gentle natural atmospheric motion.',
    },
    {
      label: 'Golden Hour Sweep',
      prompt:
        'Soft golden-hour sunlight slowly sweeping across the scene with delicate specular highlights and calm editorial pacing.',
    },
    {
      label: 'Architectural Parallax',
      prompt:
        'Smooth subtle parallax orbit revealing depth and surface texture while keeping the primary subject crisp and poised.',
    },
  ],
};

const TEXT_VIDEO_STARTERS: Record<LabLang, Array<{ label: string; prompt: string }>> = {
  ar: [
    {
      label: 'فيلم هوية فندقية',
      prompt:
        'Editorial 35mm architectural film of sunlight gliding across a travertine courtyard and calm reflecting pool in a Mediterranean boutique hotel, linen curtains swaying gently.',
    },
    {
      label: 'لقطة منتج تحريرية',
      prompt:
        'Minimalist studio commercial film of an amber glass botanical perfume bottle rotating slowly on textured limestone with dramatic warm window shadow stripes.',
    },
    {
      label: 'مشهد عمودي للحملة',
      prompt:
        'Cinematic vertical brand campaign reel showing an artisan hand-glazing matte ceramic vessels in a sunlit Milan workshop, shallow depth of field, tactile warmth.',
    },
  ],
  en: [
    {
      label: 'Hotel Architecture Film',
      prompt:
        'Editorial 35mm architectural film of sunlight gliding across a travertine courtyard and calm reflecting pool in a Mediterranean boutique hotel, linen curtains swaying gently.',
    },
    {
      label: 'Editorial Product Still-Life',
      prompt:
        'Minimalist studio commercial film of an amber glass botanical perfume bottle rotating slowly on textured limestone with dramatic warm window shadow stripes.',
    },
    {
      label: 'Vertical Atelier Reel',
      prompt:
        'Cinematic vertical brand campaign reel showing an artisan hand-glazing matte ceramic vessels in a sunlit Milan workshop, shallow depth of field, tactile warmth.',
    },
  ],
};

function normalizeHexColor(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'none' || trimmed === 'transparent' || trimmed.startsWith('url(')) {
    return null;
  }
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  const rgb = trimmed.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i);
  if (rgb) {
    const hex = [rgb[1], rgb[2], rgb[3]]
      .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0'))
      .join('');
    return `#${hex}`;
  }
  return null;
}

function extractElementColors(el: Element): string[] {
  const found = new Set<string>();
  const inspect = (node: Element) => {
    const fill = normalizeHexColor(node.getAttribute('fill'));
    const stroke = normalizeHexColor(node.getAttribute('stroke'));
    if (fill) found.add(fill);
    if (stroke) found.add(stroke);
    const styleAttr = node.getAttribute('style') || '';
    const fillM = styleAttr.match(/fill\s*:\s*([^;]+)/i);
    const strokeM = styleAttr.match(/stroke\s*:\s*([^;]+)/i);
    const sf = normalizeHexColor(fillM?.[1]);
    const ss = normalizeHexColor(strokeM?.[1]);
    if (sf) found.add(sf);
    if (ss) found.add(ss);
  };
  inspect(el);
  el.querySelectorAll('*').forEach(inspect);
  return Array.from(found).slice(0, 6);
}

function replaceLayerColor(layerEl: Element, fromHex: string, toHex: string): void {
  const target = fromHex.toLowerCase();
  const apply = (node: Element) => {
    const fill = normalizeHexColor(node.getAttribute('fill'));
    if (fill === target) node.setAttribute('fill', toHex);
    const stroke = normalizeHexColor(node.getAttribute('stroke'));
    if (stroke === target) node.setAttribute('stroke', toHex);
    const styleAttr = node.getAttribute('style');
    if (styleAttr) {
      let next = styleAttr;
      next = next.replace(/(fill\s*:\s*)([^;]+)/gi, (m, p1, val) =>
        normalizeHexColor(val) === target ? `${p1}${toHex}` : m
      );
      next = next.replace(/(stroke\s*:\s*)([^;]+)/gi, (m, p1, val) =>
        normalizeHexColor(val) === target ? `${p1}${toHex}` : m
      );
      if (next !== styleAttr) node.setAttribute('style', next);
    }
  };
  apply(layerEl);
  layerEl.querySelectorAll('*').forEach(apply);
}

function readImageFile(
  file: File,
  t: (typeof COPY)[LabLang]
): Promise<{ base64: string; mimeType: string; dataUrl: string; name: string }> {
  return new Promise((resolve, reject) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      reject(new Error(t.errInvalidFile));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error(t.errTooLarge));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const comma = dataUrl.indexOf(',');
      if (comma < 0) {
        reject(new Error(t.errInvalidFile));
        return;
      }
      resolve({
        base64: dataUrl.slice(comma + 1),
        mimeType: file.type,
        dataUrl,
        name: file.name,
      });
    };
    reader.onerror = () => reject(new Error(t.errInvalidFile));
    reader.readAsDataURL(file);
  });
}

function CreativeLabApp({ lang, tenant, initialTab = 'layers' }: CreativeLabProps) {
  const t = COPY[lang] || COPY.ar;
  const [activeTab, setActiveTab] = useState<'layers' | 'animate' | 'text2video'>(initialTab);

  // ---- Editable Layered SVG State ----
  const [svgPrompt, setSvgPrompt] = useState('');
  const [svgAspect, setSvgAspect] = useState<'16:9' | '1:1' | '4:3' | '9:16'>('16:9');
  const [svgRefImg, setSvgRefImg] = useState<{
    base64: string;
    mimeType: string;
    dataUrl: string;
    name: string;
  } | null>(null);
  const [svgLoading, setSvgLoading] = useState(false);
  const [svgError, setSvgError] = useState('');
  const [rawSanitizedSvg, setRawSanitizedSvg] = useState('');
  const [previewPngUrl, setPreviewPngUrl] = useState('');
  const [artboardView, setArtboardView] = useState<'svg' | 'preview'>('svg');
  const [artboardBg, setArtboardBg] = useState<'paper' | 'dark' | 'grid'>('paper');
  const [layers, setLayers] = useState<LayerInfo[]>([]);
  const [textNodes, setTextNodes] = useState<TextNodeInfo[]>([]);

  const svgHostRef = useRef<HTMLDivElement | null>(null);
  const svgRootElRef = useRef<SVGSVGElement | null>(null);
  const layerElMapRef = useRef<Map<string, Element>>(new Map());
  const textElMapRef = useRef<Map<string, Element>>(new Map());

  // ---- Video State (Shared stage, mode-specific inputs) ----
  const [animatePrompt, setAnimatePrompt] = useState('');
  const [animatePhoto, setAnimatePhoto] = useState<{
    base64: string;
    mimeType: string;
    dataUrl: string;
    name: string;
  } | null>(null);
  const [animateAspect, setAnimateAspect] = useState<'16:9' | '9:16'>('16:9');
  const [animateDuration, setAnimateDuration] = useState<'5s' | '8s' | '10s'>('8s');
  const [animateResolution, setAnimateResolution] = useState<'720p' | '1080p'>('720p');
  const [animateLoading, setAnimateLoading] = useState(false);
  const [animateError, setAnimateError] = useState('');
  const [animateVideoUrl, setAnimateVideoUrl] = useState('');

  const [t2vPrompt, setT2vPrompt] = useState('');
  const [t2vAspect, setT2vAspect] = useState<'16:9' | '9:16'>('16:9');
  const [t2vDuration, setT2vDuration] = useState<'5s' | '8s' | '10s'>('8s');
  const [t2vResolution, setT2vResolution] = useState<'720p' | '1080p'>('720p');
  const [t2vLoading, setT2vLoading] = useState(false);
  const [t2vError, setT2vError] = useState('');
  const [t2vVideoUrl, setT2vVideoUrl] = useState('');

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      if (animateVideoUrl) URL.revokeObjectURL(animateVideoUrl);
    };
  }, [animateVideoUrl]);

  useEffect(() => {
    return () => {
      if (t2vVideoUrl) URL.revokeObjectURL(t2vVideoUrl);
    };
  }, [t2vVideoUrl]);

  const syncMetadataFromSvg = useCallback((svgEl: SVGSVGElement) => {
    const nextLayers: LayerInfo[] = [];
    const layerMap = new Map<string, Element>();

    // Find top-level <g> groups; if none exist, wrap direct drawable children into logical groups
    let groups = Array.from(svgEl.children).filter(
      (child) => child.tagName.toLowerCase() === 'g'
    );
    if (groups.length === 0) {
      const drawable = Array.from(svgEl.children).filter((child) => {
        const tag = child.tagName.toLowerCase();
        return !['defs', 'style', 'title', 'desc', 'metadata'].includes(tag);
      });
      drawable.forEach((node, idx) => {
        const g = svgEl.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('id', node.getAttribute('id') || `layer-${idx + 1}`);
        svgEl.insertBefore(g, node);
        g.appendChild(node);
      });
      groups = Array.from(svgEl.children).filter((child) => child.tagName.toLowerCase() === 'g');
    }

    groups.forEach((g, idx) => {
      const uid = g.getAttribute('data-eemp-uid') || `g-${idx}-${Date.now()}`;
      g.setAttribute('data-eemp-uid', uid);
      const rawId = g.getAttribute('id') || g.getAttribute('inkscape:label') || '';
      const cleanLabel = rawId
        ? rawId.replace(/[_-]+/g, ' ').trim()
        : `Layer ${String(idx + 1).padStart(2, '0')}`;
      const visible = g.getAttribute('display') !== 'none';
      const opVal = parseFloat(g.getAttribute('opacity') || '1');
      layerMap.set(uid, g);
      nextLayers.push({
        uid,
        label: cleanLabel,
        visible,
        opacity: Number.isFinite(opVal) ? Math.round(opVal * 100) : 100,
        colors: extractElementColors(g),
      });
    });

    const nextTexts: TextNodeInfo[] = [];
    const textMap = new Map<string, Element>();
    Array.from(svgEl.querySelectorAll('text')).forEach((txtEl, idx) => {
      const uid = txtEl.getAttribute('data-eemp-tuid') || `t-${idx}-${Date.now()}`;
      txtEl.setAttribute('data-eemp-tuid', uid);
      const textVal = (txtEl.textContent || '').trim();
      textMap.set(uid, txtEl);
      nextTexts.push({
        uid,
        label: txtEl.getAttribute('id') || `Text ${String(idx + 1).padStart(2, '0')}`,
        value: textVal,
      });
    });

    layerElMapRef.current = layerMap;
    textElMapRef.current = textMap;
    setLayers(nextLayers);
    setTextNodes(nextTexts);
  }, []);

  const mountSanitizedSvg = useCallback(
    (sanitized: string) => {
      if (!svgHostRef.current || !sanitized) return;
      const parser = new DOMParser();
      const doc = parser.parseFromString(sanitized, 'image/svg+xml');
      const parsedSvg = doc.querySelector('svg');
      if (!parsedSvg) return;

      const imported = document.importNode(parsedSvg, true) as unknown as SVGSVGElement;
      imported.style.width = '100%';
      imported.style.height = 'auto';
      imported.style.maxHeight = '480px';
      imported.style.display = 'block';
      if (!imported.getAttribute('viewBox')) {
        const w = imported.getAttribute('width') || '1024';
        const h = imported.getAttribute('height') || '576';
        imported.setAttribute('viewBox', `0 0 ${parseInt(w, 10) || 1024} ${parseInt(h, 10) || 576}`);
      }

      svgHostRef.current.replaceChildren(imported);
      svgRootElRef.current = imported;
      syncMetadataFromSvg(imported);
    },
    [syncMetadataFromSvg]
  );

  useEffect(() => {
    if (activeTab === 'layers' && artboardView === 'svg' && rawSanitizedSvg) {
      mountSanitizedSvg(rawSanitizedSvg);
    }
  }, [activeTab, artboardView, rawSanitizedSvg, mountSanitizedSvg]);

  const handleGenerateLayers = async () => {
    const trimmed = svgPrompt.trim();
    if (trimmed.length < 3) {
      setSvgError(t.errNeedPrompt);
      return;
    }
    setSvgError('');
    setSvgLoading(true);
    try {
      const res = await fetch('/api/layers/svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          aspectRatio: svgAspect,
          referenceImageBase64: svgRefImg?.base64 || undefined,
          referenceImageMimeType: svgRefImg?.mimeType || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Layered SVG generation failed.');
      }
      const cleanSvg = DOMPurify.sanitize(String(data.svg || ''), {
        USE_PROFILES: { svg: true },
      });
      if (!cleanSvg.includes('<svg')) {
        throw new Error('Returned SVG did not pass sanitization.');
      }
      setRawSanitizedSvg(cleanSvg);
      setPreviewPngUrl(typeof data.previewDataUrl === 'string' ? data.previewDataUrl : '');
      setArtboardView('svg');
      mountSanitizedSvg(cleanSvg);
    } catch (err: unknown) {
      setSvgError(err instanceof Error ? err.message : 'Unable to generate SVG layers.');
    } finally {
      setSvgLoading(false);
    }
  };

  const toggleLayerVisibility = (uid: string) => {
    const el = layerElMapRef.current.get(uid);
    if (!el) return;
    const isHidden = el.getAttribute('display') === 'none';
    if (isHidden) el.removeAttribute('display');
    else el.setAttribute('display', 'none');
    setLayers((prev) =>
      prev.map((l) => (l.uid === uid ? { ...l, visible: isHidden } : l))
    );
  };

  const moveLayer = (uid: string, direction: -1 | 1) => {
    const svgEl = svgRootElRef.current;
    const el = layerElMapRef.current.get(uid);
    if (!svgEl || !el) return;
    const idx = layers.findIndex((l) => l.uid === uid);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= layers.length) return;

    const targetUid = layers[targetIdx].uid;
    const targetEl = layerElMapRef.current.get(targetUid);
    if (!targetEl) return;

    if (direction === -1) {
      svgEl.insertBefore(el, targetEl);
    } else {
      svgEl.insertBefore(el, targetEl.nextSibling);
    }

    setLayers((prev) => {
      const next = prev.slice();
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const changeLayerOpacity = (uid: string, pct: number) => {
    const el = layerElMapRef.current.get(uid);
    if (!el) return;
    const clamped = Math.max(0, Math.min(100, pct));
    if (clamped === 100) el.removeAttribute('opacity');
    else el.setAttribute('opacity', (clamped / 100).toFixed(2));
    setLayers((prev) =>
      prev.map((l) => (l.uid === uid ? { ...l, opacity: clamped } : l))
    );
  };

  const changeLayerColor = (uid: string, oldHex: string, newHex: string) => {
    const el = layerElMapRef.current.get(uid);
    if (!el) return;
    replaceLayerColor(el, oldHex, newHex);
    setLayers((prev) =>
      prev.map((l) =>
        l.uid === uid
          ? { ...l, colors: extractElementColors(el) }
          : l
      )
    );
  };

  const updateTextCopy = (uid: string, value: string) => {
    const el = textElMapRef.current.get(uid);
    if (!el) return;
    const tspans = el.querySelectorAll('tspan');
    if (tspans.length === 1) {
      tspans[0].textContent = value;
    } else {
      el.textContent = value;
    }
    setTextNodes((prev) => prev.map((tn) => (tn.uid === uid ? { ...tn, value } : tn)));
  };

  const handleExportSvg = () => {
    const svgEl = svgRootElRef.current;
    if (!svgEl) return;
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.removeAttribute('style');
    clone.querySelectorAll('[data-eemp-uid]').forEach((n) => n.removeAttribute('data-eemp-uid'));
    clone.querySelectorAll('[data-eemp-tuid]').forEach((n) => n.removeAttribute('data-eemp-tuid'));
    const serializer = new XMLSerializer();
    const rawOut = serializer.serializeToString(clone);
    const cleanOut = DOMPurify.sanitize(rawOut, { USE_PROFILES: { svg: true } });
    const blob = new Blob([cleanOut], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(tenant?.slug || 'eemp-studio')}-editable-layers.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleAnimateImage = async () => {
    if (!animatePhoto) {
      setAnimateError(t.errNeedPhoto);
      return;
    }
    const trimmed = animatePrompt.trim();
    if (trimmed.length < 3) {
      setAnimateError(t.errNeedPrompt);
      return;
    }
    setAnimateError('');
    setAnimateLoading(true);
    try {
      const res = await fetch('/api/video/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          aspectRatio: animateAspect,
          duration: animateDuration,
          resolution: animateResolution,
          imageBase64: animatePhoto.base64,
          imageMimeType: animatePhoto.mimeType,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || 'Video animation failed.');
      }
      const blob = await res.blob();
      const nextUrl = URL.createObjectURL(blob);
      setAnimateVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } catch (err: unknown) {
      setAnimateError(err instanceof Error ? err.message : 'Unable to animate photo.');
    } finally {
      setAnimateLoading(false);
    }
  };

  const handleGenerateTextVideo = async () => {
    const trimmed = t2vPrompt.trim();
    if (trimmed.length < 3) {
      setT2vError(t.errNeedPrompt);
      return;
    }
    setT2vError('');
    setT2vLoading(true);
    try {
      const res = await fetch('/api/video/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          aspectRatio: t2vAspect,
          duration: t2vDuration,
          resolution: t2vResolution,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || 'Video generation failed.');
      }
      const blob = await res.blob();
      const nextUrl = URL.createObjectURL(blob);
      setT2vVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } catch (err: unknown) {
      setT2vError(err instanceof Error ? err.message : 'Unable to generate video.');
    } finally {
      setT2vLoading(false);
    }
  };

  return (
    <div className="lab-app">
      <div className="pl-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'layers'}
          className={`pl-tab${activeTab === 'layers' ? ' is-on' : ''}`}
          onClick={() => setActiveTab('layers')}
        >
          {t.tabLayers}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'animate'}
          className={`pl-tab${activeTab === 'animate' ? ' is-on' : ''}`}
          onClick={() => setActiveTab('animate')}
        >
          {t.tabAnimate}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'text2video'}
          className={`pl-tab${activeTab === 'text2video' ? ' is-on' : ''}`}
          onClick={() => setActiveTab('text2video')}
        >
          {t.tabTextVideo}
        </button>
      </div>

      {activeTab === 'layers' && (
        <div className="pl-section">
          <div className="pl-grid g12">
            <div className="rc-col-7">
              <div className="pl-card">
                <div className="pl-card-head">
                  <div>
                    <span className="cap paren">{t.layersKicker}</span>
                    <h2 className="disp pl-card-title" style={{ marginTop: 6 }}>
                      {t.layersTitle}
                    </h2>
                  </div>
                  <div className="est-seg" role="group" aria-label={t.aspectLabel}>
                    {(['16:9', '1:1', '4:3', '9:16'] as const).map((ar) => (
                      <button
                        key={ar}
                        type="button"
                        className={`est-seg-btn${svgAspect === ar ? ' is-on' : ''}`}
                        onClick={() => setSvgAspect(ar)}
                      >
                        {ar}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="est-note">{t.layersDesc}</p>

                <div className="ba-starters">
                  <span className="cap-r" style={{ color: 'var(--ink-2)' }}>
                    {t.startersLabel}
                  </span>
                  <div className="ba-starter-row">
                    {LAYER_STARTERS[lang].map((st) => (
                      <button
                        key={st.label}
                        type="button"
                        className="est-ctrl-btn"
                        onClick={() => {
                          setSvgPrompt(st.prompt);
                          setSvgError('');
                        }}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="ba-field">
                  <span className="cap">{t.promptLabel}</span>
                  <textarea
                    className="ba-textarea"
                    rows={3}
                    maxLength={1500}
                    value={svgPrompt}
                    onChange={(e) => setSvgPrompt(e.target.value)}
                    placeholder={t.promptPlaceholder}
                  />
                </label>

                <div className="lab-upload-inline">
                  <label className="est-ctrl-btn lab-file-btn">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const loaded = await readImageFile(f, t);
                          setSvgRefImg(loaded);
                          setSvgError('');
                        } catch (err: unknown) {
                          setSvgError(err instanceof Error ? err.message : t.errInvalidFile);
                        }
                        e.target.value = '';
                      }}
                    />
                    {t.refImageChoose}
                  </label>
                  {svgRefImg ? (
                    <div className="lab-thumb-chip">
                      <img src={svgRefImg.dataUrl} alt={svgRefImg.name} />
                      <span className="cap-r">{svgRefImg.name}</span>
                      <button
                        type="button"
                        className="cap-r ul"
                        onClick={() => setSvgRefImg(null)}
                      >
                        {t.refImageClear}
                      </button>
                    </div>
                  ) : (
                    <span className="cap-r" style={{ color: 'var(--ink-2)' }}>
                      {t.refImageLabel}
                    </span>
                  )}
                </div>

                <div className="pl-actions">
                  <button
                    type="button"
                    className="ab ab-pill"
                    disabled={svgLoading}
                    onClick={handleGenerateLayers}
                  >
                    <span className="ab-t">
                      {svgLoading ? t.generatingLayersBtn : t.generateLayersBtn}
                    </span>
                  </button>
                  {rawSanitizedSvg && (
                    <>
                      <button type="button" className="est-ctrl-btn" onClick={handleExportSvg}>
                        {t.exportSvg}
                      </button>
                      <button
                        type="button"
                        className="cap-r ul"
                        onClick={() => mountSanitizedSvg(rawSanitizedSvg)}
                      >
                        {t.resetEdits}
                      </button>
                    </>
                  )}
                </div>

                {svgError && (
                  <div className="pl-msg is-err" role="alert">
                    {svgError}
                  </div>
                )}
              </div>

              <div className="pl-card">
                <div className="pl-card-head">
                  <h3 className="disp pl-card-title">{t.canvasTitle}</h3>
                  <div className="lab-artboard-ctrls">
                    {previewPngUrl && (
                      <div className="est-seg">
                        <button
                          type="button"
                          className={`est-seg-btn${artboardView === 'svg' ? ' is-on' : ''}`}
                          onClick={() => setArtboardView('svg')}
                        >
                          {t.viewSvg}
                        </button>
                        <button
                          type="button"
                          className={`est-seg-btn${artboardView === 'preview' ? ' is-on' : ''}`}
                          onClick={() => setArtboardView('preview')}
                        >
                          {t.viewPreview}
                        </button>
                      </div>
                    )}
                    <div className="est-seg">
                      {(['paper', 'dark', 'grid'] as const).map((bg) => (
                        <button
                          key={bg}
                          type="button"
                          className={`est-seg-btn${artboardBg === bg ? ' is-on' : ''}`}
                          onClick={() => setArtboardBg(bg)}
                        >
                          {bg === 'paper' ? t.bgPaper : bg === 'dark' ? t.bgDark : t.bgGrid}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className={`lab-artboard is-${artboardBg}`}>
                  {svgLoading ? (
                    <div className="lab-stage-empty">
                      <span className="cap">{t.generatingLayersBtn}</span>
                      <div className="ba-loader" aria-hidden="true">
                        <span />
                      </div>
                    </div>
                  ) : !rawSanitizedSvg ? (
                    <div className="lab-stage-empty">
                      <p className="est-note">{t.noLayersYet}</p>
                    </div>
                  ) : artboardView === 'preview' && previewPngUrl ? (
                    <img
                      src={previewPngUrl}
                      alt="Nano Banana 3 PNG preview"
                      className="lab-preview-img"
                    />
                  ) : (
                    <div ref={svgHostRef} className="lab-svg-host" />
                  )}
                </div>
              </div>
            </div>

            <div className="rc-col-5">
              <div className="pl-card">
                <div className="pl-card-head">
                  <h3 className="disp pl-card-title">{t.layersPanelTitle}</h3>
                  <span className="cap-r num">{layers.length}</span>
                </div>

                {layers.length === 0 ? (
                  <p className="est-note">{t.noLayersYet}</p>
                ) : (
                  <div className="lab-layer-list">
                    {layers.map((layer, idx) => (
                      <div
                        key={layer.uid}
                        className={`lab-layer-row${layer.visible ? '' : ' is-hidden-layer'}`}
                      >
                        <div className="lab-layer-top">
                          <span className="cap lab-layer-name">
                            {String(idx + 1).padStart(2, '0')} · {layer.label}
                          </span>
                          <div className="lab-layer-btns">
                            <button
                              type="button"
                              className="cap-r ul"
                              onClick={() => toggleLayerVisibility(layer.uid)}
                            >
                              {layer.visible ? t.hideLayer : t.showLayer}
                            </button>
                            <button
                              type="button"
                              className="cap-r ul"
                              disabled={idx === 0}
                              onClick={() => moveLayer(layer.uid, -1)}
                            >
                              {t.moveUp}
                            </button>
                            <button
                              type="button"
                              className="cap-r ul"
                              disabled={idx === layers.length - 1}
                              onClick={() => moveLayer(layer.uid, 1)}
                            >
                              {t.moveDown}
                            </button>
                          </div>
                        </div>

                        <div className="lab-layer-controls">
                          <label className="lab-opacity-ctl">
                            <span className="cap-r">
                              {t.opacityLabel} <b className="num">{layer.opacity}%</b>
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={layer.opacity}
                              onChange={(e) =>
                                changeLayerOpacity(layer.uid, Number(e.target.value))
                              }
                            />
                          </label>

                          {layer.colors.length > 0 && (
                            <div className="lab-swatches">
                              <span className="cap-r" style={{ color: 'var(--ink-2)' }}>
                                {t.colorsTitle}
                              </span>
                              <div className="lab-swatch-row">
                                {layer.colors.map((hex) => (
                                  <label key={hex} className="lab-color-chip" title={hex}>
                                    <input
                                      type="color"
                                      value={hex}
                                      onChange={(e) =>
                                        changeLayerColor(layer.uid, hex, e.target.value)
                                      }
                                    />
                                  </label>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pl-card">
                <div className="pl-card-head">
                  <h3 className="disp pl-card-title">{t.textsTitle}</h3>
                  <span className="cap-r num">{textNodes.length}</span>
                </div>
                {textNodes.length === 0 ? (
                  <p className="est-note">{t.noTextsFound}</p>
                ) : (
                  <div className="pl-form">
                    {textNodes.map((tn) => (
                      <label key={tn.uid} className="ba-field">
                        <span className="cap-r">{tn.label}</span>
                        <input
                          className="ba-in"
                          type="text"
                          value={tn.value}
                          onChange={(e) => updateTextCopy(tn.uid, e.target.value)}
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'animate' && (
        <div className="pl-section">
          <div className="pl-grid g12">
            <div className="rc-col-5">
              <div className="pl-card">
                <div className="pl-card-head">
                  <div>
                    <span className="cap paren">{t.animateKicker}</span>
                    <h2 className="disp pl-card-title" style={{ marginTop: 6 }}>
                      {t.animateTitle}
                    </h2>
                  </div>
                </div>
                <p className="est-note">{t.animateDesc}</p>

                <div className="ba-field">
                  <span className="cap">{t.uploadPhotoLabel}</span>
                  <div className="lab-dropzone">
                    {animatePhoto ? (
                      <div className="lab-photo-preview">
                        <img src={animatePhoto.dataUrl} alt={animatePhoto.name} />
                        <div className="lab-photo-meta">
                          <span className="cap-r">{animatePhoto.name}</span>
                          <label className="cap-r ul lab-file-btn">
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              style={{ display: 'none' }}
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                try {
                                  const loaded = await readImageFile(f, t);
                                  setAnimatePhoto(loaded);
                                  setAnimateError('');
                                } catch (err: unknown) {
                                  setAnimateError(
                                    err instanceof Error ? err.message : t.errInvalidFile
                                  );
                                }
                                e.target.value = '';
                              }}
                            />
                            {t.changePhotoBtn}
                          </label>
                        </div>
                      </div>
                    ) : (
                      <label className="lab-dropzone-trigger">
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            try {
                              const loaded = await readImageFile(f, t);
                              setAnimatePhoto(loaded);
                              setAnimateError('');
                            } catch (err: unknown) {
                              setAnimateError(
                                err instanceof Error ? err.message : t.errInvalidFile
                              );
                            }
                            e.target.value = '';
                          }}
                        />
                        <span className="est-ctrl-btn">{t.uploadBtn}</span>
                        <span className="cap-r" style={{ color: 'var(--ink-2)' }}>
                          {t.uploadDropHint}
                        </span>
                      </label>
                    )}
                  </div>
                </div>

                <div className="ba-starters">
                  <span className="cap-r" style={{ color: 'var(--ink-2)' }}>
                    {t.startersLabel}
                  </span>
                  <div className="ba-starter-row">
                    {ANIMATE_STARTERS[lang].map((st) => (
                      <button
                        key={st.label}
                        type="button"
                        className="est-ctrl-btn"
                        onClick={() => {
                          setAnimatePrompt(st.prompt);
                          setAnimateError('');
                        }}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="ba-field">
                  <span className="cap">{t.motionPromptLabel}</span>
                  <textarea
                    className="ba-textarea"
                    rows={3}
                    maxLength={1500}
                    value={animatePrompt}
                    onChange={(e) => setAnimatePrompt(e.target.value)}
                    placeholder={t.motionPromptPlaceholder}
                  />
                </label>

                <div className="lab-video-params">
                  <div className="ba-field">
                    <span className="cap">{t.aspectLabel}</span>
                    <div className="est-seg">
                      <button
                        type="button"
                        className={`est-seg-btn${animateAspect === '16:9' ? ' is-on' : ''}`}
                        onClick={() => setAnimateAspect('16:9')}
                      >
                        {t.ratioLandscape}
                      </button>
                      <button
                        type="button"
                        className={`est-seg-btn${animateAspect === '9:16' ? ' is-on' : ''}`}
                        onClick={() => setAnimateAspect('9:16')}
                      >
                        {t.ratioPortrait}
                      </button>
                    </div>
                  </div>

                  <div className="ba-field">
                    <span className="cap">{t.durationLabel}</span>
                    <div className="est-seg">
                      {(['5s', '8s', '10s'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          className={`est-seg-btn${animateDuration === d ? ' is-on' : ''}`}
                          onClick={() => setAnimateDuration(d)}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="ba-field">
                    <span className="cap">{t.resolutionLabel}</span>
                    <div className="est-seg">
                      {(['720p', '1080p'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          className={`est-seg-btn${animateResolution === r ? ' is-on' : ''}`}
                          onClick={() => setAnimateResolution(r)}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pl-actions">
                  <button
                    type="button"
                    className="ab ab-pill"
                    disabled={animateLoading}
                    onClick={handleAnimateImage}
                  >
                    <span className="ab-t">
                      {animateLoading ? t.generatingVideoBtn : t.animateBtn}
                    </span>
                  </button>
                </div>

                {animateError && (
                  <div className="pl-msg is-err" role="alert">
                    {animateError}
                  </div>
                )}
              </div>
            </div>

            <div className="rc-col-7">
              <div className="pl-card">
                <div className="pl-card-head">
                  <h3 className="disp pl-card-title">{t.videoStageTitle}</h3>
                  <div className="pl-actions">
                    <span className="cap-r num">
                      {animateAspect} · {animateDuration} · {animateResolution}
                    </span>
                    {animateVideoUrl && (
                      <a
                        className="est-ctrl-btn"
                        href={animateVideoUrl}
                        download={`${tenant?.slug || 'eemp'}-animated-${animateAspect.replace(':', 'x')}.mp4`}
                      >
                        {t.downloadMp4}
                      </a>
                    )}
                  </div>
                </div>

                <div
                  className={`lab-video-stage ${animateAspect === '9:16' ? 'is-portrait' : 'is-landscape'}`}
                >
                  {animateLoading ? (
                    <div className="lab-stage-empty">
                      <span className="cap">{t.generatingVideoBtn}</span>
                      <div className="ba-loader" aria-hidden="true">
                        <span />
                      </div>
                      <p className="est-note">{t.videoGeneratingHint}</p>
                    </div>
                  ) : animateVideoUrl ? (
                    <video
                      key={animateVideoUrl}
                      src={animateVideoUrl}
                      controls
                      playsInline
                      loop
                      className="lab-video-el"
                    />
                  ) : (
                    <div className="lab-stage-empty">
                      <p className="est-note">{t.videoEmpty}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'text2video' && (
        <div className="pl-section">
          <div className="pl-grid g12">
            <div className="rc-col-5">
              <div className="pl-card">
                <div className="pl-card-head">
                  <div>
                    <span className="cap paren">{t.textVideoKicker}</span>
                    <h2 className="disp pl-card-title" style={{ marginTop: 6 }}>
                      {t.textVideoTitle}
                    </h2>
                  </div>
                </div>
                <p className="est-note">{t.textVideoDesc}</p>

                <div className="ba-starters">
                  <span className="cap-r" style={{ color: 'var(--ink-2)' }}>
                    {t.startersLabel}
                  </span>
                  <div className="ba-starter-row">
                    {TEXT_VIDEO_STARTERS[lang].map((st) => (
                      <button
                        key={st.label}
                        type="button"
                        className="est-ctrl-btn"
                        onClick={() => {
                          setT2vPrompt(st.prompt);
                          setT2vError('');
                        }}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="ba-field">
                  <span className="cap">{t.textVideoPromptLabel}</span>
                  <textarea
                    className="ba-textarea"
                    rows={5}
                    maxLength={1500}
                    value={t2vPrompt}
                    onChange={(e) => setT2vPrompt(e.target.value)}
                    placeholder={t.textVideoPromptPlaceholder}
                  />
                </label>

                <div className="lab-video-params">
                  <div className="ba-field">
                    <span className="cap">{t.aspectLabel}</span>
                    <div className="est-seg">
                      <button
                        type="button"
                        className={`est-seg-btn${t2vAspect === '16:9' ? ' is-on' : ''}`}
                        onClick={() => setT2vAspect('16:9')}
                      >
                        {t.ratioLandscape}
                      </button>
                      <button
                        type="button"
                        className={`est-seg-btn${t2vAspect === '9:16' ? ' is-on' : ''}`}
                        onClick={() => setT2vAspect('9:16')}
                      >
                        {t.ratioPortrait}
                      </button>
                    </div>
                  </div>

                  <div className="ba-field">
                    <span className="cap">{t.durationLabel}</span>
                    <div className="est-seg">
                      {(['5s', '8s', '10s'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          className={`est-seg-btn${t2vDuration === d ? ' is-on' : ''}`}
                          onClick={() => setT2vDuration(d)}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="ba-field">
                    <span className="cap">{t.resolutionLabel}</span>
                    <div className="est-seg">
                      {(['720p', '1080p'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          className={`est-seg-btn${t2vResolution === r ? ' is-on' : ''}`}
                          onClick={() => setT2vResolution(r)}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pl-actions">
                  <button
                    type="button"
                    className="ab ab-pill"
                    disabled={t2vLoading}
                    onClick={handleGenerateTextVideo}
                  >
                    <span className="ab-t">
                      {t2vLoading ? t.generatingVideoBtn : t.generateVideoBtn}
                    </span>
                  </button>
                </div>

                {t2vError && (
                  <div className="pl-msg is-err" role="alert">
                    {t2vError}
                  </div>
                )}
              </div>
            </div>

            <div className="rc-col-7">
              <div className="pl-card">
                <div className="pl-card-head">
                  <h3 className="disp pl-card-title">{t.videoStageTitle}</h3>
                  <div className="pl-actions">
                    <span className="cap-r num">
                      {t2vAspect} · {t2vDuration} · {t2vResolution}
                    </span>
                    {t2vVideoUrl && (
                      <a
                        className="est-ctrl-btn"
                        href={t2vVideoUrl}
                        download={`${tenant?.slug || 'eemp'}-film-${t2vAspect.replace(':', 'x')}.mp4`}
                      >
                        {t.downloadMp4}
                      </a>
                    )}
                  </div>
                </div>

                <div
                  className={`lab-video-stage ${t2vAspect === '9:16' ? 'is-portrait' : 'is-landscape'}`}
                >
                  {t2vLoading ? (
                    <div className="lab-stage-empty">
                      <span className="cap">{t.generatingVideoBtn}</span>
                      <div className="ba-loader" aria-hidden="true">
                        <span />
                      </div>
                      <p className="est-note">{t.videoGeneratingHint}</p>
                    </div>
                  ) : t2vVideoUrl ? (
                    <video
                      key={t2vVideoUrl}
                      src={t2vVideoUrl}
                      controls
                      playsInline
                      loop
                      className="lab-video-el"
                    />
                  ) : (
                    <div className="lab-stage-empty">
                      <p className="est-note">{t.videoEmpty}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const labRoots = new WeakMap<HTMLElement, Root>();

export const EEMPCreativeLab = {
  mount(container: HTMLElement, props: CreativeLabProps) {
    let root = labRoots.get(container);
    if (!root) {
      root = createRoot(container);
      labRoots.set(container, root);
    }
    root.render(<CreativeLabApp {...props} />);
  },
  unmount(container: HTMLElement) {
    const root = labRoots.get(container);
    if (root) {
      root.unmount();
      labRoots.delete(container);
    }
  },
};

declare global {
  interface Window {
    EEMPCreativeLab?: typeof EEMPCreativeLab;
  }
}

window.EEMPCreativeLab = EEMPCreativeLab;
window.dispatchEvent(new CustomEvent('eemp-lab-ready'));
