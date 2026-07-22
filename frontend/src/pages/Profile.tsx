import { useEffect, useRef, useState } from 'react';
import {
  FiCamera,
  FiTrash2,
  FiUser,
  FiMail,
  FiFileText,
  FiPhone,
  FiSave,
  FiLock,
  FiKey,
  FiEye,
  FiEyeOff,
  FiCheckCircle,
  FiAlertTriangle,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { usersApi } from '../api/users';
import { authApi, getApiErrorMessage } from '../api/auth';
import type { UserProfile } from '../types';
import './Profile.css';

const BIO_MAX = 300;
const AVATAR_MAX_BYTES = 2 * 1024 * 1024; // 2MB before resize

/** Resize / compress an image to a square-ish JPEG data URL suitable for DB storage. */
function fileToAvatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose a JPG or PNG image.'));
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      reject(new Error('Image must be 2MB or smaller.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process image.'));
          return;
        }
        const min = Math.min(img.width, img.height);
        const sx = (img.width - min) / 2;
        const sy = (img.height - min) / 2;
        ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function Profile() {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!user?.userId) return;
    setLoading(true);
    usersApi
      .getProfile(user.userId)
      .then((p) => {
        setProfile(p);
        setName(p.name ?? '');
        setBio(p.bio ?? '');
        setPhone(p.phoneNumber ?? '');
        setAvatar(p.profilePicture ?? null);
      })
      .catch((err) => {
        // Profile may not exist yet — seed from auth session
        setLoadError(null);
        setName(user.name ?? '');
        setProfile({
          userId: user.userId,
          email: user.email,
          name: user.name,
          role: user.role,
        });
        if (!(err && String(getApiErrorMessage(err)).toLowerCase().includes('not found'))) {
          setLoadError(getApiErrorMessage(err));
        }
      })
      .finally(() => setLoading(false));
  }, [user?.userId, user?.email, user?.name, user?.role]);

  const initials = (name || user?.email || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'U';

  const handleAvatarPick = async (file: File | null) => {
    if (!file || !user?.userId) return;
    setProfileMsg(null);
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      setAvatar(dataUrl);
      setProfileSaving(true);
      const res = await usersApi.updateProfile(user.userId, {
        email: user.email,
        profilePicture: dataUrl,
        name: name || undefined,
      });
      setProfile(res.data);
      setProfileMsg({ type: 'ok', text: 'Profile picture updated.' });
    } catch (err) {
      setProfileMsg({ type: 'err', text: getApiErrorMessage(err) });
    } finally {
      setProfileSaving(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user?.userId) return;
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      const res = await usersApi.updateProfile(user.userId, {
        email: user.email,
        profilePicture: '',
        name: name || undefined,
      });
      setAvatar(null);
      setProfile(res.data);
      setProfileMsg({ type: 'ok', text: 'Profile picture removed.' });
    } catch (err) {
      setProfileMsg({ type: 'err', text: getApiErrorMessage(err) });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.userId) return;
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      const res = await usersApi.updateProfile(user.userId, {
        email: user.email,
        name: name.trim() || undefined,
        bio: bio.slice(0, BIO_MAX),
        phoneNumber: phone.trim(),
        profilePicture: avatar ?? '',
      });
      setProfile(res.data);
      updateUser({ name: res.data.name });
      setProfileMsg({ type: 'ok', text: 'Profile details saved.' });
    } catch (err) {
      setProfileMsg({ type: 'err', text: getApiErrorMessage(err) });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword.length < 8) {
      setPasswordMsg({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await authApi.changePassword(currentPassword, newPassword);
      setPasswordMsg({
        type: 'ok',
        text: res.message || 'Password updated. Check your email for confirmation.',
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordMsg({ type: 'err', text: getApiErrorMessage(err) });
    } finally {
      setPasswordSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        <p className="muted">Loading your profile…</p>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="page-header">
        <h1>
          <span className="browse-title-accent">My</span> Profile
        </h1>
        <p>Manage your photo, personal details, and account security.</p>
      </div>

      {loadError && <div className="alert alert-error">{loadError}</div>}
      {profileMsg && (
        <div className={`alert ${profileMsg.type === 'ok' ? 'alert-success' : 'alert-error'}`}>
          {profileMsg.text}
        </div>
      )}

      <div className="profile-grid">
        {/* Avatar card */}
        <aside className="card profile-avatar-card">
          <h2>Profile Picture</h2>
          <p className="muted">Add a face to your campus account.</p>

          <div className="profile-avatar-wrap">
            {avatar ? (
              <img src={avatar} alt="Profile" className="profile-avatar-img" />
            ) : (
              <div className="profile-avatar-fallback" aria-hidden>
                {initials}
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/jpg"
            className="profile-file-input"
            onChange={(e) => handleAvatarPick(e.target.files?.[0] ?? null)}
          />

          <button
            type="button"
            className="btn-primary profile-upload-btn"
            disabled={profileSaving}
            onClick={() => fileInputRef.current?.click()}
          >
            <FiCamera /> Upload New Image
          </button>

          {avatar && (
            <button
              type="button"
              className="profile-remove-btn"
              disabled={profileSaving}
              onClick={handleRemoveAvatar}
            >
              <FiTrash2 /> Remove Photo
            </button>
          )}

          <p className="profile-hint">Accepted: JPG, PNG. Max 2MB. Cropped to a square.</p>
        </aside>

        <div className="profile-main-col">
          {/* Personal info */}
          <section className="card profile-section">
            <div className="profile-section-head">
              <FiUser />
              <h2>Personal Information</h2>
            </div>

            <form onSubmit={handleSaveProfile} className="profile-form">
              <div className="form-group">
                <label htmlFor="profile-name">Full Name</label>
                <div className="profile-input-icon">
                  <FiUser />
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    maxLength={255}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="profile-email">Email Address</label>
                <div className="profile-input-icon">
                  <FiMail />
                  <input id="profile-email" type="email" value={profile?.email ?? user?.email ?? ''} readOnly />
                </div>
                <div className="profile-email-meta">
                  {profile?.isEmailVerified ? (
                    <span className="profile-verified">
                      <FiCheckCircle /> Verified
                    </span>
                  ) : (
                    <span className="profile-unverified">Unverified</span>
                  )}
                  <span className="muted">Email cannot be changed here. Contact support if needed.</span>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="profile-phone">Phone Number</label>
                <div className="profile-input-icon">
                  <FiPhone />
                  <input
                    id="profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 …"
                    maxLength={20}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="profile-bio">Bio</label>
                <div className="profile-textarea-wrap">
                  <FiFileText className="profile-textarea-icon" />
                  <textarea
                    id="profile-bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX))}
                    placeholder="A short intro — department, year, interests…"
                    rows={4}
                    maxLength={BIO_MAX}
                  />
                </div>
                <p className="profile-char-count">
                  {bio.length} / {BIO_MAX}
                </p>
              </div>

              <button type="submit" className="btn-primary" disabled={profileSaving}>
                <FiSave /> {profileSaving ? 'Saving…' : 'Save Profile Details'}
              </button>
            </form>
          </section>

          {/* Password */}
          <section className="card profile-section">
            <div className="profile-section-head">
              <FiLock />
              <h2>Password &amp; Security</h2>
            </div>

            {passwordMsg && (
              <div className={`alert ${passwordMsg.type === 'ok' ? 'alert-success' : 'alert-error'}`}>
                {passwordMsg.text}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="profile-form">
              <div className="form-group">
                <label htmlFor="current-password">Current Password</label>
                <div className="profile-input-icon">
                  <FiKey />
                  <input
                    id="current-password"
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="profile-eye"
                    onClick={() => setShowCurrent((v) => !v)}
                    aria-label={showCurrent ? 'Hide password' : 'Show password'}
                  >
                    {showCurrent ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
              </div>

              <div className="profile-password-row">
                <div className="form-group">
                  <label htmlFor="new-password">New Password</label>
                  <div className="profile-input-icon">
                    <FiLock />
                    <input
                      id="new-password"
                      type={showNew ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      required
                      minLength={8}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="profile-eye"
                      onClick={() => setShowNew((v) => !v)}
                      aria-label={showNew ? 'Hide password' : 'Show password'}
                    >
                      {showNew ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="confirm-password">Confirm New Password</label>
                  <div className="profile-input-icon">
                    <FiLock />
                    <input
                      id="confirm-password"
                      type={showConfirm ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="profile-eye"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    >
                      {showConfirm ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="profile-security-tip">
                <FiAlertTriangle />
                <p>
                  Use a strong password you do not reuse elsewhere. After updating, a confirmation
                  email is sent to <strong>{user?.email}</strong>.
                </p>
              </div>

              <button type="submit" className="btn-security" disabled={passwordSaving}>
                <FiLock /> {passwordSaving ? 'Updating…' : 'Update Security Password'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
