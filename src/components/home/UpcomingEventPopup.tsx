import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarDays, Clock, MapPin, X } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog@1.1.6";
import { useLocale } from "../../contexts/LocaleContext";
import { getEventsPage, type EventApiResponse } from "../../services/eventsApi";
import {
  isEventCancelledOrPostponed,
  isEventFull,
  isRegistrationClosed,
} from "../../utils/eventStatus";
import { formatShareDate, formatShareTime } from "../../utils/share";

/** How long after the home page loads the popup opens. */
const POPUP_DELAY_MS = 5000;
/** Closed once in this browser visit (tab session): don't show it again until the next visit. */
const DISMISSED_KEY = "adcc-home-event-popup-dismissed";

const eventTime = (event: EventApiResponse) => new Date(event.eventDate).getTime();

/**
 * Event titles the popup never features, matched on the English `title`
 * (case- and space-insensitive). "She Rides" repeats weekly, so it is always
 * the soonest upcoming event and would otherwise fill the popup every week;
 * skipping it lets the next real event (e.g. a series race) show instead.
 * Remove an entry here to let that event appear in the popup again.
 */
const POPUP_SKIP_TITLES = ["she rides"];
const normalizeTitle = (title: string) => title.toLowerCase().replace(/[^a-z0-9]/g, "");
const SKIP = new Set(POPUP_SKIP_TITLES.map(normalizeTitle));

/** The soonest upcoming event (today or later, Open/Full), or null when there is none. */
async function fetchNextEvent(): Promise<EventApiResponse | null> {
  const { events } = await getEventsPage({ status: "Upcoming", page: 1, limit: 20 });
  const upcoming = (events || [])
    .filter((event) => !Number.isNaN(eventTime(event)) && !isEventCancelledOrPostponed(event))
    .filter((event) => !SKIP.has(normalizeTitle(event.title || "")))
    .sort((a, b) => eventTime(a) - eventTime(b));
  return upcoming[0] ?? null;
}

/**
 * Home page popup for the next upcoming event. Opens 5 seconds after the page
 * loads on every visit until that event's day has passed (the API then stops
 * returning it as Upcoming and the following event takes its place).
 */
export function UpcomingEventPopup() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventApiResponse | null>(null);
  const [open, setOpen] = useState(false);

  // Refetched on language change so the title / venue are in the page language
  useEffect(() => {
    let cancelled = false;
    fetchNextEvent()
      .then((next) => {
        if (!cancelled) setEvent(next);
      })
      .catch(() => {
        /* No popup when events can't be loaded */
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const eventKey = event?._id || event?.slug || "";

  useEffect(() => {
    if (!eventKey) return;
    // "/?eventPopup" opens it straight away, even if it was closed this visit (preview / testing)
    const forced = new URLSearchParams(window.location.search).has("eventPopup");
    if (!forced && sessionStorage.getItem(DISMISSED_KEY) === eventKey) return;
    const timer = window.setTimeout(() => setOpen(true), forced ? 300 : POPUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [eventKey]);

  if (!event) return null;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) sessionStorage.setItem(DISMISSED_KEY, eventKey);
  };

  const slug = encodeURIComponent(event.slug || event._id || event.id || "");
  const detailsPath = `/events/${slug}`;
  const registrationLink = event.registrationLink?.trim();
  // Register Now only while the event takes registrations
  const canRegister = !isRegistrationClosed(event) && !isEventFull(event);

  const go = (path: string) => {
    handleOpenChange(false);
    navigate(path);
  };

  const handleRegister = () => {
    if (event.isInternal) {
      go(`${detailsPath}/register`);
    } else if (registrationLink) {
      handleOpenChange(false);
      window.open(registrationLink, "_blank", "noopener,noreferrer");
    } else {
      // App-registered events: the details page explains how to join in the app
      go(detailsPath);
    }
  };

  const image = event.mainImage || event.eventImage || "";
  const date = formatShareDate(event.eventDate, locale);
  const start = formatShareTime(event.eventTime, locale);
  const end = formatShareTime(event.endTime, locale);
  const time = start && end ? `${start} – ${end}` : start;
  // Add the city only when the address doesn't already name it ("Abu Dhabi, UAE" + "Abu Dhabi")
  const address = event.address?.trim() || "";
  const city = event.city?.trim() || "";
  const venue =
    city && !address.toLowerCase().includes(city.toLowerCase())
      ? [address, city].filter(Boolean).join(", ")
      : address || city;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-[1000] bg-black/60" />
        {/* Portaled outside .public-layout, so set the site's body font here */}
        <DialogPrimitive.Content
          aria-describedby={undefined}
          style={{ fontFamily: '"Outfit", "Noto Sans Arabic", sans-serif' }}
          className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed left-[50%] top-[50%] z-[1000] flex max-h-[calc(100dvh-2rem)] w-full max-w-[min(860px,calc(100%-2rem))] translate-x-[-50%] translate-y-[-50%] flex-col overflow-hidden rounded-2xl bg-[#EAF4FF] shadow-2xl duration-200 md:flex-row"
        >
          <DialogPrimitive.Close
            aria-label={t("public.home.eventPopup.close", "Close")}
            className="absolute end-3 top-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black text-white transition-opacity hover:opacity-80"
          >
            <X className="h-4 w-4" strokeWidth={3} />
          </DialogPrimitive.Close>

          {/* Whole image, never cropped: it keeps its own proportions */}
          {image && (
            <div className="flex w-full shrink-0 items-center justify-center bg-[#435974] md:w-[46%]">
              <img
                src={image}
                alt={event.title}
                className="block h-auto max-h-[40dvh] w-full object-contain md:max-h-[calc(100dvh-2rem)]"
              />
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6 text-start md:p-9">
            <DialogPrimitive.Title className="pe-8 text-[24px] font-bold leading-tight text-black md:text-[30px]">
              {event.title}
            </DialogPrimitive.Title>

            <ul className="flex flex-col gap-3 text-[15px] text-black/80 md:text-[16px]">
              {date && (
                <li className="flex items-start gap-3">
                  <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-[#435974]" />
                  <span>{date}</span>
                </li>
              )}
              {time && (
                <li className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#435974]" />
                  <span dir="auto">{time}</span>
                </li>
              )}
              {venue && (
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#435974]" />
                  <span>{venue}</span>
                </li>
              )}
            </ul>

            {event.description && (
              <p className="line-clamp-3 text-[14px] leading-relaxed text-black/65 md:text-[15px]">
                {event.description}
              </p>
            )}

            <div className="mt-auto flex flex-wrap gap-3 pt-2">
              {canRegister && (
                <button
                  type="button"
                  onClick={handleRegister}
                  className="min-h-[46px] cursor-pointer rounded-full bg-[#019839] px-6 text-[16px] font-bold text-[#FFF9EF] transition-colors hover:bg-[#017a2e]"
                >
                  {t("public.home.eventPopup.registerNow", "Register Now")}
                </button>
              )}
              <button
                type="button"
                onClick={() => go(detailsPath)}
                className="min-h-[46px] cursor-pointer rounded-full border-2 border-[#019839] px-6 text-[16px] font-bold text-[#019839] transition-colors hover:bg-[#019839] hover:text-white"
              >
                {t("public.home.eventPopup.viewDetails", "View Event Details")}
              </button>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
