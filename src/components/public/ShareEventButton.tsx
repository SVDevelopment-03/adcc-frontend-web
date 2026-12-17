import React, { useEffect, useMemo, useState } from 'react';
import { Check, Image as ImageIcon, Link as LinkIcon, Mail, Share2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import * as DialogPrimitive from '@radix-ui/react-dialog@1.1.6';
import {
  buildEventShareText,
  canCopyImage,
  copyEventImage,
  copyEventShare,
  getEventImageUrl,
  getEventShareLinks,
  prefersNativeShare,
  prefetchEventImage,
  shareEvent,
  type ShareableEvent,
  type ShareLabels,
} from '../../utils/shareEvent';
import { isEventClosed } from '../../utils/eventStatus';

interface ShareEventButtonProps {
  event: ShareableEvent;
  /**
   * `overlay`: round icon on top of an event card image.
   * `pill`: outlined "Share" button, e.g. next to "Join this event".
   */
  variant?: 'overlay' | 'pill';
  className?: string;
}

/**
 * Shares the event image + title, date, time and link (see utils/shareEvent).
 * Opens a share window on every device: WhatsApp, Facebook, X, LinkedIn,
 * email and "Copy link". Phones also get "Share with image" (the system share
 * sheet with the picture attached) - the system sheet itself has no
 * "copy link" option once an image is attached.
 */
export function ShareEventButton({ event, variant = 'overlay', className = '' }: ShareEventButtonProps) {
  const { t, i18n } = useTranslation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const imageUrl = getEventImageUrl(event);
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const labels = {
    detailsLink: t('public.events.share.detailsLink'),
    dateLabel: t('public.events.share.dateLabel'),
    timeLabel: t('public.events.share.timeLabel'),
  };

  // Nothing to share once the event is over, cancelled or postponed.
  if (isEventClosed(event)) return null;

  const handleClick = (e: React.MouseEvent) => {
    // Never trigger the card's own navigation.
    e.preventDefault();
    e.stopPropagation();
    setDialogOpen(true);
  };

  const warmUp = () => {
    void prefetchEventImage(imageUrl);
  };

  const label = t('public.events.share.ariaLabel');
  const triggerProps = {
    type: 'button' as const,
    onClick: handleClick,
    onPointerEnter: warmUp,
    onPointerDown: warmUp,
    onFocus: warmUp,
    'aria-label': label,
  };

  const trigger =
    variant === 'pill' ? (
      <button
        {...triggerProps}
        className={`inline-flex h-[40px] items-center justify-center gap-1.5 rounded-full border-2 border-[#019839] bg-white px-[18px] text-[15px] font-semibold text-[#019839] transition-colors hover:bg-[#019839] hover:text-white disabled:opacity-60 md:h-[49px] md:gap-2 md:px-6 md:text-[16px] ${className}`}
      >
        <Share2 className="h-[16px] w-[16px] md:h-[18px] md:w-[18px]" />
        {t('public.events.share.button')}
      </button>
    ) : (
      <button
        {...triggerProps}
        title={label}
        className={`absolute left-4 top-4 z-[3] flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-[15px] transition-colors hover:bg-[#019839] disabled:opacity-60 ${className}`}
      >
        <Share2 className="h-[18px] w-[18px]" />
      </button>
    );

  return (
    <>
      {trigger}
      {dialogOpen && (
        <ShareEventDialog
          event={event}
          lang={lang}
          labels={labels}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      )}
    </>
  );
}

function ShareEventDialog({
  event,
  lang,
  labels,
  open,
  onOpenChange,
}: {
  event: ShareableEvent;
  lang: 'en' | 'ar';
  labels: ShareLabels;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const text = useMemo(() => buildEventShareText(event, lang, labels), [event, lang, labels.detailsLink, labels.dateLabel, labels.timeLabel]);
  const links = useMemo(() => getEventShareLinks(event, text), [event, text]);
  const imageUrl = getEventImageUrl(event);
  const imageCopySupported = !!imageUrl && canCopyImage();
  // Phones/tablets: offer the system share sheet (attaches the picture) and
  // skip the desktop "press Ctrl+V" image-copy step for WhatsApp.
  const isTouch = prefersNativeShare();
  const [nativeBusy, setNativeBusy] = useState(false);

  const handleShareWithImage = async () => {
    if (nativeBusy) return;
    setNativeBusy(true);
    try {
      const outcome = await shareEvent(event, lang, labels);
      if (outcome === 'shared') onOpenChange(false);
      if (outcome === 'copied') toast.success(t('public.events.share.copied'));
      if (outcome === 'failed') toast.error(t('public.events.share.failed'));
    } finally {
      setNativeBusy(false);
    }
  };

  // Start downloading the image as soon as the window opens, so copying it is instant.
  useEffect(() => {
    void prefetchEventImage(imageUrl);
  }, [imageUrl]);

  const openLink = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  /**
   * wa.me links can only carry text, so the picture can't be attached
   * automatically. Copy it to the clipboard first, then open WhatsApp with the
   * text filled in: the user just presses Ctrl+V (⌘V) in the chat.
   */
  const handleWhatsApp = async () => {
    if (isTouch) {
      // Opens the WhatsApp app with the message; the link shows the event image card.
      openLink(links.whatsapp);
      return;
    }
    let imageCopied = false;
    if (imageCopySupported) {
      // Don't hold WhatsApp back for a slow image (the browser may block the
      // new tab if it opens too long after the click).
      imageCopied = await Promise.race([
        copyEventImage(event),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 2500)),
      ]);
    }
    openLink(links.whatsapp);
    if (imageCopied) {
      const pasteKeys = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent) ? '⌘V' : 'Ctrl+V';
      toast.success(t('public.events.share.whatsappImageReady', { keys: pasteKeys }), { duration: 10000 });
    }
  };

  // "Copy link" copies the whole share message (title, date, time, link), so
  // pasting it anywhere gives the same format as sharing.
  const [linkCopied, setLinkCopied] = useState(false);
  const handleCopyLink = async () => {
    if (await copyEventShare(event, lang, labels)) {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2000);
      toast.success(t('public.events.share.linkCopied'));
    } else {
      toast.error(t('public.events.share.failed'));
    }
  };


  const options: Array<{ key: string; label: string; icon: React.ReactNode; color: string; onClick: () => void }> = [
    { key: 'whatsapp', label: t('public.events.share.whatsapp'), icon: <WhatsAppIcon />, color: '#25D366', onClick: handleWhatsApp },
    { key: 'facebook', label: t('public.events.share.facebook'), icon: <FacebookIcon />, color: '#1877F2', onClick: () => openLink(links.facebook) },
    { key: 'x', label: t('public.events.share.x'), icon: <XIcon />, color: '#000000', onClick: () => openLink(links.x) },
    { key: 'linkedin', label: t('public.events.share.linkedin'), icon: <LinkedInIcon />, color: '#0A66C2', onClick: () => openLink(links.linkedin) },
    { key: 'email', label: t('public.events.share.email'), icon: <Mail className="h-5 w-5" />, color: '#6B7280', onClick: () => { window.location.href = links.email; } },
  ];

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        {/* z-[1000]: above the fixed public header (z-[100]), like ComingSoonPopup. */}
        <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-[1000] bg-black/60" />
        <DialogPrimitive.Content
          className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed left-[50%] top-[50%] z-[1000] grid max-h-[calc(100dvh-2rem)] w-full max-w-[min(440px,calc(100%-2rem))] translate-x-[-50%] translate-y-[-50%] gap-4 overflow-y-auto rounded-2xl bg-white p-5 text-black shadow-lg duration-200 sm:p-6"
          onClick={(e) => e.stopPropagation()}
        >
        <div className="flex items-center justify-between gap-3">
          <DialogPrimitive.Title className="text-start text-[18px] font-semibold">
            {t('public.events.share.dialogTitle')}
          </DialogPrimitive.Title>
          <DialogPrimitive.Close
            aria-label={t('common.close', 'Close')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-black/60 transition-colors hover:bg-black/5 hover:text-black"
          >
            <X className="h-5 w-5" />
          </DialogPrimitive.Close>
        </div>
        <DialogPrimitive.Description className="sr-only">{event.title}</DialogPrimitive.Description>

        {/* Preview: what the shared message looks like */}
        <div className="overflow-hidden rounded-xl border border-black/10 bg-[#F0F2F5]">
          {imageUrl && (
            <img src={imageUrl} alt={event.title} className="h-[170px] w-full object-cover" />
          )}
          <p className="whitespace-pre-line px-4 py-3 text-start text-[13px] leading-relaxed text-black/80" dir="auto">
            {text.replace(/\*(.+?)\*/g, '$1')}
          </p>
        </div>

        {isTouch && (
          <button
            type="button"
            onClick={handleShareWithImage}
            disabled={nativeBusy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#019839] px-4 py-3 text-[14px] font-semibold text-white transition-opacity disabled:opacity-60"
          >
            <ImageIcon className="h-4 w-4" /> {t('public.events.share.shareWithImage')}
          </button>
        )}

        <div className="grid grid-cols-5 gap-2">
          {options.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={option.onClick}
              className="flex flex-col items-center gap-1.5 rounded-lg p-1.5 text-[11px] text-black/70 transition-colors hover:bg-black/5"
            >
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: option.color }}
              >
                {option.icon}
              </span>
              {option.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-black/15 px-4 py-2 text-[13px] font-medium hover:border-[#019839] hover:text-[#019839]"
        >
          {linkCopied ? <Check className="h-4 w-4 text-[#019839]" /> : <LinkIcon className="h-4 w-4" />}
          {linkCopied ? t('public.events.share.copied_short') : t('public.events.share.copyLink')}
        </button>

        {imageCopySupported && !isTouch && (
          <p className="text-start text-[12px] leading-snug text-black/50">{t('public.events.share.imageTip')}</p>
        )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

const brandIconProps = { className: 'h-5 w-5', viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true } as const;

function WhatsAppIcon() {
  return (
    <svg {...brandIconProps}>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35ZM12.05 21.5h-.01a9.47 9.47 0 0 1-4.83-1.32l-.35-.21-3.59.94.96-3.5-.23-.36a9.45 9.45 0 0 1-1.45-5.05c0-5.23 4.26-9.49 9.5-9.49a9.43 9.43 0 0 1 6.71 2.78 9.43 9.43 0 0 1 2.78 6.72c0 5.23-4.26 9.49-9.49 9.49Zm8.08-17.57A11.35 11.35 0 0 0 12.05.58C5.75.58.62 5.7.62 12a11.38 11.38 0 0 0 1.52 5.7L.5 23.68l6.1-1.6a11.4 11.4 0 0 0 5.44 1.39h.01c6.3 0 11.43-5.13 11.43-11.43 0-3.05-1.19-5.92-3.35-8.08Z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg {...brandIconProps}>
      <path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07Z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg {...brandIconProps} className="h-[18px] w-[18px]">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25H8.08l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg {...brandIconProps}>
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
    </svg>
  );
}
