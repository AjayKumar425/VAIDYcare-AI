import React, { useState, useEffect, useRef } from 'react';
import PatientKiosk from './pages/PatientKiosk';
import DoctorPortal from './pages/DoctorPortal';
import AuthPage from './pages/AuthPage';
import { useLanguage } from './context/LanguageContext';
import { Contrast, LogOut, Globe } from 'lucide-react';
import { animateSplitText, gsap } from './utils/animations';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [highContrast, setHighContrast] = useState(false);
  const { lang, setLang, t, LANGUAGES } = useLanguage();
  const brandTitleRef = useRef(null);

  useEffect(() => {
    if (currentUser && brandTitleRef.current) {
      animateSplitText(brandTitleRef.current, { y: 5, duration: 0.35, stagger: 0.02 });
    }
  }, [currentUser]);

  useEffect(() => {
    const savedUser = localStorage.getItem('medikiosk_user');
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('medikiosk_user');
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('medikiosk_token');
    localStorage.removeItem('medikiosk_user');
    setCurrentUser(null);
  };

  if (!currentUser) {
    return <AuthPage onLoginSuccess={(user) => setCurrentUser(user)} />;
  }

  return (
    <div
      className={highContrast ? 'accessibility-mode' : ''}
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--canvas)',
        color: 'var(--text-primary)',
      }}
    >
      {/* ── Top Navbar ── */}
      <header className="vaidy-nav">
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          
          {/* Logo + Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: 'var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-serif)', fontWeight: 900, fontSize: 18,
              color: '#0d0d0f', letterSpacing: '-0.03em', flexShrink: 0,
              boxShadow: '0 0 20px rgba(200,245,100,0.25)'
            }}>
              V+
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  ref={brandTitleRef}
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    letterSpacing: '-0.03em',
                    lineHeight: 1.1,
                  }}
                >
                  VAIDY<span style={{ color: 'var(--accent)' }}>care</span>-AI
                </span>
                <span className="badge badge-accent" style={{ fontSize: 9, padding: '2px 8px' }}>
                  {currentUser.role === 'PATIENT' ? t('auth.patientKiosk') : t('auth.doctorDesk')}
                </span>
              </div>
              <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1, fontWeight: 500 }}>
                {t('app.subtitle')}
              </p>
            </div>
          </div>

          {/* Right controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* User info */}
            <div style={{ display: 'none', flexDirection: 'column', alignItems: 'flex-end', marginRight: 4 }} className="sm-flex">
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{currentUser.name}</span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{currentUser.email}</span>
            </div>

            {/* Language selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Globe size={12} style={{ color: 'var(--text-muted)' }} />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                style={{
                  background: 'var(--surface-3)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-secondary)',
                  fontSize: 11,
                  fontWeight: 600,
                  borderRadius: 8,
                  padding: '4px 8px',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                {LANGUAGES.map(l => (
                  <option key={l.code} value={l.code} style={{ background: 'var(--surface-3)' }}>
                    {l.native} ({l.code.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {/* High-contrast toggle */}
            <button
              type="button"
              onClick={() => setHighContrast(!highContrast)}
              className={`btn btn-ghost`}
              style={{
                padding: '6px 10px',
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
              {t('app.signOut', 'Sign Out')}
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main style={{ flex: 1, maxWidth: 1280, width: '100%', margin: '0 auto', padding: '24px 24px' }}>
        {currentUser.role === 'PATIENT' ? (
          <PatientKiosk user={currentUser} />
        ) : (
          <DoctorPortal doctor={currentUser} />
        )}
      </main>

      {/* ── Footer ── */}
      <footer style={{
        borderTop: '1px solid var(--hairline)',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
      }}>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          © 2025 VAIDYcare-AI · AI-Powered Clinical Triage · For demonstration purposes only
        </span>
        <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'var(--border)' }} />
        <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>v2.0</span>
      </footer>
    </div>
  );
}
