import React, { useState } from 'react';
import { ArrowLeft, Camera, Mail, Phone, ShieldCheck, Stethoscope, User, Trash2 } from 'lucide-react';

export default function AccountView({ user, onBack, onPhotoChange, onLogout }) {
  const storageKey = `vaidy_avatar_${user?.email || user?.id || 'user'}`;
  const [photo, setPhoto] = useState(() => localStorage.getItem(storageKey) || '');
  const [savedMsg, setSavedMsg] = useState('');

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      localStorage.setItem(storageKey, dataUrl);
      setPhoto(dataUrl);
      if (onPhotoChange) onPhotoChange(dataUrl);
      setSavedMsg('Profile photo updated');
      setTimeout(() => setSavedMsg(''), 2500);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    localStorage.removeItem(storageKey);
    setPhoto('');
    if (onPhotoChange) onPhotoChange('');
    setSavedMsg('Profile photo removed');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  const isDoctor = user?.role === 'DOCTOR';

  return (
    <div style={{ width: '100%' }}>
      <div className="card" style={{ padding: 'clamp(20px, 3.5vw, 40px)', width: '100%' }}>
        {/* Top Back Bar */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: 12, marginBottom: 24, paddingBottom: 16,
          borderBottom: '1px solid var(--hairline)',
        }}>
          <button
            type="button"
            onClick={onBack}
            className="btn btn-ghost"
            style={{ padding: '8px 16px', fontSize: 13 }}
          >
            <ArrowLeft size={15} /> Back to {isDoctor ? 'Doctor Desk' : 'Patient Kiosk'}
          </button>

          <span className="badge badge-accent" style={{ fontSize: 11 }}>
            {isDoctor ? <Stethoscope size={12} /> : <User size={12} />}
            {isDoctor ? 'Clinician Account' : 'Patient Account'}
          </span>
        </div>

        {/* Profile Header + Photo Upload */}
        <div style={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24,
          padding: 24, borderRadius: 22,
          background: 'var(--surface-2)', border: '1px solid var(--border)',
          marginBottom: 24,
        }}>
          {/* Avatar */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div style={{
              width: 108, height: 108, borderRadius: '50%',
              overflow: 'hidden',
              background: photo ? 'var(--canvas)' : 'var(--accent)',
              color: 'var(--accent-text)',
              border: '3px solid var(--accent-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-serif)', fontSize: '2.4rem', fontWeight: 800,
              boxShadow: '0 0 28px rgba(200,245,100,0.18)',
            }}>
              {photo ? (
                <img src={photo} alt={user?.name || 'Profile'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : initials}
            </div>

            <label
              title="Upload Profile Photo"
              style={{
                position: 'absolute', bottom: 2, right: 2,
                width: 34, height: 34, borderRadius: '50%',
                background: 'var(--accent)', color: 'var(--accent-text)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', border: '2px solid var(--surface-2)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
              }}
            >
              <Camera size={16} />
              <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
            </label>
          </div>

          {/* Name & Actions */}
          <div style={{ flex: '1 1 260px' }}>
            <div className="text-label" style={{ color: 'var(--accent)', marginBottom: 4 }}>Account Profile</div>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.8rem, 3vw, 2.4rem)', color: 'var(--text-primary)' }}>
              {user?.name || 'User'}
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
              {user?.email}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
              <label className="btn btn-primary" style={{ padding: '8px 16px', fontSize: 12.5, cursor: 'pointer' }}>
                <Camera size={14} /> {photo ? 'Change Photo' : 'Upload Photo'}
                <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
              </label>
              {photo && (
                <button type="button" onClick={handleRemovePhoto} className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: 12.5 }}>
                  <Trash2 size={14} /> Remove
                </button>
              )}
              {savedMsg && (
                <span className="badge badge-green" style={{ fontSize: 11 }}>{savedMsg}</span>
              )}
            </div>
          </div>
        </div>

        {/* Account Details Grid */}
        <div className="grid-3" style={{ gap: 16 }}>
          <div style={{ padding: 18, borderRadius: 18, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
            <div className="text-label" style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Mail size={12} /> Email Address
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', wordBreak: 'break-word' }}>
              {user?.email || '—'}
            </div>
          </div>

          <div style={{ padding: 18, borderRadius: 18, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
            <div className="text-label" style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Phone size={12} /> Contact Phone
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
              {user?.phone || 'Not provided'}
            </div>
          </div>

          <div style={{ padding: 18, borderRadius: 18, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
            <div className="text-label" style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={12} /> {isDoctor ? 'Specialization & License' : 'Clinical IDs'}
            </div>
            {isDoctor ? (
              <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                {user?.specialization || 'General Physician'} · {user?.licenseNumber || 'Verified'}
              </div>
            ) : (
              <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                {user?.age ? `${user.age} Y` : '—'} · {user?.gender || '—'}
                {user?.abhaId ? ` · ABHA: ${user.abhaId}` : ''}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 28, paddingTop: 18, borderTop: '1px solid var(--hairline)' }}>
          <button type="button" onClick={onBack} className="btn btn-primary" style={{ padding: '10px 22px', fontSize: 13.5 }}>
            <ArrowLeft size={15} /> Return to Workspace
          </button>
          <button type="button" onClick={onLogout} className="btn btn-ghost" style={{ padding: '10px 20px', fontSize: 13.5, color: 'var(--triage-red)', borderColor: 'rgba(255,77,77,0.35)' }}>
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
