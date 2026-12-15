import React from 'react';
import { useTranslation } from 'react-i18next';
import { getEventDisplayStatus, type EventDisplayStatus } from '../../utils/eventStatus';

const COLORS: Record<EventDisplayStatus, { background: string; color: string }> = {
  Open: { background: '#E6F6EC', color: '#019839' },
  Full: { background: '#E8EFFD', color: '#2457C5' },
  Postponed: { background: '#FFF3DD', color: '#B26B00' },
  Cancelled: { background: '#FDE9E9', color: '#C62828' },
  Closed: { background: '#EDEDED', color: '#5A5A5A' },
};

const LABEL_KEYS: Record<EventDisplayStatus, string> = {
  Open: 'public.events.listing.filters.status.open',
  Full: 'public.events.listing.filters.status.full',
  Postponed: 'public.events.listing.filters.status.postponed',
  Cancelled: 'public.events.listing.filters.status.cancelled',
  Closed: 'public.events.listing.filters.status.closed',
};

interface EventStatusBadgeProps {
  event: {
    status?: string | null;
    eventDate?: string | Date | null;
    maxParticipants?: number | null;
    currentParticipants?: number | null;
  };
  style?: React.CSSProperties;
}

/** Pill showing whether an event is Open, Full, Postponed, Cancelled or Closed. */
export function EventStatusBadge({ event, style }: EventStatusBadgeProps) {
  const { t } = useTranslation();
  const status = getEventDisplayStatus(event);
  const { background, color } = COLORS[status];

  return (
    <div
      className="event-status-badge"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 12px',
        borderRadius: 999,
        background,
        color,
        fontSize: 12,
        fontWeight: 600,
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      <span
        aria-hidden="true"
        style={{ width: 7, height: 7, borderRadius: '50%', background: color, flexShrink: 0 }}
      />
      {t(LABEL_KEYS[status], status)}
    </div>
  );
}
