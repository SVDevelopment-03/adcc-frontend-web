import React, { useState, useEffect } from 'react';
import { ArrowLeft, FileText, Calendar, Clock, MapPin, Users, Settings, Award, Image as ImageIcon, Save, Plus, X, AlertTriangle, Archive, Ban, Globe } from 'lucide-react';
import { toast } from 'sonner';
import { UserRole } from '../../App';
import { useNavigate, useParams } from 'react-router-dom';
import { getEventByIdEn, updateEvent as updateEventApi, deleteEvent as deleteEventApi, disableEvent as disableEventApi, closeEvent as closeEventApi, closeEventRegistration, reopenEventRegistration, completeEvent as completeEventApi, deleteEventGalleryImage, EventApiResponse } from '../../services/eventsApi';
import { EventTypeSelector } from './EventTypeSelector';
import { TranslateToArabicButton } from './TranslateToArabicButton';
import { useEventCategories, useEventAmenities, useEventOrganizers } from '../../hooks/useLookups';
import { ManageLookupLink } from '../lookups/ManageLookupLink';
import { getAllTracksEn, deleteTrack } from '../../services/trackService';
import { gccCountries, getCitiesByCountry, normalizeCountryValue, type GCCCountry } from '../../data/gccLocations';
import { getAllCommunities, deleteCommunity as deleteCommunityApi, CommunityApiResponse } from '../../services/communitiesApi';
import { formatToInputDate } from '../../utils/date';
import { useLocale } from '../../contexts/LocaleContext';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { ImagePickerModal } from '../media/ImagePickerModal';
import { ALLOWED_IMAGE_ACCEPT, filterValidImageFiles, validateImageFile } from '../../utils/imageValidation';
import { FieldError } from '../ui/FieldError';

interface EventEditProps {
  navigate: (page: string, params?: any) => void;
  role: UserRole;
}

export function EventEdit({ role }: EventEditProps) {
  const navigate = useNavigate();

  const { id } = useParams<{ id: string }>();
  // const navigate = useNavigate();
  // const eventId = id || '';
  const { options: categoryOptions } = useEventCategories();
  const { options: amenityOptions, items: amenityItems } = useEventAmenities();
  const { options: organizerOptions } = useEventOrganizers();
  const [eligibilityCustom, setEligibilityCustom] = useState<{ id: string; value: string }[]>([
    { id: 'eligibility-0', value: '' },
  ]);
  const [showDisableModal, setShowDisableModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const { locale } = useLocale();
  const { t } = useTranslation();
  const [isSaving, setIsSaving] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [isInternal, setIsInternal] = useState(false);
  const [existingEvent, setExistingEvent] = useState<EventApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [communities, setCommunities] = useState<any[]>([]);
  const [tracks, setTracks] = useState<any[]>([]);
  const [galleryImages, setGalleryImages] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const [mainImageFile, setMainImageFile] = useState<File | null>(null);
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [removingGalleryImage, setRemovingGalleryImage] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchEvent = async () => {
      try {
        setIsLoading(true);
        const data = await getEventByIdEn(id);
        console.log('result',data);
        setExistingEvent(data);
      } catch (error) {
        toast.error(t('events.edit.toasts.notFound'));
        // navigate('/events');
      } finally {
        setIsLoading(false);
      }
    };

    fetchEvent();
  }, [id]);
  // console.log('EventID',existingEvent);

  // Community records 
  useEffect(() => {
    const fetchMetaData = async () => {
      try {
        const [communitiesList, tracksList] = await Promise.all([
          getAllCommunities(),
          getAllTracksEn(),
        ]);
        setCommunities(Array.isArray(communitiesList) ? communitiesList : []);
        setTracks(Array.isArray(tracksList) ? tracksList : []);
      } catch (error) {
        toast.error(t('events.edit.toasts.loadMetaError'));
      }
    };

    fetchMetaData();
  }, []);


  const compressImage = (file: File, maxWidth: number = 1200, maxHeight: number = 800, maxBase64Size: number = 500 * 1024): Promise<string> => {
    return new Promise((resolve, reject) => {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file'));
        return;
      }

      // Validate file size (max 10MB before compression)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        reject(new Error('Image size should be less than 10MB'));
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          // Calculate new dimensions (more aggressive resizing)
          let width = img.width;
          let height = img.height;

          if (width > maxWidth || height > maxHeight) {
            if (width > height) {
              height = (height * maxWidth) / width;
              width = maxWidth;
            } else {
              width = (width * maxHeight) / height;
              height = maxHeight;
            }
          }

          // Create canvas and compress
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            reject(new Error('Failed to create canvas context'));
            return;
          }

          // Use better image rendering
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // Always convert to JPEG for better compression, regardless of input format
          // Try different quality levels until we get under the size limit
          const qualities = [0.7, 0.5, 0.4, 0.3, 0.2, 0.15];
          let bestBase64 = '';
          let bestSize = Infinity;

          for (const quality of qualities) {
            // Always use JPEG format for maximum compression
            const base64String = canvas.toDataURL('image/jpeg', quality);
            // Base64 string size is approximately 4/3 of the original size
            const base64Size = (base64String.length * 3) / 4;
            
            if (base64Size <= maxBase64Size) {
              resolve(base64String);
              return;
            }
            
            // Keep track of the smallest we've seen
            if (base64Size < bestSize) {
              bestSize = base64Size;
              bestBase64 = base64String;
            }
          }

          // If we still couldn't get under the limit, use the best we have
          // but warn the user
          if (bestBase64) {
            console.warn(`Image compressed to ${Math.round(bestSize / 1024)}KB, which may still be large`);
            resolve(bestBase64);
          } else {
            reject(new Error('Image is too large even after compression. Please use a smaller image.'));
          }
        };
        img.onerror = () => {
          reject(new Error('Failed to load image'));
        };
        img.src = e.target?.result as string;
      };
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
      reader.readAsDataURL(file);
    });
  };

  const [formData, setFormData] = useState<{
    title: string;
    titleAr: string;
    slug: string;
    category: string;
    communityId: string;
    mainImage: string;
    description: string;
    descriptionAr: string;
    country: string;
    city: string;
    trackId: string;
    eventDate: string;
    eventTime: string;
    endTime: string;
    distance: number;
    difficulty: string;
    maxParticipants: number;
    registrationFeeType: 'free' | 'paid';
    registrationFeeAmount: number;
    schedule: { time: string; title: string }[];
    amenities: string[];
    minAge: number;
    eligibilityHelmet: boolean;
    eligibilityRoadBikeOnly: boolean;
    eligibilityExperience: string;
    eligibilityGender: string;
    categories: string;
    rewardPoints: number;
    rewardBadge: string;
    status: 'Draft' | 'Open' | 'Full' | 'Closed' | 'Disabled' | 'Cancelled' | 'Postponed' | 'Completed' | 'Archived';
    isFeatured: boolean;
    repeatWeekly: boolean;
    allowCancellation: boolean;
    isPurposeBased: boolean;
    galleryImages: string[];
    address: string;
    youtubeLink: string;
    registrationLink: string;
    locationLink: string;
    organizedBy: string;
    maxAge: number;
  }>({
    title: '',
    titleAr: '',
    slug: '',
    category: 'Community Ride',
    communityId: '',
    mainImage: '',
    description: '',
    descriptionAr: '',
    country: '',
    city: '',
    trackId: '',
    eventDate: '',
    eventTime: '07:00',
    endTime: '08:00',
    distance: 25,
    difficulty: '',
    maxParticipants: 100,
    registrationFeeType: 'free',
    registrationFeeAmount: 0,
    schedule: [],
    amenities: [],
    minAge: 18,
    eligibilityHelmet: false,
    eligibilityRoadBikeOnly: false,
    eligibilityExperience: 'all',
    eligibilityGender: 'all',
    categories: '',
    rewardPoints: 50,
    rewardBadge: '',
    status: 'Draft',
    galleryImages: [],
    isFeatured: false,
    repeatWeekly: false,
    allowCancellation: false,
    isPurposeBased: false,
    address: '',
    youtubeLink: '',
    registrationLink: '',
    locationLink: '',
    organizedBy: '',
    maxAge: 70,
  });

  useEffect(() => {
    if (existingEvent) {
      const ev = existingEvent as EventApiResponse & {
        category?: string;
        country?: string;
        city?: string;
        distance?: number;
        schedule?: { time: string; title: string }[];
        eligibility?: { helmetRequired?: boolean; roadBikeOnly?: boolean; experienceLevel?: string; gender?: string }[] | { helmetRequired?: boolean; roadBikeOnly?: boolean; experienceLevel?: string; gender?: string };
        communityId?: string | { _id?: string; id?: string };
        community?: { _id?: string; id?: string };
        trackId?: string | { _id?: string; id?: string };
        track?: { _id?: string; id?: string };
      };
      const resolveId = (value: string | { _id?: string; id?: string } | undefined): string => {
        if (value == null) return '';
        if (typeof value === 'string') return value;
        return (value._id ?? value.id ?? '') as string;
      };
      const communityId = resolveId(ev.communityId ?? ev.community);
      const trackId = resolveId(ev.trackId ?? ev.track);
      const statusMap: Record<string, 'Draft' | 'Open' | 'Full' | 'Closed' | 'Disabled' | 'Cancelled' | 'Postponed' | 'Completed' | 'Archived'> = {
        'Draft': 'Draft', 'draft': 'Draft',
        'Open': 'Open', 'open': 'Open',
        'Full': 'Full', 'full': 'Full',
        'Closed': 'Closed', 'closed': 'Closed',
        'Disabled': 'Disabled', 'disabled': 'Disabled', 'disable': 'Disabled',
        'Cancelled': 'Cancelled', 'cancelled': 'Cancelled',
        'Postponed': 'Postponed', 'postponed': 'Postponed',
        'Completed': 'Completed', 'completed': 'Completed',
        'Archived': 'Archived', 'archived': 'Archived',
      };
      const status = statusMap[ev.status] ?? 'Archived';
      const customEligibility = Array.isArray(ev.eligibility)
        ? ev.eligibility
            .map((entry: any) => (typeof entry === 'object' && entry ? entry.label || entry.text || entry.requirement || entry.value || '' : ''))
            .filter((value: string) => value.trim())
            .map((value: string) => ({ id: `eligibility-${Math.random()}-${Date.now()}`, value }))
        : [];
      setEligibilityCustom(customEligibility.length > 0 ? customEligibility : [{ id: `eligibility-${Math.random()}-${Date.now()}`, value: '' }]);
      setIsInternal(!!ev.isInternal);
      setFormData({
        title: ev.title,
        titleAr: (ev as any).titleAr || '',
        slug: ev.slug ?? '',
        category: ev.category ?? ev.categories ?? 'Community Ride',
        communityId,
        mainImage: ev.mainImage ?? '',
        description: ev.description,
        descriptionAr: (ev as any).descriptionAr || '',
        // The API returns the country's display label ("United Arab Emirates"); the
        // selects below are keyed by its code ("UAE"), so map it back or nothing matches.
        country: ev.country ? normalizeCountryValue(ev.country) : '',
        city: (ev.city ?? '').trim(),
        trackId,
        eventDate: formatToInputDate(ev.eventDate),
        eventTime: ev.eventTime ?? '',
        endTime: ev.endTime ?? '',
        distance: ev.distance ?? 25,
        difficulty: ev.difficulty ?? '',
        maxParticipants: ev.maxParticipants ?? 0,
        registrationFeeType: ev.registrationFeeType === 'paid' ? 'paid' : 'free',
        registrationFeeAmount: Number(ev.registrationFeeAmount) || 0,
        schedule: (ev.schedule && ev.schedule.length > 0) ? ev.schedule : [{ time: '', title: '' }],
        amenities: Array.isArray(ev.amenities) ? (ev.amenities as string[]) : [],
        minAge: ev.minAge ?? 18,
        eligibilityHelmet: (Array.isArray(ev.eligibility) ? ev.eligibility[0]?.helmetRequired : ev.eligibility?.helmetRequired) ?? false,
        eligibilityRoadBikeOnly: (Array.isArray(ev.eligibility) ? ev.eligibility[0]?.roadBikeOnly : ev.eligibility?.roadBikeOnly) ?? false,
        eligibilityExperience: (Array.isArray(ev.eligibility) ? ev.eligibility[0]?.experienceLevel : ev.eligibility?.experienceLevel) ?? 'all',
        eligibilityGender: (Array.isArray(ev.eligibility) ? ev.eligibility[0]?.gender : ev.eligibility?.gender) ?? 'all',
        categories: '',
        rewardPoints: ev.rewards?.points ?? 50,
        rewardBadge: ev.rewards?.badgeName ?? '',
        status,
        isFeatured: ev.isFeatured ?? false,
        repeatWeekly: ev.repeatWeekly ?? false,
        allowCancellation: ev.allowCancellation ?? false,
        isPurposeBased: ev.isPurposeBased ?? false,
        galleryImages: ev.galleryImages ?? [],
        address: ev.address ?? '',
        youtubeLink: ev.youtubeLink ?? '',
        registrationLink: ev.registrationLink ?? '',
        locationLink: ev.locationLink ?? '',
        organizedBy: ev.organizedBy ?? '',
        maxAge: ev.maxAge ?? 70,
      });
    }
  }, [existingEvent]);

  // The API returns amenities as display labels ("Toilets"), while the
  // checkboxes use lookup values ("toilets"). Map them back to values so the
  // saved amenities show as checked; entries no longer in the list are dropped.
  useEffect(() => {
    if (!amenityItems.length) return;
    const byKey = new Map<string, string>();
    amenityItems.forEach((item) => {
      [item.value, item.label, item.labelAr].forEach((key) => {
        if (key) byKey.set(key.trim().toLowerCase(), item.value);
      });
    });
    setFormData((prev) => {
      const next = Array.from(
        new Set(
          prev.amenities
            .map((a) => byKey.get(String(a).trim().toLowerCase()))
            .filter((v): v is string => Boolean(v)),
        ),
      );
      const unchanged =
        next.length === prev.amenities.length && next.every((v, i) => v === prev.amenities[i]);
      return unchanged ? prev : { ...prev, amenities: next };
    });
  }, [amenityItems, existingEvent]);


  // const tracks = allTracks.filter(track => track.city === formData.city);

  // Country → City → Track cascade (same as tracks module, using gccLocations)
  const availableCountries = gccCountries as unknown as string[];

  const availableCities = getCitiesByCountry((formData.country || '') as GCCCountry);

  const filteredTracks = React.useMemo(() => {
    if (!formData.country || !formData.city) return [];
    const country = normalizeCountryValue(formData.country);
    const city = formData.city.trim();
    return tracks.filter(
      (t: { country?: string; city?: string }) =>
        normalizeCountryValue(t.country) === country && (t.city || '').trim() === city
    );
  }, [tracks, formData.country, formData.city]);

  // An existing event keeps its slug when the title changes, so shared links
  // stay valid; the slug only changes when edited directly.
  const handleNameChange = (name: string) => {
    setFormData(prev => ({ ...prev, title: name }));
  };

  // Keep the slug URL-safe while typing (same rules as the backend's slugify);
  // leading/trailing hyphens are trimmed on blur so "a-" can become "a-b".
  const handleSlugChange = (value: string) => {
    const slug = value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-');
    setFormData(prev => ({ ...prev, slug }));
  };

  const addEligibilityItem = () => {
    setEligibilityCustom(prev => [...prev, { id: `eligibility-${Date.now()}-${Math.random()}`, value: '' }]);
  };

  const updateEligibilityItem = (id: string, value: string) => {
    setEligibilityCustom(prev => prev.map(item => item.id === id ? { ...item, value } : item));
  };

  const removeEligibilityItem = (id: string) => {
    setEligibilityCustom(prev => prev.length > 1 ? prev.filter(item => item.id !== id) : prev);
  };

  const toggleAmenity = (amenity: string) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const addScheduleRow = () => {
    setFormData(prev => ({
      ...prev,
      schedule: [...prev.schedule, { time: '', title: '' }],
    }));
  };

  const removeScheduleRow = (index: number) => {
    setFormData(prev => ({
      ...prev,
      schedule: prev.schedule.filter((_, i) => i !== index),
    }));
  };

  const updateScheduleRow = (index: number, field: 'time' | 'title', value: string) => {
    setFormData(prev => ({
      ...prev,
      schedule: prev.schedule.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleGalleryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;

    const files = filterValidImageFiles(e.target.files);
    // Reset input so same file can be selected again
    e.target.value = '';
    if (!files.length) return;

    // Optional: limit max images (10)
    if (galleryImages.length + files.length > 10) {
      toast.error("Maximum 10 images allowed");
      return;
    }

    const newPreviews = files.map(file => URL.createObjectURL(file));

    setGalleryImages(prev => [...prev, ...files]);
    setGalleryPreviews(prev => [...prev, ...newPreviews]);

    // Reset input so same file can be selected again
    e.target.value = '';
  };


  const removeGalleryImage = (index: number) => {
    const updatedImages = [...galleryImages];
    const updatedPreviews = [...galleryPreviews];

    // Clean memory
    if (updatedPreviews[index]) {
      try { URL.revokeObjectURL(updatedPreviews[index]); } catch (e) { /* ignore */ }
    }

    updatedImages.splice(index, 1);
    updatedPreviews.splice(index, 1);

    setGalleryImages(updatedImages);
    setGalleryPreviews(updatedPreviews);
  };

  const handleRemoveExistingGalleryImage = async (image: string) => {
    if (!id || removingGalleryImage) return;
    try {
      setRemovingGalleryImage(image);
      await deleteEventGalleryImage(id, image);
      setExistingEvent((prev) =>
        prev
          ? { ...prev, galleryImages: (prev.galleryImages || []).filter((img) => img !== image) }
          : prev
      );
      toast.success(t('events.edit.toasts.galleryImageRemoved'));
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || t('events.edit.toasts.galleryImageRemoveError')
      );
    } finally {
      setRemovingGalleryImage(null);
    }
  };

  // Close event: status becomes Closed (as before). Shown as closed everywhere.
  const handleCloseEvent = async () => {
    if (!id) return;
    try {
      await closeEventApi(id);
      setExistingEvent(prev => prev ? { ...prev, status: 'Closed' } : prev);
      setFormData(prev => ({ ...prev, status: 'Closed' }));
      toast.success(t('events.edit.toasts.eventClosed', 'Event closed'));
    } catch {
      toast.error(t('events.edit.toasts.updateError'));
    }
  };

  // Close registration only: the event stays Open, but riders can't register
  const handleCloseRegistration = async () => {
    if (!id) return;
    try {
      await closeEventRegistration(id);
      setExistingEvent(prev => prev ? { ...prev, registrationClosed: true } : prev);
      toast.success(t('events.edit.toasts.registrationClosed'));
    } catch {
      toast.error(t('events.edit.toasts.updateError'));
    }
  };

  // Unticking either box: the event is Open and takes registrations again
  const handleReopenRegistration = async () => {
    if (!id) return;
    try {
      await reopenEventRegistration(id);
      setExistingEvent(prev => prev ? { ...prev, status: 'Open', registrationClosed: false } : prev);
      setFormData(prev => ({ ...prev, status: 'Open' }));
      toast.success(t('events.edit.toasts.registrationReopened'));
    } catch (error: any) {
      const backendMessage = error?.response?.data?.message;
      if (backendMessage?.includes('already passed')) {
        toast.error(t('events.edit.toasts.eventAlreadyPassed'));
      } else {
        toast.error(t('events.edit.toasts.updateError'));
      }
    }
  };

  const handleMarkCompleted = async () => {
    if (!id) return;
    try {
      await completeEventApi(id);
      setExistingEvent(prev => prev ? { ...prev, status: 'Completed' } : prev);
      setFormData(prev => ({ ...prev, status: 'Completed' }));
      toast.success(t('events.edit.toasts.markedCompleted'));
    } catch {
      toast.error(t('events.edit.toasts.updateError'));
    }
  };

  const handleDisable = async () => {
    if (!id) return;
    try {
      await disableEventApi(id);
      setExistingEvent(prev => prev ? { ...prev, status: 'Disabled' } : prev);
      setFormData(prev => ({ ...prev, status: 'Disabled' }));
      toast.success(t('events.edit.toasts.disabled'));
      setShowDisableModal(false);
    } catch {
      toast.error(t('events.edit.toasts.updateError'));
    }
  };

  const handleArchive = async () => {
    if (!id) return;
    try {
      await deleteEventApi(id);
      toast.success(t('events.edit.toasts.archived'));
      setShowArchiveModal(false);
      navigate('/events');
    } catch {
      toast.error(t('events.edit.toasts.updateError'));
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMainImageFile(file);
    setFormData((prev) => ({ ...prev, mainImage: URL.createObjectURL(file) }));
  };

  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    const required = t('common.fieldRequired', 'This field is required');
    // Accept Arabic title/description when in Arabic mode
    if (!formData.title?.trim() && !(locale === 'ar' && formData.titleAr?.trim())) {
      errors.title = required;
    }
    if (!formData.description?.trim() && !(locale === 'ar' && formData.descriptionAr?.trim())) {
      errors.description = required;
    }
    if (!formData.category) errors.category = required;
    if (!formData.country) errors.country = required;
    if (!formData.city) errors.city = required;
    if (!formData.trackId) errors.trackId = required;
    if (!formData.eventDate) errors.eventDate = required;
    if (!formData.eventTime) errors.eventTime = required;
    if (!formData.endTime) errors.endTime = required;
    return errors;
  };

  // Shown only after a save attempt; re-derived on every render so each
  // message disappears as soon as its field is filled.
  const formErrors: { [key: string]: string } = submitAttempted ? validateForm() : {};

  const handleSave = async () => {
    if (!id) return;

    setSubmitAttempted(true);
    if (Object.keys(validateForm()).length > 0) {
      toast.error(t('common.fillRequiredFields', 'Please fill all required fields'));
      return;
    }

    setIsSaving(true);

    try {
      const payload = {
        title: formData.title?.trim() || formData.titleAr?.trim() || '',
        ...(formData.titleAr?.trim() ? { titleAr: formData.titleAr.trim() } : {}),
        slug: formData.slug,
        category: formData.category,
        communityId: formData.communityId,
        trackId: formData.trackId,
        description: formData.description,
        ...(formData.descriptionAr?.trim() ? { descriptionAr: formData.descriptionAr.trim() } : {}),
        city: formData.city,
        eventDate: formData.eventDate,
        eventTime: formData.eventTime,
        endTime: formData.endTime,
        distance: formData.distance,
        difficulty: formData.difficulty,
        maxParticipants: formData.maxParticipants,
        registrationFeeType: formData.registrationFeeType,
        registrationFeeAmount:
          formData.registrationFeeType === 'paid'
            ? Number(formData.registrationFeeAmount) || 0
            : 0,
        schedule: formData.schedule.filter((s) => s.time && s.title),
        amenities: formData.amenities,
        minAge: formData.minAge,
        eligibility: {
          helmetRequired: formData.eligibilityHelmet,
          roadBikeOnly: formData.eligibilityRoadBikeOnly,
          experienceLevel: formData.eligibilityExperience,
          gender: formData.eligibilityGender,
        },
        status: formData.status,
        isFeatured: formData.isFeatured,
        repeatWeekly: formData.repeatWeekly,
        allowCancellation: formData.allowCancellation,
        isPurposeBased: formData.isPurposeBased,
        isInternal,
        address: formData.address,
        country: formData.country,
        maxAge: formData.maxAge,
        // Sent even when empty so clearing a link removes it
        youtubeLink: formData.youtubeLink.trim(),
        registrationLink: formData.registrationLink.trim(),
        locationLink: formData.locationLink.trim(),
        // Empty string is sent on purpose: it clears a previously selected organiser
        organizedBy: formData.organizedBy,
      };

      // No new file: send the cover only when it changed — a media-library URL, or
      // '' when the existing cover was removed. Unchanged covers are left alone.
      if (!mainImageFile && formData.mainImage !== (existingEvent?.mainImage ?? '')) {
        (payload as Record<string, unknown>).mainImage = formData.mainImage;
      }

      // Send new images as File in FormData (backend multer: mainImage, eventImage, galleryImages).
      // `eventImage` is kept in sync with `mainImage` here — otherwise it goes stale after the
      // first edit (still pointing at the image from creation) while cards display it first.
      const imageFiles =
        mainImageFile || galleryImages.length > 0
          ? {
              ...(mainImageFile ? { mainImage: mainImageFile, eventImage: mainImageFile } : {}),
              ...(galleryImages.length > 0 ? { galleryImages } : {}),
            }
          : undefined;

      await updateEventApi(id, payload, imageFiles);

      toast.success(t('events.edit.toasts.updateSuccess'));
      navigate(`/events/${id}`);
    } catch (error: any) {
      console.log(error);
      toast.error(
        error.response?.data?.message ||
        t('events.edit.toasts.updateError')
      );
    } finally {
      setIsSaving(false);
    }
  };


  const handleCancel = () => {
    navigate(-1);
  };

  // console.log('formData',formData);

  if (isLoading) {
    return <div className="text-center py-8" style={{ color: '#666' }}>{t('events.edit.loading')}</div>;
  }


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(`/events/${id}`)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          title={t('events.edit.backToDetail')}
        >
          <ArrowLeft className="w-6 h-6" style={{ color: '#333' }} />
        </button>
        <div className="flex-1">
          <h1 className="text-3xl mb-2" style={{ color: '#333' }}>{t('events.edit.title')}</h1>
          <p style={{ color: '#666' }}>{existingEvent?.title ?? formData.title}</p>
        </div>
      </div>

      {/* Edit Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Event Info */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg" style={{ backgroundColor: '#ECC180' }}>
                  <FileText className="w-5 h-5" />
                </div>
                <h2 className="text-xl" style={{ color: '#333' }}>{t('events.edit.eventInfo')}</h2>
              </div>

            </div>

            {/* English & Arabic Fields - always show both */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>
                  {t('events.edit.eventTitle')} <span className="text-gray-400">(English)</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Abu Dhabi Night Race Series – Round 3"
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
                <FieldError message={formErrors.title} />
              </div>

              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <label className="block text-sm" style={{ color: '#666' }}>
                    عنوان الحدث <span className="text-gray-400">(Arabic)</span>
                  </label>
                  <TranslateToArabicButton
                    english={{ title: formData.title || '', description: formData.description || '' }}
                    arabic={{ title: formData.titleAr || '', description: formData.descriptionAr || '' }}
                    onTranslated={(tr) =>
                      setFormData((prev) => ({
                        ...prev,
                        ...(tr.title ? { titleAr: tr.title } : {}),
                        ...(tr.description ? { descriptionAr: tr.description } : {}),
                      }))
                    }
                  />
                </div>
                <input
                  type="text"
                  value={formData.titleAr}
                  onChange={(e) => setFormData({ ...formData, titleAr: e.target.value })}
                  dir="rtl"
                  lang="ar"
                  placeholder="سلسلة سباقات أبوظبي الليلية"
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                  style={{ fontFamily: "'Noto Sans Arabic', 'Segoe UI', sans-serif" }}
                />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.slug')}</label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  onBlur={() => setFormData(prev => ({ ...prev, slug: prev.slug.replace(/^-+|-+$/g, '') }))}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>
                  {t('events.edit.description')} <span className="text-gray-400">(English)</span>
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Detailed event description"
                  rows={5}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C12D32]"
                />
                <FieldError message={formErrors.description} />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>
                  الوصف <span className="text-gray-400">(Arabic)</span>
                </label>
                <textarea
                  value={formData.descriptionAr}
                  onChange={(e) => setFormData({ ...formData, descriptionAr: e.target.value })}
                  dir="rtl"
                  lang="ar"
                  rows={5}
                  placeholder="وصف الحدث..."
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                  style={{ fontFamily: "'Noto Sans Arabic', 'Segoe UI', sans-serif" }}
                />
              </div>
            </div>

            {/* Common fields always visible */}
            <div className="space-y-4 mt-4">
              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.category')}</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                >
                  {categoryOptions.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <FieldError message={formErrors.category} />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.community')}</label>
                <select
                  value={formData.communityId}
                  onChange={(e) => setFormData({ ...formData, communityId: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                >
                  
                  <option value="">{t('events.edit.placeholders.community')}</option>
                  {Array.isArray(communities) &&
                    communities.map((community) => (
                      <option key={(community as { _id?: string; id?: string })._id ?? (community as { _id?: string; id?: string }).id} value={(community as { _id?: string; id?: string })._id ?? (community as { _id?: string; id?: string }).id}>
                        {community.title}
                      </option>
                    ))
                  }

                </select>
                <FieldError message={formErrors.communityId} />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.create.organizedBy')}</label>
                <select
                  value={formData.organizedBy}
                  onChange={(e) => setFormData({ ...formData, organizedBy: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                >
                  <option value="">{t('events.create.organizedByNone')}</option>
                  {/* Keep showing an organiser that was deactivated or deleted after it was picked */}
                  {formData.organizedBy && !organizerOptions.some((o) => o.value === formData.organizedBy) && (
                    <option value={formData.organizedBy}>{formData.organizedBy}</option>
                  )}
                  {organizerOptions.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.youtubeLink')}</label>
                <input
                  type="url"
                  value={formData.youtubeLink}
                  onChange={(e) => setFormData({ ...formData, youtubeLink: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=example"
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C12D32]"
                />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.registrationLink')}</label>
                <input
                  type="url"
                  value={formData.registrationLink}
                  onChange={(e) => setFormData({ ...formData, registrationLink: e.target.value })}
                  placeholder={t('events.edit.placeholders.registrationLink')}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C12D32]"
                />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.locationLink')}</label>
                <input
                  type="url"
                  value={formData.locationLink}
                  onChange={(e) => setFormData({ ...formData, locationLink: e.target.value })}
                  placeholder={t('events.edit.placeholders.locationLink')}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C12D32]"
                />
              </div>
            </div>
          </div>

          {/* Internal / External event */}
          <EventTypeSelector isInternal={isInternal} onInternalChange={setIsInternal} />

          {/* Schedule */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#ECC180' }}>
                <Clock className="w-5 h-5" />
              </div>
              <h2 className="text-xl" style={{ color: '#333' }}>{t('events.edit.schedule')}</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.eventDate')}</label>
                <input
                  type="date"
                  value={formData.eventDate}
                  onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C12D32]"
                />
                <FieldError message={formErrors.eventDate} />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.startTime')}</label>
                <input
                  type="time"
                  value={formData.eventTime}
                  onChange={(e) => setFormData({ ...formData, eventTime: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C12D32]"
                />
                <FieldError message={formErrors.eventTime} />
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#ECC180' }}>
                <MapPin className="w-5 h-5" />
              </div>
              <h2 className="text-xl" style={{ color: '#333' }}>{t('events.create.locationTrack')}</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-sm mb-2 whitespace-nowrap" style={{ color: '#666' }}>
                  <Globe className="w-4 h-4 shrink-0" />
                  {t('events.create.country')}
                </label>
                <select
                  value={formData.country}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      country: e.target.value,
                      city: '',
                      trackId: '',
                    })
                  }
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                >
                  <option value="">{t('events.create.placeholders.country')}</option>
                  {availableCountries.map((country) => (
                    <option key={country} value={country}>
                      {t(`data.countries.${country}`, country)}
                    </option>
                  ))}
                </select>
                <FieldError message={formErrors.country} />
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm mb-2 whitespace-nowrap" style={{ color: '#666' }}>
                  <MapPin className="w-4 h-4 shrink-0" />
                  {t('events.create.city')}
                </label>
                <select
                  value={formData.city}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      city: e.target.value,
                      trackId: '',
                    })
                  }
                  disabled={!formData.country}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <option value="">{t('events.create.placeholders.city')}</option>
                  {availableCities.map((city) => (
                    <option key={city} value={city}>
                      {t(`data.locations.${city}`, city)}
                    </option>
                  ))}
                </select>
                <FieldError message={formErrors.city} />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.create.track')}</label>
                <select
                  value={formData.trackId}
                  onChange={(e) => setFormData({ ...formData, trackId: e.target.value })}
                  disabled={!formData.city}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <option value="">{t('events.create.placeholders.track')}</option>
                  {filteredTracks.map((track) => (
                    <option key={track._id || track.id} value={track._id || track.id}>
                      {locale === 'ar' && track.titleAr ? track.titleAr : track.title}
                    </option>
                  ))}
                </select>
                <FieldError message={formErrors.trackId} />
                {formData.country && formData.city && (
                  <>
                    {filteredTracks.length > 0 ? (
                      <p className="text-sm mt-1.5" style={{ color: '#059669' }}>
                        {t('events.create.tracksAvailable', { count: filteredTracks.length })}
                      </p>
                    ) : (
                      <p className="text-sm mt-1.5 text-amber-600">
                        {t('communities.form.noTracksInLocation', {
                          city: formData.city,
                          country: formData.country,
                        })}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* SECTION C - Date & Time */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#ECC180' }}>
                <Calendar className="w-5 h-5" />
              </div>
              <h2 className="text-xl" style={{ color: '#333' }}>{t('events.edit.dateTime')}</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.eventDate')}</label>
                <input
                  type="date"
                  value={formData.eventDate}
                  onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
                <FieldError message={formErrors.eventDate} />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.startTime')}</label>
                <input
                  type="time"
                  value={formData.eventTime}
                  onChange={(e) => setFormData({ ...formData, eventTime: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
                <FieldError message={formErrors.eventTime} />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.endTime')}</label>
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
                <FieldError message={formErrors.endTime} />
              </div>
            </div>
          </div>

          {/* SECTION D - Ride Details */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#ECC180' }}>
                <Settings className="w-5 h-5" />
              </div>
              <h2 className="text-xl" style={{ color: '#333' }}>{t('events.edit.rideDetails')}</h2>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.distance')}</label>
                  <input
                    type="number"
                    value={formData.distance}
                    onChange={(e) => setFormData({ ...formData, distance: parseInt(e.target.value) || 0 })}
                    placeholder="25"
                    min="1"
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                  />
                </div>

                <div>
                  <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.difficulty')}</label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as any })}
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                  >
                    <option value="">{t('events.edit.difficultyOptions.none')}</option>
                    <option value="Race">{t('events.edit.difficultyOptions.race')}</option>
                    <option value="Ride">{t('events.edit.difficultyOptions.ride')}</option>
                    {/* Older events may still hold Easy/Medium/Hard; keep it until the admin picks another */}
                    {formData.difficulty && !['Race', 'Ride'].includes(formData.difficulty) && (
                      <option value={formData.difficulty}>{formData.difficulty}</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.maxParticipants')}</label>
                  <input
                    type="number"
                    value={formData.maxParticipants}
                    onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value) || 0 })}
                    placeholder="100"
                    min="0"
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                  />
                  <FieldError message={formErrors.maxParticipants} />
                </div>

                <div>
                  <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.registrationFee')}</label>
                  <select
                    value={formData.registrationFeeType}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        registrationFeeType: e.target.value as 'free' | 'paid',
                        registrationFeeAmount:
                          e.target.value === 'paid' ? formData.registrationFeeAmount : 0,
                      })
                    }
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                  >
                    <option value="free">{t('events.create.registrationFeeOptions.free')}</option>
                    <option value="paid">{t('events.create.registrationFeeOptions.paid')}</option>
                  </select>
                </div>
              </div>

              {formData.registrationFeeType === 'paid' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm mb-2" style={{ color: '#666' }}>
                      {t('events.create.registrationFeeAmount')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.registrationFeeAmount}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          registrationFeeAmount: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      placeholder={t('events.create.placeholders.registrationFeeAmount')}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SECTION E - Event Schedule */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#ECC180' }}>
                <Calendar className="w-5 h-5" />
              </div>
              <h2 className="text-xl" style={{ color: '#333' }}>{t('events.edit.eventSchedule')}</h2>
            </div>

            <div className="space-y-3">
              {formData.schedule.map((item, index) => (
                <div key={index} className="flex items-center gap-3">
                  <input
                    type="time"
                    value={item.time}
                    onChange={(e) => updateScheduleRow(index, 'time', e.target.value)}
                    placeholder="05:00"
                    className="w-32 px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                  />
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateScheduleRow(index, 'title', e.target.value)}
                    placeholder="Activity title"
                    className="flex-1 px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                  />
                  {formData.schedule.length > 1 && (
                    <button
                      onClick={() => removeScheduleRow(index)}
                      className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <X className="w-5 h-5" style={{ color: '#999' }} />
                    </button>
                  )}
                </div>
              ))}

              <button
                onClick={addScheduleRow}
                className="flex items-center gap-2 px-4 py-2 rounded-lg transition-all hover:shadow-md"
                style={{ backgroundColor: '#ECC180', color: '#333' }}
              >
                <Plus className="w-4 h-4" />
                {t('events.edit.addScheduleRow')}
              </button>
            </div>
          </div>

          {/* SECTION F - Amenities */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#ECC180' }}>
                <Settings className="w-5 h-5" />
              </div>
              <h2 className="text-xl" style={{ color: '#333' }}>{t('events.edit.amenities')}</h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {amenityOptions.map(({ value, label }) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.amenities.includes(value)}
                    onChange={() => toggleAmenity(value)}
                    className="w-4 h-4"
                    style={{ accentColor: '#C12D32' }}
                  />
                  <span className="text-sm" style={{ color: '#666' }}>{label}</span>
                </label>
              ))}
            </div>

            <p className="mt-4 text-sm" style={{ color: '#999' }}>
              {t('events.create.amenitiesManageHint', 'Need another amenity? Add it to the list and it will appear here as a checkbox.')}{' '}
              <ManageLookupLink type="event_amenity" label={t('events.create.manageAmenities', 'Manage amenities')} />
            </p>
          </div>

          {/* SECTION G - Eligibility */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#ECC180' }}>
                <Users className="w-5 h-5" />
              </div>
              <h2 className="text-xl" style={{ color: '#333' }}>{t('events.edit.eligibility')}</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.ageRequirement')}</label>
                <input
                  type="number"
                  value={formData.minAge}
                  onChange={(e) => setFormData({ ...formData, minAge: parseInt(e.target.value) || 18 })}
                  placeholder="18+"
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.eligibilityHelmet}
                    onChange={(e) => setFormData({ ...formData, eligibilityHelmet: e.target.checked })}
                    className="w-4 h-4"
                    style={{ accentColor: '#C12D32' }}
                  />
                  <span className="text-sm" style={{ color: '#666' }}>{t('events.edit.helmetRequired', 'Helmet Required')}</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.eligibilityRoadBikeOnly}
                    onChange={(e) => setFormData({ ...formData, eligibilityRoadBikeOnly: e.target.checked })}
                    className="w-4 h-4"
                    style={{ accentColor: '#C12D32' }}
                  />
                  <span className="text-sm" style={{ color: '#666' }}>{t('events.edit.roadBikeOnly', 'Road Bike Only')}</span>
                </label>
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.experienceLevel')}</label>
                <select
                  value={formData.eligibilityExperience}
                  onChange={(e) => setFormData({ ...formData, eligibilityExperience: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                >
                  <option value="all">{t('events.edit.experienceOptions.all', 'All Levels')}</option>
                  <option value="beginner">{t('events.edit.experienceOptions.beginner')}</option>
                  <option value="intermediate">{t('events.edit.experienceOptions.intermediate')}</option>
                  <option value="advanced">{t('events.edit.experienceOptions.advanced')}</option>
                </select>
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.gender', 'Gender')}</label>
                <select
                  value={formData.eligibilityGender}
                  onChange={(e) => setFormData({ ...formData, eligibilityGender: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                >
                  <option value="all">{t('events.edit.genderOptions.all', 'All')}</option>
                  <option value="male">{t('events.edit.genderOptions.male', 'Male')}</option>
                  <option value="female">{t('events.edit.genderOptions.female', 'Female')}</option>
                  <option value="other">{t('events.edit.genderOptions.other', 'Other')}</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECTION H - Rewards & Badges */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#ECC180' }}>
                <Award className="w-5 h-5" />
              </div>
              <h2 className="text-xl" style={{ color: '#333' }}>{t('events.edit.rewards')}</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.pointsReward')}</label>
                {/* <input
                  type="number"
                  value={formData.rewardPoints}
                  onChange={(e) => setFormData({ ...formData, rewardPoints: parseInt(e.target.value) || 0 })}
                  placeholder="50"
                  min="0"
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                /> */}
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.badgeName')}</label>
                <input
                  type="text"
                  value={formData.rewardBadge}
                  onChange={(e) => setFormData({ ...formData, rewardBadge: e.target.value })}
                  placeholder="Night Racer Champion"
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.badgeImage')}</label>
                <div className="mb-3">
                  {/* {existingEvent.rewards.badgeImage && (
                    <img src={existingEvent.rewards.badgeImage} alt="Badge" className="w-20 h-20 rounded-lg" />
                  )} */}
                </div>
                <div
                  className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:bg-gray-50 transition-colors"
                  style={{ borderColor: '#ECC180' }}
                >
                  <ImageIcon className="w-8 h-8 mx-auto mb-2" style={{ color: '#999' }} />
                  <p className="text-sm" style={{ color: '#666' }}>{t('events.edit.uploadBadge')}</p>
                  <p className="text-xs mt-1" style={{ color: '#999' }}>{t('events.edit.badgeHint')}</p>
                </div>
              </div>
            </div>
          </div>


          {/* SECTION I - Media */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#ECC180' }}>
                <ImageIcon className="w-5 h-5" />
              </div>
              <h2 className="text-xl" style={{ color: '#333' }}>{t('events.edit.mediaSection')}</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>
                  {t('events.edit.coverImage')}
                </label>

                {/* Preview */}
                {formData.mainImage && (
                  <div className="mb-3 relative">
                    <img
                      src={formData.mainImage}
                      alt="Cover"
                      className="w-full h-32 rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setMainImageFile(null);
                        setFormData((prev) => ({ ...prev, mainImage: '' }));
                      }}
                      className="absolute top-2 right-2 bg-black bg-opacity-60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
                      aria-label="Remove cover image"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {/* Hidden File Input */}
                <input
                  type="file"
                  accept={ALLOWED_IMAGE_ACCEPT}
                  className="hidden"
                  id="coverUpload"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    // Reset so the same file can be picked again after removing it
                    e.target.value = '';
                    if (!validateImageFile(file)) return;
                    setMainImageFile(file);
                    setFormData((prev) => ({ ...prev, mainImage: URL.createObjectURL(file) }));
                  }}
                />

                {/* Clickable Upload Box */}
                <div
                  onClick={() => document.getElementById('coverUpload')?.click()}
                  className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:bg-gray-50 transition-colors"
                  style={{ borderColor: '#ECC180' }}
                >
                  <ImageIcon
                    className="w-8 h-8 mx-auto mb-2"
                    style={{ color: '#999' }}
                  />
                  <p className="text-sm" style={{ color: '#666' }}>
                    {t('events.edit.uploadCover')}
                  </p>
                  <p className="text-xs mt-1" style={{ color: '#999' }}>
                    {t('events.edit.coverHint')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCoverPicker(true)}
                  className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline"
                >
                  Choose from Media Library
                </button>

                {showCoverPicker && (
                  <ImagePickerModal
                    uploadFolder="events"
                    onClose={() => setShowCoverPicker(false)}
                    onSelect={(url) => {
                      setMainImageFile(null);
                      setFormData((prev) => ({ ...prev, mainImage: url }));
                      setShowCoverPicker(false);
                    }}
                  />
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                {/* <label className="block text-sm mb-2" style={{ color: '#666' }}>
                  Gallery Images (optional)
                </label> */}

                {/* Clickable Upload Box */}
                <div>
                  <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.galleryImages')}</label>
                  <label
                    htmlFor="galleryUpload"
                    className="border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-50 transition-colors block"
                    style={{ borderColor: '#ECC180' }}
                  >
                    <div className="flex flex-col items-center justify-center py-8">
                      <ImageIcon className="w-10 h-10 mb-3" style={{ color: '#999' }} />
                      <p className="text-lg font-medium" style={{ color: '#666' }}>{t('events.edit.uploadGallery')}</p>
                      <p className="text-sm mt-1" style={{ color: '#999' }}>{t('events.edit.galleryHint')}</p>
                    </div>
                    <input
                      id="galleryUpload"
                      type="file"
                      accept={ALLOWED_IMAGE_ACCEPT}
                      multiple
                      hidden
                      onChange={handleGalleryChange}
                    />
                  </label>

                  {/* Preview Grid - New Uploads */}
                  {galleryPreviews.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                        <div className="col-span-full mb-2">
                          <p className="text-sm font-semibold" style={{ color: '#333' }}>{t('events.edit.newImages')}</p>
                        </div>
                      {galleryPreviews.map((preview, index) => (
                        <div key={`new-${index}`} className="relative group">
                          <img
                            src={preview}
                            alt="Gallery Preview"
                            className="w-full h-32 object-cover rounded-lg"
                          />

                          {/* Remove Button */}
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(index)}
                            className="absolute top-2 right-2 bg-black bg-opacity-60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Preview Grid - Existing Images */}
                  {existingEvent?.galleryImages && existingEvent.galleryImages.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                      <div className="col-span-full mb-2">
                        <p className="text-sm font-semibold" style={{ color: '#333' }}>{t('events.edit.existingImages')}</p>
                      </div>
                      {existingEvent.galleryImages.map((image, index) => (
                        <div key={`existing-${index}`} className="relative group">
                          <img
                            src={image}
                            alt="Gallery"
                            className="w-full h-32 object-cover rounded-lg"
                          />

                          {/* Remove Button */}
                          <button
                            type="button"
                            onClick={() => handleRemoveExistingGalleryImage(image)}
                            disabled={removingGalleryImage === image}
                            className="absolute top-2 right-2 bg-black bg-opacity-60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition disabled:opacity-100 disabled:cursor-wait"
                          >
                            {removingGalleryImage === image ? '…' : '✕'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            </div>  

        

          </div>

          {/* Event Controls */}
          <div className="p-6 rounded-2xl shadow-sm bg-white border-2" style={{ borderColor: '#FEE2E2' }}>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#FEE2E2' }}>
                <AlertTriangle className="w-5 h-5" style={{ color: '#C12D32' }} />
              </div>
              <h2 className="text-xl" style={{ color: '#333' }}>{t('events.edit.eventControls')}</h2>
            </div>

            {/* Close event: status Closed (shown as closed, no registration).
                Close registration: event stays Open, registration is closed.
                Untick to reopen. */}
            <div className="mb-4 space-y-3 rounded-lg border border-gray-200 p-4">
              <label className={`flex items-start gap-3 ${existingEvent.status === 'Open' || existingEvent.status === 'Full' || existingEvent.status === 'Closed' ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}>
                <input
                  type="checkbox"
                  className="mt-1 w-4 h-4"
                  style={{ accentColor: '#C12D32' }}
                  checked={existingEvent.status === 'Closed'}
                  disabled={!['Open', 'Full', 'Closed'].includes(existingEvent.status)}
                  onChange={(e) => (e.target.checked ? handleCloseEvent() : handleReopenRegistration())}
                />
                <span>
                  <span className="block text-sm font-medium" style={{ color: '#333' }}>{t('events.edit.closeEvent', 'Close event')}</span>
                  <span className="block text-xs" style={{ color: '#999' }}>{t('events.edit.closeEventHint', 'The event shows as Closed and takes no registrations.')}</span>
                </span>
              </label>

              <label className={`flex items-start gap-3 ${existingEvent.status === 'Open' || existingEvent.status === 'Full' ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}>
                <input
                  type="checkbox"
                  className="mt-1 w-4 h-4"
                  style={{ accentColor: '#C12D32' }}
                  checked={existingEvent.status === 'Closed' || existingEvent.registrationClosed === true}
                  disabled={existingEvent.status !== 'Open' && existingEvent.status !== 'Full'}
                  onChange={(e) => (e.target.checked ? handleCloseRegistration() : handleReopenRegistration())}
                />
                <span>
                  <span className="block text-sm font-medium" style={{ color: '#333' }}>{t('events.edit.closeRegistration')}</span>
                  <span className="block text-xs" style={{ color: '#999' }}>{t('events.edit.closeRegistrationHint', 'The event stays Open, but riders can no longer register.')}</span>
                </span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">

              <button
                onClick={handleMarkCompleted}
                disabled={existingEvent.status === 'Completed'}
                className="cursor-pointer px-4 py-2 rounded-lg transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: '#3B82F6', color: '#fff' }}
              >
                {t('events.edit.markCompleted')}
              </button>

              <button
                onClick={() => setShowDisableModal(true)}
                className="cursor-pointer px-4 py-2 rounded-lg transition-all hover:shadow-md"
                style={{ backgroundColor: '#EF4444', color: '#fff' }}
              >
                {t('events.edit.disableEvent')}
              </button>
            </div>

            <button
              onClick={() => setShowArchiveModal(true)}
              className="cursor-pointer w-full mt-3 flex items-center justify-center gap-2 px-4 py-2 rounded-lg border-2 transition-all hover:bg-gray-50"
              style={{ borderColor: '#C12D32', color: '#C12D32' }}
            >
              <Archive className="w-4 h-4" />
              {t('events.edit.archiveEvent')}
            </button>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Registration */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ backgroundColor: '#ECC180' }}>
                <Users className="w-5 h-5" />
              </div>
              <h2 className="text-xl" style={{ color: '#333' }}>{t('events.edit.registration')}</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.maxParticipants')}</label>
                <input
                  type="number"
                  value={formData.maxParticipants}
                  onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C12D32]"
                />
                <FieldError message={formErrors.maxParticipants} />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.minAge')}</label>
                <input
                  type="number"
                  value={formData.minAge}
                  onChange={(e) => setFormData({ ...formData, minAge: parseInt(e.target.value) || 16 })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C12D32]"
                />
              </div>

              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('events.edit.maxAge')}</label>
                <input
                  type="number"
                  value={formData.maxAge}
                  onChange={(e) => setFormData({ ...formData, maxAge: parseInt(e.target.value) || 70 })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C12D32]"
                />
              </div>
            </div>
          </div>

          {/* Visibility & Rules */}
          <div className="p-6 rounded-2xl shadow-sm bg-white">
            <h3 className="text-lg mb-4" style={{ color: '#333' }}>{t('events.create.visibilityRules')}</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('common.status')}</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as typeof formData.status })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#C12D32]"
                >
                  <option value="Draft">{t('events.create.statusOptions.draft')}</option>
                  <option value="Open">{t('events.create.statusOptions.open')}</option>
                  <option value="Full">{t('events.create.statusOptions.full')}</option>
                  <option value="Closed">{t('events.create.statusOptions.closed')}</option>
                  <option value="Disabled">{t('events.create.statusOptions.disabled')}</option>
                  <option value="Cancelled">{t('events.create.statusOptions.cancelled', 'Cancelled')}</option>
                  <option value="Postponed">{t('events.create.statusOptions.postponed', 'Postponed')}</option>
                  <option value="Completed">{t('events.create.statusOptions.completed')}</option>
                  <option value="Archived">{t('events.create.statusOptions.archived')}</option>
                </select>
                <p className="text-xs mt-2" style={{ color: '#999' }}>{t('events.edit.statusHint')}</p>
              </div>

              <div className="pt-4 border-t border-gray-200 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isFeatured}
                    onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                    className="w-4 h-4"
                    style={{ accentColor: '#C12D32' }}
                  />
                  <span className="text-sm" style={{ color: '#666' }}>{t('events.create.featuredEvent')}</span>
                </label>

                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.repeatWeekly}
                    onChange={(e) => setFormData({ ...formData, repeatWeekly: e.target.checked })}
                    className="w-4 h-4 mt-0.5"
                    style={{ accentColor: '#C12D32' }}
                  />
                  <span className="text-sm" style={{ color: '#666' }}>
                    {t('events.edit.repeatWeekly', 'Repeat every week automatically')}
                    <span className="block text-xs" style={{ color: '#999' }}>
                      {t(
                        'events.edit.repeatWeeklyHint',
                        "This event closes at 11:59 PM on its day; at midnight a copy is created for the same day next week (e.g. she-rides-17). Untick on the latest event to stop."
                      )}
                    </span>
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.allowCancellation}
                    onChange={(e) => setFormData({ ...formData, allowCancellation: e.target.checked })}
                    className="w-4 h-4"
                    style={{ accentColor: '#C12D32' }}
                  />
                  <span className="text-sm" style={{ color: '#666' }}>{t('events.create.allowCancellation')}</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isPurposeBased}
                    onChange={(e) => setFormData({ ...formData, isPurposeBased: e.target.checked })}
                    className="w-4 h-4"
                    style={{ accentColor: '#C12D32' }}
                  />
                  <span className="text-sm" style={{ color: '#666' }}>{t('events.create.purposeBasedEvent')}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="p-6 rounded-2xl shadow-sm bg-white space-y-3">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-white transition-all hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#C12D32' }}
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? t('events.edit.saving') : t('events.edit.saveChanges')}</span>
            </button>
            <button
              onClick={() => navigate(`/events/${id}`)}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-gray-200 transition-all hover:bg-gray-50"
              style={{ color: '#666' }}
            >
              {/* <X className="w-4 h-4" /> */}
              <span>{t('common.cancel')}</span>
            </button>
          </div>

        </div>
      </div>

      <ConfirmDialog
        open={showDisableModal}
        onClose={() => setShowDisableModal(false)}
        onConfirm={handleDisable}
        title={t('events.edit.disableEvent') + '?'}
        message={t('events.edit.disableConfirmMessage', 'This will prevent new registrations and hide the event from the public. You can re-enable it later.')}
        confirmLabel={t('events.edit.disableEvent')}
        cancelLabel={t('common.cancel')}
        icon={Ban}
        iconBgColor="#FEE2E2"
        iconColor="#EF4444"
        confirmBgColor="#EF4444"
      />

      <ConfirmDialog
        open={showArchiveModal}
        onClose={() => setShowArchiveModal(false)}
        onConfirm={handleArchive}
        title={t('events.edit.archiveEvent') + '?'}
        message={t('events.edit.archiveConfirmMessage', 'This will permanently remove the event and all its data. This action cannot be undone.')}
        confirmLabel={t('events.edit.archiveEvent')}
        cancelLabel={t('common.cancel')}
        icon={Archive}
        iconBgColor="#FEE2E2"
        iconColor="#C12D32"
        confirmBgColor="#C12D32"
      />
    </div>
  );
}
