import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiSearch,
  FiMapPin,
  FiUsers,
  FiHome,
  FiCpu,
  FiTool,
  FiCoffee,
  FiBookOpen,
  FiTruck,
  FiActivity,
  FiGrid,
} from 'react-icons/fi';
import { resourcesApi } from '../api/resources';
import { useAuth } from '../context/AuthContext';
import { canManageResources } from '../types';
import type { Resource, ResourceStatus, ResourceType } from '../types';
import { getApiErrorMessage } from '../api/auth';
import './Resources.css';

const PAGE_SIZE = 12;

const TYPE_META: Record<ResourceType, { label: string; icon: React.ReactNode; gradient: string }> = {
  ROOM: { label: 'Room', icon: <FiHome />, gradient: 'linear-gradient(135deg, #34d399, #059669)' },
  LAB: { label: 'Lab', icon: <FiCpu />, gradient: 'linear-gradient(135deg, #60a5fa, #2563eb)' },
  HALL: { label: 'Hall', icon: <FiUsers />, gradient: 'linear-gradient(135deg, #a78bfa, #7c3aed)' },
  EQUIPMENT: { label: 'Equipment', icon: <FiTool />, gradient: 'linear-gradient(135deg, #fbbf24, #d97706)' },
  CAFETERIA: { label: 'Cafeteria', icon: <FiCoffee />, gradient: 'linear-gradient(135deg, #f87171, #dc2626)' },
  LIBRARY: { label: 'Library', icon: <FiBookOpen />, gradient: 'linear-gradient(135deg, #2dd4bf, #0d9488)' },
  PARKING: { label: 'Parking', icon: <FiTruck />, gradient: 'linear-gradient(135deg, #94a3b8, #475569)' },
  SPORTS: { label: 'Sports', icon: <FiActivity />, gradient: 'linear-gradient(135deg, #fb923c, #ea580c)' },
};

const TYPES = Object.keys(TYPE_META) as ResourceType[];

type SortOption = 'name-asc' | 'name-desc' | 'capacity-desc' | 'capacity-asc';

export function Resources() {
  const { user } = useAuth();
  const [resources, setResources] = useState<Resource[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [typeFilter, setTypeFilter] = useState<ResourceType | ''>('');
  const [statusFilter, setStatusFilter] = useState<ResourceStatus | ''>('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('name-asc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const fetch = typeFilter
      ? resourcesApi.getByType(typeFilter as ResourceType, { page, size: PAGE_SIZE })
      : resourcesApi.getAll({ page, size: PAGE_SIZE });
    fetch
      .then((res) => {
        setResources(res.content);
        setTotalPages(res.totalPages);
        setTotalElements(res.totalElements);
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [page, typeFilter]);

  const canManage = user && canManageResources(user.role);

  const visibleResources = useMemo(() => {
    let list = resources;
    if (statusFilter) {
      list = list.filter((r) => r.status === statusFilter);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          (r.location ?? '').toLowerCase().includes(q) ||
          (r.description ?? '').toLowerCase().includes(q)
      );
    }
    const sorted = [...list];
    switch (sort) {
      case 'name-asc':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name-desc':
        sorted.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case 'capacity-desc':
        sorted.sort((a, b) => (b.capacity ?? 0) - (a.capacity ?? 0));
        break;
      case 'capacity-asc':
        sorted.sort((a, b) => (a.capacity ?? 0) - (b.capacity ?? 0));
        break;
    }
    return sorted;
  }, [resources, statusFilter, search, sort]);

  const selectType = (type: ResourceType | '') => {
    setTypeFilter(type);
    setPage(0);
  };

  return (
    <div className="browse-page">
      <div className="browse-hero">
        <div>
          <h1 className="browse-title">
            <span className="browse-title-accent">Browse</span> Resources
          </h1>
          <p className="browse-subtitle">
            Discover rooms, labs, halls, and equipment across campus. Filter by category and
            availability to find exactly what you need.
          </p>
        </div>
        {canManage && (
          <Link to="/resources/manage/new" className="btn-primary browse-add-btn">
            + Add resource
          </Link>
        )}
      </div>

      <div className="browse-search">
        <FiSearch className="browse-search-icon" />
        <input
          type="text"
          placeholder="Search resources, locations..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="browse-pills">
        <button
          type="button"
          className={`browse-pill ${typeFilter === '' ? 'active' : ''}`}
          onClick={() => selectType('')}
        >
          All
        </button>
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            className={`browse-pill ${typeFilter === t ? 'active' : ''}`}
            onClick={() => selectType(t)}
          >
            {TYPE_META[t].label}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="browse-body">
        <aside className="browse-sidebar card">
          <h2>Filters</h2>

          <div className="form-group">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              value={typeFilter}
              onChange={(e) => selectType(e.target.value as ResourceType | '')}
            >
              <option value="">All</option>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {TYPE_META[t].label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-status">Availability</label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ResourceStatus | '')}
            >
              <option value="">All</option>
              <option value="AVAILABLE">Available</option>
              <option value="BOOKED">Booked</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="UNAVAILABLE">Unavailable</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-sort">Sort By</label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
            >
              <option value="name-asc">Name (A–Z)</option>
              <option value="name-desc">Name (Z–A)</option>
              <option value="capacity-desc">Capacity (high to low)</option>
              <option value="capacity-asc">Capacity (low to high)</option>
            </select>
          </div>

          <p className="browse-result-count">
            {loading ? 'Loading…' : `${visibleResources.length} of ${totalElements} resources`}
          </p>
        </aside>

        <section className="browse-results">
          <h2 className="browse-results-heading">Results</h2>

          {loading ? (
            <div className="browse-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="resource-card resource-card-skeleton">
                  <div className="resource-card-media skeleton-block" />
                  <div className="resource-card-body">
                    <div className="skeleton-line" style={{ width: '60%' }} />
                    <div className="skeleton-line" style={{ width: '90%' }} />
                    <div className="skeleton-line" style={{ width: '40%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleResources.length === 0 ? (
            <div className="browse-empty card">
              <FiGrid className="browse-empty-icon" />
              <h3>No resources found</h3>
              <p className="muted">Try a different search or clear the filters.</p>
            </div>
          ) : (
            <div className="browse-grid">
              {visibleResources.map((r) => {
                const meta = TYPE_META[r.type];
                return (
                  <article key={r.id} className="resource-card">
                    <Link
                      to={`/resources/${r.id}`}
                      className="resource-card-media"
                      style={{ background: meta.gradient }}
                    >
                      <span className="resource-card-media-icon">{meta.icon}</span>
                      <span className={`badge badge-${r.status.toLowerCase()} resource-card-status`}>
                        {r.status}
                      </span>
                    </Link>
                    <div className="resource-card-body">
                      <div className="resource-card-top">
                        <span className="resource-card-type">{meta.label}</span>
                        {r.capacity != null && (
                          <span className="resource-card-capacity">
                            <FiUsers /> {r.capacity}
                          </span>
                        )}
                      </div>
                      <h3 className="resource-card-name">
                        <Link to={`/resources/${r.id}`}>{r.name}</Link>
                      </h3>
                      {r.description && <p className="resource-card-desc">{r.description}</p>}
                      <div className="resource-card-footer">
                        <span className="resource-card-location">
                          <FiMapPin /> {r.location ?? 'On campus'}
                        </span>
                        <div className="resource-card-actions">
                          {canManage && (
                            <Link to={`/resources/manage/${r.id}`} className="resource-card-edit">
                              Edit
                            </Link>
                          )}
                          <Link to={`/resources/${r.id}`} className="btn-primary resource-card-book">
                            Book Now
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn-secondary"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span>
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
