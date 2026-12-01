import React, { useEffect, useMemo, useState } from 'react';
import { Send, Trash2, Plus, UploadCloud, Image as ImageIcon, Save, Pencil, Copy, FilePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { sendTestBroadcastPush } from '../../services/authApi';
import { uploadToMediaLibrary } from '../../services/mediaApi';
import { ALLOWED_IMAGE_ACCEPT, IMAGE_UPLOAD_HINT, validateImageFile } from '../../utils/imageValidation';
import { getAllUsersAllPages, type User } from '../../services/usersApi';
import { getAllEvents } from '../../services/eventsApi';
import {
  listPushCampaigns,
  createPushDraft,
  updatePushDraft,
  deletePushCampaign,
  type PushCampaign,
  type PushDraftInput,
} from '../../services/pushCampaignsApi';
import { ConfirmDialog } from '../ui/ConfirmDialog';
//import { getAllCommunities } from '../../services/communitiesApi';

const HISTORY_PAGE_SIZE = 20;

const AUDIENCE_LABELS: Record<string, string> = {
  all: 'All users',
  all_devices: 'All devices',
  selected_users: 'Selected users',
  active: 'Active users',
  event: 'Event participants',
  chapter: 'Chapter members',
  staff: 'Staff',
};

const DELIVERY_LABELS: Record<string, string> = {
  app: 'App notification',
  email: 'Email notification',
  both: 'App + Email',
};

const parseActions = (raw: string | null): Array<{ title: string; action: string }> => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((a) => a && a.title && a.action) : [];
  } catch {
    return [];
  }
};

interface AudienceCounts {
  all: number;
  active: number;
  eventParticipants: number;
  chapterMembers: number;
}

export function PushNotifications() {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [actionsList, setActionsList] = useState<Array<{ title: string; action: string; icon?: string }>>([]);
  const [newActionTitle, setNewActionTitle] = useState('');
  const [newActionRoute, setNewActionRoute] = useState('');
  const [uploadedMediaName, setUploadedMediaName] = useState<string | null>(null);
  const [uploadedMediaSize, setUploadedMediaSize] = useState<number | null>(null);
  const [uploadedFromUpload, setUploadedFromUpload] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [audience, setAudience] = useState('all');
  const [deliveryType, setDeliveryType] = useState<'app' | 'email' | 'both'>('app');
  const [externalEmails, setExternalEmails] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [lastResponse, setLastResponse] = useState<string>('');
  const [lastError, setLastError] = useState<string>('');
  const [permission, setPermission] = useState<string>('unknown');
  const [swStatus, setSwStatus] = useState<string>('unknown');
  const [fcmToken, setFcmToken] = useState<string>('');
  const [touched, setTouched] = useState<{
    title?: boolean;
    message?: boolean;
    scheduleDate?: boolean;
    scheduleTime?: boolean;
  }>({});
  const [errors, setErrors] = useState<{
    title?: string;
    message?: string;
    schedule?: string;
  }>({});
  const [audienceCounts, setAudienceCounts] = useState<AudienceCounts>({
    all: 0,
    active: 0,
    eventParticipants: 0,
    chapterMembers: 0,
  });
  const [history, setHistory] = useState<PushCampaign[]>([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [drafts, setDrafts] = useState<PushCampaign[]>([]);
  const [draftsLoading, setDraftsLoading] = useState(false);
  const [sideTab, setSideTab] = useState<'history' | 'drafts'>('history');
  /** Set while the form holds a saved draft: Save updates it, Send removes it. */
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PushCampaign | null>(null);

  // Show a chosen file right away, before it is uploaded; after upload, show the uploaded URL.
  const [localFilePreview, setLocalFilePreview] = useState<string | null>(null);
  useEffect(() => {
    if (!selectedFile) {
      setLocalFilePreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setLocalFilePreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);
  const imagePreviewSrc = localFilePreview || imageUrlInput.trim() || '';

  const validateForm = useMemo(() => {
    return (values: { title: string; message: string; scheduleDate: string; scheduleTime: string }) => {
      const nextErrors: { title?: string; message?: string; schedule?: string } = {};

      if (!values.title.trim()) {
        nextErrors.title = t('push.validation.titleRequired');
      }
      if (!values.message.trim()) {
        nextErrors.message = t('push.validation.messageRequired');
      }

      const hasDate = Boolean(values.scheduleDate);
      const hasTime = Boolean(values.scheduleTime);
      if ((hasDate && !hasTime) || (!hasDate && hasTime)) {
        nextErrors.schedule = t('push.validation.scheduleIncomplete');
      }

      return nextErrors;
    };
  }, [t]);

  const currentValues = useMemo(
    () => ({ title, message, scheduleDate, scheduleTime }),
    [title, message, scheduleDate, scheduleTime]
  );

  const payload = useMemo(
    () => ({
      title: title.trim() || undefined,
      body: message.trim(),
      audienceType: audience,
      deliveryType,
      selectedUserIds,
      scheduleDate: scheduleDate || undefined,
      scheduleTime: scheduleTime || undefined,
    }),
    [title, message, audience, deliveryType, selectedUserIds, scheduleDate, scheduleTime]
  );

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) => {
      return (
        (user.fullName || '').toLowerCase().includes(query) ||
        (user.email || '').toLowerCase().includes(query) ||
        (user.phone || '').toLowerCase().includes(query)
      );
    });
  }, [users, userSearch]);

  const handleSend = async () => {
    
    if (isSending) return;
    if (isUploading) {
      toast.error('Wait for the image upload to finish');
      return;
    }

    const values = { title, message, scheduleDate, scheduleTime };
    const nextErrors = validateForm(values);
    setErrors(nextErrors);
    setTouched((prev) => ({
      ...prev,
      title: true,
      message: true,
      scheduleDate: true,
      scheduleTime: true,
    }));
    if (Object.keys(nextErrors).length > 0) {
      toast.error(t('push.validation.fixErrors'));
      return;
    }

    const nextPayload = {
      title: values.title.trim() || undefined,
      body: values.message.trim(),
      image: imageUrlInput?.trim() || undefined,
      actions: actionsList.length > 0 ? actionsList : undefined,
      audienceType: audience,
      deliveryType,
      selectedUserIds: selectedUserIds.length > 0 ? selectedUserIds : undefined,
      externalEmails: externalEmails || undefined,
      scheduleDate: values.scheduleDate || undefined,
      scheduleTime: values.scheduleTime || undefined,
    };

    if (audience === 'selected_users' && selectedUserIds.length === 0) {
      toast.error('Please select at least one user');
      setIsSending(false);
      return;
    }

    // The backend has no scheduler yet, so a scheduled send would go out immediately.
    if (values.scheduleDate || values.scheduleTime) {
      toast.error('Scheduling is not available yet. Clear the schedule to send now.');
      return;
    }

    // console.log('📤 Push payload:', nextPayload);

    setIsSending(true);
    setLastResponse('');
    setLastError('');
    try {
      // A file that was chosen but not yet uploaded would otherwise be dropped silently.
      if (selectedFile) {
        const media = await uploadToMediaLibrary(selectedFile, 'galleries');
        nextPayload.image = media.url;
        setImageUrlInput(media.url);
        setUploadedMediaName(media.name || selectedFile.name);
        setUploadedMediaSize(media.size || selectedFile.size || null);
        setUploadedFromUpload(true);
        setSelectedFile(null);
      }

      // Every audience on this page targets app users, so always use the broadcast
      // endpoint (it writes the in-app inbox entry and sends the device push).
      const shouldBroadcastAllDevices = audience === 'all_devices';
      const response = await sendTestBroadcastPush({
        ...(shouldBroadcastAllDevices ? { ...nextPayload, audienceType: 'all' } : nextPayload),
        draftId: editingDraftId || undefined,
      });

      // The backend records the send in history and removes the draft it came from.
      // Clear the form so the same notification isn't sent twice by accident.
      resetForm();
      setSideTab('history');
      void loadHistory(1);
      void loadDrafts();

      setLastResponse(JSON.stringify(response, null, 2));
      toast.success(t('push.toasts.sent'));
    } catch (error: any) {
      const errorPayload = error?.response?.data || { message: error?.message || 'Unknown error' };

      setLastError(JSON.stringify(errorPayload, null, 2));
      toast.error(errorPayload?.message || 'Failed to send notification');
    } finally {
      setIsSending(false);
    }
  };

  const loadHistory = async (page: number) => {
    try {
      setHistoryLoading(true);
      const { campaigns, pagination } = await listPushCampaigns('sent', page, HISTORY_PAGE_SIZE);
      setHistory((prev) => (page === 1 ? campaigns : [...prev, ...campaigns]));
      setHistoryTotal(pagination.total);
      setHistoryPage(page);
    } catch (err) {
      console.error('Failed to load notification history:', err);
      toast.error('Could not load notification history');
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadDrafts = async () => {
    try {
      setDraftsLoading(true);
      // Drafts are few; one large page is enough.
      const { campaigns } = await listPushCampaigns('draft', 1, 100);
      setDrafts(campaigns);
    } catch (err) {
      console.error('Failed to load drafts:', err);
      toast.error('Could not load drafts');
    } finally {
      setDraftsLoading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setMessage('');
    setImageUrlInput('');
    setSelectedFile(null);
    setUploadedMediaName(null);
    setUploadedMediaSize(null);
    setUploadedFromUpload(false);
    setActionsList([]);
    setNewActionTitle('');
    setNewActionRoute('');
    setAudience('all');
    setDeliveryType('app');
    setExternalEmails('');
    setSelectedUserIds([]);
    setUserSearch('');
    setScheduleDate('');
    setScheduleTime('');
    setTouched({});
    setErrors({});
    setEditingDraftId(null);
  };

  /** Fills the form from a draft (to keep editing it) or a sent campaign (to send it again as a new one). */
  const loadIntoForm = (c: PushCampaign, mode: 'edit-draft' | 'copy') => {
    resetForm();
    setTitle(c.title || '');
    setMessage(c.body || '');
    setImageUrlInput(c.image || '');
    setActionsList(parseActions(c.actions));
    setAudience(c.audienceType || 'all');
    setDeliveryType(c.deliveryType || 'app');
    setExternalEmails(c.externalEmails || '');
    setSelectedUserIds(c.selectedUserIds || []);
    setScheduleDate(c.scheduleDate || '');
    setScheduleTime(c.scheduleTime || '');
    setEditingDraftId(mode === 'edit-draft' ? c.id : null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast(mode === 'edit-draft' ? 'Draft loaded' : 'Copied into the form. Review it, then send.');
  };

  const handleSaveDraft = async () => {
    if (isSavingDraft) return;
    if (isUploading) {
      toast.error('Wait for the image upload to finish');
      return;
    }
    if (!title.trim() && !message.trim()) {
      toast.error('Add a title or message before saving a draft');
      return;
    }
    setIsSavingDraft(true);
    try {
      let image = imageUrlInput.trim();
      // Upload a chosen-but-not-uploaded file so the draft keeps the image.
      if (selectedFile) {
        const media = await uploadToMediaLibrary(selectedFile, 'galleries');
        image = media.url;
        setImageUrlInput(media.url);
        setUploadedMediaName(media.name || selectedFile.name);
        setUploadedMediaSize(media.size || selectedFile.size || null);
        setUploadedFromUpload(true);
        setSelectedFile(null);
      }
      const input: PushDraftInput = {
        title: title.trim(),
        body: message.trim(),
        image: image || undefined,
        actions: actionsList,
        audienceType: audience,
        deliveryType,
        selectedUserIds: audience === 'selected_users' ? selectedUserIds : [],
        externalEmails: deliveryType !== 'app' ? externalEmails.trim() || undefined : undefined,
        scheduleDate: scheduleDate || undefined,
        scheduleTime: scheduleTime || undefined,
      };
      if (editingDraftId) {
        await updatePushDraft(editingDraftId, input);
        toast.success('Draft updated');
      } else {
        const saved = await createPushDraft(input);
        setEditingDraftId(saved.id);
        toast.success('Draft saved');
      }
      setSideTab('drafts');
      void loadDrafts();
    } catch (error: any) {
      // The draft may have been deleted elsewhere; the next save creates a new one.
      if (error?.response?.status === 404) setEditingDraftId(null);
      toast.error(error?.response?.data?.message || 'Failed to save draft');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const confirmDelete = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    if (!target) return;
    try {
      await deletePushCampaign(target.id);
      if (target.status === 'draft') {
        setDrafts((prev) => prev.filter((d) => d.id !== target.id));
        if (editingDraftId === target.id) setEditingDraftId(null);
        toast.success('Draft deleted');
      } else {
        setHistory((prev) => prev.filter((h) => h.id !== target.id));
        setHistoryTotal((n) => Math.max(0, n - 1));
        toast.success('Removed from history');
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Delete failed');
    }
  };

  const handleBlur = (field: 'title' | 'message' | 'scheduleDate' | 'scheduleTime') => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateForm(currentValues));
  };

  const refreshDebugInfo = async () => {
    if (typeof Notification !== 'undefined') {
      setPermission(Notification.permission);
    } else {
      setPermission('unsupported');
    }

    if ('serviceWorker' in navigator) {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        const hasFcmSw = registrations.some((reg) =>
          reg.active?.scriptURL?.includes('firebase-messaging-sw.js')
        );
        setSwStatus(hasFcmSw ? 'active' : registrations.length > 0 ? 'registered' : 'none');
      } catch {
        setSwStatus('error');
      }
    } else {
      setSwStatus('unsupported');
    }

    const token = localStorage.getItem('fcmToken') || '';
    setFcmToken(token);
  };

  const fetchAudienceCounts = async () => {
    try {
      const [allUsers, events] = await Promise.all([
        getAllUsersAllPages(),
        getAllEvents({ page: 1, limit: 100 }),
        // getAllCommunities(),
      ]);

      const totalUsers = allUsers.length;

      // Active users: users with isVerified = true (exact count over all users)
      const estimatedActive = allUsers.filter((u) => u.isVerified).length;

      // Event participants: sum of registrations across all events
      const eventParticipants = events.reduce((sum, e) => sum + (e.registrations ?? 0), 0);

      // Chapter members: sum of memberCount across all communities
      // const chapterMembers = communities.reduce(
      //   (sum, c) => sum + (Number(c.memberCount) || c.stats?.members || 0),
      //   0
      // );

      setAudienceCounts({
        all: totalUsers,
        active: estimatedActive,
        eventParticipants,
        //chapterMembers,
      });
    } catch (err) {
      console.error('Failed to fetch audience counts:', err);
    }
  };

  const fetchSelectableUsers = async () => {
    try {
      setUsers(await getAllUsersAllPages());
    } catch (err) {
      console.error('Failed to fetch selectable users:', err);
    }
  };

  useEffect(() => {
    // History now lives on the server; drop the old per-browser copy.
    try {
      localStorage.removeItem('push_notification_history');
    } catch {
      // Ignore localStorage failures.
    }

    void refreshDebugInfo();
    void fetchAudienceCounts();
    void fetchSelectableUsers();
    void loadHistory(1);
    void loadDrafts();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2" style={{ color: '#333' }}>{t('push.title')}</h1>
        <p style={{ color: '#666' }}>{t('push.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-2xl shadow bg-white">
          <div className="flex items-center justify-between gap-3 mb-6">
            <h2 className="text-xl font-semibold" style={{ color: '#222' }}>
              {editingDraftId ? 'Edit Draft' : t('push.createCampaign')}
            </h2>
            {editingDraftId || title || message ? (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-gray-50"
                style={{ color: '#555' }}
              >
                <FilePlus className="w-4 h-4" />
                <span>New campaign</span>
              </button>
            ) : null}
          </div>
          {editingDraftId ? (
            <div className="mb-6 px-4 py-2 rounded-lg text-sm" style={{ backgroundColor: '#FFF9EF', color: '#8A5A00' }}>
              You are editing a saved draft. "Update Draft" saves your changes; sending it moves it from Drafts to History.
            </div>
          ) : null}
          <div className="space-y-6">
            <div>
              <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('push.campaignTitle')}</label>
              <input
                type="text"
                placeholder={t('push.titlePlaceholder')}
                className={`w-full px-4 py-3 rounded-xl border ${touched.title && errors.title ? 'border-red-500' : 'border-gray-200'} shadow-sm focus:outline-none focus:ring-2 focus:ring-red-100`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => handleBlur('title')}
              />
              {touched.title && errors.title ? (
                <p className="mt-1 text-sm text-red-600">{errors.title}</p>
              ) : null}
            </div>
            <div>
              <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('push.message')}</label>
              <textarea
                placeholder={t('push.messagePlaceholder')}
                rows={4}
                className={`w-full px-4 py-3 rounded-xl border ${touched.message && errors.message ? 'border-red-500' : 'border-gray-200'} shadow-sm focus:outline-none focus:ring-2 focus:ring-red-50`}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onBlur={() => handleBlur('message')}
              />
              {touched.message && errors.message ? (
                <p className="mt-1 text-sm text-red-600">{errors.message}</p>
              ) : null}
            </div>
            <div>
              <label className="block text-sm mb-2" style={{ color: '#666' }}>Image (optional)</label>
              <div className="border border-dashed border-gray-200 rounded-xl p-3 flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded bg-gray-50">
                    <ImageIcon className="w-6 h-6 text-gray-500" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-700">Upload an image</div>
                    <div className="text-xs text-gray-500">{IMAGE_UPLOAD_HINT}</div>
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <input id="push-image-file" type="file" accept={ALLOWED_IMAGE_ACCEPT} className="sr-only" onChange={(e) => {
                    const file = e.target.files?.[0];
                    // Reset so the same file can be picked again after removing it
                    e.target.value = '';
                    if (validateImageFile(file)) setSelectedFile(file);
                  }} />
                  <label htmlFor="push-image-file" className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 cursor-pointer">
                    <UploadCloud className="w-4 h-4" />
                    <span className="text-sm text-gray-700">Choose file</span>
                  </label>
                  {selectedFile ? (
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={async () => {
                      if (!selectedFile) return;
                      try {
                        setIsUploading(true);
                        const media = await uploadToMediaLibrary(selectedFile, 'galleries');
                        setImageUrlInput(media.url);
                        setUploadedMediaName(media.name || selectedFile.name);
                        setUploadedMediaSize(media.size || selectedFile.size || null);
                        setUploadedFromUpload(true);
                        toast.success('Image uploaded');
                        setSelectedFile(null);
                      } catch (err) {
                        console.error('Upload failed', err);
                        toast.error('Upload failed');
                      } finally {
                        setIsUploading(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700"
                  >
                    {isUploading ? 'Uploading...' : 'Upload & Use'}
                  </button>
                  ) : null}
                </div>
              </div>
              {imagePreviewSrc ? (
                <div className="mt-3 p-3 rounded-lg border bg-white flex items-center gap-4">
                  <div className="w-28 h-28 rounded overflow-hidden border bg-gray-50 shrink-0">
                    <img src={imagePreviewSrc} alt="Notification image preview" className="object-cover w-full h-full" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800 truncate">
                      {selectedFile ? selectedFile.name : uploadedMediaName || 'Notification image'}
                    </div>
                    {selectedFile || uploadedMediaSize ? (
                      <div className="text-xs text-gray-500">{(((selectedFile?.size ?? uploadedMediaSize) || 0) / 1024).toFixed(1)} KB</div>
                    ) : null}
                    <div className="text-xs mt-1" style={{ color: selectedFile ? '#B45309' : '#6B7280' }}>
                      {selectedFile
                        ? 'Not uploaded yet. Click "Upload & Use", or it uploads when you send or save the draft.'
                        : 'Uploaded to media library'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => {
                      setSelectedFile(null);
                      setImageUrlInput('');
                      setUploadedMediaName(null);
                      setUploadedMediaSize(null);
                      setUploadedFromUpload(false);
                    }}
                    className="px-3 py-1 border rounded bg-white text-sm hover:bg-gray-50"
                  >
                    Remove
                  </button>
                </div>
              ) : null}
            </div>
            
            <div>
              <label className="block text-sm mb-2" style={{ color: '#666' }}>Actions (optional)</label>
              <div className="space-y-3">
                {actionsList.map((a, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-gray-100 shadow-sm bg-white">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-800 truncate">{a.title}</div>
                      <div className="text-xs text-gray-500 truncate">{a.action}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActionsList((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-sm px-2 py-1 border rounded hover:bg-gray-50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Button title (e.g. View)"
                    className="px-3 py-2 rounded border border-gray-200"
                    value={newActionTitle}
                    onChange={(e) => setNewActionTitle(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Action (route or URL)"
                    className="px-3 py-2 rounded border border-gray-200"
                    value={newActionRoute}
                    onChange={(e) => setNewActionRoute(e.target.value)}
                  />
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newActionTitle.trim() || !newActionRoute.trim()) {
                        toast.error('Provide title and action');
                        return;
                      }
                      setActionsList((prev) => [...prev, { title: newActionTitle.trim(), action: newActionRoute.trim() }]);
                      setNewActionTitle('');
                      setNewActionRoute('');
                    }}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gray-200 hover:shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="text-sm">Add Action</span>
                  </button>
                </div>
              </div>
            </div>
            
            <div>
              <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('push.audience')}</label>
              <select
                className="w-full px-4 py-2 rounded-lg border border-gray-200"
                value={audience}
                onChange={(e) => {
                  const nextAudience = e.target.value;
                  setAudience(nextAudience);
                  if (nextAudience !== 'selected_users') {
                    setSelectedUserIds([]);
                  }
                }}
              >
                <option value="all_devices">Broadcast to All Devices</option>
                <option value="all">{t('push.audienceOptions.allUsers', { count: audienceCounts.all.toLocaleString() })}</option>
                <option value="selected_users">Selected Users</option>
                <option value="active">{t('push.audienceOptions.activeUsers', { count: audienceCounts.active.toLocaleString() })}</option>
                <option value="event">{t('push.audienceOptions.eventParticipants', { count: audienceCounts.eventParticipants.toLocaleString() })}</option>
                {/* <option value="chapter">{t('push.audienceOptions.chapterMembers', { count: audienceCounts.chapterMembers.toLocaleString() })}</option> */}
                <option value="chapter">Chapter Members</option>
              </select>
            </div>
            {audience === 'selected_users' ? (
              <div className="rounded-xl border border-gray-200 p-4">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <label className="block text-sm" style={{ color: '#666' }}>Select Users</label>
                  <span className="text-xs" style={{ color: '#888' }}>{selectedUserIds.length} selected</span>
                </div>
                <input
                  type="text"
                  placeholder="Search users by name, email, or phone"
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 mb-3"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
                <div className="max-h-60 overflow-auto space-y-2 pr-1">
                  {filteredUsers.length === 0 ? (
                    <p className="text-sm" style={{ color: '#888' }}>No users found.</p>
                  ) : (
                    filteredUsers.map((user) => {
                      const checked = selectedUserIds.includes(user.id);
                      return (
                        <label
                          key={user.id}
                          className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 cursor-pointer hover:bg-gray-50"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setSelectedUserIds((prev) =>
                                e.target.checked
                                  ? Array.from(new Set([...prev, user.id]))
                                  : prev.filter((id) => id !== user.id)
                              );
                            }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium truncate" style={{ color: '#333' }}>
                              {user.fullName || 'Unnamed User'}
                            </div>
                            <div className="text-xs truncate" style={{ color: '#666' }}>
                              {user.email || 'No email'}
                            </div>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            ) : null}
            <div>
              <label className="block text-sm mb-2" style={{ color: '#666' }}>Notification Type</label>
              <select
                className="w-full px-4 py-2 rounded-lg border border-gray-200"
                value={deliveryType}
                onChange={(e) => setDeliveryType(e.target.value as 'app' | 'email' | 'both')}
              >
                <option value="app">App notification</option>
                <option value="email">Email notification</option>
                <option value="both">Both</option>
              </select>
            </div>
            {deliveryType !== 'app' ? (
              <div>
                <label className="block text-sm mb-2" style={{ color: '#666' }}>External Emails (comma separated)</label>
                <input
                  type="text"
                  placeholder="alice@example.com, bob@example.com"
                  className={`w-full px-4 py-2 rounded-lg border border-gray-200`}
                  value={externalEmails}
                  onChange={(e) => setExternalEmails(e.target.value)}
                />
              </div>
            ) : null}
            <div>
              <label className="block text-sm mb-2" style={{ color: '#666' }}>{t('push.schedule')}</label>
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="date"
                  className={`px-4 py-2 rounded-lg border ${touched.scheduleDate && errors.schedule ? 'border-red-500' : 'border-gray-200'}`}
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  onBlur={() => handleBlur('scheduleDate')}
                />
                <input
                  type="time"
                  className={`px-4 py-2 rounded-lg border ${touched.scheduleTime && errors.schedule ? 'border-red-500' : 'border-gray-200'}`}
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  onBlur={() => handleBlur('scheduleTime')}
                />
              </div>
              {(touched.scheduleDate || touched.scheduleTime) && errors.schedule ? (
                <p className="mt-1 text-sm text-red-600">{errors.schedule}</p>
              ) : null}
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  void handleSaveDraft();
                }}
                disabled={isSavingDraft || isSending}
                className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-gray-300 bg-white shadow-sm hover:bg-gray-50"
                style={{ color: '#333', opacity: isSavingDraft ? 0.7 : 1 }}
              >
                <Save className="w-5 h-5" />
                <span>{isSavingDraft ? 'Saving...' : editingDraftId ? 'Update Draft' : 'Save Draft'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleSend();
                }}
                disabled={isSending || isSavingDraft}
                className="sm:col-span-2 flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white shadow-md"
                style={{ background: 'linear-gradient(90deg,#C12D32,#A81F25)', opacity: isSending ? 0.7 : 1 }}
              >
                <Send className="w-5 h-5" />
                <span>{isSending ? t('push.sending') : t('push.sendNotification')}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-2xl shadow bg-white">
          <div className="mb-4">
            <h2 className="text-xl" style={{ color: '#333' }}>{t('push.preview')}</h2>
            <p className="text-xs mt-1" style={{ color: '#888' }}>
              Live preview – how your notification will look. Updates as you type.
            </p>
          </div>
          <div className="p-4 rounded-xl" style={{ backgroundColor: '#FFF9EF' }}>
            <div className="flex items-start gap-3">
              <div className="w-16 h-16 rounded-lg overflow-hidden bg-white flex items-center justify-center border">
                {imagePreviewSrc ? (
                  <img src={imagePreviewSrc} alt="preview" className="object-cover w-full h-full" />
                ) : (
                  <div className="text-gray-400"><ImageIcon className="w-6 h-6" /></div>
                )}
              </div>
              <div>
                <div className="text-sm mb-1 font-medium" style={{ color: '#333' }}>{title.trim() || t('push.previewTitle')}</div>
                <p className="text-xs" style={{ color: '#666' }}>{message.trim() || t('push.previewBody')}</p>
                <div className="mt-2 flex items-center gap-2">
                  {actionsList.map((a, i) => (
                    <button key={i} className="text-xs px-3 py-1 rounded-full border border-gray-200 bg-white hover:shadow-sm">{a.title}</button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex gap-2 mb-3">
              {([
                { key: 'history', label: `History (${historyTotal})` },
                { key: 'drafts', label: `Drafts (${drafts.length})` },
              ] as const).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSideTab(tab.key)}
                  className="px-3 py-1.5 text-sm rounded-lg border"
                  style={
                    sideTab === tab.key
                      ? { backgroundColor: '#C12D32', borderColor: '#C12D32', color: '#fff' }
                      : { backgroundColor: '#fff', borderColor: '#E5E7EB', color: '#555' }
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-128 overflow-auto pr-1">
              {sideTab === 'history' ? (
                history.length === 0 ? (
                  <p className="text-xs" style={{ color: '#999' }}>
                    {historyLoading ? 'Loading...' : 'No notifications sent yet.'}
                  </p>
                ) : (
                  <>
                    {history.map((item) => (
                      <div key={item.id} className="p-3 rounded-lg border border-gray-100" style={{ backgroundColor: '#FAFAFA' }}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-medium truncate" style={{ color: '#333' }}>
                              {item.title || '(No title)'}
                            </div>
                            <p className="text-xs mt-1 line-clamp-2" style={{ color: '#666' }}>
                              {item.body}
                            </p>
                            <div className="text-[11px] mt-1" style={{ color: '#888' }}>
                              {new Date(item.sentAt || item.createdAt).toLocaleString()} • {AUDIENCE_LABELS[item.audienceType] || item.audienceType}
                              {item.audienceType === 'selected_users' && item.selectedUserIds.length > 0 ? ` (${item.selectedUserIds.length})` : ''}
                            </div>
                            <div className="text-[11px]" style={{ color: '#888' }}>
                              {DELIVERY_LABELS[item.deliveryType] || item.deliveryType}
                              {item.deliveryType !== 'email' ? ` • ${item.recipientCount} recipients • ${item.readCount} read` : ''}
                              {item.emailCount > 0 ? ` • ${item.emailCount} emails` : ''}
                            </div>
                            {item.createdBy?.fullName ? (
                              <div className="text-[11px]" style={{ color: '#888' }}>Sent by {item.createdBy.fullName}</div>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => loadIntoForm(item, 'copy')}
                              className="p-1 rounded hover:bg-gray-200"
                              aria-label="Use again"
                              title="Use again"
                            >
                              <Copy className="w-4 h-4" style={{ color: '#777' }} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="p-1 rounded hover:bg-gray-200"
                              aria-label="Remove from history"
                              title="Remove from history"
                            >
                              <Trash2 className="w-4 h-4" style={{ color: '#777' }} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                    {history.length < historyTotal ? (
                      <button
                        type="button"
                        onClick={() => void loadHistory(historyPage + 1)}
                        disabled={historyLoading}
                        className="w-full py-2 text-xs rounded-lg border border-gray-200 hover:bg-gray-50"
                        style={{ color: '#555' }}
                      >
                        {historyLoading ? 'Loading...' : `Load more (${historyTotal - history.length} left)`}
                      </button>
                    ) : null}
                  </>
                )
              ) : drafts.length === 0 ? (
                <p className="text-xs" style={{ color: '#999' }}>
                  {draftsLoading ? 'Loading...' : 'No drafts. Use "Save Draft" to keep a campaign for later.'}
                </p>
              ) : (
                drafts.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg border"
                    style={{
                      backgroundColor: editingDraftId === item.id ? '#FFF9EF' : '#FAFAFA',
                      borderColor: editingDraftId === item.id ? '#F0C27B' : '#F3F4F6',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate" style={{ color: '#333' }}>
                          {item.title || '(No title)'}
                        </div>
                        <p className="text-xs mt-1 line-clamp-2" style={{ color: '#666' }}>
                          {item.body}
                        </p>
                        <div className="text-[11px] mt-1" style={{ color: '#888' }}>
                          Saved {new Date(item.updatedAt).toLocaleString()} • {AUDIENCE_LABELS[item.audienceType] || item.audienceType}
                        </div>
                        <div className="text-[11px]" style={{ color: '#888' }}>
                          {DELIVERY_LABELS[item.deliveryType] || item.deliveryType}
                          {item.createdBy?.fullName ? ` • by ${item.createdBy.fullName}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => loadIntoForm(item, 'edit-draft')}
                          className="p-1 rounded hover:bg-gray-200"
                          aria-label="Edit draft"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" style={{ color: '#777' }} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="p-1 rounded hover:bg-gray-200"
                          aria-label="Delete draft"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" style={{ color: '#777' }} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title={deleteTarget?.status === 'draft' ? 'Delete draft?' : 'Remove from history?'}
        message={
          deleteTarget?.status === 'draft'
            ? 'This draft will be permanently deleted.'
            : 'This only removes the record from history. Users who already received the notification keep it.'
        }
        confirmLabel={deleteTarget?.status === 'draft' ? 'Delete' : 'Remove'}
        cancelLabel="Cancel"
        icon={Trash2}
      />
    </div>
  );
}
