import React from 'react';
import { useTranslation } from 'react-i18next';

interface EventClosedOverlayProps {
  /** Smaller stamp for thumbnails (e.g. the 128px dashboard list image). */
  size?: 'sm' | 'md';
  /** Stamp text; defaults to "Event Closed" ("Event Cancelled" / "Event Postponed" by status). */
  label?: string;
  /** The event's status: cancelled/postponed events get their own stamp. */
  status?: string | null;
}

/**
 * Watermark for the image of an event that is over. Render it inside a
 * `position: relative; overflow: hidden` wrapper around the image.
 */
export function EventClosedOverlay({ size = 'md', label, status }: EventClosedOverlayProps) {
  const { t } = useTranslation();
  const small = size === 'sm';

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.45)',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    >
      <span
        style={{
          transform: 'rotate(-12deg)',
          border: `${small ? 2 : 2.5}px solid rgba(255, 255, 255, 0.9)`,
          borderRadius: small ? 6 : 8,
          // Scales with the screen: compact on phones, a little larger on desktop.
          padding: small ? '3px 8px' : 'clamp(3px, 0.8vw, 5px) clamp(10px, 2.4vw, 14px)',
          color: 'rgba(255, 255, 255, 0.95)',
          fontSize: small ? 11 : 'clamp(12px, 3.4vw, 16px)',
          fontWeight: 800,
          letterSpacing: small ? 1 : 'clamp(1px, 0.4vw, 2px)',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          textShadow: '0 1px 4px rgba(0, 0, 0, 0.5)',
        }}
      >
        {label ??
          (status === 'Cancelled'
            ? t('common.eventCancelled', 'Event Cancelled')
            : status === 'Postponed'
              ? t('common.eventPostponed', 'Event Postponed')
              : t('common.eventClosed', 'Event Closed'))}
      </span>
    </div>
  );
}
