/**
 * Share an event the way a WhatsApp promo looks: the event image as a picture
 * with a caption (bold title, date, time and the event link).
 *
 *  - Phones (Web Share API with files): image + caption go straight to the
 *    chosen app (WhatsApp, Instagram, Messages, ...).
 *  - Browsers that can share text only: caption with the link.
 *  - Desktop browsers without sharing: caption copied to the clipboard.
 */

export interface ShareableEvent {
  title?: string;
  slug?: string;
  _id?: string;
  id?: string;
  eventDate?: string;
  /** Closed / cancelled / postponed events have no Share button. */
  status?: string | null;
  eventTime?: string;
  endTime?: string;
  mainImage?: string;
  eventImage?: string;
  galleryImages?: string[];
}

export type ShareOutcome = 'shared' | 'cancelled' | 'copied' | 'failed';

export interface ShareLabels {
  detailsLink: string;
  dateLabel: string;
  timeLabel: string;
}

/**
 * Shared links always point at the public website (VITE_PUBLIC_SITE_URL), so a
 * link shared from a local/staging copy is still clickable and opens the live
 * event page. Falls back to the current site.
 */
const PUBLIC_SITE_URL = (import.meta.env.VITE_PUBLIC_SITE_URL || '').replace(/\/$/, '');

export const getEventUrl = (event: ShareableEvent): string => {
  const key = event.slug || event._id || event.id || '';
  return `${PUBLIC_SITE_URL || window.location.origin}/events/${encodeURIComponent(key)}`;
};

export const getEventImageUrl = (event: ShareableEvent): string | undefined =>
  event.mainImage || event.eventImage || event.galleryImages?.[0] || undefined;

const intlLocale = (lang: string) => (lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');

const formatShareDate = (value: string | undefined, lang: string): string => {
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

/** "16:30" -> "4:30 PM" (or "4:30 م" in Arabic). Unknown formats are returned as typed. */
const formatShareTime = (value: string | undefined, lang: string): string => {
  const raw = value?.trim();
  if (!raw) return '';
  const match = raw.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return raw;
  const date = new Date(2000, 0, 1, Number(match[1]), Number(match[2]));
  return new Intl.DateTimeFormat(intlLocale(lang), { hour: 'numeric', minute: '2-digit', hour12: true }).format(date);
};

export const buildEventShareText = (event: ShareableEvent, lang: string, labels: ShareLabels): string => {
  const date = formatShareDate(event.eventDate, lang);
  const start = formatShareTime(event.eventTime, lang);
  const end = formatShareTime(event.endTime, lang);
  const time = start && end ? `${start} – ${end}` : start;

  // No emojis: WhatsApp Desktop's wa.me links corrupt them into "�".
  const lines = [`*${(event.title || '').trim()}*`, ''];
  if (date) lines.push(`${labels.dateLabel} ${date}`);
  if (time) lines.push(`${labels.timeLabel} ${time}`);
  if (date || time) lines.push('');
  lines.push(labels.detailsLink, getEventUrl(event));
  return lines.join('\n');
};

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

export const prefetchEventImage = (imageUrl?: string): Promise<File | null> => {
  if (!imageUrl) return Promise.resolve(null);
  const cached = imageFileCache.get(imageUrl);
  if (cached) return cached;

  const request = fetch(readableImageUrl(imageUrl), { mode: 'cors' })
    .then(async (response) => {
      if (!response.ok) return null;
      const blob = await response.blob();
      if (!blob.type.startsWith('image/')) return null;
      return new File([blob], `event.${extensionFor(blob.type)}`, { type: blob.type });
    })
    // e.g. the image host doesn't allow cross-origin reads: share without the picture
    .catch(() => null);

  imageFileCache.set(imageUrl, request);
  return request;
};

const isAbort = (error: unknown) => (error as DOMException)?.name === 'AbortError';

export const shareEvent = async (
  event: ShareableEvent,
  lang: string,
  labels: ShareLabels,
): Promise<ShareOutcome> => {
  const text = buildEventShareText(event, lang, labels);
  const title = event.title || '';

  if (typeof navigator.share === 'function') {
    const file = await prefetchEventImage(getEventImageUrl(event));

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

// ─── Desktop sharing ────────────────────────────────────────────────────────

/**
 * Phones/tablets get the system share sheet (it can attach the image).
 * Desktops get our own share window: desktop share sheets rarely list
 * WhatsApp, and some browsers (Firefox) have none at all.
 */
export const prefersNativeShare = (): boolean =>
  typeof navigator.share === 'function' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches;

/** The caption without WhatsApp's *bold* markers, for other apps. */
export const toPlainShareText = (text: string) => text.replace(/\*/g, '');

export interface EventShareLinks {
  whatsapp: string;
  facebook: string;
  x: string;
  linkedin: string;
  email: string;
}

export const getEventShareLinks = (event: ShareableEvent, text: string): EventShareLinks => {
  const url = encodeURIComponent(getEventUrl(event));
  const plain = toPlainShareText(text);
  return {
    // Opens WhatsApp Desktop / WhatsApp Web with the caption filled in.
    whatsapp: `https://wa.me/?text=${encodeURIComponent(text)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(plain)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    email: `mailto:?subject=${encodeURIComponent(event.title || '')}&body=${encodeURIComponent(plain)}`,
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
 * Copies the event image so it can be pasted into WhatsApp Desktop/Web, email,
 * etc. The blob is passed as a promise so Safari keeps the click permission.
 */
export const copyEventImage = async (event: ShareableEvent): Promise<boolean> => {
  if (!canCopyImage()) return false;
  const png = prefetchEventImage(getEventImageUrl(event)).then((file) => {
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

// ─── Copy link: the share message, ready to paste anywhere ─────────────────

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * The share message as HTML, for apps that paste formatted text (email, Word,
 * Google Docs, Teams...): event image, bold title, date, time, clickable link.
 */
export const buildEventShareHtml = (event: ShareableEvent, lang: string, labels: ShareLabels): string => {
  const url = getEventUrl(event);
  const image = getEventImageUrl(event);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  // Same lines as the text version, minus the title (bold below) and the link (clickable below).
  const lines = buildEventShareText(event, lang, labels)
    .split('\n')
    .slice(1)
    .filter((line) => line.trim() && line !== labels.detailsLink && line !== url);

  return [
    `<div dir="${dir}">`,
    image ? `<p><img src="${escapeHtml(image)}" alt="${escapeHtml(event.title || '')}" width="480" style="max-width:100%;height:auto;border-radius:8px"></p>` : '',
    `<p><b>${escapeHtml((event.title || '').trim())}</b></p>`,
    lines.length ? `<p>${lines.map(escapeHtml).join('<br>')}</p>` : '',
    `<p>${escapeHtml(labels.detailsLink)}<br><a href="${escapeHtml(url)}">${escapeHtml(url)}</a></p>`,
    '</div>',
  ].join('');
};

/**
 * Copies the share message (same text as Share) to the clipboard. Chats and
 * plain-text fields get the WhatsApp-style text (*bold* title, link -> preview
 * card with the event image); email/documents get the formatted HTML version.
 */
export const copyEventShare = async (
  event: ShareableEvent,
  lang: string,
  labels: ShareLabels,
): Promise<boolean> => {
  const text = buildEventShareText(event, lang, labels);
  const ClipboardItemCtor = (window as any).ClipboardItem;
  if (ClipboardItemCtor && typeof navigator.clipboard?.write === 'function') {
    try {
      const html = buildEventShareHtml(event, lang, labels);
      await navigator.clipboard.write([
        new ClipboardItemCtor({
          'text/plain': new Blob([text], { type: 'text/plain' }),
          'text/html': new Blob([html], { type: 'text/html' }),
        }),
      ]);
      return true;
    } catch {
      // fall back to plain text below
    }
  }
  return copyText(text);
};
