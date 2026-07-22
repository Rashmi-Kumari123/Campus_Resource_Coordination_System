import { useState } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';
import { FiEye, FiEyeOff } from "react-icons/fi";

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_LENGTH_MSG = 'Password must be at least 8 characters long';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const { login, error, clearError, isLoading, isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/dashboard';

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
      await login(email, password);
      navigate(from, { replace: true });
    } catch {
      // error set in context
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="auth-brand-icon">C</span>
          <h1>
            Campus<span className="auth-brand-accent">RCS</span>
          </h1>
          <p>Campus Resource Coordination System</p>
        </div>
        <h2>Sign in</h2>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@campus.edu"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="auth-password-wrap">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={handlePasswordChange}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                minLength={PASSWORD_MIN_LENGTH}
                aria-invalid={!!passwordError}
                aria-describedby={passwordError ? 'password-error' : undefined}
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {/* Eye OPEN = password visible, Eye CLOSED = password hidden */}
                {showPassword ? <FiEye /> : <FiEyeOff />}
              </button>
            </div>
            {passwordError && (
              <p id="password-error" className="auth-field-error" role="alert">
                {passwordError}
              </p>
            )}
          </div>
          <button type="submit" className="btn-primary auth-submit" disabled={isLoading}>
            {isLoading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <p className="auth-switch">
          Don't have an account? <Link to="/signup">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
