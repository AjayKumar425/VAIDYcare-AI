import React, { useState, useRef, useEffect } from 'react';
import { API_BASE } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { animateSplitText, animateScaleIn, gsap } from '../utils/animations';

export default function AuthPage({ onLoginSuccess }) {
  const { t } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState('PATIENT');
  const cardRef = useRef(null);
  const titleRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (cardRef.current) {
        animateScaleIn(cardRef.current, { fromScale: 0.98, y: 12, duration: 0.4 });
      }
      if (titleRef.current) {
        animateSplitText(titleRef.current, { y: 6, duration: 0.38, stagger: 0.03 });
      }
    });
    return () => ctx.revert();
  }, []);

  const [formData, setFormData] = useState({
    name: '', email: '', password: '', phone: '',
    age: '', gender: 'Male', specialization: '', licenseNumber: '', abhaId: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Pre-warm backend while user is on auth screen
    fetch(`${API_BASE}/health`).catch(() => {});
  }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const payload = isLogin
      ? { email: formData.email, password: formData.password, role }
      : { ...formData, role };

    const targetUrl = `${API_BASE}/api/auth/${isLogin ? 'login' : 'register'}`;

    try {
      const res = await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Backend server is waking up. Please wait 10 seconds and try again.');
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Authentication failed. Check your credentials.');
      }

      localStorage.setItem('medikiosk_token', data.token);
      localStorage.setItem('medikiosk_user', JSON.stringify(data.user));
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ─── Input style helper ─── */
  const inp = {
    width: '100%', boxSizing: 'border-box',
    padding: '10px 14px', fontSize: 13,
    background: 'var(--surface-2)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    color: 'var(--text-primary)',
    outline: 'none',
    fontFamily: 'var(--font-sans)',
    transition: 'border-color .15s',
  };
  const lbl = {
    display: 'block', fontSize: 11, fontWeight: 600,
    color: 'var(--text-secondary)', marginBottom: 4, letterSpacing: '.04em', textTransform: 'uppercase',
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--canvas)',
      padding: 24,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background grid accent */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.03,
        backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
        pointerEvents: 'none',
      }} />
      {/* Glow blob */}
      <div style={{
        position: 'absolute', top: '15%', left: '50%', transform: 'translateX(-50%)',
        width: 500, height: 300,
        background: 'radial-gradient(ellipse, rgba(200,245,100,0.06) 0%, transparent 70%)',
        pointerEvents: 'none',
        borderRadius: '50%',
      }} />

      {/* Language switcher — top-right */}
      <div style={{ position: 'absolute', top: 20, right: 20 }}>
        <LanguageSwitcher position="top-right" variant="pill" />
      </div>

      {/* Auth card */}
      <div
        ref={cardRef}
        style={{
          width: '100%', maxWidth: 440,
          background: 'var(--surface-1)',
          border: '1px solid var(--border)',
          borderRadius: 28,
          padding: 36,
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* Brand header */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            display: 'inline-flex', width: 48, height: 48, borderRadius: 14,
            background: 'var(--accent)', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-serif)', fontWeight: 900, fontSize: 22,
            color: '#0d0d0f', marginBottom: 14,
            boxShadow: '0 0 24px rgba(200,245,100,0.3)',
          }}>
            V+
          </div>
          <h1
            ref={titleRef}
            style={{
              fontFamily: 'var(--font-serif)', fontSize: '1.9rem', fontWeight: 700,
              color: 'var(--text-primary)', letterSpacing: '-0.04em', lineHeight: 1.1,
              margin: 0,
            }}
          >
            VAIDY<span style={{ color: 'var(--accent)' }}>care</span><span style={{ color: 'var(--text-secondary)' }}>-AI</span>
          </h1>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6, fontWeight: 500 }}>
            {t('app.subtitle', 'Intelligent Clinical Intake & OPD Triage System')}
          </p>
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>🌐</span>
            <LanguageSwitcher position="inline" variant="default" />
          </div>
        </div>

        {/* Role toggle */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr',
          padding: 4,
          background: 'var(--surface-2)',
          borderRadius: 14,
          marginBottom: 24,
          border: '1px solid var(--border)',
        }}>
          {['PATIENT', 'DOCTOR'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              style={{
                padding: '8px 0', fontSize: 11, fontWeight: 700,
                borderRadius: 10, border: 'none', cursor: 'pointer',
                transition: 'all .2s',
                background: role === r ? 'var(--surface-4)' : 'transparent',
                color: role === r ? 'var(--text-primary)' : 'var(--text-muted)',
                boxShadow: role === r ? '0 1px 4px rgba(0,0,0,0.3)' : 'none',
                letterSpacing: '.05em', textTransform: 'uppercase',
              }}
            >
              {r === 'PATIENT' ? t('auth.patientKiosk', 'Patient Kiosk') : t('auth.doctorDesk', 'Doctor Desk')}
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div style={{
            marginBottom: 16, padding: '10px 14px', borderRadius: 10,
            background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)',
            color: 'var(--triage-red)', fontSize: 12, fontWeight: 600,
            display: 'flex', alignItems: 'flex-start', gap: 8,
          }}>
            <span>⚠</span><span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {!isLogin && (
            <div>
              <label style={lbl}>Full Name</label>
              <input name="name" required style={inp} placeholder="e.g. Rahul Sharma"
                value={formData.name} onChange={handleChange} />
            </div>
          )}

          <div>
            <label style={lbl}>Email Address</label>
            <input name="email" type="email" required style={inp} placeholder="name@hospital.org"
              value={formData.email} onChange={handleChange} />
          </div>

          <div>
            <label style={lbl}>Password</label>
            <input name="password" type="password" required style={inp} placeholder="••••••••"
              value={formData.password} onChange={handleChange} />
          </div>

          {!isLogin && (
            <>
              <div>
                <label style={lbl}>Contact Phone</label>
                <input name="phone" required style={inp} placeholder="+91 98765 43210"
                  value={formData.phone} onChange={handleChange} />
              </div>

              {role === 'PATIENT' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={lbl}>Age</label>
                    <input name="age" type="number" required style={inp} placeholder="28"
                      value={formData.age} onChange={handleChange} />
                  </div>
                  <div>
                    <label style={lbl}>Gender</label>
                    <select name="gender" style={inp} value={formData.gender} onChange={handleChange}>
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={lbl}>ABHA ID <span style={{ color: 'var(--text-muted)', textTransform: 'none', fontWeight: 400 }}>(Optional)</span></label>
                    <input name="abhaId" style={{ ...inp, fontFamily: 'monospace' }}
                      placeholder="XX-XXXX-XXXX-XXXX" maxLength={19}
                      value={formData.abhaId} onChange={handleChange} />
                    {formData.abhaId && !/^\d{2}-\d{4}-\d{4}-\d{4}$/.test(formData.abhaId) && (
                      <p style={{ fontSize: 10, color: 'var(--triage-amber)', marginTop: 4, fontWeight: 600 }}>Format: XX-XXXX-XXXX-XXXX</p>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label style={lbl}>Specialization</label>
                    <input name="specialization" required style={inp} placeholder="e.g. General Physician"
                      value={formData.specialization} onChange={handleChange} />
                  </div>
                  <div>
                    <label style={lbl}>License No.</label>
                    <input name="licenseNumber" required style={inp} placeholder="MCI-19482-A"
                      value={formData.licenseNumber} onChange={handleChange} />
                  </div>
                </>
              )}
            </>
          )}

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 8,
              width: '100%', padding: '13px 0',
              borderRadius: 9999, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              background: loading ? 'var(--surface-3)' : 'var(--accent)',
              color: loading ? 'var(--text-muted)' : '#0d0d0f',
              fontWeight: 800, fontSize: 13, letterSpacing: '.04em',
              fontFamily: 'var(--font-sans)',
              transition: 'all .2s',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              boxShadow: loading ? 'none' : '0 0 20px rgba(200,245,100,0.25)',
            }}
          >
            {loading ? (
              <span style={{
                display: 'inline-block', width: 14, height: 14,
                border: '2px solid var(--text-muted)', borderTopColor: 'transparent',
                borderRadius: '50%', animation: 'spin 0.7s linear infinite',
              }} />
            ) : isLogin ? t('auth.signIn', 'Sign In') : t('auth.register', 'Create Account')}
          </button>
        </form>

        {/* Toggle login/register */}
        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <button
            type="button"
            onClick={() => { setIsLogin(!isLogin); setError(''); }}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
              transition: 'color .15s',
            }}
            onMouseEnter={e => e.target.style.color = 'var(--accent)'}
            onMouseLeave={e => e.target.style.color = 'var(--text-muted)'}
          >
            {isLogin ? "Don't have an account? Create one" : 'Already registered? Sign In'}
          </button>
        </div>

        {/* Legal note */}
        <p style={{ marginTop: 16, fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.5 }}>
          🔒 Protected by AES-256 encryption · For clinical demonstration only
        </p>
      </div>
    </div>
  );
}
