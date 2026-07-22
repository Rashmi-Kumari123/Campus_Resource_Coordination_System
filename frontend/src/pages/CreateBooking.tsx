import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiActivity,
  FiBookOpen,
  FiCheck,
  FiChevronDown,
  FiCoffee,
  FiCpu,
  FiHome,
  FiMapPin,
  FiSearch,
  FiTool,
  FiTruck,
  FiUsers,
} from 'react-icons/fi';
import { resourcesApi } from '../api/resources';
import { bookingsApi } from '../api/bookings';
import type { Resource, ResourceType } from '../types';
import { getApiErrorMessage } from '../api/auth';
import './CreateBooking.css';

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

const TYPES = Object.keys(TYPE_META) as ResourceType[];

export function CreateBooking() {
  const navigate = useNavigate();
  const pickerRef = useRef<HTMLDivElement>(null);

  const [resources, setResources] = useState<Resource[]>([]);
  const [loadingResources, setLoadingResources] = useState(true);
  const [resourceId, setResourceId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [purpose, setPurpose] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const navigateTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<ResourceType | ''>('');

  useEffect(() => {
    setLoadingResources(true);
    resourcesApi
      .getAvailable({ page: 0, size: 100 })
      .then((res) => setResources(res.content))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoadingResources(false));
  }, []);

  useEffect(() => {
    return () => {
      if (navigateTimeoutRef.current) clearTimeout(navigateTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!pickerOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [pickerOpen]);

  const filtered = useMemo(() => {
    let list = resources;
    if (typeFilter) list = list.filter((r) => r.type === typeFilter);
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.type.toLowerCase().includes(q) ||
          (r.location ?? '').toLowerCase().includes(q) ||
          (r.description ?? '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [resources, search, typeFilter]);

  const selected = resources.find((r) => r.id === resourceId) ?? null;

  const toISO = (local: string) => (local && local.length === 16 ? `${local}:00` : local);

  const timeInvalid = Boolean(startTime && endTime && new Date(endTime) <= new Date(startTime));

  const canSubmit = Boolean(resourceId && startTime && endTime && !timeInvalid && !loading);

  const handleSelect = (id: string) => {
    setResourceId(id);
    setPickerOpen(false);
    setSearch('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resourceId || !startTime || !endTime) {
      setError('Resource, start time and end time are required.');
      return;
    }
    if (timeInvalid) {
      setError('End time must be after start time.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await bookingsApi.create({
        resourceId,
        startTime: toISO(startTime),
        endTime: toISO(endTime),
        purpose: purpose || undefined,
      });
      setSuccessMessage('Booking created successfully');
      navigateTimeoutRef.current = setTimeout(() => {
        navigate('/bookings');
      }, 2000);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-booking-page">
      {successMessage && (
        <div className="toast toast-success" role="status" aria-live="polite">
          {successMessage}
        </div>
      )}

      <div className="page-header">
        <h1>New booking</h1>
        <p>
          <Link to="/bookings" className="create-booking-back">
            ← Back to my bookings
          </Link>
        </p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="card create-booking-card">
        <form onSubmit={handleSubmit}>
          {/* Resource picker */}
          <div className="form-group">
            <label id="resource-label">Resource *</label>
            <div className="resource-picker" ref={pickerRef}>
              <button
                type="button"
                className={`resource-picker-trigger${pickerOpen ? ' open' : ''}${selected ? ' has-value' : ''}`}
                onClick={() => setPickerOpen((o) => !o)}
                aria-haspopup="listbox"
                aria-expanded={pickerOpen}
                aria-labelledby="resource-label"
              >
                {selected ? (
                  <span className="resource-picker-selected">
                    <span
                      className="resource-type-icon"
                      style={{ background: `${TYPE_META[selected.type].color}18`, color: TYPE_META[selected.type].color }}
                    >
                      {TYPE_META[selected.type].icon}
                    </span>
                    <span className="resource-picker-selected-text">
                      <strong>{selected.name}</strong>
                      <span>
                        {TYPE_META[selected.type].label}
                        {selected.location ? ` · ${selected.location}` : ''}
                      </span>
                    </span>
                  </span>
                ) : (
                  <span className="resource-picker-placeholder">Select a resource</span>
                )}
                <FiChevronDown className="resource-picker-chevron" aria-hidden />
              </button>

              {pickerOpen && (
                <div className="resource-picker-dropdown" role="listbox">
                  <div className="resource-picker-search">
                    <FiSearch aria-hidden />
                    <input
                      type="text"
                      placeholder="Search by name, type, or location…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      autoFocus
                    />
                  </div>

                  <div className="resource-picker-chips">
                    <button
                      type="button"
                      className={`resource-chip${typeFilter === '' ? ' active' : ''}`}
                      onClick={() => setTypeFilter('')}
                    >
                      All
                    </button>
                    {TYPES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`resource-chip${typeFilter === t ? ' active' : ''}`}
                        onClick={() => setTypeFilter(t)}
                      >
                        {TYPE_META[t].label}
                      </button>
                    ))}
                  </div>

                  <ul className="resource-picker-list">
                    {loadingResources ? (
                      <li className="resource-picker-empty">Loading available resources…</li>
                    ) : filtered.length === 0 ? (
                      <li className="resource-picker-empty">
                        {resources.length === 0
                          ? 'No available resources right now. Try again later or browse Resources.'
                          : 'No resources match your search.'}
                      </li>
                    ) : (
                      filtered.map((r) => {
                        const meta = TYPE_META[r.type];
                        const isSelected = r.id === resourceId;
                        return (
                          <li key={r.id}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              className={`resource-picker-item${isSelected ? ' selected' : ''}`}
                              onClick={() => handleSelect(r.id)}
                            >
                              <span
                                className="resource-type-icon"
                                style={{ background: `${meta.color}18`, color: meta.color }}
                              >
                                {meta.icon}
                              </span>
                              <span className="resource-picker-item-body">
                                <strong>{r.name}</strong>
                                <span>
                                  {meta.label}
                                  {r.location ? ` · ${r.location}` : ''}
                                </span>
                                {r.capacity != null && (
                                  <span className="resource-capacity">
                                    <FiUsers aria-hidden /> Capacity: {r.capacity}
                                  </span>
                                )}
                              </span>
                              <span className={`badge badge-${r.status.toLowerCase()}`}>{r.status}</span>
                              {isSelected && <FiCheck className="resource-check" aria-hidden />}
                            </button>
                          </li>
                        );
                      })
                    )}
                  </ul>
                </div>
              )}
            </div>

            {selected && (
              <div className="resource-summary">
                <FiMapPin aria-hidden />
                <span>
                  <strong>{selected.name}</strong>
                  {' · '}
                  {TYPE_META[selected.type].label}
                  {selected.location ? ` · ${selected.location}` : ''}
                  {selected.capacity != null ? ` · ${selected.capacity} seats` : ''}
                  {' · '}
                  <span className={`badge badge-${selected.status.toLowerCase()}`}>{selected.status}</span>
                </span>
              </div>
            )}
          </div>

          <div className="create-booking-times">
            <div className="form-group">
              <label htmlFor="start-time">Start time *</label>
              <input
                id="start-time"
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="end-time">End time *</label>
              <input
                id="end-time"
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
              {timeInvalid && (
                <p className="create-booking-field-error" role="alert">
                  End time must be after start time.
                </p>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="purpose">Purpose</label>
            <input
              id="purpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Team meeting, lab session, event"
            />
          </div>

          <div className="create-booking-actions">
            <Link to="/bookings" className="create-booking-cancel">
              Cancel
            </Link>
            <button type="submit" className="btn-primary" disabled={!canSubmit}>
              {loading ? 'Creating…' : 'Create booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
