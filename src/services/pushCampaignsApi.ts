import api from './api';

export type DeliveryType = 'app' | 'email' | 'both';

export interface PushCampaign {
  id: string;
  status: 'draft' | 'sent';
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

export async function listPushCampaigns(
  status: 'sent' | 'draft',
  page = 1,
  limit = 20
): Promise<{ campaigns: PushCampaign[]; pagination: { page: number; limit: number; total: number; totalPages: number } }> {
  const response = await api.get('/v1/push-notifications/campaigns', { params: { status, page, limit } });
  const data = response.data?.data ?? {};
  return {
    campaigns: data.campaigns ?? [],
    pagination: data.pagination ?? { page, limit, total: 0, totalPages: 0 },
  };
}

const toDraftForm = (d: PushDraftInput) => {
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

/** Deletes a draft, or removes a sent campaign from history. */
export async function deletePushCampaign(id: string): Promise<void> {
  await api.delete(`/v1/push-notifications/campaigns/${id}`);
}
