import { formatShareDate, formatShareTime, publicShareUrl, shareLine, type ShareContent } from './share';

/**
 * An event as a share (see utils/share): the event image with a caption of the
 * bold title, date, time and the event link.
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

export interface EventShareLabels {
  detailsLink: string;
  dateLabel: string;
  timeLabel: string;
}

export const getEventUrl = (event: ShareableEvent): string =>
  publicShareUrl(`/events/${encodeURIComponent(event.slug || event._id || event.id || '')}`);

export const getEventImageUrl = (event: ShareableEvent): string | undefined =>
  event.mainImage || event.eventImage || event.galleryImages?.[0] || undefined;

export const eventShareContent = (event: ShareableEvent, lang: string, labels: EventShareLabels): ShareContent => {
  const start = formatShareTime(event.eventTime, lang);
  const end = formatShareTime(event.endTime, lang);
  return {
    title: event.title || '',
    url: getEventUrl(event),
    imageUrl: getEventImageUrl(event),
    details: [
      shareLine(labels.dateLabel, formatShareDate(event.eventDate, lang)),
      shareLine(labels.timeLabel, start && end ? `${start} – ${end}` : start),
    ],
    linkLabel: labels.detailsLink,
  };
};
