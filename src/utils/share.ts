/**
 * Share anything on the site (events, tracks, challenges, communities, store
 * products, marketplace listings, news) the way a WhatsApp promo looks: the
 * picture with a caption of a bold title, a few detail lines and the link.
 *
 *  - Phones (Web Share API with files): image + caption go straight to the
 *    chosen app (WhatsApp, Instagram, Messages, ...).
 *  - Browsers that can share text only: caption with the link.
 *  - Desktop browsers: our own share window (see components/public/ShareButton).
 */

/** What a share needs; build it from whichever model a page has. */
export interface ShareContent {
  title: string;
  /** Absolute link to the page on the public website (see publicShareUrl). */
  url: string;
  imageUrl?: string;
  /** Lines under the title, already labelled: "Date: Monday, 15 December 2026". Empty ones are dropped. */
  details?: Array<string | null | undefined | false>;
  /** Line above the link, e.g. "Track details:". */
  linkLabel: string;
}

export type ShareOutcome = 'shared' | 'cancelled' | 'copied' | 'failed';

/**
 * Shared links always point at the public website (VITE_PUBLIC_SITE_URL), so a
 * link shared from a local/staging copy is still clickable and opens the live
 * page. Falls back to the current site.
 */
export const PUBLIC_SITE_URL = (import.meta.env.VITE_PUBLIC_SITE_URL || '').replace(/\/$/, '');

/** "/tracks/al-qudra" -> "https://adcyclingclub.ae/tracks/al-qudra". */
export const publicShareUrl = (path: string): string =>
  `${PUBLIC_SITE_URL || window.location.origin}${path.startsWith('/') ? path : `/${path}`}`;

/** The current page on the public website (keeps dashboard-changed page paths). */
export const currentPageShareUrl = (): string => publicShareUrl(window.location.pathname);

// ─── Formatting helpers for the detail lines ────────────────────────────────

export const intlLocale = (lang: string) => (lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');

/** "Monday, 15 December 2026" (Latin digits in Arabic too). */
export const formatShareDate = (value: string | Date | undefined | null, lang: string): string => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(intlLocale(lang), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
};

/** "15 December 2026", for ranges and publish dates. */
export const formatShareShortDate = (value: string | Date | undefined | null, lang: string): string => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(intlLocale(lang), { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
};

/** "16:30" -> "4:30 PM" (or "4:30 م" in Arabic). Unknown formats are returned as typed. */
export const formatShareTime = (value: string | undefined | null, lang: string): string => {
  const raw = value?.trim();
  if (!raw) return '';
  const match = raw.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return raw;
  const date = new Date(2000, 0, 1, Number(match[1]), Number(match[2]));
  return new Intl.DateTimeFormat(intlLocale(lang), { hour: 'numeric', minute: '2-digit', hour12: true }).format(date);
};

/** "Label: value", or null when there is no value (the line is then left out). */
export const shareLine = (label: string, value: string | number | null | undefined): string | null => {
  const text = value === null || value === undefined ? '' : String(value).trim();
  return text ? `${label} ${text}` : null;
};

const detailLines = (content: ShareContent): string[] =>
  (content.details || []).filter((line): line is string => typeof line === 'string' && line.trim() !== '');

// ─── The share message ─────────────────────────────────────────────────────

export const buildShareText = (content: ShareContent): string => {
  // No emojis: WhatsApp Desktop's wa.me links corrupt them into "�".
  const lines = [`*${content.title.trim()}*`, ''];
  const details = detailLines(content);
  if (details.length) lines.push(...details, '');
  lines.push(content.linkLabel, content.url);
  return lines.join('\n');
};

/** The caption without WhatsApp's *bold* markers, for other apps. */
export const toPlainShareText = (text: string) => text.replace(/\*/g, '');

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * The share message as HTML, for apps that paste formatted text (email, Word,
 * Google Docs, Teams...): image, bold title, detail lines, clickable link.
 */
export const buildShareHtml = (content: ShareContent, lang: string): string => {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const details = detailLines(content);
  return [
    `<div dir="${dir}">`,
    content.imageUrl
      ? `<p><img src="${escapeHtml(content.imageUrl)}" alt="${escapeHtml(content.title)}" width="480" style="max-width:100%;height:auto;border-radius:8px"></p>`
      : '',
    `<p><b>${escapeHtml(content.title.trim())}</b></p>`,
    details.length ? `<p>${details.map(escapeHtml).join('<br>')}</p>` : '',
    `<p>${escapeHtml(content.linkLabel)}<br><a href="${escapeHtml(content.url)}">${escapeHtml(content.url)}</a></p>`,
    '</div>',
  ].join('');
};

// ─── The picture ───────────────────────────────────────────────────────────

// Image files are fetched once and reused, and fetching starts as soon as the
// pointer reaches the button, so the share sheet opens right after the tap
// (Safari only allows sharing shortly after the user's tap).
const imageFileCache = new Map<string, Promise<File | null>>();

const extensionFor = (type: string) =>
  type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : type.includes('gif') ? 'gif' : 'jpg';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

/**
 * Same-site images are read directly. Images on other hosts (the S3 bucket
 * sends no CORS headers, so the browser can't read them) go through the
 * backend's GET /v1/share/image, which only serves our own bucket.
 */
const readableImageUrl = (imageUrl: string): string => {
  try {
    const url = new URL(imageUrl, window.location.origin);
    if (url.origin === window.location.origin) return url.href;
    return `${API_BASE_URL}/v1/share/image?url=${encodeURIComponent(url.href)}`;
  } catch {
    return imageUrl;
  }
};

export const prefetchShareImage = (imageUrl?: string): Promise<File | null> => {
  if (!imageUrl) return Promise.resolve(null);
  const cached = imageFileCache.get(imageUrl);
  if (cached) return cached;

  const request = fetch(readableImageUrl(imageUrl), { mode: 'cors' })
    .then(async (response) => {
      if (!response.ok) return null;
      const blob = await response.blob();
      if (!blob.type.startsWith('image/')) return null;
      return new File([blob], `share.${extensionFor(blob.type)}`, { type: blob.type });
    })
    // e.g. the image host doesn't allow cross-origin reads: share without the picture
    .catch(() => null);

  imageFileCache.set(imageUrl, request);
  return request;
};

// ─── Sharing ───────────────────────────────────────────────────────────────

const isAbort = (error: unknown) => (error as DOMException)?.name === 'AbortError';

/** System share sheet with the picture attached; text only, or a copy, where that isn't possible. */
export const shareNative = async (content: ShareContent): Promise<ShareOutcome> => {
  const text = buildShareText(content);
  const title = content.title;

  if (typeof navigator.share === 'function') {
    const file = await prefetchShareImage(content.imageUrl);

    if (file && navigator.canShare?.({ files: [file] })) {
      try {
        // The link is inside the caption: passing `url` too makes some apps drop the text.
        await navigator.share({ files: [file], title, text });
        return 'shared';
      } catch (error) {
        if (isAbort(error)) return 'cancelled';
        // fall through to a text-only share
      }
    }

    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (error) {
      if (isAbort(error)) return 'cancelled';
      // fall through to copying
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
};

/**
 * Phones/tablets get the system share sheet (it can attach the image).
 * Desktops get our own share window: desktop share sheets rarely list
 * WhatsApp, and some browsers (Firefox) have none at all.
 */
export const prefersNativeShare = (): boolean =>
  typeof navigator.share === 'function' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

export interface ShareLinks {
  whatsapp: string;
  facebook: string;
  x: string;
  linkedin: string;
  email: string;
}

export const getShareLinks = (content: ShareContent, text: string): ShareLinks => {
  const url = encodeURIComponent(content.url);
  const plain = toPlainShareText(text);
  return {
    // Opens WhatsApp Desktop / WhatsApp Web with the caption filled in.
    whatsapp: `https://wa.me/?text=${encodeURIComponent(text)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(plain)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    email: `mailto:?subject=${encodeURIComponent(content.title)}&body=${encodeURIComponent(plain)}`,
  };
};

export const canCopyImage = (): boolean =>
  typeof window !== 'undefined' &&
  typeof (window as any).ClipboardItem === 'function' &&
  typeof navigator.clipboard?.write === 'function';

/** Clipboards only take PNG images, so other formats are redrawn as PNG. */
const toPngBlob = async (file: File): Promise<Blob> => {
  if (file.type === 'image/png') return file;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG conversion failed'))), 'image/png'),
  );
};

/**
 * Copies the picture so it can be pasted into WhatsApp Desktop/Web, email,
 * etc. The blob is passed as a promise so Safari keeps the click permission.
 */
export const copyShareImage = async (imageUrl?: string): Promise<boolean> => {
  if (!imageUrl || !canCopyImage()) return false;
  const png = prefetchShareImage(imageUrl).then((file) => {
    if (!file) throw new Error('Image unavailable');
    return toPngBlob(file);
  });
  try {
    const ClipboardItemCtor = (window as any).ClipboardItem;
    await navigator.clipboard.write([new ClipboardItemCtor({ 'image/png': png })]);
    return true;
  } catch {
    return false;
  }
};

export const copyText = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

/**
 * Copies the share message (same text as Share) to the clipboard. Chats and
 * plain-text fields get the WhatsApp-style text (*bold* title, link -> preview
 * card with the image); email/documents get the formatted HTML version.
 */
export const copyShareMessage = async (content: ShareContent, lang: string): Promise<boolean> => {
  const text = buildShareText(content);
  const ClipboardItemCtor = (window as any).ClipboardItem;
  if (ClipboardItemCtor && typeof navigator.clipboard?.write === 'function') {
    try {
      await navigator.clipboard.write([
        new ClipboardItemCtor({
          'text/plain': new Blob([text], { type: 'text/plain' }),
          'text/html': new Blob([buildShareHtml(content, lang)], { type: 'text/html' }),
        }),
      ]);
      return true;
    } catch {
      // fall back to plain text below
    }
  }
  return copyText(text);
};
