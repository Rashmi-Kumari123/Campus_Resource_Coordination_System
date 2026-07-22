import { useState } from 'react';
import { FiArrowRight, FiBell, FiCalendar, FiCheckCircle, FiClock } from 'react-icons/fi';
import { AuthModal } from '../components/AuthModal';
import './Landing.css';

/** Illustrative board — shows product shape without requiring a public API. */
const SNAPSHOT = [
  { name: 'Central Library', place: 'Main Block · Library', status: 'available' as const, meta: 'Seats 40' },
  { name: 'CS Lab 2', place: 'Tech Wing · Lab', status: 'booked' as const, meta: 'Until 3:30 PM' },
  { name: 'Seminar Hall A', place: 'Academic · Hall', status: 'available' as const, meta: 'Seats 80' },
  { name: 'Projector Kit', place: 'AV Desk · Equipment', status: 'maintenance' as const, meta: 'Facilities' },
];

const STATUS_LABEL: Record<(typeof SNAPSHOT)[number]['status'], string> = {
  available: 'Available',
  booked: 'In use',
  maintenance: 'Maintenance',
};

type AuthMode = 'login' | 'signup';

export function Landing() {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);

  const freeCount = SNAPSHOT.filter((r) => r.status === 'available').length;
  const busyCount = SNAPSHOT.filter((r) => r.status === 'booked').length;
  const downCount = SNAPSHOT.filter((r) => r.status === 'maintenance').length;

  const openAuth = (mode: AuthMode) => setAuthMode(mode);
  const closeAuth = () => setAuthMode(null);

  return (
    <div className="landing">
      <header className="landing-header">
        <div className="landing-header-inner">
          <a href="/" className="landing-brand">
            <span className="landing-brand-icon">C</span>
            <span>
              Campus<span className="landing-brand-accent">RCS</span>
            </span>
          </a>
          <nav className="landing-nav-links" aria-label="Page">
            <a href="#why">Why CampusRCS</a>
            <a href="#roles">For campus</a>
          </nav>
          <nav className="landing-nav">
            <button type="button" className="landing-link" onClick={() => openAuth('login')}>
              Login
            </button>
            <button type="button" className="landing-cta-link" onClick={() => openAuth('signup')}>
              Sign up
            </button>
          </nav>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-hero-inner">
            <div className="landing-hero-copy">
              <p className="landing-live-pill">
                <span className="landing-live-dot" aria-hidden />
                Live campus board for rooms, labs &amp; equipment
              </p>
              <h1 className="landing-title">
                Know what&apos;s <span className="landing-title-accent">actually free</span> before you book.
              </h1>
              <p className="landing-tagline">
                One place to browse campus resources, request a slot, and get email updates when staff confirm or
                cancel.
              </p>
              <div className="landing-cta-row">
                <button type="button" className="landing-btn" onClick={() => openAuth('signup')}>
                  Create account <FiArrowRight aria-hidden />
                </button>
                <button type="button" className="landing-btn-ghost" onClick={() => openAuth('login')}>
                  I already have an account
                </button>
              </div>
            </div>

            <aside className="landing-board" aria-label="Example campus availability board">
              <div className="landing-board-head">
                <span className="landing-board-kicker">Right now</span>
                <div className="landing-board-stats">
                  <span className="stat-free">{freeCount} free</span>
                  <span className="stat-busy">{busyCount} in use</span>
                  <span className="stat-down">{downCount} down</span>
                </div>
              </div>
              <ul className="landing-board-list">
                {SNAPSHOT.map((row, i) => (
                  <li
                    key={row.name}
                    className="landing-board-row"
                    style={{ animationDelay: `${0.08 * i}s` }}
                  >
                    <span className={`landing-status-dot status-${row.status}`} aria-hidden />
                    <div className="landing-board-text">
                      <strong>{row.name}</strong>
                      <span>
                        {row.place} · {row.meta}
                      </span>
                    </div>
                    <span className={`landing-status-chip status-${row.status}`}>
                      {STATUS_LABEL[row.status]}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="landing-board-note">Preview of what you see after sign-in</p>
            </aside>
          </div>
        </section>

        <section className="landing-pains" id="why" aria-labelledby="pains-heading">
          <p className="landing-section-kicker" id="pains-heading">
            Why teams switch
          </p>
          <div className="landing-pains-grid">
            <article className="landing-pain">
              <FiClock className="landing-pain-icon" aria-hidden />
              <h2>Walked across campus for a locked room</h2>
              <p>Check availability first — then book the slot that is actually open.</p>
            </article>
            <article className="landing-pain">
              <FiCalendar className="landing-pain-icon" aria-hidden />
              <h2>Double-booked the same lab</h2>
              <p>Requests go through one queue so managers see conflicts before they approve.</p>
            </article>
            <article className="landing-pain">
              <FiBell className="landing-pain-icon" aria-hidden />
              <h2>Nobody told the group chat</h2>
              <p>Confirmation and cancellation emails land in the same inbox you signed up with.</p>
            </article>
          </div>
        </section>

        <section className="landing-roles" id="roles" aria-labelledby="roles-heading">
          <p className="landing-section-kicker" id="roles-heading">
            Built for campus roles
          </p>
          <div className="landing-roles-grid">
            <article className="landing-role landing-role-student">
              <p className="landing-role-label">For students &amp; faculty</p>
              <h2>Browse. Book. Get notified.</h2>
              <ul>
                <li>
                  <FiCheckCircle aria-hidden /> Filter by type, location, and capacity
                </li>
                <li>
                  <FiCheckCircle aria-hidden /> Request a slot and track status
                </li>
                <li>
                  <FiCheckCircle aria-hidden /> Email when bookings change
                </li>
              </ul>
              <button type="button" className="landing-role-link" onClick={() => openAuth('signup')}>
                Start booking <FiArrowRight aria-hidden />
              </button>
            </article>
            <article className="landing-role landing-role-staff">
              <p className="landing-role-label">For managers &amp; admins</p>
              <h2>Approve what is really happening.</h2>
              <ul>
                <li>
                  <FiCheckCircle aria-hidden /> Manage rooms, labs, and equipment
                </li>
                <li>
                  <FiCheckCircle aria-hidden /> Review pending booking requests
                </li>
                <li>
                  <FiCheckCircle aria-hidden /> Keep campus status accurate
                </li>
              </ul>
              <button type="button" className="landing-role-link" onClick={() => openAuth('signup')}>
                Open staff path <FiArrowRight aria-hidden />
              </button>
            </article>
          </div>
        </section>

        <footer className="landing-footer">
          <p>
            <strong>CampusRCS</strong> — Campus Resource Coordination System
          </p>
        </footer>
      </main>

      {authMode && (
        <AuthModal mode={authMode} onClose={closeAuth} onSwitch={setAuthMode} />
      )}
    </div>
  );
}
