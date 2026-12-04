import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  Send,
  FileText,
  Users,
  Calendar,
  Mail,
  Smartphone,
  Copy,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Bell,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  listPushCampaigns,
  getPushCampaignStats,
  deletePushCampaign,
  type PushCampaign,
  type PushCampaignStats,
} from '../../services/pushCampaignsApi';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const PAGE_SIZE = 10;

export const AUDIENCE_LABELS: Record<string, string> = {
  all: 'All users',
  all_devices: 'All devices',
  selected_users: 'Selected users',
  active: 'Active users',
  event: 'Event participants',
  chapter: 'Chapter members',
  staff: 'Staff',
};

export const DELIVERY_LABELS: Record<string, string> = {
  app: 'App notification',
  email: 'Email notification',
  both: 'App + Email',
};

const DELIVERY_COLORS: Record<string, string> = {
  app: '#3B82F6',
  email: '#8B5CF6',
  both: '#10B981',
};

const STATUS_BADGES: Record<PushCampaign['status'], { label: string; color: string }> = {
  draft: { label: 'Draft', color: '#F59E0B' },
  scheduled: { label: 'Scheduled', color: '#3B82F6' },
  sending: { label: 'Sending', color: '#8B5CF6' },
  sent: { label: 'Sent', color: '#10B981' },
};

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

type StatusFilter = 'all' | 'sent' | 'draft' | 'scheduled';

const selectClass =
  'w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600';

export function PushNotificationsList() {
  const navigate = useNavigate();

  const [stats, setStats] = useState<PushCampaignStats | null>(null);
  const [campaigns, setCampaigns] = useState<PushCampaign[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<PushCampaign | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [deliveryFilter, setDeliveryFilter] = useState('');
  const [audienceFilter, setAudienceFilter] = useState('');
  const [senderFilter, setSenderFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(id);
  }, [searchTerm]);

  // Any filter change goes back to page 1
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, deliveryFilter, audienceFilter, senderFilter, fromDate, toDate]);

  const loadStats = useCallback(async () => {
    try {
      setStats(await getPushCampaignStats());
    } catch (err) {
      console.error('Failed to load push stats:', err);
    }
  }, []);

  const loadCampaigns = useCallback(async () => {
    try {
      setIsLoading(true);
      const { campaigns: rows, pagination } = await listPushCampaigns(statusFilter, page, PAGE_SIZE, {
        q: debouncedSearch,
        deliveryType: deliveryFilter,
        audienceType: audienceFilter,
        createdBy: senderFilter,
        // The admin's local day, as exact instants (the server runs in UTC)
        from: fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : '',
        to: toDate ? new Date(`${toDate}T23:59:59.999`).toISOString() : '',
      });
      setCampaigns(rows);
      setTotal(pagination.total);
    } catch (err) {
      console.error('Failed to load push campaigns:', err);
      toast.error('Could not load notifications');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, page, debouncedSearch, deliveryFilter, audienceFilter, senderFilter, fromDate, toDate]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setDeliveryFilter('');
    setAudienceFilter('');
    setSenderFilter('');
    setFromDate('');
    setToDate('');
  };

  const confirmDelete = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    if (!target) return;
    try {
      await deletePushCampaign(target.id);
      toast.success(
        target.status === 'draft' ? 'Draft deleted' : target.status === 'scheduled' ? 'Scheduled notification cancelled' : 'Removed from history'
      );
      // Step back a page if this emptied the current one
      if (campaigns.length === 1 && page > 1) setPage((p) => p - 1);
      else void loadCampaigns();
      void loadStats();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Delete failed');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2" style={{ color: '#333' }}>Push Notifications</h1>
          <p style={{ color: '#666' }}>Send notifications to app users and review what was sent</p>
        </div>
        <button
          onClick={() => navigate('/push/create')}
          className="flex items-center gap-2 px-6 py-3 rounded-xl text-white transition-all hover:shadow-lg"
          style={{ backgroundColor: '#C12D32' }}
        >
          <Plus className="w-5 h-5" />
          Create Notification
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Total Sent', value: stats?.totalSent, icon: Send, color: '#C12D32', hint: '' },
          { label: 'Scheduled', value: stats?.scheduled, icon: Clock, color: '#3B82F6', hint: '' },
          { label: 'Drafts', value: stats?.drafts, icon: FileText, color: '#F59E0B', hint: '' },
          { label: 'Total Recipients', value: stats?.totalRecipients, icon: Users, color: '#3B82F6', hint: '' },
        ].map(({ label, value, icon: Icon, color, hint }) => (
          <div key={label} className="p-6 rounded-2xl shadow-sm bg-white">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm" style={{ color: '#666' }}>{label}</span>
              <Icon className="w-5 h-5" style={{ color }} />
            </div>
            <p className="text-3xl mb-1" style={{ color: '#333' }}>
              {value === undefined ? '—' : typeof value === 'number' ? value.toLocaleString() : value}
            </p>
            {hint ? <p className="text-xs" style={{ color: '#999' }}>{hint}</p> : null}
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="p-6 rounded-2xl shadow-sm bg-white space-y-4">
        <h3 className="text-lg" style={{ color: '#333' }}>Filters</h3>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: '#999' }} />
          <input
            type="text"
            placeholder="Search by title or message..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-600"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div>
            <label className="block text-sm mb-2" style={{ color: '#666' }}>Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)} className={selectClass}>
              <option value="all">All Status</option>
              <option value="sent">Sent</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div>
            <label className="block text-sm mb-2" style={{ color: '#666' }}>Notification Type</label>
            <select value={deliveryFilter} onChange={(e) => setDeliveryFilter(e.target.value)} className={selectClass}>
              <option value="">All Types</option>
              <option value="app">App notification</option>
              <option value="email">Email notification</option>
              <option value="both">App + Email</option>
            </select>
          </div>

          <div>
            <label className="block text-sm mb-2" style={{ color: '#666' }}>Audience</label>
            <select value={audienceFilter} onChange={(e) => setAudienceFilter(e.target.value)} className={selectClass}>
              <option value="">All Audiences</option>
              {/* "All devices" reaches the same people as "All users", so they share one option */}
              {Object.entries(AUDIENCE_LABELS)
                .filter(([value]) => value !== 'all_devices')
                .map(([value, label]) => (
                  <option key={value} value={value}>{value === 'all' ? 'All users / all devices' : label}</option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-sm mb-2" style={{ color: '#666' }}>Created by</label>
            <select value={senderFilter} onChange={(e) => setSenderFilter(e.target.value)} className={selectClass}>
              <option value="">All Admins</option>
              {(stats?.senders ?? []).map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm mb-2" style={{ color: '#666' }}>From</label>
            <input type="date" value={fromDate} max={toDate || undefined} onChange={(e) => setFromDate(e.target.value)} className={selectClass} />
          </div>

          <div>
            <label className="block text-sm mb-2" style={{ color: '#666' }}>To</label>
            <input type="date" value={toDate} min={fromDate || undefined} onChange={(e) => setToDate(e.target.value)} className={selectClass} />
          </div>

          <div className="flex items-end">
            <button
              onClick={clearFilters}
              className="w-full px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
              style={{ color: '#666' }}
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="p-6 rounded-2xl shadow-sm bg-white animate-pulse">
              <div className="flex gap-6">
                <div className="w-24 h-24 rounded-lg bg-gray-100" />
                <div className="flex-1 space-y-3">
                  <div className="h-5 w-1/3 bg-gray-100 rounded" />
                  <div className="h-4 w-2/3 bg-gray-100 rounded" />
                  <div className="h-4 w-1/2 bg-gray-100 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="p-12 rounded-2xl shadow-sm bg-white text-center">
          <Bell className="w-10 h-10 mx-auto mb-3" style={{ color: '#CCC' }} />
          <p style={{ color: '#666' }}>No notifications match these filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {campaigns.map((c) => {
            const isDraft = c.status === 'draft';
            const isPending = c.status === 'scheduled' || c.status === 'sending';
            const isSent = c.status === 'sent';
            const badge = STATUS_BADGES[c.status] ?? STATUS_BADGES.sent;
            const when = isDraft ? c.updatedAt : isPending ? c.scheduledAt || c.updatedAt : c.sentAt || c.createdAt;
            const readRate = c.recipientCount > 0 ? Math.round((c.readCount / c.recipientCount) * 100) : null;
            return (
              <div key={c.id} className="p-6 rounded-2xl shadow-sm bg-white hover:shadow-md transition-all">
                <div className="flex items-start gap-6">
                  <div className="w-24 h-24 shrink-0 rounded-lg overflow-hidden border bg-gray-50 flex items-center justify-center">
                    {c.image ? (
                      <img src={c.image} alt={c.title} className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="w-8 h-8" style={{ color: '#BBB' }} />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="text-xl truncate" style={{ color: '#333' }}>{c.title || '(No title)'}</h3>
                        <p className="text-sm mt-1 line-clamp-2" style={{ color: '#666' }}>{c.body}</p>
                      </div>
                      <span
                        className="px-3 py-1 rounded-full text-xs text-white shrink-0"
                        style={{ backgroundColor: badge.color }}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 mt-3">
                      <span
                        className="px-3 py-1 rounded-full text-xs text-white inline-flex items-center gap-1"
                        style={{ backgroundColor: DELIVERY_COLORS[c.deliveryType] || '#6B7280' }}
                      >
                        {c.deliveryType === 'email' ? <Mail className="w-3 h-3" /> : <Smartphone className="w-3 h-3" />}
                        {DELIVERY_LABELS[c.deliveryType] || c.deliveryType}
                      </span>
                      <span className="text-sm" style={{ color: '#666' }}>
                        {AUDIENCE_LABELS[c.audienceType] || c.audienceType}
                        {c.audienceType === 'selected_users' && c.selectedUserIds.length > 0 ? ` (${c.selectedUserIds.length})` : ''}
                      </span>
                      <span className="text-sm" style={{ color: '#666' }}>|</span>
                      <span className="text-sm inline-flex items-center gap-1" style={{ color: '#666' }}>
                        {isPending ? (
                          <Clock className="w-4 h-4" style={{ color: '#3B82F6' }} />
                        ) : (
                          <Calendar className="w-4 h-4" style={{ color: '#999' }} />
                        )}
                        {isDraft ? 'Saved ' : isPending ? 'Sends ' : ''}
                        {formatWhen(when)}
                      </span>
                      {c.createdBy?.fullName ? (
                        <>
                          <span className="text-sm" style={{ color: '#666' }}>|</span>
                          <span className="text-sm" style={{ color: '#666' }}>
                            {isSent ? 'Sent by' : 'By'} {c.createdBy.fullName}
                          </span>
                        </>
                      ) : null}
                    </div>

                    {isDraft && c.lastError ? (
                      <div className="flex items-start gap-2 mt-3 px-3 py-2 rounded-lg text-sm" style={{ backgroundColor: '#FEF2F2', color: '#B91C1C' }}>
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{c.lastError}</span>
                      </div>
                    ) : null}

                    {isSent ? (
                      <div className="flex flex-wrap items-center gap-6 mt-3">
                        {c.deliveryType !== 'email' ? (
                          <>
                            <div>
                              <div className="text-xs" style={{ color: '#999' }}>Recipients</div>
                              <div className="text-sm font-medium" style={{ color: '#333' }}>{c.recipientCount.toLocaleString()}</div>
                            </div>
                            <div>
                              <div className="text-xs" style={{ color: '#999' }}>Read</div>
                              <div className="text-sm font-medium" style={{ color: '#333' }}>
                                {c.readCount.toLocaleString()}
                                {readRate !== null ? ` (${readRate}%)` : ''}
                              </div>
                            </div>
                          </>
                        ) : null}
                        {c.emailCount > 0 ? (
                          <div>
                            <div className="text-xs" style={{ color: '#999' }}>Emails</div>
                            <div className="text-sm font-medium" style={{ color: '#333' }}>{c.emailCount.toLocaleString()}</div>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-2 shrink-0">
                    {c.status === 'sending' ? null : !isSent ? (
                      <button
                        onClick={() => navigate(`/push/create?draft=${c.id}`)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
                        style={{ color: '#333' }}
                      >
                        <Pencil className="w-4 h-4" /> Edit
                      </button>
                    ) : (
                      <>
                      <button
                        onClick={() => navigate(`/push/create?edit=${c.id}`)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
                        style={{ color: '#333' }}
                      >
                        <Pencil className="w-4 h-4" /> Edit
                      </button>
                      <button
                        onClick={() => navigate(`/push/create?copy=${c.id}`)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
                        style={{ color: '#333' }}
                      >
                        <Copy className="w-4 h-4" /> Use again
                      </button>
                      </>
                    )}
                    {c.status === 'sending' ? null : (
                      <button
                        onClick={() => setDeleteTarget(c)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-red-100 text-sm hover:bg-red-50"
                        style={{ color: '#C12D32' }}
                      >
                        <Trash2 className="w-4 h-4" /> {isDraft ? 'Delete' : isPending ? 'Cancel' : 'Remove'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!isLoading && total > PAGE_SIZE ? (
        <div className="flex items-center justify-between">
          <span className="text-sm" style={{ color: '#666' }}>
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-sm" style={{ color: '#666' }}>Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title={
          deleteTarget?.status === 'draft'
            ? 'Delete draft?'
            : deleteTarget?.status === 'scheduled'
              ? 'Cancel scheduled notification?'
              : 'Remove from history?'
        }
        message={
          deleteTarget?.status === 'draft'
            ? 'This draft will be permanently deleted.'
            : deleteTarget?.status === 'scheduled'
              ? 'It will not be sent and will be permanently deleted. To keep it, open it and save it as a draft instead.'
              : 'This only removes the record from history. Users who already received the notification keep it.'
        }
        confirmLabel={deleteTarget?.status === 'draft' ? 'Delete' : deleteTarget?.status === 'scheduled' ? 'Cancel notification' : 'Remove'}
        cancelLabel={deleteTarget?.status === 'scheduled' ? 'Keep it' : 'Cancel'}
        icon={Trash2}
      />
    </div>
  );
}
