/**
 * Statuses that mean an event is over regardless of its date. A cancelled or
 * postponed event counts as closed: it stays listed (with an "Event Cancelled" /
 * "Event Postponed" stamp) but has no "View details" button, no detail page and
 * takes no registrations.
 */
const CLOSED_STATUSES = ['Completed', 'Closed', 'Cancelled', 'Postponed', 'Archived'];

type EventLike = { eventDate?: string | Date | null; status?: string | null };

const eventTime = (event: EventLike): number => {
  if (!event.eventDate) return NaN;
  return new Date(event.eventDate).getTime();
};

/**
 * Every place is taken: the event is marked Full, or it has a Max Participants
 * limit and the registrations (app + website, `currentParticipants`) reached it.
 */
export const isEventFull = (event: {
  status?: string | null;
  maxParticipants?: number | null;
  currentParticipants?: number | null;
}): boolean =>
  event.status === 'Full' ||
  (!!event.maxParticipants && event.maxParticipants > 0 && (event.currentParticipants ?? 0) >= event.maxParticipants);

/** Places left, or null when the event has no limit. */
export const getSpotsLeft = (event: { maxParticipants?: number | null; currentParticipants?: number | null }): number | null =>
  event.maxParticipants && event.maxParticipants > 0
    ? Math.max(event.maxParticipants - (event.currentParticipants ?? 0), 0)
    : null;

/** The admin cancelled the event (Events → Cancel Event). */
export const isEventCancelled = (event: EventLike): boolean => event.status === 'Cancelled';

/** The admin set the event to Postponed (Edit → Status). */
export const isEventPostponed = (event: EventLike): boolean => event.status === 'Postponed';

/**
 * Cancelled or postponed: the event stays listed by its date with a stamp,
 * but can't be opened or joined.
 */
export const isEventCancelledOrPostponed = (event: EventLike): boolean =>
  isEventCancelled(event) || isEventPostponed(event);

/** The event's day is over (it stays current through the whole event day). */
export const isEventDatePast = (event: EventLike): boolean => {
  const time = eventTime(event);
  if (Number.isNaN(time)) return false;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return time < startOfToday.getTime();
};

/**
 * An event is closed once its date has passed (it stays open through the whole
 * event day) or its status says it is over.
 */
export const isEventClosed = (event: EventLike): boolean => {
  if (event.status && CLOSED_STATUSES.includes(event.status)) return true;
  return isEventDatePast(event);
};

/**
 * No registrations: the event is closed, or the admin closed registration only
 * (the event then still shows as Open but has no Join / register form).
 */
export const isRegistrationClosed = (event: EventLike & { registrationClosed?: boolean | null }): boolean =>
  isEventClosed(event) || event.registrationClosed === true;

/** The status shown on event cards and offered in the events filter. */
export type EventDisplayStatus = 'Open' | 'Full' | 'Postponed' | 'Cancelled' | 'Closed';

/**
 * Cancelled / Postponed as set by the admin; Closed once the event is over
 * (its day has passed, or it is marked Closed/Completed/Archived); Full when
 * every place is taken; otherwise Open.
 */
export const getEventDisplayStatus = (event: EventLike & {
  maxParticipants?: number | null;
  currentParticipants?: number | null;
}): EventDisplayStatus => {
  if (isEventCancelled(event)) return 'Cancelled';
  if (isEventPostponed(event)) return 'Postponed';
  if (isEventClosed(event)) return 'Closed';
  if (isEventFull(event)) return 'Full';
  return 'Open';
};

/**
 * Open events first (soonest first), closed events last (most recently ended
 * first); a cancelled event is ordered by its date only. Mirrors the ordering of GET /v1/events.
 */
export const sortClosedEventsLast = <T extends EventLike>(events: T[]): T[] => {
  // A cancelled/postponed event keeps its place by date; it only moves down once its day has passed.
  const closedForOrder = (event: EventLike) =>
    isEventCancelledOrPostponed(event) ? isEventDatePast(event) : isEventClosed(event);
  return [...events].sort((a, b) => {
    const aClosed = closedForOrder(a);
    const bClosed = closedForOrder(b);
    if (aClosed !== bClosed) return aClosed ? 1 : -1;
    const aTime = eventTime(a);
    const bTime = eventTime(b);
    if (Number.isNaN(aTime) || Number.isNaN(bTime)) return 0;
    return aClosed ? bTime - aTime : aTime - bTime;
  });
};

type ChallengeLike = { endDate?: string | Date | null; startDate?: string | Date | null; status?: string | null };

const startOfToday = (): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today.getTime();
};

/**
 * A challenge is closed once its end date has passed (it stays open through
 * the whole end day) or its status says it is completed.
 */
export const isChallengeClosed = (challenge: ChallengeLike): boolean => {
  if (challenge.status === 'Completed') return true;
  if (!challenge.endDate) return false;
  const end = new Date(challenge.endDate).getTime();
  return !Number.isNaN(end) && end < startOfToday();
};

/**
 * Open challenges first (earliest start first), closed challenges last (most
 * recently ended first). Mirrors the ordering of GET /v1/challenges.
 */
export const sortClosedChallengesLast = <T extends ChallengeLike>(challenges: T[]): T[] => {
  const time = (value?: string | Date | null) => (value ? new Date(value).getTime() : NaN);
  return [...challenges].sort((a, b) => {
    const aClosed = isChallengeClosed(a);
    const bClosed = isChallengeClosed(b);
    if (aClosed !== bClosed) return aClosed ? 1 : -1;
    const diff = aClosed ? time(b.endDate) - time(a.endDate) : time(a.startDate) - time(b.startDate);
    return Number.isNaN(diff) ? 0 : diff;
  });
};
