import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '../contexts/LocaleContext';
import { getLookups, LookupItem } from '../services/lookupsApi';

export interface LookupOption {
  value: string;
  label: string;
}

/**
 * Fetches an active, admin-managed lookup list (e.g. event categories) and
 * resolves each entry's display label for the current locale. Pass
 * `parentValue` for hierarchical lists (e.g. cities scoped to a country).
 */
export function useLookupList(type: string, parentValue?: string) {
  const { locale } = useLocale();
  const [items, setItems] = useState<LookupItem[]>([]);
  const [loading, setLoading] = useState(true);
  // Bumped when the tab regains focus, so entries added on the Data &
  // Categories page (opened in another tab) appear without a reload.
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') setRefreshKey((k) => k + 1);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const isRefresh = refreshKey > 0;
    if (!isRefresh) setLoading(true);
    getLookups(type, parentValue)
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch(() => {
        // A failed background refresh keeps the list already on screen
        if (!cancelled && !isRefresh) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [type, parentValue, refreshKey]);

  const options = useMemo<LookupOption[]>(
    () =>
      items.map((item) => ({
        value: item.value,
        label: locale === 'ar' && item.labelAr ? item.labelAr : item.label,
      })),
    [items, locale]
  );

  /**
   * Resolve a stored value (e.g. event.category) to its localized label,
   * falling back to the raw value. Older records sometimes store the English
   * label ("Community Rides") instead of the value ("Community Ride"), in any
   * casing, so the value and both labels are matched case-insensitively.
   */
  const resolveLabel = useMemo(() => {
    const key = (text: string) => text.trim().toLowerCase();
    const map = new Map<string, string>();
    for (const item of items) {
      const display = locale === 'ar' && item.labelAr ? item.labelAr : item.label;
      for (const candidate of [item.label, item.labelAr, item.value]) {
        if (candidate && !map.has(key(candidate))) map.set(key(candidate), display);
      }
      // The stored value wins over a label that happens to be spelled the same.
      if (item.value) map.set(key(item.value), display);
    }
    return (value?: string | null) => (value ? map.get(key(value)) ?? value : '');
  }, [items, locale]);

  return { items, options, loading, resolveLabel };
}

/** Convenience wrapper for the event-category lookup type. */
export function useEventCategories() {
  return useLookupList('event_category');
}

/** Event organisers ("Organised by" on the event forms and public event page). */
export function useEventOrganizers() {
  return useLookupList('event_organizer');
}

/** Community category tags (multi-select "type"/"category" picklist). */
export function useCommunityCategories() {
  return useLookupList('community_category');
}

/** Community purpose (Awareness, Charity, Corporate, ...). */
export function useCommunityPurposeTypes() {
  return useLookupList('community_purpose');
}

/** Community/track terrain (Paved Road, Gravel, Mixed, Mountain). */
export function useCommunityTerrainTypes() {
  return useLookupList('community_terrain');
}

/** GCC countries. */
export function useCountries() {
  return useLookupList('country');
}

/**
 * Cities scoped to a country (pass the country's `value`, e.g. "UAE").
 * Returns an empty list until a country is selected.
 */
export function useCities(countryValue?: string) {
  return useLookupList('city', countryValue || undefined);
}

/** Track facilities (Lighting, Parking, Cafes, ...). */
export function useTrackFacilities() {
  return useLookupList('track_facility');
}

/** Event amenities (Water, Toilets, Parking, Medical Support, ...). */
export function useEventAmenities() {
  return useLookupList('event_amenity');
}

/** Challenge types (Distance, Frequency, Duration, Social, Event). */
export function useChallengeTypes() {
  return useLookupList('challenge_type');
}

/** Challenge target units (km, hours, rides, events). */
export function useChallengeUnits() {
  return useLookupList('challenge_unit');
}

/** News categories (Club News, Rides & Events, Challenges, ...). */
export function useNewsCategories() {
  return useLookupList('news_category');
}
