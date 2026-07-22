import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiEye, FiEyeOff, FiX } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { ROLES, type UserRole } from '../types';
import '../pages/Auth.css';

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_LENGTH_MSG = 'Password must be at least 8 characters long';

type AuthMode = 'login' | 'signup';

interface AuthModalProps {
  mode: AuthMode;
  onClose: () => void;
  onSwitch: (mode: AuthMode) => void;
}

export function AuthModal({ mode, onClose, onSwitch }: AuthModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('USER');
  const { login, signup, error, clearError, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    clearError();
    setPasswordError(null);
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [mode, onClose, clearError]);

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPassword(value);
    setPasswordError(value.length > 0 && value.length < PASSWORD_MIN_LENGTH ? PASSWORD_LENGTH_MSG : null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setPasswordError(null);
    if (password.length < PASSWORD_MIN_LENGTH) {
      setPasswordError(PASSWORD_LENGTH_MSG);
      return;
    }
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await signup(email, password, name || undefined, role);
      }
      onClose();
      navigate('/dashboard', { replace: true });
    } catch {
      // error set in context
    }
  };

  const isLogin = mode === 'login';

  return (
    <div className="auth-modal-overlay" onClick={onClose} role="presentation">
      <div
        className="auth-card auth-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="auth-modal-close" onClick={onClose} aria-label="Close">
          <FiX />
        </button>

        <div className="auth-brand">
          <span className="auth-brand-icon">C</span>
          <h1>
            Campus<span className="auth-brand-accent">RCS</span>
          </h1>
          <p>Campus Resource Coordination System</p>
        </div>

        <h2 id="auth-modal-title">{isLogin ? 'Sign in' : 'Create account'}</h2>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@campus.edu"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <div className="auth-password-wrap">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={handlePasswordChange}
                required
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                placeholder="••••••••"
                minLength={PASSWORD_MIN_LENGTH}
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {showPassword ? <FiEye /> : <FiEyeOff />}
              </button>
            </div>
            {passwordError && (
              <p className="auth-field-error" role="alert">
                {passwordError}
              </p>
            )}
          </div>

          {!isLogin && (
            <>
              <div className="form-group">
                <label htmlFor="auth-name">Name (optional)</label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
              </div>
              <div className="form-group">
                <label htmlFor="auth-role">Role</label>
                <select id="auth-role" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <button type="submit" className="btn-primary auth-submit" disabled={isLoading}>
            {isLoading
              ? isLogin
                ? 'Signing in...'
                : 'Creating account...'
              : isLogin
                ? 'Sign in'
                : 'Sign up'}
          </button>
        </form>

        <p className="auth-switch">
          {isLogin ? (
            <>
              Don&apos;t have an account?{' '}
              <button type="button" className="auth-switch-btn" onClick={() => onSwitch('signup')}>
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button type="button" className="auth-switch-btn" onClick={() => onSwitch('login')}>
                Sign in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
