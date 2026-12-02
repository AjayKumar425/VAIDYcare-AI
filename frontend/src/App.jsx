import React, { useState, useEffect, useRef } from 'react';
import PatientKiosk from './pages/PatientKiosk';
import DoctorPortal from './pages/DoctorPortal';
import AuthPage from './pages/AuthPage';
import AccountView from './components/AccountView';
import MobileReportUpload from './components/MobileReportUpload';
import { useLanguage } from './context/LanguageContext';
import { Contrast, LogOut, Globe, Activity, ArrowUp, ShieldCheck, Stethoscope, UserCheck, Sun, Moon, User } from 'lucide-react';
import { animateSplitText } from './utils/animations';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [highContrast, setHighContrast] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [userPhoto, setUserPhoto] = useState('');
  const [theme, setTheme] = useState(() => localStorage.getItem('vaidy_theme') || 'dark');
  const { lang, setLang, t, LANGUAGES } = useLanguage();
  const brandTitleRef = useRef(null);

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    localStorage.setItem('vaidy_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));

  useEffect(() => {
    if (currentUser && brandTitleRef.current) {
      animateSplitText(brandTitleRef.current, { y: 5, duration: 0.35, stagger: 0.02 });
    }
  }, [currentUser]);

  useEffect(() => {
    const savedUser = localStorage.getItem('medikiosk_user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setCurrentUser(parsed);
        const key = `vaidy_avatar_${parsed?.email || parsed?.id || 'user'}`;
        setUserPhoto(localStorage.getItem(key) || '');
      } catch (e) {
        localStorage.removeItem('medikiosk_user');
      }
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      const key = `vaidy_avatar_${currentUser?.email || currentUser?.id || 'user'}`;
      setUserPhoto(localStorage.getItem(key) || '');
    }
  }, [currentUser]);

  const handleLogout = () => {
    localStorage.removeItem('medikiosk_token');
    localStorage.removeItem('medikiosk_user');
    setShowAccount(false);
    setCurrentUser(null);
  };

  const uploadTokenParam = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('uploadToken')
    : null;

  if (uploadTokenParam) {
    return <MobileReportUpload token={uploadTokenParam} />;
  }

  if (!currentUser) {
    return <AuthPage onLoginSuccess={(user) => setCurrentUser(user)} theme={theme} onToggleTheme={toggleTheme} />;
  }

  const isPatient = currentUser.role === 'PATIENT';

  return (
    <div
      className={highContrast ? 'accessibility-mode' : ''}
      style={{
        minHeight: '100svh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--canvas)',
        color: 'var(--text-primary)',
      }}
    >
      {/* ── TOP NAVBAR ── */}
      <header className="vaidy-nav">
        <div style={{
          maxWidth: 1440, margin: '0 auto', padding: '0 16px',
          height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        }}>
          {/* Logo + Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-serif)', fontWeight: 900, fontSize: 17,
              color: '#0d0d0f', letterSpacing: '-0.03em', flexShrink: 0,
              boxShadow: '0 0 18px rgba(200,245,100,0.25)',
            }}>
              V+
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  ref={brandTitleRef}
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.1,
                    whiteSpace: 'nowrap',
                  }}
                >
                  VAIDY<span style={{ color: 'var(--accent)' }}>care</span>-AI
                </span>
                <span className="badge badge-accent desktop-only" style={{ fontSize: 9, padding: '2px 8px' }}>
                  {isPatient ? t('auth.patientKiosk') : t('auth.doctorDesk')}
                </span>
              </div>
              <p className="desktop-only" style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1, fontWeight: 500 }}>
                {t('app.subtitle')}
              </p>
            </div>
          </div>

          {/* Right controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {/* Account button with Profile Photo */}
            <button
              type="button"
              onClick={() => setShowAccount(!showAccount)}
              className="btn btn-ghost"
              style={{
                padding: '4px 10px 4px 4px',
                fontSize: 12,
                gap: 8,
                borderColor: showAccount ? 'var(--accent)' : 'var(--border)',
                background: showAccount ? 'var(--accent-dim)' : undefined,
              }}
              title="Open Account Profile & Photo"
            >
              <div style={{
                width: 28, height: 28, borderRadius: '50%', overflow: 'hidden',
                background: userPhoto ? 'var(--canvas)' : 'var(--accent)',
                color: 'var(--accent-text)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 800, fontSize: 11, flexShrink: 0,
              }}>
                {userPhoto ? (
                  <img src={userPhoto} alt={currentUser.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  (currentUser.name || 'U').slice(0, 2).toUpperCase()
                )}
              </div>
              <span className="sm-flex" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                {currentUser.name?.split(' ')[0] || 'Account'}
              </span>
            </button>

            {/* Language selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Globe size={13} className="desktop-only" style={{ color: 'var(--text-muted)' }} />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label="Select Language"
                style={{
                  background: 'var(--surface-3)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                  fontSize: 11,
                  fontWeight: 600,
                  borderRadius: 9999,
                  padding: '5px 10px',
                  outline: 'none',
                  cursor: 'pointer',
                  maxWidth: 130,
                }}
              >
                {LANGUAGES.map(l => (
                  <option key={l.code} value={l.code} style={{ background: 'var(--surface-2)', color: 'var(--text-primary)' }}>
                    {l.native} ({l.code.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {/* Light / Dark theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="btn btn-ghost"
              style={{ padding: '6px 10px', fontSize: 11, gap: 5 }}
              title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
              aria-label="Toggle Light or Dark Theme"
            >
              {theme === 'dark' ? <Sun size={13} style={{ color: 'var(--accent)' }} /> : <Moon size={13} style={{ color: 'var(--accent)' }} />}
              <span className="desktop-only">{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            {/* High-contrast toggle (desktop/tablet) */}
            <button
              type="button"
              onClick={() => setHighContrast(!highContrast)}
              className="btn btn-ghost desktop-only"
              style={{
                padding: '6px 11px',
                fontSize: 11,
                gap: 4,
                background: highContrast ? 'var(--accent)' : undefined,
                color: highContrast ? '#0d0d0f' : undefined,
                borderColor: highContrast ? 'var(--accent)' : undefined,
              }}
              title={highContrast ? 'Accessibility Mode Active' : 'Enable Accessibility Mode'}
              aria-label="Toggle High Contrast"
            >
              <Contrast size={12} />
              <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>Aa{highContrast ? '−' : '+'}</span>
            </button>

            {/* Sign out */}
            <button
              onClick={handleLogout}
              className="btn btn-ghost"
              style={{ padding: '6px 12px', fontSize: 11, gap: 4 }}
            >
              <LogOut size={12} />
              <span className="desktop-only">{t('app.signOut', 'Sign Out')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── MAIN CONTENT (Balanced Editorial Container) ── */}
      <main style={{
        flex: 1,
        width: '100%',
        maxWidth: 1140,
        margin: '0 auto',
        padding: 'clamp(14px, 2.2vw, 28px)',
        boxSizing: 'border-box',
      }}>
        {showAccount ? (
          <AccountView
            user={currentUser}
            onBack={() => setShowAccount(false)}
            onPhotoChange={(p) => setUserPhoto(p)}
            onLogout={handleLogout}
          />
        ) : isPatient ? (
          <PatientKiosk user={currentUser} onOpenAccount={() => setShowAccount(true)} />
        ) : (
          <DoctorPortal doctor={currentUser} />
        )}
      </main>

      {/* ── BOTTOM NAVBAR (Desktop Editorial Dock + Mobile App Bar) ── */}
      <footer className="vaidy-bottom-nav">
        {/* Desktop Bottom Dock */}
        <div className="desktop-only" style={{
          maxWidth: 1440, margin: '0 auto', padding: '10px 24px',
          alignItems: 'center', justifyContent: 'space-between', gap: 16,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 11, color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--accent)', fontWeight: 600 }}>
              <Activity size={13} />
              AI Triage Engine Ready
            </span>
            <span>·</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <ShieldCheck size={12} /> Encrypted Clinical Session
            </span>
            <span>·</span>
            <span>VAIDYcare-AI v2.0</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="bottom-nav-pill active">
              {isPatient ? <UserCheck size={12} /> : <Stethoscope size={12} />}
              {isPatient ? 'Patient Kiosk' : 'Doctor Desk'}
            </span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="bottom-nav-pill"
            >
              <ArrowUp size={12} /> Top
            </button>
          </div>
        </div>

        {/* Mobile Bottom Navigation Bar */}
        <div className="mobile-only" style={{
          width: '100%', padding: '8px 10px',
          alignItems: 'center', justifyContent: 'space-around', gap: 4,
        }}>
          <span className="bottom-nav-pill active" style={{ fontSize: 10.5 }}>
            {isPatient ? <UserCheck size={13} /> : <Stethoscope size={13} />}
            {isPatient ? 'Kiosk' : 'Doctor'}
          </span>
          <button
            type="button"
            onClick={() => setShowAccount(!showAccount)}
            className={`bottom-nav-pill ${showAccount ? 'active' : ''}`}
            style={{ fontSize: 10.5 }}
          >
            <User size={13} /> Account
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="bottom-nav-pill"
            style={{ fontSize: 10.5 }}
          >
            {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          <button
            type="button"
            onClick={() => setHighContrast(!highContrast)}
            className="bottom-nav-pill"
            style={{
              fontSize: 10.5,
              color: highContrast ? 'var(--accent)' : undefined,
            }}
          >
            <Contrast size={13} /> {highContrast ? 'Standard' : 'Contrast'}
          </button>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="bottom-nav-pill"
            style={{ fontSize: 10.5 }}
          >
            <ArrowUp size={13} /> Top
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="bottom-nav-pill"
            style={{ fontSize: 10.5, color: 'var(--triage-red)' }}
          >
            <LogOut size={13} /> Exit
          </button>
        </div>
      </footer>
    </div>
  );
}
