import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { eventShareContent, type ShareableEvent } from '../../utils/shareEvent';
import { isEventClosed } from '../../utils/eventStatus';
import { ShareButton } from './ShareButton';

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
 * Shares the event image + title, date, time and link (see ShareButton).
 * Closed, cancelled and postponed events have nothing to share.
 */
export function ShareEventButton({ event, variant = 'overlay', className = '' }: ShareEventButtonProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith('ar') ? 'ar' : 'en';
  const detailsLink = t('public.events.share.detailsLink');
  const dateLabel = t('public.events.share.dateLabel');
  const timeLabel = t('public.events.share.timeLabel');
  const content = useMemo(
    () => eventShareContent(event, lang, { detailsLink, dateLabel, timeLabel }),
    [event, lang, detailsLink, dateLabel, timeLabel],
  );

  // Nothing to share once the event is over, cancelled or postponed.
  if (isEventClosed(event)) return null;

  return <ShareButton content={content} kind="event" variant={variant} className={className} />;
}
