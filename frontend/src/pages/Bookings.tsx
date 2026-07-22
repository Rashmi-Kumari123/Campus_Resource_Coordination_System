import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FiActivity,
  FiBookOpen,
  FiCalendar,
  FiChevronDown,
  FiCoffee,
  FiCpu,
  FiHome,
  FiMapPin,
  FiMoreVertical,
  FiPlus,
  FiSearch,
  FiTool,
  FiTruck,
  FiUsers,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { bookingsApi } from '../api/bookings';
import { resourcesApi } from '../api/resources';
import type { Booking, BookingStatus, Resource, ResourceType } from '../types';
import { canApproveBookings } from '../types';
import { getApiErrorMessage } from '../api/auth';
import './Bookings.css';

const PAGE_SIZE = 50;

const TYPE_META: Record<ResourceType, { label: string; icon: React.ReactNode; color: string }> = {
  ROOM: { label: 'Room', icon: <FiHome />, color: '#059669' },
  LAB: { label: 'Lab', icon: <FiCpu />, color: '#2563eb' },
  HALL: { label: 'Hall', icon: <FiUsers />, color: '#7c3aed' },
  EQUIPMENT: { label: 'Equipment', icon: <FiTool />, color: '#d97706' },
  CAFETERIA: { label: 'Cafeteria', icon: <FiCoffee />, color: '#dc2626' },
  LIBRARY: { label: 'Library', icon: <FiBookOpen />, color: '#0d9488' },
  PARKING: { label: 'Parking', icon: <FiTruck />, color: '#475569' },
  SPORTS: { label: 'Sports', icon: <FiActivity />, color: '#ea580c' },
};

type Tab = 'all' | 'pending';
type DateFilter = 'all' | 'upcoming' | 'past' | 'today';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTimeRange(start: string, end: string) {
  const opts: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
  return `${new Date(start).toLocaleTimeString(undefined, opts)} – ${new Date(end).toLocaleTimeString(undefined, opts)}`;
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export function Bookings() {
  const { user } = useAuth();
  const location = useLocation();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [resourceMap, setResourceMap] = useState<Record<string, Resource>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>('all');
  const [statusFilter, setStatusFilter] = useState<BookingStatus | ''>('');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const canApprove = user && canApproveBookings(user.role);

  useEffect(() => {
    if (!user?.userId) return;
    setLoading(true);
    Promise.all([
      bookingsApi.getUserBookings(user.userId, { page: 0, size: PAGE_SIZE }),
      resourcesApi.getAll({ page: 0, size: 100 }).catch(() => null),
    ])
      .then(([bookingsRes, resourcesRes]) => {
        setBookings(bookingsRes.content);
        if (resourcesRes) {
          const map: Record<string, Resource> = {};
          resourcesRes.content.forEach((r) => {
            map[r.id] = r;
          });
          setResourceMap(map);
        }
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [user?.userId, location.pathname]);

  useEffect(() => {
    if (!menuOpenId) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpenId(null);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [menuOpenId]);

  const visible = useMemo(() => {
    let list = bookings;

    if (tab === 'pending') {
      list = list.filter((b) => b.status === 'PENDING');
    }

    if (statusFilter) {
      list = list.filter((b) => b.status === statusFilter);
    }

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((b) => {
        const res = resourceMap[b.resourceId];
        return (
          b.resourceName.toLowerCase().includes(q) ||
          (b.purpose ?? '').toLowerCase().includes(q) ||
          (res?.location ?? '').toLowerCase().includes(q) ||
          (res?.type ?? '').toLowerCase().includes(q)
        );
      });
    }

    const now = new Date();
    if (dateFilter === 'today') {
      const s = startOfDay(now).getTime();
      const e = endOfDay(now).getTime();
      list = list.filter((b) => {
        const t = new Date(b.startTime).getTime();
        return t >= s && t <= e;
      });
    } else if (dateFilter === 'upcoming') {
      list = list.filter((b) => new Date(b.endTime) >= now);
    } else if (dateFilter === 'past') {
      list = list.filter((b) => new Date(b.endTime) < now);
    }

    return list;
  }, [bookings, tab, statusFilter, search, dateFilter, resourceMap]);

  const pendingCount = bookings.filter((b) => b.status === 'PENDING').length;

  const handleCancel = async (bookingId: string) => {
    setMenuOpenId(null);
    if (!confirm('Cancel this booking?')) return;
    try {
      await bookingsApi.cancel(bookingId);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: 'CANCELLED' as BookingStatus } : b))
      );
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="bookings-page">
      <div className="bookings-header">
        <div>
          <h1>My Bookings</h1>
          <Link to="/dashboard" className="bookings-back">
            ← Back to Dashboard
          </Link>
        </div>
        <Link to="/bookings/new" className="btn-primary bookings-new-btn">
          <FiPlus aria-hidden /> New Booking
        </Link>
      </div>

      <div className="bookings-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'all'}
          className={`bookings-tab${tab === 'all' ? ' active' : ''}`}
          onClick={() => setTab('all')}
        >
          All Bookings
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pending'}
          className={`bookings-tab${tab === 'pending' ? ' active' : ''}`}
          onClick={() => setTab('pending')}
        >
          Pending Approval
          {pendingCount > 0 && <span className="bookings-tab-count">{pendingCount}</span>}
        </button>
      </div>

      <div className="bookings-filters">
        <div className="bookings-filter-select">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as BookingStatus | '')}
            aria-label="Filter by status"
          >
            <option value="">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="COMPLETED">Completed</option>
          </select>
          <FiChevronDown aria-hidden />
        </div>

        <div className="bookings-search">
          <FiSearch aria-hidden />
          <input
            type="text"
            placeholder="Search bookings..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="bookings-filter-select">
          <FiCalendar className="bookings-date-icon" aria-hidden />
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as DateFilter)}
            aria-label="Filter by date"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="upcoming">Upcoming</option>
            <option value="past">Past</option>
          </select>
          <FiChevronDown aria-hidden />
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bookings-list">
          {[1, 2, 3].map((i) => (
            <div key={i} className="booking-card booking-card-skeleton" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="bookings-empty card">
          <FiCalendar className="bookings-empty-icon" aria-hidden />
          <h2>{tab === 'pending' ? 'No pending bookings' : 'No bookings found'}</h2>
          <p className="muted">
            {bookings.length === 0
              ? 'You have not made any bookings yet.'
              : 'Try a different search or clear the filters.'}
          </p>
          {bookings.length === 0 && (
            <Link to="/bookings/new" className="btn-primary" style={{ marginTop: '0.75rem' }}>
              <FiPlus aria-hidden /> New Booking
            </Link>
          )}
        </div>
      ) : (
        <div className="bookings-list">
          {visible.map((b) => {
            const res = resourceMap[b.resourceId];
            const type = res?.type ?? 'ROOM';
            const meta = TYPE_META[type];
            const canCancel = b.status === 'PENDING' || b.status === 'CONFIRMED';

            return (
              <article key={b.id} className="booking-card">
                <div className="booking-card-top">
                  <span className={`badge badge-${b.status.toLowerCase()}`}>{b.status}</span>
                  <span className="booking-card-date">{formatDate(b.startTime)}</span>
                </div>

                <div className="booking-card-body">
                  <span
                    className="booking-type-icon"
                    style={{ background: `${meta.color}18`, color: meta.color }}
                    aria-hidden
                  >
                    {meta.icon}
                  </span>
                  <div className="booking-card-info">
                    <h3>{b.resourceName}</h3>
                    <p className="booking-card-meta">
                      {formatTimeRange(b.startTime, b.endTime)}
                      <span aria-hidden> · </span>
                      {meta.label}
                      {res?.capacity != null && (
                        <>
                          <span aria-hidden> · </span>
                          {res.capacity} seats
                        </>
                      )}
                    </p>
                    {(res?.location || b.purpose) && (
                      <p className="booking-card-location">
                        <FiMapPin aria-hidden />
                        {res?.location || b.purpose}
                      </p>
                    )}
                  </div>
                </div>

                <div className="booking-card-footer">
                  <span className="booking-card-owner">Booked by: You</span>
                  {canCancel && (
                    <div className="booking-menu" ref={menuOpenId === b.id ? menuRef : undefined}>
                      <button
                        type="button"
                        className="booking-menu-btn"
                        aria-label="Booking actions"
                        aria-expanded={menuOpenId === b.id}
                        onClick={() => setMenuOpenId((id) => (id === b.id ? null : b.id))}
                      >
                        <FiMoreVertical />
                      </button>
                      {menuOpenId === b.id && (
                        <div className="booking-menu-dropdown" role="menu">
                          <button type="button" role="menuitem" onClick={() => handleCancel(b.id)}>
                            Cancel booking
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {canApprove && (
        <p className="bookings-approve-hint">
          Need to approve others&apos; requests?{' '}
          <Link to="/bookings/pending">Open pending approvals</Link>
        </p>
      )}
    </div>
  );
}
