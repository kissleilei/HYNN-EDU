/**
 * Shared client-side input validation, URL safety, CSV escaping, and exam answer helpers.
 */

const CSV_FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Escapes a value for RFC 4180 CSV output and neutralizes spreadsheet formula prefixes.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const neutralized = CSV_FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

/**
 * Strips path separators and unsafe filesystem characters from downloaded filenames.
 */
export function sanitizeFilename(name: string, fallback = 'export'): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_')
    .trim()
    .slice(0, 60);
  return cleaned || fallback;
}

/**
 * Allows relative app assets, https/http URLs, blob preview URLs, and image data URLs only.
 * Blocks javascript:, vbscript:, and non-image data: schemes (e.g. data:text/html).
 */
export function sanitizeMediaUrl(url: string | undefined | null, fallback = ''): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/')) return trimmed;
  if (trimmed.startsWith('blob:')) return trimmed;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

/**
 * Allows only https:// or http:// URLs for external anchor links.
 */
export function sanitizeExternalHttpUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Validates that a DingTalk custom robot webhook uses HTTPS on the official DingTalk host.
 */
export function isSafeDingTalkWebhookUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname === 'oapi.dingtalk.com';
  } catch {
    return false;
  }
}

/**
 * Extracts normalized option letter key (A-H) from strings like "A. 选项", "A、选项", or "A 选项".
 */
export function extractOptionKey(option: string): string {
  const trimmed = option.trim();
  const match = trimmed.match(/^([A-H])(?:[\.、\s）\)]|$)/i);
  if (match) return match[1].toUpperCase();
  return trimmed;
}

/**
 * Normalizes multi-select answer keys separated by ASCII/Chinese commas, spaces, or slashes.
 */
export function normalizeMultiAnswer(value: string): string {
  return value
    .split(/[,，\s/、]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
    .sort()
    .join(',');
}
