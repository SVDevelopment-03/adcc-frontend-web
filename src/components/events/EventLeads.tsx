import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Download, Inbox, RotateCcw, Search, Trash2, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  exportEventLeadsCsv,
  formatRaceTrackSchedule,
  getEventLeads,
  permanentlyDeleteEventLead,
  restoreEventLead,
  trashEventLead,
  type EventLead,
  type EventRaceTrack,
} from '../../services/eventsApi';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const PAGE_SIZE = 20;

const formatDate = (value: string, withTime = false) =>
  new Date(value).toLocaleString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : { timeZone: 'UTC' }),
  });

interface Props {
  eventId: string;
  eventSlug?: string;
  raceTracks: EventRaceTrack[];
}

/** Leads submitted through an internal event's public registration form. */
export function EventLeads({ eventId, eventSlug, raceTracks }: Props) {
  const { t } = useTranslation();

  const [items, setItems] = useState<EventLead[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [trackFilter, setTrackFilter] = useState('');
  const [page, setPage] = useState(1);
  // Trash view lists the soft-deleted leads; they can only be restored or permanently deleted there.
  const [isTrashView, setIsTrashView] = useState(false);
  const [leadToDelete, setLeadToDelete] = useState<EventLead | null>(null);
  const [busyLeadId, setBusyLeadId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [emailSearch, setEmailSearch] = useState('');
  // What is actually queried: follows the input 300ms after the last keystroke
  const [debouncedEmail, setDebouncedEmail] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedEmail(emailSearch.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [emailSearch]);

  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        const { items: fetched, pagination } = await getEventLeads(eventId, {
          trackId: trackFilter || undefined,
          page,
          limit: PAGE_SIZE,
          trash: isTrashView || undefined,
          email: debouncedEmail || undefined,
        });
        setItems(fetched);
        setTotal(pagination.total);
        setTotalPages(pagination.pages);
      } catch (error: any) {
        toast.error(error?.message || t('events.leads.loadError', 'Failed to load leads'));
      } finally {
        setIsLoading(false);
      }
    })();
  }, [eventId, trackFilter, page, isTrashView, reloadKey, debouncedEmail, t]);

  /** After a lead leaves this view: reload, stepping back a page if it was the last row on it. */
  const reloadAfterRemoval = () => {
    if (items.length === 1 && page > 1) {
      setPage((p) => p - 1);
    } else {
      setReloadKey((k) => k + 1);
    }
  };

  const switchView = (trash: boolean) => {
    setIsTrashView(trash);
    setPage(1);
  };

  const confirmDelete = async () => {
    const lead = leadToDelete;
    if (!lead) return;
    setLeadToDelete(null);
    setBusyLeadId(lead._id);
    try {
      if (isTrashView) {
        await permanentlyDeleteEventLead(eventId, lead._id);
        toast.success(t('trash.permanentSuccess', 'Permanently deleted'));
      } else {
        await trashEventLead(eventId, lead._id);
        toast.success(t('trash.movedSuccess', 'Moved to Trash'));
      }
      reloadAfterRemoval();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          (isTrashView
            ? t('trash.permanentError', 'Failed to delete permanently')
            : t('events.leads.deleteError', 'Failed to delete lead'))
      );
    } finally {
      setBusyLeadId(null);
    }
  };

  const handleRestore = async (lead: EventLead) => {
    setBusyLeadId(lead._id);
    try {
      await restoreEventLead(eventId, lead._id);
      toast.success(t('trash.restoredSuccess', 'Restored successfully'));
      reloadAfterRemoval();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || t('trash.restoreError', 'Failed to restore'));
    } finally {
      setBusyLeadId(null);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await exportEventLeadsCsv(eventId, { trackId: trackFilter || undefined });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${eventSlug || eventId}_leads_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error(t('events.leads.exportError', 'Failed to export leads'));
    }
  };

  const trackTabs = raceTracks
    .filter((track) => track._id)
    .map((track) => ({ id: track._id as string, label: track.name }));
  // A single track needs no "All Tracks" split: show just its name (all leads already belong to it).
  const filterTabs =
    trackTabs.length === 1
      ? [{ id: '', label: trackTabs[0].label }]
      : [{ id: '', label: t('events.leads.allTracks', 'All Tracks') }, ...trackTabs];

  return (
    <div className="space-y-6">
      {/* Search by email */}
      <div className="relative w-full max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: '#999' }} />
        <input
          type="search"
          value={emailSearch}
          onChange={(e) => setEmailSearch(e.target.value)}
          placeholder={t('events.leads.searchPlaceholder', 'Search leads by email address')}
          aria-label={t('events.leads.searchPlaceholder', 'Search leads by email address')}
          className="w-full pl-11 pr-10 py-3 rounded-xl border border-gray-200 bg-white text-sm outline-none transition-colors focus:border-[#C12D32] [&::-webkit-search-cancel-button]:hidden"
          style={{ color: '#333' }}
        />
        {emailSearch && (
          <button
            onClick={() => setEmailSearch('')}
            aria-label={t('common.clear', 'Clear')}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md hover:bg-gray-100"
          >
            <X className="w-4 h-4" style={{ color: '#999' }} />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p className="text-sm" style={{ color: '#666' }}>
            {t('events.leads.subtitle', 'Registrations submitted through the public event page')}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex gap-1 p-1 rounded-xl bg-white shadow-sm">
            <button
              onClick={() => switchView(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
              style={{
                backgroundColor: !isTrashView ? '#C12D32' : 'transparent',
                color: !isTrashView ? '#fff' : '#666',
              }}
            >
              <Users className="w-4 h-4" />
              {t('events.leads.heading', 'Leads')}
            </button>
            <button
              onClick={() => switchView(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
              style={{
                backgroundColor: isTrashView ? '#C12D32' : 'transparent',
                color: isTrashView ? '#fff' : '#666',
              }}
            >
              <Trash2 className="w-4 h-4" />
              {t('trash.status', 'Trash')}
            </button>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white shadow-sm">
            {isTrashView ? (
              <Trash2 className="w-4 h-4" style={{ color: '#EF4444' }} />
            ) : (
              <Users className="w-4 h-4" style={{ color: '#10B981' }} />
            )}
            <span className="text-sm" style={{ color: '#666' }}>
              {isTrashView
                ? t('events.leads.trashCount', '{{count}} in Trash', { count: total })
                : t('events.leads.totalCount', '{{count}} leads', { count: total })}
            </span>
          </div>
          {!isTrashView && (
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-3 rounded-xl border border-gray-200 bg-white transition-all hover:bg-gray-50"
              style={{ color: '#666' }}
            >
              <Download className="w-4 h-4" />
              {t('events.leads.exportButton', 'Export CSV')}
            </button>
          )}
        </div>
      </div>

      {/* Track tabs */}
      {trackTabs.length > 0 && (
        <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-white shadow-sm w-fit">
          {filterTabs.map((tab) => (
            <button
              key={tab.id || 'all'}
              onClick={() => {
                setTrackFilter(tab.id);
                setPage(1);
              }}
              className="px-4 py-2 rounded-xl text-sm transition-all"
              style={{
                backgroundColor: trackFilter === tab.id ? '#C12D32' : 'transparent',
                color: trackFilter === tab.id ? '#fff' : '#666',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className="rounded-2xl shadow-sm bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center" style={{ color: '#999' }}>
            {t('common.loading', 'Loading...')}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <Inbox className="w-16 h-16 mx-auto mb-4" style={{ color: '#CCC' }} />
            <p className="text-lg" style={{ color: '#666' }}>
              {debouncedEmail
                ? t('events.leads.noSearchResults', 'No leads match "{{email}}"', { email: debouncedEmail })
                : isTrashView
                  ? t('trash.empty', 'Trash is empty')
                  : t('events.leads.empty', 'No leads yet')}
            </p>
          </div>
        ) : (
          // w-0 + min-w-full: the wide table scrolls inside the card instead of stretching the page
          <div className="w-0 min-w-full overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100" style={{ color: '#666' }}>
                  <th className="text-left px-6 py-3 font-medium">{t('laffahRide.columns.name', 'Name')}</th>
                  <th className="text-left px-6 py-3 font-medium">{t('laffahRide.columns.dateOfBirth', 'Date of Birth')}</th>
                  <th className="text-left px-6 py-3 font-medium">{t('laffahRide.columns.mobile', 'Mobile Number')}</th>
                  <th className="text-left px-6 py-3 font-medium">{t('laffahRide.columns.email', 'Email')}</th>
                  <th className="text-left px-6 py-3 font-medium">{t('laffahRide.columns.gender', 'Gender')}</th>
                  <th className="text-left px-6 py-3 font-medium">{t('laffahRide.columns.nationality', 'Nationality')}</th>
                  <th className="text-left px-6 py-3 font-medium">{t('laffahRide.columns.city', 'City')}</th>
                  <th className="text-left px-6 py-3 font-medium">{t('laffahRide.columns.emergencyContact', 'Emergency Contact')}</th>
                  <th className="text-left px-6 py-3 font-medium">{t('laffahRide.columns.raceLocations', 'Race Locations')}</th>
                  <th className="text-left px-6 py-3 font-medium">{t('laffahRide.columns.submittedOn', 'Submitted On')}</th>
                  {/* Pinned to the right so the actions stay visible while the table scrolls */}
                  <th className="sticky right-0 bg-white text-right px-6 py-3 font-medium shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.12)]">
                    {t('events.leads.actions', 'Actions')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id} className="border-b border-gray-50 last:border-0 align-top">
                    <td className="px-6 py-3 whitespace-nowrap" style={{ color: '#333' }}>
                      {item.firstName} {item.lastName}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap" style={{ color: '#666' }}>
                      {item.dateOfBirth ? formatDate(item.dateOfBirth) : '-'}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap">
                      <a href={`tel:${item.mobileNumber.replace(/\s+/g, '')}`} className="hover:underline" style={{ color: '#666' }}>
                        {item.mobileNumber}
                      </a>
                    </td>
                    <td className="px-6 py-3">
                      <a href={`mailto:${item.email}`} className="hover:underline" style={{ color: '#333' }}>
                        {item.email}
                      </a>
                    </td>
                    <td className="px-6 py-3" style={{ color: '#666' }}>{item.gender || '-'}</td>
                    <td className="px-6 py-3" style={{ color: '#666' }}>{item.nationality}</td>
                    <td className="px-6 py-3" style={{ color: '#666' }}>{item.city}</td>
                    <td className="px-6 py-3 whitespace-nowrap" style={{ color: '#666' }}>
                      <div style={{ color: '#333' }}>{item.emergencyContactName}</div>
                      <div>{item.emergencyContactNumber}</div>
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {item.raceTracks.map((track) => (
                          <span
                            key={track.trackId}
                            title={formatRaceTrackSchedule(track)}
                            className="px-2.5 py-1 rounded-full text-xs whitespace-nowrap"
                            style={{ backgroundColor: '#D1FAE5', color: '#059669' }}
                          >
                            {track.name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap" style={{ color: '#666' }}>
                      {formatDate(item.createdAt, true)}
                    </td>
                    <td className="sticky right-0 bg-white px-6 py-3 whitespace-nowrap shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.12)]">
                      <div className="flex items-center justify-end gap-2">
                        {isTrashView ? (
                          <>
                            <button
                              onClick={() => handleRestore(item)}
                              disabled={busyLeadId === item._id}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs transition-colors hover:bg-gray-50 disabled:opacity-40"
                              style={{ color: '#059669' }}
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              {t('trash.restore', 'Restore')}
                            </button>
                            <button
                              onClick={() => setLeadToDelete(item)}
                              disabled={busyLeadId === item._id}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                              style={{ backgroundColor: '#EF4444' }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {t('trash.deletePermanently', 'Delete Permanently')}
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => setLeadToDelete(item)}
                            disabled={busyLeadId === item._id}
                            title={t('trash.moveConfirm', 'Move to Trash')}
                            aria-label={t('trash.moveConfirm', 'Move to Trash')}
                            className="p-2 rounded-lg transition-colors hover:bg-red-50 disabled:opacity-40"
                          >
                            <Trash2 className="w-4 h-4" style={{ color: '#EF4444' }} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between p-4 rounded-2xl shadow-sm bg-white">
          <span className="text-sm" style={{ color: '#666' }}>
            {t('laffahRide.pagination.showing', {
              from: (page - 1) * PAGE_SIZE + 1,
              to: Math.min(page * PAGE_SIZE, total),
              total,
              defaultValue: `Showing ${(page - 1) * PAGE_SIZE + 1}-${Math.min(page * PAGE_SIZE, total)} of ${total}`,
            })}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg border border-gray-200 transition-colors disabled:opacity-40 hover:bg-gray-50"
            >
              <ChevronLeft className="w-4 h-4" style={{ color: '#666' }} />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 rounded-lg border border-gray-200 transition-colors disabled:opacity-40 hover:bg-gray-50"
            >
              <ChevronRight className="w-4 h-4" style={{ color: '#666' }} />
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!leadToDelete}
        onClose={() => setLeadToDelete(null)}
        onConfirm={confirmDelete}
        title={isTrashView ? t('trash.permanentTitle', 'Delete permanently?') : t('trash.moveTitle', 'Move to Trash?')}
        message={
          (leadToDelete ? `${leadToDelete.firstName} ${leadToDelete.lastName}: ` : '') +
          (isTrashView
            ? t('trash.permanentMessage', 'This item will be permanently deleted. This action cannot be undone.')
            : t('trash.moveMessage', 'This item will be moved to Trash. You can restore it or delete it permanently from there.'))
        }
        confirmLabel={isTrashView ? t('trash.deletePermanently', 'Delete Permanently') : t('trash.moveConfirm', 'Move to Trash')}
        cancelLabel={t('common.cancel', 'Cancel')}
        icon={Trash2}
        iconBgColor="#FEE2E2"
        iconColor="#EF4444"
        confirmBgColor="#EF4444"
      />
    </div>
  );
}
