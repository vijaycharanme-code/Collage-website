import 'dotenv/config';
import express from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type PostCategory = 'hackathon' | 'in-college' | 'external' | 'opening';
type EventMode = 'On-Campus' | 'Online' | 'Hybrid';

interface ParsedLinkResult {
  title: string;
  description: string;
  category: PostCategory;
  mode: EventMode;
  deadline: string;
  venue: string;
  highlight: string;
  registration_url: string;
  cover_image: string;
  campus_chips: string[];
  tags: string[];
  liveExtracted: boolean;
  source?: 'direct' | 'microlink' | 'fallback';
  warning?: string;
}

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (
      normalized === '::1' ||
      normalized === '::' ||
      normalized.startsWith('fe80:') ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd')
    ) {
      return true;
    }
    if (normalized.startsWith('::ffff:')) {
      const v4Part = normalized.slice(7);
      if (net.isIPv4(v4Part)) return isPrivateOrBlockedIp(v4Part);
    }
    return false;
  }

  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    return true;
  }
  if (net.isIP(host)) {
    return isPrivateOrBlockedIp(host);
  }
  return false;
}

async function validateOutboundUrl(rawUrl: string): Promise<{ ok: true; url: URL } | { ok: false; error: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: 'Please enter a valid http:// or https:// URL.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only http:// and https:// portal links are supported.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'URLs with embedded credentials are not allowed.' };
  }

  if (isBlockedHostname(parsed.hostname)) {
    return { ok: false, error: 'Private, loopback, or local network URLs are blocked.' };
  }

  try {
    const records = await dns.lookup(parsed.hostname, { all: true });
    if (!records.length) {
      return { ok: false, error: 'Could not resolve target host.' };
    }
    for (const rec of records) {
      if (isPrivateOrBlockedIp(rec.address)) {
        return { ok: false, error: 'Resolved host points to a private or restricted network address.' };
      }
    }
  } catch {
    // Allow fallback handling if DNS lookup fails transiently in restricted environments
  }

  return { ok: true, url: parsed };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaContent(html: string, keys: string[]): string {
  const metaTagRegex = /<meta\b[^>]*>/gi;
  const tags = html.match(metaTagRegex) || [];
  const lowerKeys = new Set(keys.map((k) => k.toLowerCase()));

  for (const tag of tags) {
    const attrs: Record<string, string> = {};
    const attrRegex = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
    let m: RegExpExecArray | null;
    while ((m = attrRegex.exec(tag)) !== null) {
      const key = m[1].toLowerCase();
      const val = m[2] ?? m[3] ?? m[4] ?? '';
      attrs[key] = val;
    }

    const prop = (attrs.property || attrs.name || attrs.itemprop || '').toLowerCase();
    if (prop && lowerKeys.has(prop) && attrs.content) {
      return decodeHtmlEntities(attrs.content);
    }
  }
  return '';
}

function extractTitleTag(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decodeHtmlEntities(match[1]) : '';
}

interface JsonLdEvent {
  name?: string;
  description?: string;
  image?: string;
  startDate?: string;
  endDate?: string;
  venue?: string;
  attendanceMode?: string;
}

function extractJsonLdEvent(html: string): JsonLdEvent {
  const scriptRegex = /<script\b[^>]*type\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json')[^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;

  const candidates: Record<string, unknown>[] = [];
  while ((match = scriptRegex.exec(html)) !== null) {
    const raw = match[1]?.trim();
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      const collect = (node: unknown) => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) {
          node.forEach(collect);
          return;
        }
        const obj = node as Record<string, unknown>;
        if (Array.isArray(obj['@graph'])) {
          collect(obj['@graph']);
        }
        candidates.push(obj);
      };
      collect(parsed);
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  const preferred =
    candidates.find((item) => {
      const typeVal = Array.isArray(item['@type'])
        ? item['@type'].join(' ')
        : String(item['@type'] || '');
      return /event|hackathon|competition|jobposting|course/i.test(typeVal);
    }) || candidates.find((item) => Boolean(item.name || item.headline));

  if (!preferred) return {};

  let imageUrl = '';
  const img = preferred.image;
  if (typeof img === 'string') {
    imageUrl = img;
  } else if (Array.isArray(img) && typeof img[0] === 'string') {
    imageUrl = img[0];
  } else if (img && typeof img === 'object' && typeof (img as Record<string, unknown>).url === 'string') {
    imageUrl = String((img as Record<string, unknown>).url);
  }

  let venue = '';
  const loc = preferred.location as Record<string, unknown> | undefined;
  if (typeof loc === 'string') {
    venue = loc;
  } else if (loc && typeof loc === 'object') {
    const locName = typeof loc.name === 'string' ? loc.name : '';
    const addr = loc.address as Record<string, unknown> | string | undefined;
    const city =
      typeof addr === 'string'
        ? addr
        : addr && typeof addr === 'object'
          ? [addr.addressLocality, addr.addressRegion].filter(Boolean).join(', ')
          : '';
    venue = [locName, city].filter(Boolean).join(', ');
  }

  return {
    name: typeof preferred.name === 'string' ? decodeHtmlEntities(preferred.name) : typeof preferred.headline === 'string' ? decodeHtmlEntities(preferred.headline) : undefined,
    description: typeof preferred.description === 'string' ? decodeHtmlEntities(preferred.description) : undefined,
    image: imageUrl || undefined,
    startDate: typeof preferred.startDate === 'string' ? preferred.startDate : undefined,
    endDate: typeof preferred.endDate === 'string' ? preferred.endDate : typeof preferred.validThrough === 'string' ? preferred.validThrough : undefined,
    venue: venue || undefined,
    attendanceMode: typeof preferred.eventAttendanceMode === 'string' ? preferred.eventAttendanceMode : undefined,
  };
}

function toIsoDate(dateInput?: string, fallbackDays = 14): string {
  if (dateInput) {
    const parsed = new Date(dateInput);
    if (!Number.isNaN(parsed.getTime()) && parsed.getFullYear() >= 2024 && parsed.getFullYear() <= 2032) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  const d = new Date();
  d.setDate(d.getDate() + fallbackDays);
  return d.toISOString().slice(0, 10);
}

function inferDateFromText(text: string): string | undefined {
  const isoMatch = text.match(/\b(202[5-9]|203[0-2])-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) return isoMatch[0];

  const monthRegex = /\b(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*,?\s*(202[5-9]|203[0-2])\b/i;
  const m1 = text.match(monthRegex);
  if (m1) {
    const parsed = new Date(`${m1[2]} ${m1[1]}, ${m1[3]}`);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  }

  const monthFirstRegex = /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2}),?\s+(202[5-9]|203[0-2])\b/i;
  const m2 = text.match(monthFirstRegex);
  if (m2) {
    const parsed = new Date(`${m2[1]} ${m2[2]}, ${m2[3]}`);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  }

  return undefined;
}

function inferCategory(url: string, text: string): PostCategory {
  const combined = `${url} ${text}`.toLowerCase();
  if (/hackathon|hack-a-thon|protothon|intellithon|ideathon|devfolio|mlh\.io|sih|smart india/i.test(combined)) {
    return 'hackathon';
  }
  if (/intern|internship|job|opening|hiring|placement|careers|stipend|fellowship|trainee|graduate role/i.test(combined)) {
    return 'opening';
  }
  if (/hindustanuniv|hits padur|padur|m\.g\.r\. auditorium|campus workshop|department of/i.test(combined)) {
    return 'in-college';
  }
  return 'external';
}

function inferMode(text: string, attendanceMode?: string): EventMode {
  const combined = `${attendanceMode || ''} ${text}`.toLowerCase();
  if (/hybrid|mixedeventattendancemode|both online and offline/i.test(combined)) return 'Hybrid';
  if (/on-campus|on campus|offline|in-person|auditorium|padur|chennai campus|offlineeventattendancemode/i.test(combined)) {
    return 'On-Campus';
  }
  return 'Online';
}

function inferHighlight(text: string): string {
  const prizePatterns = [
    /(?:₹|rs\.?\s*|inr\s*)[\d,.]+\s*(?:lakhs?|lakh|k|cr|crore)?(?:\s*(?:prize\s*pool|prizes?|stipend|\/month|per\s*month|lpa))?/i,
    /\$\s*[\d,.]+\s*(?:k|m)?(?:\s*(?:in\s*prizes?|prize\s*pool|grant|stipend))?/i,
    /\b\d+(?:\.\d+)?\s*lpa\b/i,
  ];
  for (const pat of prizePatterns) {
    const m = text.match(pat);
    if (m) return m[0].replace(/\s+/g, ' ').trim();
  }
  if (/free\s*entry|no\s*registration\s*fee/i.test(text)) return 'Free Registration';
  if (/certificate|e-certificate/i.test(text)) return 'Verified Certificate';
  return '';
}

function inferCampusChips(text: string, category: PostCategory): string[] {
  const lower = text.toLowerCase();
  const chips: string[] = [];
  if (/free|no fee|₹0/i.test(lower)) chips.push('Free Entry');
  if (/certificate/i.test(lower)) chips.push('E-Certificate');
  if (/team|squad|2-4|2–4|3-4/i.test(lower) || category === 'hackathon') chips.push('Teams of 2–4');
  if (/mentor|faculty/i.test(lower)) chips.push('Faculty Mentored');
  if (/od\b|on-duty|on duty/i.test(lower) || category === 'in-college') chips.push('OD Approved');
  return Array.from(new Set(chips)).slice(0, 4);
}

function inferTags(url: URL, text: string, category: PostCategory): string[] {
  const tags: string[] = [];
  const host = url.hostname.replace(/^www\./, '');
  const brand = host.split('.')[0];
  if (brand && brand.length > 2 && !['com', 'org', 'net', 'edu'].includes(brand)) {
    tags.push(brand.charAt(0).toUpperCase() + brand.slice(1));
  }
  const keywordPairs: [RegExp, string][] = [
    [/\b(ai|artificial intelligence|ml|machine learning|llm|genai)\b/i, 'AI & ML'],
    [/\b(web|react|next\.js|full[\s-]?stack|cloud)\b/i, 'Software'],
    [/\b(iot|robotics|embedded|hardware|drone|ece)\b/i, 'Hardware & IoT'],
    [/\b(cyber|security|ctf)\b/i, 'Cybersecurity'],
    [/\b(design|ui\/ux|figma|product)\b/i, 'Design'],
    [/\b(internship|placement|hiring|career)\b/i, 'Careers'],
  ];
  for (const [re, label] of keywordPairs) {
    if (re.test(text)) tags.push(label);
  }
  if (tags.length < 2) {
    tags.push(category === 'hackathon' ? 'Hackathon' : category === 'opening' ? 'Placement' : 'Campus Tech');
  }
  return Array.from(new Set(tags)).slice(0, 4);
}

function resolveAbsoluteImage(image: string | undefined, baseUrl: URL): string {
  if (!image) return '';
  try {
    const resolved = new URL(image, baseUrl);
    if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
      return resolved.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function titleFromUrlSlug(url: URL): string {
  const segments = url.pathname
    .split('/')
    .filter((s) => s && !/^(hackathons?|events?|competitions?|jobs?|internships?|o|p|detail|view|\d+)$/i.test(s));
  const raw = segments[segments.length - 1] || url.hostname.replace(/^www\./, '');
  const cleaned = decodeURIComponent(raw)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\d{5,}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return `Opportunity on ${url.hostname.replace(/^www\./, '')}`;
  return cleaned
    .split(' ')
    .map((w) => (w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

function isBotOrJsShell(title: string, html: string): boolean {
  const t = title.toLowerCase();
  if (
    !title ||
    /just a moment|attention required|access denied|cloudflare|enable javascript|verify you are human|unstop\s*[-–|]?\s*competitions|linkedin login|sign in/i.test(
      t
    )
  ) {
    return true;
  }
  if (html.length < 400 && !/<meta[^>]+og:title/i.test(html)) {
    return true;
  }
  return false;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFollowingSafeRedirects(
  initialUrl: URL,
  headers: Record<string, string>,
  timeoutMs: number
): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let currentUrl = initialUrl;

  try {
    for (let hop = 0; hop < 5; hop++) {
      const res = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        headers,
        signal: controller.signal,
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) return null;
        const resolved = new URL(location, currentUrl);
        const check = await validateOutboundUrl(resolved.toString());
        if (!check.ok) return null;
        currentUrl = check.url;
        continue;
      }

      return res;
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchMicrolinkFallback(targetUrl: URL): Promise<Partial<ParsedLinkResult> | null> {
  try {
    const mlUrl = `https://api.microlink.io/?url=${encodeURIComponent(targetUrl.toString())}`;
    const res = await fetchWithTimeout(
      mlUrl,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; HITSCampusHub/1.0)',
        },
      },
      6500
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      status?: string;
      data?: {
        title?: string;
        description?: string;
        image?: { url?: string } | null;
        logo?: { url?: string } | null;
        publisher?: string;
        date?: string;
      };
    };
    if (json.status !== 'success' || !json.data) return null;
    const title = (json.data.title || '').trim();
    if (!title || isBotOrJsShell(title, ' '.repeat(500))) return null;

    const description = (json.data.description || '').trim();
    const combined = `${title} ${description} ${json.data.publisher || ''}`;
    const category = inferCategory(targetUrl.toString(), combined);
    const mode = inferMode(combined);

    return {
      title,
      description:
        description ||
        `Explore details, eligibility criteria, and registration steps on ${json.data.publisher || targetUrl.hostname.replace(/^www\./, '')}.`,
      category,
      mode,
      deadline: toIsoDate(inferDateFromText(combined) || json.data.date, 14),
      venue:
        mode === 'Online'
          ? `${json.data.publisher || targetUrl.hostname.replace(/^www\./, '')} (Online Portal)`
          : 'Chennai / External Venue',
      highlight: inferHighlight(combined),
      cover_image: resolveAbsoluteImage(json.data.image?.url, targetUrl),
      campus_chips: inferCampusChips(combined, category),
      tags: inferTags(targetUrl, combined, category),
      liveExtracted: true,
      source: 'microlink',
    };
  } catch {
    return null;
  }
}

async function parsePortalLink(targetUrl: URL): Promise<ParsedLinkResult> {
  const urlString = targetUrl.toString();
  const hostClean = targetUrl.hostname.replace(/^www\./, '');

  // 1. Direct fetch with realistic Chrome User-Agent, safe redirect checks, and 6.5s timeout
  try {
    const res = await fetchFollowingSafeRedirects(
      targetUrl,
      {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      },
      6500
    );

    if (res && res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/html') || contentType.includes('application/xhtml')) {
        const html = (await res.text()).slice(0, 350_000);
        const ld = extractJsonLdEvent(html);
        const ogTitle = extractMetaContent(html, ['og:title', 'twitter:title']);
        const ogDesc = extractMetaContent(html, ['og:description', 'twitter:description', 'description']);
        const ogImage = extractMetaContent(html, ['og:image', 'og:image:secure_url', 'twitter:image', 'twitter:image:src']);
        const docTitle = extractTitleTag(html);

        const title = ld.name || ogTitle || docTitle;
        const description = ld.description || ogDesc;

        if (title && !isBotOrJsShell(title, html)) {
          const combined = `${title} ${description} ${ld.venue || ''}`;
          const category = inferCategory(urlString, combined);
          const mode = inferMode(combined, ld.attendanceMode);
          const inferredDate = ld.endDate || ld.startDate || inferDateFromText(combined);

          return {
            title,
            description:
              description ||
              `Official listing imported from ${hostClean}. Review eligibility, team rules, and registration instructions before applying.`,
            category,
            mode,
            deadline: toIsoDate(inferredDate, 14),
            venue:
              ld.venue ||
              (mode === 'Online' ? `${hostClean} Portal` : 'External Venue — Check Portal'),
            highlight: inferHighlight(combined),
            registration_url: urlString,
            cover_image: resolveAbsoluteImage(ld.image || ogImage, targetUrl),
            campus_chips: inferCampusChips(combined, category),
            tags: inferTags(targetUrl, combined, category),
            liveExtracted: true,
            source: 'direct',
          };
        }
      }
    }
  } catch {
    // Proceed to Microlink fallback
  }

  // 2. Microlink fallback for JS-rendered / Cloudflare-protected portals (Unstop, Devfolio, LinkedIn)
  const microlink = await fetchMicrolinkFallback(targetUrl);
  if (microlink && microlink.title) {
    return {
      title: microlink.title,
      description: microlink.description || '',
      category: microlink.category || 'external',
      mode: microlink.mode || 'Online',
      deadline: microlink.deadline || toIsoDate(undefined, 14),
      venue: microlink.venue || `${hostClean} Portal`,
      highlight: microlink.highlight || '',
      registration_url: urlString,
      cover_image: microlink.cover_image || '',
      campus_chips: microlink.campus_chips || [],
      tags: microlink.tags || [],
      liveExtracted: true,
      source: 'microlink',
    };
  }

  // 3. Clean URL-based fallback with transparent warning
  const fallbackTitle = titleFromUrlSlug(targetUrl);
  const category = inferCategory(urlString, fallbackTitle);
  const mode: EventMode = category === 'in-college' ? 'On-Campus' : 'Online';

  return {
    title: fallbackTitle,
    description: `External opportunity hosted on ${hostClean}. Automated metadata fetch was blocked by the portal, so please verify the title, deadline, venue, and eligibility instructions before publishing.`,
    category,
    mode,
    deadline: toIsoDate(undefined, 14),
    venue: mode === 'On-Campus' ? 'HITS Campus, Padur' : `${hostClean} (Online)`,
    highlight: '',
    registration_url: urlString,
    cover_image: '',
    campus_chips: inferCampusChips(fallbackTitle, category),
    tags: inferTags(targetUrl, fallbackTitle, category),
    liveExtracted: false,
    source: 'fallback',
    warning: `${hostClean} restricted automated scraping. Pre-filled smart defaults from the URL — review and pick a cover banner before publishing.`,
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const hasSupabase = Boolean(
      (process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) &&
        (process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    );
    res.json({
      status: 'ok',
      mode: hasSupabase ? 'supabase' : 'demo',
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/parse-link', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    if (!rawUrl.trim()) {
      res.status(400).json({ error: 'Please provide a portal URL to analyze.' });
      return;
    }

    const validation = await validateOutboundUrl(rawUrl);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    try {
      const result = await parsePortalLink(validation.url);
      res.json(result);
    } catch {
      res.status(502).json({ error: 'Unable to process the provided link right now.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HITS Campus Hub server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
