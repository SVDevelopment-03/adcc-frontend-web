import api, { publicApi } from './api';
import { getCached, setCache, invalidateCache } from '../utils/apiCache';

/** A track/location riders can pick on an internal event's registration form. */
export interface EventRaceTrack {
  /** Set once saved; leads reference it. */
  _id?: string;
  name: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm (24h) */
  time: string;
}

export interface EventApiResponse {
  _id?: string;
  id?: string;
  title: string;
  titleAr?: string;
  description: string;
  descriptionAr?: string;
  mainImage?: string;
  eventImage?: string;
  eventDate: string;
  eventTime: string;
  endTime: string;
  address: string;
  country?: string;
  city?: string;
  maxParticipants: number;
  registrationFeeType?: 'free' | 'paid';
  registrationFeeAmount?: number;
  minAge?: number;
  maxAge?: number;
  youtubeLink?: string;
  registrationLink?: string;
  /** Optional map link for the event location. */
  locationLink?: string;
  /** `value` of the selected "event_organizer" lookup entry. */
  organizedBy?: string;
  /** Organiser name in the requested language (resolved by the API). */
  organizedByName?: string;
  status: 'Draft' | 'Open' | 'Full' | 'Closed' | 'Disabled' | 'Cancelled' | 'Postponed' | 'Completed' | 'Archived' | 'draft' | 'open' | 'full' | 'completed' | 'archived' | 'cancelled' | 'reoprn' | 'disable';
  createdAt?: string;
  updatedAt?: string;
  views?: number;
  registrations?: number;
  rating?: number;
  shares?: number;
  difficulty?: string;
  distance?: number;
  featured?: boolean;
  amenities?: string[];
  schedule?: { time: string; title: string; titleAr?: string; description?: string; descriptionAr?: string; order?: number }[];
  registrationOpen?: boolean;
  /** Admin "Close registration": event stays Open but takes no registrations. */
  registrationClosed?: boolean;
  category?: string;
  categories?: 'race' | 'community Ride' | 'Training & Clinics' | 'Awareness Rides' | 'Family & Kids' | 'Corporate Events' | 'National Events';
  rewards: {
    points: number;
    badgeName: string;
    badgeImage?: string;
  };
  slug?: string;
  communityId?: string;
  trackId?: string;
  isFeatured?: boolean;
  allowCancellation?: boolean;
  galleryImages: string[];
  /** App registrations (mobile app). */
  currentParticipants?: number;
  /** Website registration-form sign-ups: the participant count shown on the website. */
  formParticipants?: number;
  /** True only when the registration form has sign-ups; otherwise hide the count and list. */
  showParticipants?: boolean;
  /** Internal events collect leads through the public registration form. */
  isInternal?: boolean;
  raceTracks?: EventRaceTrack[];
  /** Auto-create next week's copy once this occurrence's ride is over. */
  repeatWeekly?: boolean;
}

export interface GetEventsParams {
  /** 'Trash' lists soft-deleted events (dashboard only). */
  status?: 'Draft' | 'Open' | 'Full' | 'Closed' | 'Disabled' | 'Completed' | 'Archived' | 'Upcoming' | 'Ongoing' | 'Trash' | string;
  city?: string;
  category?: string;
  level?: string;
  communityId?: string;
  search?: string;
  page?: number;
  limit?: number;
  /** Dashboard only: also return Draft/Disabled/Archived events (the API ignores it for non-staff). */
  includeUnpublished?: boolean;
}

export interface GetEventsResponse {
  success: boolean;
  message: string;
  data: {
    events: EventApiResponse[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  };
}

// Event categories are dashboard-managed — see hooks/useLookups.ts
// (`useEventCategories`) and components/events/EventCategories.tsx.

export const getEventsPage = async (params?: GetEventsParams): Promise<GetEventsResponse['data']> => {
  const cacheKey = `events-page:${JSON.stringify(params || {})}`;
  const cached = getCached<GetEventsResponse['data']>(cacheKey);
  if (cached) return cached;

  try {
    const requestParams = {
      status: params?.status,
      city: params?.city,
      category: params?.category,
      level: params?.level,
      communityId: params?.communityId,
      search: params?.search,
      includeUnpublished: params?.includeUnpublished ? 'true' : undefined,
      page: params?.page || 1,
      limit: params?.limit || 10,
    };

    const response = await api.get<GetEventsResponse>('/v1/events', {
      params: requestParams,
    });

    const payload = response.data?.data || {
      events: [],
      pagination: { page: params?.page || 1, limit: params?.limit || 10, total: 0, pages: 0 },
    };

    setCache(cacheKey, payload);
    return payload;
  } catch (error) {
    console.error('Error in getEventsPage:', error);
    throw error;
  }
};

/**
 * Every event (all pages). The API returns at most 100 per page, so callers
 * that need complete counts (e.g. events per track) must not use one page.
 */
export const getAllEventsAllPages = async (params?: GetEventsParams): Promise<EventApiResponse[]> => {
  const limit = 100;
  const first = await getEventsPage({ includeUnpublished: true, ...params, page: 1, limit });
  const events = [...first.events];
  const pages = Math.min(first.pagination?.pages || 1, 50);
  for (let page = 2; page <= pages; page += 1) {
    const next = await getEventsPage({ includeUnpublished: true, ...params, page, limit });
    events.push(...next.events);
  }
  return events;
};

// Get all events with optional filtering and pagination.
// Used by the admin dashboard only, so it includes unpublished (Draft/Disabled/Archived) events.
export const getAllEvents = async (params?: GetEventsParams): Promise<EventApiResponse[]> => {
  const response = await getEventsPage({ includeUnpublished: true, ...params });
  return response.events;
};

// Get event by ID for the admin dashboard — authenticated, so draft events can be opened
export const getEventByIdAdmin = async (id: string): Promise<EventApiResponse> => {
  try {
    const response = await api.get<any>(`/v1/events/${id}`);
    if ((response.data as any).data) {
      return (response.data as any).data;
    }
    return response.data;
  } catch (error) {
    console.error('Error fetching event:', error);
    throw error;
  }
};

// Get event by ID (public — draft events are not returned)
export const getEventById = async (id: string): Promise<EventApiResponse> => {
  try {
    const response = await publicApi.get<any>(`/v1/events/${id}`);
    // console.log('📋 getEventById called with id:', id);
    console.log('📥 getEventById response:', response.data);

    // Handle nested response structure
    if ((response.data as any).data) {
      return (response.data as any).data;
    }
    return response.data;
  } catch (error) {
    console.error('Error fetching event:', error);
    throw error;
  }
};

// Get event by ID in English (for edit forms — avoids localized values breaking dropdown matching)
export const getEventByIdEn = async (id: string): Promise<EventApiResponse> => {
  try {
    const response = await api.get<any>(`/v1/en/events/${id}`);
    if ((response.data as any).data) {
      return (response.data as any).data;
    }
    return response.data;
  } catch (error) {
    console.error('Error fetching event (en):', error);
    throw error;
  }
};

// Create event
// export const createEvent = async (eventData: Partial<EventApiResponse>): Promise<EventApiResponse> => {


//   invalidateCache('events');
//   try {
//     const response = await api.post<any>('/v1/events', eventData);
    
//     // Handle nested response structure
//     if ((response.data as any).data) {
//       return (response.data as any).data;
//     }
//     return response.data;
//   } catch (error) {
//     console.error('Error creating event:', error);
//     throw error;
//   }
// };

export const createEvent = async (
  eventData: any
): Promise<any> => {

  invalidateCache("events");

  try {

    const formData = new FormData();

    formData.append("title", eventData.title || "");


    if (eventData.titleAr) formData.append("titleAr", eventData.titleAr);
    formData.append("slug", eventData.slug || "");
    formData.append("category", eventData.category || "");
    formData.append("communityId", eventData.communityId || "");
    if (eventData.youtubeLink) formData.append("youtubeLink", eventData.youtubeLink);
    if (eventData.registrationLink) formData.append("registrationLink", eventData.registrationLink);
    if (eventData.locationLink) formData.append("locationLink", eventData.locationLink);
    if (eventData.organizedBy) formData.append("organizedBy", eventData.organizedBy);
    formData.append("description", eventData.description || "");
    if (eventData.descriptionAr) formData.append("descriptionAr", eventData.descriptionAr);
    formData.append("address", eventData.address || "");
    formData.append("country", eventData.country || "");
    formData.append("city", eventData.city || "");
    formData.append("trackId", eventData.trackId || "");
    formData.append("eventDate", eventData.eventDate || "");
    formData.append("eventTime", eventData.eventTime || "");
    formData.append("endTime", eventData.endTime || "");
    formData.append("distance", String(eventData.distance ?? ""));
    formData.append("difficulty", eventData.difficulty || "");
    formData.append("maxParticipants", String(eventData.maxParticipants ?? ""));
    formData.append("registrationFeeType", eventData.registrationFeeType || "free");
    formData.append("registrationFeeAmount", String(eventData.registrationFeeAmount ?? 0));
    formData.append("status", eventData.status || "Draft");
    formData.append("isFeatured", String(eventData.isFeatured ?? false));
    formData.append("allowCancellation", String(eventData.allowCancellation ?? true));
    formData.append("isPurposeBased", String(eventData.isPurposeBased ?? false));
    formData.append("isInternal", String(eventData.isInternal ?? false));
    if (Array.isArray(eventData.raceTracks)) {
      formData.append("raceTracks", JSON.stringify(eventData.raceTracks));
    }
    if (eventData.minAge != null) formData.append("minAge", String(eventData.minAge));
    if (eventData.maxAge != null) formData.append("maxAge", String(eventData.maxAge));
    if (eventData.eligibility) {
      formData.append("eligibility", JSON.stringify(eventData.eligibility));
    }
    if (eventData.schedule) {
      formData.append("schedule", JSON.stringify(eventData.schedule));
    }
    // Repeating event: backend creates one event per matching weekday
    if (Array.isArray(eventData.repeatWeekdays) && eventData.repeatUntil) {
      formData.append("repeatWeekdays", JSON.stringify(eventData.repeatWeekdays));
      formData.append("repeatUntil", eventData.repeatUntil);
    }
    // Send amenities as JSON string so backend can parse to array (FormData sends strings only)
    if (eventData.amenities && Array.isArray(eventData.amenities)) {
      formData.append("amenities", JSON.stringify(eventData.amenities));
    }
    
    if(eventData.badgeImage instanceof File ) {
  formData.append("badgeImage" ,  eventData.badgeImage)
    }

    // Images: backend multer expects mainImage/eventImage as files, but also
    // accepts a plain URL string in the body (see createEventSchema) — that's
    // the path taken when an image is picked from the media library instead
    // of freshly uploaded.
    if (eventData.mainImage instanceof File) {
      formData.append("mainImage", eventData.mainImage);
    } else if (typeof eventData.mainImage === 'string' && eventData.mainImage) {
      formData.append("mainImage", eventData.mainImage);
    }
    if (eventData.eventImage instanceof File) {
      formData.append("eventImage", eventData.eventImage);
    } else if (typeof eventData.eventImage === 'string' && eventData.eventImage) {
      formData.append("eventImage", eventData.eventImage);
    }


    // Gallery images (if backend supports this field)
    if (eventData.galleryImages && Array.isArray(eventData.galleryImages)) {
      eventData.galleryImages.forEach((file: File) => {
        if (file instanceof File) formData.append("galleryImages", file);
      });
    }

    

    // Do not set Content-Type: axios sets multipart/form-data with boundary for FormData
    const response = await api.post("/v1/events", formData);

    if (response.data?.data) {
      return response.data.data;
    }

    return response.data;

  } catch (error) {
    console.error("Error creating event:", error);
    throw error;
  }
};

/** Optional image files for multipart update (backend multer: mainImage, eventImage) */
export interface EventUpdateImageFiles {
  mainImage?: File;
  eventImage?: File;
  galleryImages?: File[];
}

// Update event: always send FormData so backend requireMultipartFormData middleware is satisfied
export const updateEvent = async (
  id: string,
  eventData: Partial<EventApiResponse> & { schedule?: { time: string; title: string }[]; amenities?: string[] },
  imageFiles?: EventUpdateImageFiles
): Promise<EventApiResponse> => {
  invalidateCache('events');
  try {
    const formData = new FormData();
    const d = eventData as Record<string, unknown>;
    const append = (key: string, value: unknown) => {
      if (value === undefined || value === null) return;
      if (typeof value === 'object' && !Array.isArray(value) && !(value instanceof File)) {
        formData.append(key, JSON.stringify(value));
        return;
      }
      if (Array.isArray(value)) {
        value.forEach((item) => formData.append(key, typeof item === 'object' ? JSON.stringify(item) : String(item)));
        return;
      }
      formData.append(key, String(value));
    };
    append('title', d.title);
    append('titleAr', d.titleAr);
    append('slug', d.slug);
    append('category', d.category);
    append('communityId', d.communityId);
    append('description', d.description);
    append('descriptionAr', d.descriptionAr);
    append('address', d.address);
    append('country', d.country);
    append('city', d.city);
    append('trackId', d.trackId);
    append('eventDate', d.eventDate);
    append('eventTime', d.eventTime);
    append('endTime', d.endTime);
    append('distance', d.distance);
    append('difficulty', d.difficulty);
    append('maxParticipants', d.maxParticipants);
    append('registrationFeeType', d.registrationFeeType);
    append('registrationFeeAmount', d.registrationFeeAmount);
    // schedule: send as single JSON string so backend gets array (multiple "schedule" fields become object)
    if (Array.isArray(d.schedule)) {
      formData.append('schedule', JSON.stringify(d.schedule));
    } else if (d.schedule !== undefined && d.schedule !== null) {
      formData.append('schedule', JSON.stringify([]));
    }
    if (Array.isArray(d.amenities)) {
      formData.append('amenities', JSON.stringify(d.amenities));
    } else if (d.amenities !== undefined && d.amenities !== null) {
      formData.append('amenities', JSON.stringify([]));
    }
    append('status', d.status);
    append('isFeatured', d.isFeatured);
    append('allowCancellation', d.allowCancellation);
    append('isPurposeBased', d.isPurposeBased);
    append('isInternal', d.isInternal);
    append('repeatWeekly', d.repeatWeekly);
    // Single JSON string so the backend gets an array (see schedule above)
    if (Array.isArray(d.raceTracks)) {
      formData.append('raceTracks', JSON.stringify(d.raceTracks));
    }
    append('youtubeLink', d.youtubeLink);
    append('registrationLink', d.registrationLink);
    append('locationLink', d.locationLink);
    // Sent even when empty so the organiser can be cleared
    append('organizedBy', d.organizedBy);
    append('minAge', d.minAge);
    append('maxAge', d.maxAge);
    if (d.eligibility != null) append('eligibility', d.eligibility);

    if (imageFiles?.mainImage instanceof File) formData.append('mainImage', imageFiles.mainImage);
    if (imageFiles?.eventImage instanceof File) formData.append('eventImage', imageFiles.eventImage);
    // No new file: a string cover is a media-library URL, or '' to clear a removed cover.
    // `eventImage` is kept in sync because cards display it first.
    if (!(imageFiles?.mainImage instanceof File) && typeof d.mainImage === 'string' && !d.mainImage.startsWith('blob:')) {
      formData.append('mainImage', d.mainImage);
      formData.append('eventImage', d.mainImage);
    }
    if (imageFiles?.galleryImages?.length) {
      imageFiles.galleryImages.forEach((file) => formData.append('galleryImages', file));
    }

    const response = await api.patch<any>(`/v1/events/${id}`, formData);
    if ((response.data as any).data) return (response.data as any).data;
    return response.data;
  } catch (error) {
    console.error('Error updating event:', error);
    throw error;
  }
};

// Close event registration
/** Close the event itself: status becomes Closed. */
export const closeEvent = async (id: string): Promise<EventApiResponse> => {
  invalidateCache('events');
  try {
    const response = await api.patch<any>(`/v1/events/${id}/close-event`);
    if ((response.data as any).data) return (response.data as any).data;
    return response.data;
  } catch (error) {
    console.error('Error closing event:', error);
    throw error;
  }
};

/** Close registration only: the event stays Open. */
export const closeEventRegistration = async (id: string): Promise<EventApiResponse> => {
  invalidateCache('events');
  try {
    const response = await api.patch<any>(`/v1/events/${id}/close-registration`);
    if ((response.data as any).data) return (response.data as any).data;
    return response.data;
  } catch (error) {
    console.error('Error closing registration:', error);
    throw error;
  }
};

// Reopen event registration
export const reopenEventRegistration = async (id: string): Promise<EventApiResponse> => {
  invalidateCache('events');
  try {
    const response = await api.patch<any>(`/v1/events/${id}/reopen-registration`);
    if ((response.data as any).data) return (response.data as any).data;
    return response.data;
  } catch (error) {
    console.error('Error reopening registration:', error);
    throw error;
  }
};

// Complete event
export const completeEvent = async (id: string): Promise<EventApiResponse> => {
  invalidateCache('events');
  try {
    const response = await api.patch<any>(`/v1/events/${id}/complete`);
    if ((response.data as any).data) return (response.data as any).data;
    return response.data;
  } catch (error) {
    console.error('Error completing event:', error);
    throw error;
  }
};

// Disable event
export const disableEvent = async (id: string): Promise<EventApiResponse> => {
  invalidateCache('events');
  try {
    const response = await api.patch<any>(`/v1/events/${id}/disable`);
    if ((response.data as any).data) return (response.data as any).data;
    return response.data;
  } catch (error) {
    console.error('Error disabling event:', error);
    throw error;
  }
};

// Cancel event — stays listed on the website with a "Cancelled" stamp; registered riders are notified
export const cancelEvent = async (id: string): Promise<EventApiResponse> => {
  invalidateCache('events');
  const response = await api.patch<any>(`/v1/events/${id}/cancel-event`);
  return (response.data as any)?.data ?? response.data;
};

// Duplicate event — creates a Draft copy (no participants, results or gallery)
export const duplicateEvent = async (id: string): Promise<EventApiResponse> => {
  invalidateCache('events');
  const response = await api.post<any>(`/v1/events/${id}/duplicate`);
  return (response.data as any)?.data ?? response.data;
};

// Delete event — moves it to the Trash (see restoreEvent / permanentlyDeleteEvent)
export const deleteEvent = async (id: string): Promise<void> => {
  invalidateCache('events');
  try {
    await api.delete(`/v1/events/${id}`);
  } catch (error) {
    console.error('Error deleting event:', error);
    throw error;
  }
};

// Restore an event from the Trash
export const restoreEvent = async (id: string): Promise<void> => {
  invalidateCache('events');
  try {
    await api.patch(`/v1/events/${id}/restore`);
  } catch (error) {
    console.error('Error restoring event:', error);
    throw error;
  }
};

// Permanently delete an event that is in the Trash
export const permanentlyDeleteEvent = async (id: string): Promise<void> => {
  invalidateCache('events');
  try {
    await api.delete(`/v1/events/${id}/permanent`);
  } catch (error) {
    console.error('Error permanently deleting event:', error);
    throw error;
  }
};

// Get event results/participants
export const getEventResults = async (id: string): Promise<any[]> => {
  try {
    const eventId = id;
    const response = await api.get(`/v1/events/${eventId}/results`);
    // Handle nested response structure
    const data = response.data?.data || response.data || [];
    // console.log("dataaa" , data)
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error getting event results:', error);
    throw error;
  }
};

// Add gallery images to an event (multipart/form-data)
export const addEventGalleryImages = async (eventId: string, files: File[]): Promise<any> => {
  console.log("event gerllery", File)
  try {
    const formData = new FormData();
    files.forEach((file) => formData.append('galleryImages', file));
    const response = await api.post<any>(`/v1/events/${eventId}/gallery`, formData);
    if ((response.data as any)?.data) return (response.data as any).data;
    return response.data;
  } catch (error) {
    console.error('Error adding event gallery images:', error);
    throw error;
  }
};

// Delete gallery image from event
export const deleteEventGalleryImage = async (
  eventId: string,
  imageUrl: string
): Promise<any> => {
  try {
    const response = await api.delete<any>(
      `/v1/events/${eventId}/gallery`,
      { data: { imageUrl } }
    );
    if ((response.data as any)?.data) {
      return (response.data as any).data;
    }
    return response.data;
  } catch (error) {
    console.error('Error deleting event gallery image:', error);
    throw error;
  }
};

// Event participants operations

export const checkInParticipant = async (
  eventId: string,
  userId: string
): Promise<any> => {
  try {
    const response = await api.patch(`/v1/events/${eventId}/participants/${userId}/check-in`);
    return (response as any).data?.data ?? response.data;
  } catch (error) {
    console.error('Error checking in participant:', error);
    throw error;
  }
};

export const markParticipantNoShow = async (
  eventId: string,
  userId: string
): Promise<any> => {
  try {
    const response = await api.patch(`/v1/events/${eventId}/participants/${userId}/no-show`);
    return (response as any).data?.data ?? response.data;
  } catch (error) {
    console.error('Error marking participant no-show:', error);
    throw error;
  }
};

export const checkInAllParticipants = async (eventId: string): Promise<any> => {
  try {
    const response = await api.patch(`/v1/events/${eventId}/participants/check-in-all`);
    return (response as any).data?.data ?? response.data;
  } catch (error) {
    console.error('Error checking in all participants:', error);
    throw error;
  }
};

// Mark all event participants as no-show
export const markAllParticipantsNoShow = async (eventId: string): Promise<any> => {
  try {
    const response = await api.patch(`/v1/events/${eventId}/participants/no-show-all`);
    return (response as any).data?.data ?? response.data;
  } catch (error) {
    console.error('Error marking all participants no-show:', error);
    throw error;
  }
};

// Remove a participant from an event
export const removeEventParticipant = async (
  eventId: string,
  userId: string
): Promise<void> => {
  try {
    await api.delete(`/v1/events/${eventId}/participants/${userId}`);
  } catch (error) {
    console.error('Error removing event participant:', error);
    throw error;
  }
};

// Admin: update rank/time for a single participant result
export const adminUpdateParticipantResult = async (
  eventId: string,
  userId: string,
  data: { rank?: number | null; time?: string; points?: number | null }
): Promise<any> => {
  try {
    const response = await api.patch(`/v1/events/${eventId}/participants/${userId}/result`, data);
    return response.data?.data ?? response.data;
  } catch (error) {
    console.error('Error updating participant result:', error);
    throw error;
  }
};

// Export event results as CSV (goes through axios interceptors)
export const exportEventResultsCsv = async (eventId: string): Promise<Blob> => {
  try {
    const response = await api.get(`/v1/events/${eventId}/results/export`, {
      responseType: 'blob',
    });
    return response.data as Blob;
  } catch (error) {
    console.error('Error exporting event results CSV:', error);
    throw error;
  }
};

// ─── Internal event leads ───────────────────────────────────────────────────

export const EVENT_LEAD_CITIES = [
  'Abu Dhabi',
  'Dubai',
  'Sharjah',
  'Ajman',
  'Umm Al Quwain',
  'Ras Al Khaimah',
  'Fujairah',
  'Al Ain',
  'Al Dhafra',
] as const;

export type EventLeadCity = (typeof EVENT_LEAD_CITIES)[number];
export type EventLeadGender = 'Male' | 'Female';

export interface EventLeadInput {
  firstName: string;
  lastName: string;
  /** YYYY-MM-DD */
  dateOfBirth: string;
  mobileNumber: string;
  email: string;
  gender: EventLeadGender;
  nationality: string;
  /** Only asked for UAE nationals */
  city?: EventLeadCity;
  emergencyContactName: string;
  emergencyContactNumber: string;
  /** `_id`s of picked event raceTracks (the form no longer asks for them) */
  raceTrackIds?: string[];
}

export interface EventLead extends Omit<EventLeadInput, 'raceTrackIds'> {
  _id: string;
  eventId: string;
  raceTracks: { trackId: string; name: string; date: string; time: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface EventLeadsPage {
  items: EventLead[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export const submitEventLead = async (eventId: string, input: EventLeadInput): Promise<void> => {
  await publicApi.post(`/v1/events/${eventId}/leads`, input);
};

export const getEventLeads = async (
  eventId: string,
  params?: { trackId?: string; page?: number; limit?: number; trash?: boolean; email?: string }
): Promise<EventLeadsPage> => {
  const { data } = await api.get(`/v1/events/${eventId}/leads`, { params });
  return (data?.data ?? data) as EventLeadsPage;
};

/** Moves a lead to the Trash (restorable). */
export const trashEventLead = async (eventId: string, leadId: string): Promise<void> => {
  await api.delete(`/v1/events/${eventId}/leads/${leadId}`);
};

export const restoreEventLead = async (eventId: string, leadId: string): Promise<void> => {
  await api.patch(`/v1/events/${eventId}/leads/${leadId}/restore`);
};

/** Only works on a lead that is already in the Trash. */
export const permanentlyDeleteEventLead = async (eventId: string, leadId: string): Promise<void> => {
  await api.delete(`/v1/events/${eventId}/leads/${leadId}/permanent`);
};

export const exportEventLeadsCsv = async (
  eventId: string,
  params?: { trackId?: string }
): Promise<Blob> => {
  const response = await api.get(`/v1/events/${eventId}/leads/export`, {
    params,
    responseType: 'blob',
  });
  return response.data as Blob;
};

/** "2026-10-29" + "16:30" → "29 October · 4:30 PM" (Arabic numerals/month names when lang is "ar"). */
export const formatRaceTrackSchedule = (track: Pick<EventRaceTrack, 'date' | 'time'>, lang = 'en'): string => {
  const isArabic = lang.startsWith('ar');
  const [year, month, day] = (track.date || '').split('-').map(Number);
  const [hours, minutes] = (track.time || '').split(':').map(Number);
  const parts: string[] = [];
  if (year && month && day) {
    parts.push(
      new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(isArabic ? 'ar-AE' : 'en-GB', {
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      })
    );
  }
  if (Number.isFinite(hours) && Number.isFinite(minutes)) {
    parts.push(
      new Date(Date.UTC(2000, 0, 1, hours, minutes)).toLocaleTimeString(isArabic ? 'ar-AE' : 'en-US', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'UTC',
      })
    );
  }
  return parts.join(' · ');
};
