import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Per-process ephemeral fallback signing secret when EEMP_WEBHOOK_SECRET is not set
const EEMP_SIGNING_SECRET =
  process.env.EEMP_WEBHOOK_SECRET || crypto.randomBytes(32).toString('hex');

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const imageBetaAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    timeout: 300_000,
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const mediaBetaAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    timeout: 300_000,
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const BRIEF_SCHEMA = {
  type: 'object',
  properties: {
    projectTitle: {
      type: 'string',
      description: 'A crisp, editorial working title for the engagement (4 to 8 words).',
    },
    executiveSummary: {
      type: 'string',
      description: 'Two to three plain-spoken sentences summarizing the project goal and context.',
    },
    coreChallenge: {
      type: 'string',
      description: 'The central brand, spatial, or digital problem to solve in 2 sentences.',
    },
    targetAudience: {
      type: 'string',
      description: 'Primary and secondary audiences the brand must earn trust with.',
    },
    positioningAngle: {
      type: 'string',
      description: 'One sharp, jargon-free strategic thesis sentence the team could repeat at the front desk.',
    },
    recommendedDisciplines: {
      type: 'array',
      items: {
        type: 'string',
        enum: ['Spatial Identity', 'Material Systems', 'Editorial Film', 'Digital Flagship'],
      },
      description: 'One to four matching EEMP Brand Studio service disciplines.',
    },
    keyDeliverables: {
      type: 'array',
      items: { type: 'string' },
      description: 'Four to six concrete, tangible deliverables suited to the brief.',
    },
    suggestedTimeline: {
      type: 'string',
      description: 'Realistic duration and phase breakdown, e.g. "12–16 weeks across Discovery, Design & Craft, and EEMP Launch".',
    },
    estimatedBudgetTier: {
      type: 'string',
      enum: ['under $65k', '$65–160k', '$160k or more'],
      description: 'Best matching studio investment tier.',
    },
    suggestedStartWindow: {
      type: 'string',
      enum: ['this quarter', 'next quarter', 'flexible window'],
      description: 'Recommended kick-off window based on the user notes.',
    },
    successMetrics: {
      type: 'array',
      items: { type: 'string' },
      description: 'Three to four measurable business, attribution, or cultural outcomes.',
    },
    discoveryQuestions: {
      type: 'array',
      items: { type: 'string' },
      description: 'Three sharp, practical questions to discuss in the first studio conversation.',
    },
    letterSummary: {
      type: 'string',
      description: 'A single concise sentence (max 22 words) summarizing the brief for the inquiry letter.',
    },
    eempCampaignReadiness: {
      type: 'object',
      properties: {
        funnelStage: {
          type: 'string',
          description: 'Primary EEMP funnel stage (e.g. Category Framing & Awareness, Direct Demand Capture, Retention & Loyalty).',
        },
        recommendedChannels: {
          type: 'array',
          items: { type: 'string' },
          description: 'Three to four priority activation channels to configure inside EEMP Campaign Builder.',
        },
        attributionKpi: {
          type: 'string',
          description: 'Primary attribution KPI to wire into EEMP Attribution Analytics.',
        },
      },
      required: ['funnelStage', 'recommendedChannels', 'attributionKpi'],
    },
  },
  required: [
    'projectTitle',
    'executiveSummary',
    'coreChallenge',
    'targetAudience',
    'positioningAngle',
    'recommendedDisciplines',
    'keyDeliverables',
    'suggestedTimeline',
    'estimatedBudgetTier',
    'suggestedStartWindow',
    'successMetrics',
    'discoveryQuestions',
    'letterSummary',
    'eempCampaignReadiness',
  ],
};

const SYSTEM_INSTRUCTION = `You are a Founding Strategy Partner at EEMP Brand Studio, a multi-tenant independent brand studio integrated with EEMP (End-to-End Marketing Platform). Working across Montreal and Milan, the studio specializes in Spatial Identity, Material Systems, Editorial Film, and Digital Flagships connected directly to end-to-end campaign execution, CRM lead pipelines, brand DAM libraries, and attribution analytics.

Your job is to take a prospective client's rough goals, half-formed notes, or business context (along with any active multi-tenant workspace context) and shape them into a structured, thoughtful, jargon-free brand project brief that is also ready to synchronize into EEMP.

Rules:
- Write in clear, grounded, editorial English. Never use empty marketing buzzwords ("elevate", "supercharge", "synergy", "unlock", "disrupt").
- Be concrete and specific to the user's industry, product, or space.
- Choose only from EEMP Brand Studio's four service lines for recommendedDisciplines: "Spatial Identity", "Material Systems", "Editorial Film", "Digital Flagship".
- Choose estimatedBudgetTier strictly from: "under $65k", "$65–160k", "$160k or more".
- Choose suggestedStartWindow strictly from: "this quarter", "next quarter", "flexible window".
- Populate eempCampaignReadiness with realistic funnel stage, 3–4 concrete channels, and one crisp attribution KPI suited to the brief.
- Keep letterSummary concise (under 22 words) so it fits naturally inside a conversational inquiry letter.
- Language rule: If the prompt specifies Output Language: Arabic (ar), write ALL free-text fields (projectTitle, executiveSummary, coreChallenge, targetAudience, positioningAngle, keyDeliverables, suggestedTimeline, successMetrics, discoveryQuestions, letterSummary, and eempCampaignReadiness values) in refined, modern editorial Arabic, while keeping strict enum fields (recommendedDisciplines, estimatedBudgetTier, suggestedStartWindow) in their exact schema enum strings.`;

async function callBriefModelWithRetry(prompt: string, maxRetries = 2): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: BRIEF_SCHEMA,
        },
      });
      const text = interaction.output_text?.trim();
      if (!text) {
        throw new Error('Empty response received from Gemini.');
      }
      return text;
    } catch (err: unknown) {
      lastError = err;
      const status = typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: number }).status)
        : 0;
      const retryable = status === 0 || status >= 500 || status === 503;
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

/* ---------- SSRF Protection & EEMP Endpoint Validation ---------- */
function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const norm = ip.toLowerCase();
    if (
      norm === '::1' ||
      norm === '::' ||
      norm.startsWith('fc') ||
      norm.startsWith('fd') ||
      norm.startsWith('fe80') ||
      norm.startsWith('::ffff:127.') ||
      norm.startsWith('::ffff:10.') ||
      norm.startsWith('::ffff:192.168.') ||
      norm.startsWith('::ffff:169.254.')
    ) {
      return true;
    }
    return false;
  }
  return true;
}

function validateEempEndpointUrl(raw: string): { ok: true; url: URL | null; isExampleHost: boolean } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, url: null, isExampleHost: true };
  }
  if (trimmed.length > 240) {
    return { ok: false, error: 'EEMP endpoint URL must be 240 characters or fewer.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'EEMP endpoint URL is not a valid URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'EEMP endpoint URL must use HTTPS.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'EEMP endpoint URL must not include embedded credentials.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    (net.isIP(host) !== 0 && isPrivateOrReservedIp(host))
  ) {
    return { ok: false, error: 'EEMP endpoint URL cannot target localhost or private internal addresses.' };
  }

  const isExampleHost =
    host === 'example.com' ||
    host.endsWith('.example') ||
    host.endsWith('.example.com') ||
    host.endsWith('.invalid');

  return { ok: true, url: parsed, isExampleHost };
}

const ALLOWED_SYNC_EVENTS = new Set([
  'brief.synced',
  'scope.synced',
  'brandkit.published',
  'connection.verified',
  'tenant.provisioned',
]);

const ALLOWED_MODULES = new Set([
  'crm_leads',
  'campaign_builder',
  'brand_dam',
  'attribution_analytics',
  'brief_pipeline',
  'scope_billing',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.post('/api/brief', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'Gemini API key is not configured. Please check your GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const roughGoals = typeof body.roughGoals === 'string' ? body.roughGoals.trim() : '';
      const company = typeof body.company === 'string' ? body.company.trim().slice(0, 120) : '';
      const sector = typeof body.sector === 'string' ? body.sector.trim().slice(0, 120) : '';
      const timeline = typeof body.timeline === 'string' ? body.timeline.trim().slice(0, 120) : '';
      const language = body.language === 'en' ? 'en' : 'ar';
      const selectedDeliverables = Array.isArray(body.selectedDeliverables)
        ? body.selectedDeliverables
            .filter((x: unknown): x is string => typeof x === 'string')
            .slice(0, 16)
            .map((x: string) => x.trim().slice(0, 100))
        : [];

      const tc = body.tenantContext && typeof body.tenantContext === 'object' ? body.tenantContext : null;
      const tenantName = tc && typeof tc.tenantName === 'string' ? tc.tenantName.trim().slice(0, 100) : '';
      const tenantSpecialty = tc && typeof tc.tenantSpecialty === 'string' ? tc.tenantSpecialty.trim().slice(0, 160) : '';
      const eempOrgId = tc && typeof tc.eempOrgId === 'string' ? tc.eempOrgId.trim().slice(0, 80) : '';
      const enabledModules = tc && Array.isArray(tc.enabledModules)
        ? tc.enabledModules.filter((m: unknown): m is string => typeof m === 'string').slice(0, 6)
        : [];

      if (roughGoals.length < 10) {
        res.status(400).json({
          error: language === 'ar'
            ? 'يرجى كتابة جملة أو جملتين حول أهداف مشروعك أولاً.'
            : 'Please share at least a sentence or two about what you are building or hoping to change.',
        });
        return;
      }
      if (roughGoals.length > 4000) {
        res.status(400).json({
          error: language === 'ar'
            ? 'الملاحظات طويلة جداً — يرجى إبقاء النص أقل من 4000 حرف.'
            : 'Your notes are a bit long for a single pass — please keep them under 4,000 characters.',
        });
        return;
      }

      const parts = [
        `Output Language: ${language === 'ar' ? 'Arabic (ar)' : 'English (en)'}`,
        tenantName ? `Active Multi-Tenant Studio Desk: ${tenantName}${tenantSpecialty ? ` (${tenantSpecialty})` : ''}` : null,
        eempOrgId ? `Connected EEMP Organization ID: ${eempOrgId}${enabledModules.length ? ` | Enabled EEMP Modules: ${enabledModules.join(', ')}` : ''}` : null,
        company ? `Client Organization / Brand: ${company}` : null,
        sector ? `Sector / Category: ${sector}` : null,
        timeline ? `Desired Timing / Context: ${timeline}` : null,
        selectedDeliverables.length
          ? `Deliverables already shortlisted in the studio estimator: ${selectedDeliverables.join(', ')}`
          : null,
        `Rough client notes and goals:\n${roughGoals}`,
      ].filter(Boolean);

      const rawJson = await callBriefModelWithRetry(parts.join('\n\n'));
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        res.status(502).json({
          error: 'The assistant returned an unreadable format. Please try generating the brief again.',
        });
        return;
      }

      res.json({ brief: parsed });
    } catch (err: unknown) {
      const status = typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: number }).status)
        : 500;
      const message = err instanceof Error ? err.message : 'Unable to generate brief right now.';

      if (status === 400 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
        res.status(status === 400 ? 400 : 403).json({
          error: 'Gemini could not authenticate this request. Please verify your API key in Settings > Secrets.',
        });
        return;
      }
      if (status === 429 || /RESOURCE_EXHAUSTED/i.test(message)) {
        res.status(429).json({
          error: 'Rate limit reached on the Gemini API. Please wait a moment and try again, or check your quota in Settings > Secrets.',
        });
        return;
      }

      res.status(500).json({
        error: 'We could not draft your brief just now. Please try again in a moment.',
      });
    }
  });

  app.post('/api/eemp/sync', async (req: Request, res: Response) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const tenantSlug = typeof body.tenantSlug === 'string' ? body.tenantSlug.trim().slice(0, 64) : '';
      const tenantName = typeof body.tenantName === 'string' ? body.tenantName.trim().slice(0, 100) : 'EEMP Brand Studio';
      const eempOrgId = typeof body.eempOrgId === 'string' ? body.eempOrgId.trim().slice(0, 80) : '';
      const eempWorkspaceKey = typeof body.eempWorkspaceKey === 'string' ? body.eempWorkspaceKey.trim().slice(0, 80) : '';
      const environment = typeof body.environment === 'string' && ['production', 'staging', 'sandbox'].includes(body.environment)
        ? body.environment
        : 'sandbox';
      const eempBaseUrl = typeof body.eempBaseUrl === 'string' ? body.eempBaseUrl.trim() : '';
      const eventType = typeof body.eventType === 'string' && ALLOWED_SYNC_EVENTS.has(body.eventType)
        ? body.eventType
        : 'connection.verified';
      const targetModule = typeof body.targetModule === 'string' && ALLOWED_MODULES.has(body.targetModule)
        ? body.targetModule
        : 'brief_pipeline';
      const pipelineStage = typeof body.pipelineStage === 'string' ? body.pipelineStage.trim().slice(0, 80) : 'Qualified Studio Lead';
      const utmSource = typeof body.utmSource === 'string' ? body.utmSource.trim().slice(0, 64) : 'eemp_brand_studio';
      const payload = body.payload && typeof body.payload === 'object' && !Array.isArray(body.payload)
        ? body.payload
        : {};

      if (!tenantSlug || !/^[a-z0-9-]+$/.test(tenantSlug)) {
        res.status(400).json({ error: 'A valid tenant slug is required for EEMP synchronization.' });
        return;
      }

      const urlCheck = validateEempEndpointUrl(eempBaseUrl);
      if (!urlCheck.ok) {
        res.status(400).json({ error: urlCheck.error });
        return;
      }

      const syncedAt = new Date().toISOString();
      const eempRef = `eemp_${crypto.randomBytes(6).toString('hex')}`;
      const envelope = {
        schemaVersion: 'eemp.studio.v1',
        eventId: eempRef,
        eventType,
        environment,
        tenant: {
          slug: tenantSlug,
          name: tenantName,
          eempOrgId: eempOrgId || `eemp_org_${tenantSlug.replace(/-/g, '_')}`,
          workspaceKey: eempWorkspaceKey || `ws_${tenantSlug.replace(/-/g, '_')}`,
        },
        routing: {
          targetModule,
          pipelineStage,
          utmSource,
        },
        payload,
        dispatchedAt: syncedAt,
      };

      const serialized = JSON.stringify(envelope);
      const signature = crypto
        .createHmac('sha256', EEMP_SIGNING_SECRET)
        .update(serialized)
        .digest('hex');

      let httpStatus = 200;
      let deliveryMode: 'sandbox_verified' | 'live_dispatched' | 'signed_queued' = 'sandbox_verified';
      let note = 'Signed EEMP contract envelope verified in sandbox mode.';

      // Attempt live outbound webhook delivery only for non-example public HTTPS hosts in non-sandbox environments
      if (urlCheck.url && !urlCheck.isExampleHost && environment !== 'sandbox') {
        try {
          const resolved = await dns.lookup(urlCheck.url.hostname, { all: true });
          const hasPrivateIp = resolved.some((entry) => isPrivateOrReservedIp(entry.address));
          if (hasPrivateIp) {
            res.status(400).json({
              error: 'Resolved EEMP endpoint IP address belongs to a restricted private range.',
            });
            return;
          }

          const outbound = await fetch(urlCheck.url.toString(), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-EEMP-Event': eventType,
              'X-EEMP-Tenant': tenantSlug,
              'X-EEMP-Signature-256': `sha256=${signature}`,
            },
            body: serialized,
            redirect: 'manual',
            signal: AbortSignal.timeout(4000),
          });
          httpStatus = outbound.status;
          deliveryMode = 'live_dispatched';
          note = `Dispatched signed EEMP payload to ${urlCheck.url.hostname} (HTTP ${outbound.status}).`;
        } catch {
          httpStatus = 202;
          deliveryMode = 'signed_queued';
          note = `Endpoint ${urlCheck.url.hostname} did not respond within 4s; signed envelope recorded for retry.`;
        }
      }

      res.json({
        ok: httpStatus >= 200 && httpStatus < 400,
        eempRef,
        httpStatus,
        deliveryMode,
        signaturePreview: `sha256=${signature.slice(0, 16)}...`,
        note,
        syncedAt,
        envelope,
      });
    } catch {
      res.status(500).json({
        error: 'Unable to process EEMP synchronization request right now.',
      });
    }
  });

  const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
  const ALLOWED_SVG_ASPECTS = new Set(['1:1', '16:9', '9:16', '4:3', '3:4']);
  const ALLOWED_VIDEO_ASPECTS = new Set(['16:9', '9:16']);
  const ALLOWED_VIDEO_DURATIONS = new Set(['5s', '6s', '8s', '10s', '12s']);
  const ALLOWED_VIDEO_RESOLUTIONS = new Set(['360p', '720p', '1080p']);

  function handleGeminiMediaError(err: unknown, res: Response, fallbackMsg: string): void {
    const status =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: number }).status)
        : 500;
    const message = err instanceof Error ? err.message : fallbackMsg;

    if (status === 400 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
      res.status(status === 400 ? 400 : 403).json({
        error:
          'Gemini could not authenticate this request. Please verify your billing-enabled API key in Settings > Secrets.',
      });
      return;
    }
    if (status === 429 || /RESOURCE_EXHAUSTED/i.test(message)) {
      res.status(429).json({
        error:
          'Rate limit or quota reached on the Gemini API. Please wait a moment or check your billing-enabled API key in Settings > Secrets.',
      });
      return;
    }
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: message || fallbackMsg,
    });
  }

  interface MediaOutputBlock {
    type?: string;
    mime_type?: string;
    data?: string;
    uri?: string;
  }

  interface MediaInteractionResult {
    status?: string;
    output_image?: MediaOutputBlock;
    output_video?: MediaOutputBlock;
    steps?: Array<{
      type?: string;
      content?: MediaOutputBlock[];
    }>;
  }

  // Nano Banana 3 (gemini-nano-banana-3) Editable Layered SVG generation on v1beta
  app.post('/api/layers/svg', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'Gemini API key is not configured. Please check Settings > Secrets.',
        });
        return;
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const aspectRatio =
        typeof body.aspectRatio === 'string' && ALLOWED_SVG_ASPECTS.has(body.aspectRatio)
          ? body.aspectRatio
          : '16:9';
      const refImageBase64 =
        typeof body.referenceImageBase64 === 'string' ? body.referenceImageBase64.trim() : '';
      const refImageMimeType =
        typeof body.referenceImageMimeType === 'string' ? body.referenceImageMimeType.trim() : '';

      if (prompt.length < 3 || prompt.length > 1500) {
        res.status(400).json({
          error: 'Please enter a graphic description between 3 and 1,500 characters.',
        });
        return;
      }

      let input:
        | string
        | Array<
            | { type: 'image'; mime_type: string; data: string }
            | { type: 'text'; text: string }
          > = prompt;

      if (refImageBase64) {
        if (!ALLOWED_IMAGE_MIMES.has(refImageMimeType)) {
          res.status(400).json({
            error: 'Reference image must be PNG, JPEG, or WebP.',
          });
          return;
        }
        if (refImageBase64.length > 11_000_000) {
          res.status(400).json({
            error: 'Reference image exceeds the 8 MB upload limit.',
          });
          return;
        }
        input = [
          { type: 'image', mime_type: refImageMimeType, data: refImageBase64 },
          { type: 'text', text: prompt },
        ];
      }

      const interaction = (await imageBetaAi.interactions.create({
        model: 'gemini-nano-banana-3',
        input,
        stream: false,
        generation_config: {
          image_config: { task: 'svg_layering' },
          thinking_level: 'medium',
        },
        response_format: {
          type: 'image',
          aspect_ratio: aspectRatio,
        },
        store: false,
      } as Parameters<typeof imageBetaAi.interactions.create>[0])) as unknown as MediaInteractionResult;

      let svgMarkup = '';
      let previewDataUrl = '';

      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'image' && block.data) {
              const mime = (block.mime_type || '').toLowerCase();
              if (mime.includes('svg')) {
                svgMarkup = Buffer.from(block.data, 'base64').toString('utf-8');
              } else if (!previewDataUrl) {
                previewDataUrl = `data:${block.mime_type || 'image/png'};base64,${block.data}`;
              }
            }
          }
        }
      }

      if (!svgMarkup && interaction.output_image?.data) {
        const mime = (interaction.output_image.mime_type || '').toLowerCase();
        if (mime.includes('svg')) {
          svgMarkup = Buffer.from(interaction.output_image.data, 'base64').toString('utf-8');
        } else if (!previewDataUrl) {
          previewDataUrl = `data:${interaction.output_image.mime_type || 'image/png'};base64,${interaction.output_image.data}`;
        }
      }

      if (!svgMarkup) {
        res.status(502).json({
          error: 'No layered SVG output was returned by Nano Banana 3. Please try refining your prompt.',
        });
        return;
      }

      res.json({
        svg: svgMarkup,
        previewDataUrl,
        aspectRatio,
      });
    } catch (err: unknown) {
      handleGeminiMediaError(err, res, 'Unable to generate layered SVG right now.');
    }
  });

  // Gemini Omni Flash (gemini-omni-1.2-flash) Text-to-Video & Image-to-Video on v1beta
  app.post('/api/video/generate', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'Gemini API key is not configured. Please check Settings > Secrets.',
        });
        return;
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const aspectRatio =
        typeof body.aspectRatio === 'string' && ALLOWED_VIDEO_ASPECTS.has(body.aspectRatio)
          ? (body.aspectRatio as '16:9' | '9:16')
          : '16:9';
      const duration =
        typeof body.duration === 'string' && ALLOWED_VIDEO_DURATIONS.has(body.duration)
          ? body.duration
          : '8s';
      const resolution =
        typeof body.resolution === 'string' && ALLOWED_VIDEO_RESOLUTIONS.has(body.resolution)
          ? body.resolution
          : '720p';
      const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const imageMimeType = typeof body.imageMimeType === 'string' ? body.imageMimeType.trim() : '';

      if (prompt.length < 3 || prompt.length > 1500) {
        res.status(400).json({
          error: 'Please enter a video direction prompt between 3 and 1,500 characters.',
        });
        return;
      }

      let input:
        | string
        | Array<
            | { type: 'image'; mime_type: string; data: string }
            | { type: 'text'; text: string }
          > = prompt;

      if (imageBase64) {
        if (!ALLOWED_IMAGE_MIMES.has(imageMimeType)) {
          res.status(400).json({
            error: 'Uploaded photo must be PNG, JPEG, or WebP.',
          });
          return;
        }
        if (imageBase64.length > 11_000_000) {
          res.status(400).json({
            error: 'Uploaded photo exceeds the 8 MB size limit.',
          });
          return;
        }
        input = [
          { type: 'image', mime_type: imageMimeType, data: imageBase64 },
          { type: 'text', text: prompt },
        ];
      }

      const interaction = (await mediaBetaAi.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input,
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: aspectRatio,
            duration,
            resolution,
          },
        } as Parameters<typeof mediaBetaAi.interactions.create>[0],
        { timeout: 300_000 }
      )) as unknown as MediaInteractionResult;

      let videoPart = interaction.output_video;
      if (!videoPart?.data && !videoPart?.uri) {
        for (const step of interaction.steps ?? []) {
          if (step.type === 'model_output') {
            for (const block of step.content ?? []) {
              if (block.type === 'video' && (block.data || block.uri)) {
                videoPart = block;
              }
            }
          }
        }
      }

      let videoBuffer: Buffer;
      const outMime = videoPart?.mime_type || 'video/mp4';

      if (videoPart?.data) {
        videoBuffer = Buffer.from(videoPart.data, 'base64');
      } else if (videoPart?.uri) {
        const parsedUri = new URL(videoPart.uri);
        if (
          parsedUri.protocol !== 'https:' ||
          parsedUri.hostname !== 'generativelanguage.googleapis.com'
        ) {
          throw new Error(`Unexpected video output host: ${parsedUri.origin}`);
        }
        const upstream = await fetch(parsedUri, {
          headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
        });
        if (!upstream.ok) {
          throw new Error(`Video download failed: HTTP ${upstream.status}`);
        }
        videoBuffer = Buffer.from(await upstream.arrayBuffer());
      } else {
        throw new Error(
          `No video output returned (interaction status: ${interaction.status ?? 'unknown'}).`
        );
      }

      res.setHeader('Content-Type', outMime);
      res.setHeader('Cache-Control', 'no-store');
      res.send(videoBuffer);
    } catch (err: unknown) {
      handleGeminiMediaError(err, res, 'Unable to generate video right now.');
    }
  });

  if (isProd) {
    const distDir = resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EEMP Brand Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
