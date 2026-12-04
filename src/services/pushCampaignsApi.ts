import api from './api';

export type DeliveryType = 'app' | 'email' | 'both';

export interface PushCampaign {
  id: string;
  status: 'draft' | 'scheduled' | 'sending' | 'sent';
  title: string;
  body: string;
  image: string | null;
  url: string | null;
  /** JSON string of [{ title, action }] */
  actions: string | null;
  audienceType: string;
  deliveryType: DeliveryType;
  selectedUserIds: string[];
  externalEmails: string | null;
  communityId: string | null;
  scheduleDate: string | null;
  scheduleTime: string | null;
  /** When a scheduled notification goes out (ISO). */
  scheduledAt: string | null;
  /** Why the last scheduled send failed or was skipped (the campaign is back in drafts). */
  lastError: string | null;
  recipientCount: number;
  pushSuccessCount: number;
  pushFailureCount: number;
  emailCount: number;
  readCount: number;
  createdBy: { id: string; fullName?: string; email?: string } | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PushDraftInput {
  title: string;
  body: string;
  image?: string;
  actions?: Array<{ title: string; action: string }>;
  audienceType: string;
  deliveryType: DeliveryType;
  selectedUserIds: string[];
  externalEmails?: string;
  scheduleDate?: string;
  scheduleTime?: string;
}

export interface PushCampaignFilters {
  q?: string;
  deliveryType?: string;
  audienceType?: string;
  createdBy?: string;
  /** YYYY-MM-DD, inclusive */
  from?: string;
  to?: string;
}

export interface PushCampaignStats {
  totalSent: number;
  drafts: number;
  scheduled: number;
  totalRecipients: number;
  totalEmails: number;
  totalRead: number;
  readRate: number;
  senders: Array<{ id: string; fullName: string }>;
}

export async function listPushCampaigns(
  status: 'sent' | 'draft' | 'scheduled' | 'all',
  page = 1,
  limit = 20,
  filters: PushCampaignFilters = {}
): Promise<{ campaigns: PushCampaign[]; pagination: { page: number; limit: number; total: number; totalPages: number } }> {
  const params: Record<string, string | number> = { status, page, limit };
  Object.entries(filters).forEach(([k, v]) => {
    if (v) params[k] = v;
  });
  const response = await api.get('/v1/push-notifications/campaigns', { params });
  const data = response.data?.data ?? {};
  return {
    campaigns: data.campaigns ?? [],
    pagination: data.pagination ?? { page, limit, total: 0, totalPages: 0 },
  };
}

export async function getPushCampaignStats(): Promise<PushCampaignStats> {
  const response = await api.get('/v1/push-notifications/campaigns/stats');
  return response.data?.data;
}

export async function getPushCampaign(id: string): Promise<PushCampaign> {
  const response = await api.get(`/v1/push-notifications/campaigns/${id}`);
  return response.data?.data;
}

const toDraftForm =(d: PushDraftInput) => {
  const form = new FormData();
  // Empty fields are sent too, so clearing a field in the form clears it in the draft.
  form.append('title', d.title);
  form.append('body', d.body);
  form.append('audienceType', d.audienceType);
  form.append('deliveryType', d.deliveryType);
  form.append('selectedUserIds', d.selectedUserIds.join(','));
  form.append('image', d.image ?? '');
  form.append('actions', d.actions && d.actions.length > 0 ? JSON.stringify(d.actions) : '');
  form.append('externalEmails', d.externalEmails ?? '');
  form.append('scheduleDate', d.scheduleDate ?? '');
  form.append('scheduleTime', d.scheduleTime ?? '');
  return form;
};

export async function createPushDraft(d: PushDraftInput): Promise<{ id: string }> {
  const response = await api.post('/v1/push-notifications/drafts', toDraftForm(d));
  return response.data?.data;
}

export async function updatePushDraft(id: string, d: PushDraftInput): Promise<{ id: string }> {
  const response = await api.put(`/v1/push-notifications/drafts/${id}`, toDraftForm(d));
  return response.data?.data;
}

/**
 * Schedules a notification for `scheduledAt` (ISO). Pass draftId to schedule (or reschedule)
 * a saved draft / scheduled notification instead of creating a new one.
 */
export async function schedulePushCampaign(
  d: PushDraftInput,
  scheduledAt: string,
  draftId?: string | null
): Promise<{ id: string; scheduledAt: string }> {
  const form = toDraftForm(d);
  form.append('scheduledAt', scheduledAt);
  if (draftId) form.append('draftId', draftId);
  const response = await api.post('/v1/push-notifications/scheduled', form);
  return response.data?.data;
}

/**
 * Edits a sent notification's content. Updates history and every recipient's in-app inbox;
 * pushes/emails already delivered can't be changed.
 */
export async function updateSentPushCampaign(
  id: string,
  d: { title: string; body: string; image?: string; actions?: Array<{ title: string; action: string }> }
): Promise<{ id: string; inboxUpdated: number }> {
  const form = new FormData();
  form.append('title', d.title);
  form.append('body', d.body);
  form.append('image', d.image ?? '');
  form.append('actions', d.actions && d.actions.length > 0 ? JSON.stringify(d.actions) : '');
  const response = await api.put(`/v1/push-notifications/campaigns/${id}`, form);
  return response.data?.data;
}

/** Deletes a draft, or removes a sent campaign from history. */
export async function deletePushCampaign(id: string): Promise<void> {
  await api.delete(`/v1/push-notifications/campaigns/${id}`);
}
