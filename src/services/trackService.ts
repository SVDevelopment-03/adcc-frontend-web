import { api, publicApi } from "./api";
import { getCached, setCache, invalidateCache } from "../utils/apiCache";
import type { EventApiResponse } from "./eventsApi";

export type FacilityType =
  | "water"
  | "toilets"
  | "parking"
  | "lights"
  | "cafes"
  | "bikeRental"
  | "firstAid"
  | "changingRooms";

export interface ITrackFacility {
  facilities?: FacilityType[];
}

/** Backend track type literal (API uses "costal") */
export type TrackTypeBackend =
  | "circuit"
  | "road"
  | "costal"
  | "desert"
  | "urban";

export type SurfaceTypeBackend = "asphalt" | "concrete" | "mixed";

export type TrackStatusBackend =
  | "open"
  | "limited"
  | "closed"
  | "archived"
  | "disabled";

/**
 * Backend ITrack shape (matches API /v1/tracks).
 * Document fields id, createdAt, updatedAt are set by the server.
 */
export interface ITrack {
  _id?: string;
  title: string;
  titleAr?: string;
  description: string;
  descriptionAr?: string;
  image?: string;
  coverImage?: string;
  city: string;
  zipcode?: string;
  distance: number;
  elevation: string;
  trackType: TrackTypeBackend;
  avgtime?: string;
  pace?: string;
  /** API accepts flat array of facility options */
  facilities?: FacilityType[];
  estimatedTime?: string;
  loopOptions?: number[];
  difficulty?: string;
  category?: string;
  surfaceType: SurfaceTypeBackend;
  status: TrackStatusBackend;
  slug?: string;
  country?: string;
  safetyNotes?: string;
  helmetRequired?: boolean;
  area?: string;
  displayPriority?: number;
  nightRidingAllowed?: boolean;
  visibility?: string;
  /** Required by backend as array (can be empty []) */
  galleryImages: string[];
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

/** Payload for POST {{baseUrl}}/v1/tracks - create track */
export type CreateTrackRequest = Omit<
  ITrack,
  "_id" | "createdAt" | "updatedAt"
> & {
  title: string;
  titleAr?: string;
  description: string;
  descriptionAr?: string;
  city: string;
  distance: number;
  elevation: string;
  trackType: TrackTypeBackend;
  surfaceType: SurfaceTypeBackend;
  status: TrackStatusBackend;
  galleryImages: string[];
};

export const UAE_CITIES = [
  "Abu Dhabi",
  "Dubai",
  "Sharjah",
  "Ajman",
  "Umm Al Quwain",
  "Ras Al Khaimah",
  "Fujairah",
  "Al Ain",
];

export interface Track {
  id: string;
  title: string;
  titleAr?: string;
  descriptionAr?: string;
  city: string;
  area: string;
  distance: number;
  elevation?: string;
  difficulty: "easy" | "medium" | "hard";
  hasLighting: boolean;
  safetyLevel: "low" | "medium" | "high";
  trafficLevel: "lLow" | "medium" | "high";
  helmetRequired: boolean;
  nightRidingAllowed: boolean;
  safetyNotes: string;
  shortDescription: string;
  eventsCount: number;
  image: string;
  coverImage?: string;
  galleryImages?: string[];
  mapPreview?: string;
  trackType?: string;
  country?: string;
  visibility?: string;
  displayPriority?: string;
  latitude?: number;
  longitude?: number;
  estimatedTime?: string;
  loopOptions?: number[];
  surfaceType: "Asphalt" | "Concrete";
  status: "open" | "limited" | "closed" | "archived" | "disabled";
  slug?: string;
  avgtime?: string;
  facilities?: ITrackFacility[];
  createdAt: string;
  updatedAt?: string;
}

export interface TrackFormData extends Omit<
  Track,
  "id" | "createdAt" | "eventsCount"
> {
  id?: string;
}

// Utility types for forms
export type TrackField = keyof Track;

// Validation schema type
export interface TrackValidationRules {
  [key: string]: {
    required?: boolean;
    min?: number;
    max?: number;
    pattern?: RegExp;
    message: string;
  };
}

export interface GetTracksPageParams {
  page?: number;
  limit?: number;
  city?: string;
  difficulty?: string;
  status?: string;
  type?: string;
  visibility?: string;
  publicOnly?: boolean;
  search?: string;
}

export interface TracksPage {
  tracks: Track[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface TrackEventsPage {
  events: EventApiResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

const normalizeTracksPage = (
  body: any,
  fallback: { page: number; limit: number },
): TracksPage => {
  const data = body?.data ?? body;
  const tracks =
    data && Array.isArray(data.tracks)
      ? data.tracks
      : Array.isArray(data)
        ? data
        : Array.isArray(body?.tracks)
          ? body.tracks
          : [];
  const pagination = data?.pagination ?? body?.pagination;
  const total = Number(pagination?.total ?? data?.total ?? body?.total ?? tracks.length);
  const page = Number(pagination?.page ?? data?.page ?? body?.page ?? fallback.page);
  const limit = Number(pagination?.limit ?? data?.limit ?? body?.limit ?? fallback.limit);
  const pagesValue =
    pagination?.pages ??
    pagination?.totalPages ??
    data?.pages ??
    data?.totalPages ??
    Math.ceil(total / Math.max(1, limit));
  const pages = Number(pagesValue || 1);

  return {
    tracks,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, pages),
    },
  };
};

export const getTracksPageEn = async (params?: GetTracksPageParams): Promise<TracksPage> => {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 10;
  const requestParams = {
    page,
    limit,
    city: params?.city,
    difficulty: params?.difficulty,
    status: params?.status,
    type: params?.type,
    visibility: params?.visibility,
    publicOnly: params?.publicOnly,
    search: params?.search,
  };
  const cacheKey = `tracks_en_page:${JSON.stringify(requestParams)}`;
  const cached = getCached<TracksPage>(cacheKey);
  if (cached) return cached;

  try {
    const response = await api.get("/v1/en/tracks", {
      params: requestParams,
    });
    const result = normalizeTracksPage(response.data, { page, limit });
    setCache(cacheKey, result);
    return result;
  } catch (error) {
    console.error("Error fetching tracks page:", error);
    throw error;
  }
};

export const getTracksPage = async (params?: GetTracksPageParams): Promise<TracksPage> => {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 10;
  const requestParams = {
    page,
    limit,
    city: params?.city,
    difficulty: params?.difficulty,
    status: params?.status,
    type: params?.type,
    visibility: params?.visibility,
    publicOnly: params?.publicOnly,
    search: params?.search,
  };
  const cacheKey = `tracks_page:${JSON.stringify(requestParams)}`;
  const cached = getCached<TracksPage>(cacheKey);
  if (cached) return cached;

  try {
    const response = await api.get("/v1/tracks", {
      params: requestParams,
    });
    const result = normalizeTracksPage(response.data, { page, limit });
    setCache(cacheKey, result);
    return result;
  } catch (error) {
    console.error("Error fetching tracks page:", error);
    throw error;
  }
};

// Get all tracks (optionally with pagination; default limit 500 for dropdowns)
export const getAllTracks = async (params?: {
  page?: number;
  limit?: number;
}): Promise<Track[]> => {
  const cacheKey = `tracks:${params?.page || 1}:${params?.limit || 500}`;
  const cached = getCached<Track[]>(cacheKey);
  if (cached) return cached;

  try {
    const response = await api.get("/v1/tracks", {
      params: { limit: params?.limit ?? 500, page: params?.page ?? 1 },
    });
    const body = response.data as {
      data?: Track[] | { tracks?: Track[] };
      tracks?: Track[];
    };
    let result: Track[];
    if (Array.isArray(body?.data)) result = body.data;
    else {
      const data = body?.data as { tracks?: Track[] } | undefined;
      if (data && Array.isArray(data.tracks)) result = data.tracks;
      else if (Array.isArray(body?.tracks)) result = body.tracks;
      else if (Array.isArray(body)) result = body;
      else result = [];
    }
    setCache(cacheKey, result);
    return result;
  } catch (error) {
    console.error("Error fetching tracks:", error);
    throw error;
  }
};

// Get all tracks in English (for event forms where country/city filtering needs consistent English values)
export const getAllTracksEn = async (params?: {
  page?: number;
  limit?: number;
}): Promise<Track[]> => {
  const cacheKey = `tracks_en:${params?.page || 1}:${params?.limit || 500}`;
  const cached = getCached<Track[]>(cacheKey);
  if (cached) return cached;

  try {
    const response = await api.get("/v1/en/tracks", {
      params: { limit: params?.limit ?? 500, page: params?.page ?? 1 },
    });
    const body = response.data as {
      data?: Track[] | { tracks?: Track[] };
      tracks?: Track[];
    };
    let result: Track[];
    if (Array.isArray(body?.data)) result = body.data;
    else {
      const data = body?.data as { tracks?: Track[] } | undefined;
      if (data && Array.isArray(data.tracks)) result = data.tracks;
      else if (Array.isArray(body?.tracks)) result = body.tracks;
      else if (Array.isArray(body)) result = body;
      else result = [];
    }
    setCache(cacheKey, result);
    return result;
  } catch (error) {
    console.error("Error fetching tracks:", error);
    throw error;
  }
};

// Get track by ID
export const getTrackById = async (trackId: string): Promise<Track> => {
  try {
    const response = await publicApi.get<any>(`/v1/tracks/${trackId}`);
    // console.log('getTrackById response:', response.data);
    if ((response.data as any).data) {
      return (response.data as any).data;
    }
    return response.data;
  } catch (error) {
    console.error("Error fetching track:", error);
    throw error;
  }
};

/** Image files for FormData (same key names as backend: image, coverImage, galleryImages) */
export interface TrackImageFiles {
  image?: File;
  coverImage?: File;
  galleryImages?: File[];
}

function buildTrackFormData(
  trackData: Record<string, unknown>,
  imageFiles?: TrackImageFiles,
): FormData {
  const formData = new FormData();
  const scalarKeys = [
    "title",
    "titleAr",
    "slug",
    "description",
    "descriptionAr",
    "trackType",
    "country",
    "city",
    "area",
    "distance",
    "difficulty",
    "surfaceType",
    "elevation",
    "estimatedTime",
    "safetyNotes",
    "helmetRequired",
    "nightRidingAllowed",
    "status",
    "visibility",
    "displayPriority",
  ];
  scalarKeys.forEach((key) => {
    const val = trackData[key];
    if (val === undefined || val === null) return;
    formData.append(key, String(val));
  });
  if (trackData.loopOptions != null && Array.isArray(trackData.loopOptions)) {
    formData.append("loopOptions", JSON.stringify(trackData.loopOptions));
  }
  if (trackData.facilities != null) {
    const f = trackData.facilities;
    if (Array.isArray(f)) formData.append("facilities", JSON.stringify(f));
    else formData.append("facilities", String(f));
  }
  // A freshly selected file always wins; otherwise fall back to a plain URL
  // on trackData (e.g. an image picked from the media library instead of
  // uploaded) — backend accepts either (see createTrackSchema/updateTrackSchema).
  // `blob:` URLs are just local previews and are never sent.
  const isRemoteUrl = (val: unknown): val is string =>
    typeof val === "string" && /^https?:\/\//.test(val);

  if (imageFiles?.image instanceof File) {
    formData.append("image", imageFiles.image);
  } else if (isRemoteUrl(trackData.image)) {
    formData.append("image", trackData.image);
  }
  if (imageFiles?.coverImage instanceof File) {
    formData.append("coverImage", imageFiles.coverImage);
  } else if (isRemoteUrl(trackData.coverImage)) {
    formData.append("coverImage", trackData.coverImage);
  }
  if (imageFiles?.galleryImages?.length) {
    imageFiles.galleryImages.forEach((file) =>
      formData.append("galleryImages", file),
    );
  }
  return formData;
}

// Create track – send as FormData (same key names as backend)
export const createTrack = async (
  trackData: CreateTrackRequest | TrackFormData,
  imageFiles?: TrackImageFiles,
): Promise<Track & { success?: boolean; message?: string }> => {
  invalidateCache("tracks");
  try {
    const d = trackData as unknown as Record<string, unknown>;
    const formData = buildTrackFormData(d, imageFiles);
    const response = await api.post<{
      data?: Track;
      success?: boolean;
      message?: string;
    }>("/v1/tracks", formData);
    const body = response.data as {
      data?: Track;
      success?: boolean;
      message?: string;
    };
    if (body?.data) {
      return {
        ...body.data,
        success: body.success ?? true,
        message: body.message,
      };
    }
    return body as Track & { success?: boolean; message?: string };
  } catch (error) {
    console.error("Error creating track:", error);
    throw error;
  }
};

// Update track – always send FormData (same key names as backend)
export const updateTrack = async (
  trackId: string,
  trackData: Partial<TrackFormData>,
  imageFiles?: TrackImageFiles,
): Promise<Track> => {
  invalidateCache("tracks");
  try {
    const d = {
      ...trackData,
      galleryImages: trackData.galleryImages ?? [],
    } as Record<string, unknown>;
    const formData = buildTrackFormData(d, imageFiles);
    const response = await api.patch<any>(`/v1/tracks/${trackId}`, formData);
    if ((response.data as any).data) return (response.data as any).data;
    return response.data;
  } catch (error) {
    console.error("Error updating track:", error);
    throw error;
  }
};

// Remove a single image from a track's gallery — the generic PATCH /:trackId
// update merges/appends gallery images rather than replacing the array, so
// removing an already-saved gallery image has to go through this dedicated
// endpoint instead (DELETE /:trackId/gallery), which does the actual $pull.
export const deleteTrackGalleryImage = async (
  trackId: string,
  imageUrl: string,
): Promise<string[]> => {
  invalidateCache("tracks");
  try {
    const response = await api.delete<any>(`/v1/tracks/${trackId}/gallery`, {
      data: { imageUrl },
    });
    return (response.data as any)?.data?.galleryImages ?? [];
  } catch (error) {
    console.error("Error removing track gallery image:", error);
    throw error;
  }
};

// Delete track — moves it to the Trash (see restoreTrack / permanentlyDeleteTrack)
export const deleteTrack = async (id: string): Promise<void> => {
  invalidateCache("tracks");
  try {
    await api.delete(`/v1/tracks/${id}`);
  } catch (error) {
    console.error("Error deleting track:", error);
    throw error;
  }
};

// Tracks currently in the Trash (dashboard only, not cached)
export const getTrashedTracks = async (): Promise<Track[]> => {
  try {
    // English codes (status/difficulty/city), like getAllTracksEn: the Tracks
    // list translates them itself and its filters compare English values.
    const response = await api.get("/v1/en/tracks", {
      params: { status: "trash", limit: 500, page: 1 },
    });
    const data = (response.data as any)?.data ?? response.data;
    if (Array.isArray(data?.tracks)) return data.tracks;
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Error fetching trashed tracks:", error);
    throw error;
  }
};

// Restore a track from the Trash
export const restoreTrack = async (id: string): Promise<void> => {
  invalidateCache("tracks");
  try {
    await api.patch(`/v1/tracks/${id}/restore`);
  } catch (error) {
    console.error("Error restoring track:", error);
    throw error;
  }
};

// Permanently delete a track that is in the Trash
export const permanentlyDeleteTrack = async (id: string): Promise<void> => {
  invalidateCache("tracks");
  try {
    await api.delete(`/v1/tracks/${id}/permanent`);
  } catch (error) {
    console.error("Error permanently deleting track:", error);
    throw error;
  }
};

// disable track
export const disableTrack = async (id: string): Promise<void> => {
  invalidateCache("tracks");
  try {
    await api.patch(`/v1/tracks/${id}/disable`);
  } catch (error) {
    console.error("Error deleting track:", error);
    throw error;
  }
};
// enable track
export const enableTrack = async (id: string): Promise<void> => {
  invalidateCache("tracks");
  try {
    await api.patch(`/v1/tracks/${id}/enable`);
  } catch (error) {
    console.error("Error deleting track:", error);
    throw error;
  }
};

/**
 * Track related Events
 */

export const getTrackEventsPage = async (
  trackId: string,
  params?: { page?: number; limit?: number },
): Promise<TrackEventsPage> => {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 10;
  const cacheKey = `track_events:${trackId}:${page}:${limit}`;
  const cached = getCached<TrackEventsPage>(cacheKey);
  if (cached) return cached;

  try {
    const response = await api.get(`/v1/tracks/${trackId}/events`, {
      params: { page, limit },
    });
    const data = (response.data as any)?.data ?? response.data;
    const result: TrackEventsPage = {
      events: Array.isArray(data?.events) ? data.events : [],
      pagination: data?.pagination ?? {
        page,
        limit,
        total: Array.isArray(data?.events) ? data.events.length : 0,
        pages: 1,
      },
    };
    setCache(cacheKey, result);
    return result;
  } catch (error) {
    console.error("Error fetching track events:", error);
    throw error;
  }
};

export const getTrackResults = async (trackId: string): Promise<any[]> => {
  try {
    const response = await api.get(`/v1/tracks/${trackId}/events/results`);
    console.log("track api response" , response)
    // return response.data.data;
    if ((response.data as any).data) {

      return (response.data as any).data;
    }
  } catch (error) {
    console.error("Error fetching track events:", error);
    throw error;
  }
};

/**
 * Track Community related Events
 */

export const trackCommunityResults = async (
  trackId: string,
): Promise<any[]> => {
  try {
    const response = await api.get(`/v1/tracks/${trackId}/communities/results`);
    const body = response?.data as {
      data?: any[] | { communities?: any[] };
      communities?: any[];
    };

    if (Array.isArray(body?.data)) return body.data;

    if (body?.data && typeof body.data === "object") {
      const dataObj = body.data as { communities?: any[] };
      if (Array.isArray(dataObj.communities)) return dataObj.communities;
    }

    if (Array.isArray(body?.communities)) return body.communities;

    return [];
  } catch (error) {
    console.error("Error fetching track events:", error);
    throw error;
  }
};

export const archiveTrack = async (id: string) => {
  invalidateCache("tracks");
  try {
    const response = await api.patch(`/v1/tracks/${id}/archive`);
    return response.data;
  } catch (error) {
    console.error("Error track archive:", error);
    throw error;
  }
};
