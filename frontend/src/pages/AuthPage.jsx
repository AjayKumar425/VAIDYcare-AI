import React, { useState, useRef, useEffect } from 'react';
import { API_BASE } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { animateSplitText, animateTabTransition, animateStaggerCards, gsap } from '../utils/animations';
import { Activity, Mic, Stethoscope, Leaf, FileText, ShieldCheck, Sparkles, ArrowRight, UserCheck, Sun, Moon } from 'lucide-react';

const SHOWCASE_FEATURES = [
  {
    id: 'triage',
    tag: '01 · Neural Triage',
    title: 'Real-Time Red-Flag Detection',
    subtitle: 'Instant ML symptom classification & priority routing',
    desc: 'Detects cardiac, respiratory, and neurological emergencies as patients speak or type — assigning RED / AMBER / GREEN priority tokens before consultation.',
    image: '/images/hero-clinical.jpg',
    metrics: ['< 400ms Inference', 'ICD-10 Mapping', 'Auto Emergency Alert'],
    icon: Activity,
  },
  {
    id: 'allopathy',
    tag: '02 · Allopathy OPD',
    title: 'Structured SOCRATES History',
    subtitle: '19-point clinical intake & voice dictation',
    desc: 'Guides patients through onset, character, radiation, severity, allergies, and medications in 12+ Indian & global languages with hands-free speech.',
    image: '/images/care-allopathy.jpg',
    metrics: ['12+ Languages', 'Voice-First Kiosk', 'QR Queue Slip'],
    icon: Stethoscope,
  },
  {
    id: 'ayush',
    tag: '03 · AYUSH & Ayurveda',
    title: 'Dashavidha Pariksha Engine',
    subtitle: 'Prakriti, Vikriti, Agni & Dosha profiling',
    desc: 'Dedicated Ayurvedic clinical flow capturing all 10 classical Pariksha parameters alongside modern symptom screening for integrative doctors.',
    image: '/images/care-ayush.jpg',
    metrics: ['10 Pariksha Params', 'Prakriti Analysis', 'Integrative Care'],
    icon: Leaf,
  },
  {
    id: 'doctor',
    tag: '04 · Doctor Desk',
    title: 'AI SOAP Notes & Rx OCR',
    subtitle: 'One-click clinical documentation & lab biomarkers',
    desc: 'Scan QR tokens to load complete patient history, flagged lab biomarkers, prescription drug-interaction checks, and AI-drafted SOAP notes.',
    image: '/images/hero-clinical.jpg',
    metrics: ['1-Click SOAP', 'Lab Biomarker OCR', 'Rx Safety Flags'],
    icon: FileText,
  },
];

export default function AuthPage({ onLoginSuccess, theme = 'dark', onToggleTheme }) {
  const { t } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState('PATIENT');
  const [activeFeatureIdx, setActiveFeatureIdx] = useState(0);
  const [mobileSection, setMobileSection] = useState('auth'); // 'auth' | 'explore'

  const heroTitleRef = useRef(null);
  const showcaseCardRef = useRef(null);
  const formPaneRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '', email: '', password: '', phone: '',
    age: '', gender: 'Male', specialization: '', licenseNumber: '', abhaId: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState('checking'); // 'checking' | 'online' | 'waking'

  useEffect(() => {
    let cancelled = false;
    const wakeBackend = async (attempt = 1) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 25000);
        const res = await fetch(`${API_BASE}/health`, { signal: controller.signal });
        clearTimeout(timer);
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          if (!cancelled) setBackendStatus('online');
          return;
        }
      } catch {
        // Ignore timeout/network while Render cold-starts
      }
      if (!cancelled) {
        setBackendStatus('waking');
        if (attempt < 4) {
          setTimeout(() => wakeBackend(attempt + 1), 4000);
        }
      }
    };
    wakeBackend();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (heroTitleRef.current) {
        animateSplitText(heroTitleRef.current, { y: 10, duration: 0.5, stagger: 0.03 });
      }
      if (formPaneRef.current) {
        animateTabTransition(formPaneRef.current, { y: 12, duration: 0.4 });
      }
      const featureBtns = document.querySelectorAll('.auth-feature-btn');
      if (featureBtns.length > 0) {
        animateStaggerCards(featureBtns, { y: 10, stagger: 0.05 });
      }
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (showcaseCardRef.current) {
      animateTabTransition(showcaseCardRef.current, { y: 8, duration: 0.28 });
    }
  }, [activeFeatureIdx]);

  // Auto-cycle showcase every 7s unless user interacts
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveFeatureIdx((prev) => (prev + 1) % SHOWCASE_FEATURES.length);
    }, 7000);
    return () => clearInterval(timer);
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
        throw new Error(`Server returned ${res.status} (${contentType || 'non-JSON'}). Render may still be cold-starting — please retry in 15–30s.`);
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

  const activeFeature = SHOWCASE_FEATURES[activeFeatureIdx];
  const ActiveIcon = activeFeature.icon;

  const inp = {
    width: '100%', boxSizing: 'border-box',
    padding: '11px 14px', fontSize: 13,
    background: 'var(--surface-2)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    color: 'var(--text-primary)',
    outline: 'none',
    fontFamily: 'var(--font-sans)',
    transition: 'border-color .18s, box-shadow .18s',
  };

  const lbl = {
    display: 'block', fontSize: 10.5, fontWeight: 700,
    color: 'var(--text-secondary)', marginBottom: 5,
    letterSpacing: '.06em', textTransform: 'uppercase',
  };

  return (
    <div className="auth-shell">
      {/* ── TOP NAVBAR ── */}
      <header className="vaidy-nav">
        <div style={{
          width: '100%', maxWidth: 1480, margin: '0 auto', padding: '0 20px',
          height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        }}>
          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'var(--accent)', color: '#0d0d0f',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-serif)', fontWeight: 900, fontSize: 17,
              boxShadow: '0 0 18px rgba(200,245,100,0.28)', flexShrink: 0,
            }}>
              V+
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  fontFamily: 'var(--font-serif)', fontSize: '1.2rem', fontWeight: 700,
                  color: 'var(--text-primary)', letterSpacing: '-0.02em',
                }}>
                  VAIDY<span style={{ color: 'var(--accent)' }}>care</span>-AI
                </span>
                <span className="badge badge-accent desktop-only" style={{ fontSize: 9, padding: '2px 8px' }}>
                  <span style={{
                    width: 5, height: 5, borderRadius: '50%',
                    background: backendStatus === 'online' ? 'var(--triage-green)' : 'var(--triage-amber)',
                    display: 'inline-block',
                  }} />
                  {backendStatus === 'online' ? 'GATEWAY ONLINE' : backendStatus === 'waking' ? 'WAKING SERVER...' : 'CONNECTING...'}
                </span>
              </div>
            </div>
          </div>

          {/* Center Feature Nav (Desktop) */}
          <nav className="desktop-only" style={{ alignItems: 'center', gap: 4 }}>
            {SHOWCASE_FEATURES.map((feat, idx) => (
              <button
                key={feat.id}
                type="button"
                onClick={() => setActiveFeatureIdx(idx)}
                className={`bottom-nav-pill ${activeFeatureIdx === idx ? 'active' : ''}`}
              >
                {feat.title.split(' ')[0]} {feat.title.split(' ')[1]}
              </button>
            ))}
          </nav>

          {/* Right Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <LanguageSwitcher position="inline" variant="pill" />
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className="btn btn-ghost"
                style={{ padding: '6px 10px', fontSize: 11, gap: 5 }}
                title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
                aria-label="Toggle Light or Dark Theme"
              >
                {theme === 'dark' ? <Sun size={13} style={{ color: 'var(--accent)' }} /> : <Moon size={13} style={{ color: 'var(--accent)' }} />}
                <span className="desktop-only">{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
                setMobileSection('auth');
              }}
              className="btn btn-ghost desktop-only"
              style={{ padding: '6px 14px', fontSize: 11 }}
            >
              {isLogin ? 'Create Account' : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      {/* ── FULL-BLEED SPLIT HERO (Fills all side gaps) ── */}
      <main className="auth-split">
        {/* LEFT PANE: Editorial Visual & Interactive Feature Showcase */}
        <section
          className="auth-hero-pane"
          style={{
            display: mobileSection === 'auth' ? undefined : 'flex',
          }}
        >
          {/* Ambient radial & grid backdrop */}
          <div style={{
            position: 'absolute', inset: 0, opacity: 0.035, pointerEvents: 'none',
            backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }} />
          <div style={{
            position: 'absolute', top: '-10%', left: '-10%', width: 460, height: 460,
            background: 'radial-gradient(circle, rgba(200,245,100,0.08) 0%, transparent 65%)',
            pointerEvents: 'none', borderRadius: '50%',
          }} />

          {/* Top Hero Copy */}
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <span className="text-label" style={{ color: 'var(--accent)' }}>
                Intelligent OPD &amp; Clinical Intake
              </span>
              <span style={{ height: 1, flex: 1, maxWidth: 64, background: 'var(--border)' }} />
            </div>

            <h1
              ref={heroTitleRef}
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 'clamp(2.2rem, 4.4vw, 4rem)',
                lineHeight: 1.02,
                letterSpacing: '-0.03em',
                color: 'var(--text-primary)',
                maxWidth: 620,
              }}
            >
              Precision triage,{' '}
              <span style={{ fontStyle: 'italic', color: 'var(--accent)' }}>
                before the doctor enters.
              </span>
            </h1>

            <p style={{
              marginTop: 14, maxWidth: 540, fontSize: 14,
              color: 'var(--text-secondary)', lineHeight: 1.6,
            }}>
              Multilingual voice intake, real-time ML red-flag detection, AYUSH Dashavidha Pariksha,
              and instant AI SOAP notes — unified in one clinical workspace.
            </p>
          </div>

          {/* Interactive Motion Showcase Card */}
          <div
            ref={showcaseCardRef}
            className="motion-card"
            style={{
              position: 'relative', zIndex: 1,
              margin: '24px 0',
              background: 'var(--surface-1)',
              border: '1px solid var(--border)',
              borderRadius: 24,
              padding: 20,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 20,
              alignItems: 'center',
            }}
          >
            {/* Visual Artwork + Live ECG Overlay */}
            <div style={{
              position: 'relative',
              borderRadius: 16,
              overflow: 'hidden',
              background: 'var(--canvas)',
              border: '1px solid var(--hairline)',
              aspectRatio: '16 / 10',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <img
                src={activeFeature.image}
                alt={activeFeature.title}
                className="animate-float"
                style={{
                  width: '100%', height: '100%', objectFit: 'cover',
                  opacity: 0.92,
                }}
              />
              {/* Animated SVG ECG waveform overlay */}
              <svg
                viewBox="0 0 240 40"
                style={{
                  position: 'absolute', bottom: 8, left: 10, right: 10,
                  width: 'calc(100% - 20px)', height: 28, opacity: 0.85,
                  pointerEvents: 'none',
                }}
              >
                <polyline
                  fill="none"
                  stroke="#c8f564"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="ecg-line"
                  points="0,22 45,22 58,22 65,10 73,32 82,4 90,36 98,22 115,22 150,22 162,15 170,28 178,6 186,33 194,22 240,22"
                />
              </svg>
              <span style={{
                position: 'absolute', top: 10, left: 10,
                fontSize: 10, fontWeight: 700, letterSpacing: '.06em',
                padding: '4px 10px', borderRadius: 9999,
                background: 'rgba(13,13,15,0.78)', backdropFilter: 'blur(8px)',
                border: '1px solid var(--accent-border)', color: 'var(--accent)',
              }}>
                {activeFeature.tag}
              </span>
            </div>

            {/* Feature Copy & Metrics */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <div style={{
                  width: 30, height: 30, borderRadius: 8,
                  background: 'var(--accent-dim)', border: '1px solid var(--accent-border)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)',
                }}>
                  <ActiveIcon size={15} />
                </div>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>
                  {activeFeature.subtitle}
                </span>
              </div>

              <h3 style={{
                fontFamily: 'var(--font-serif)', fontSize: '1.65rem',
                color: 'var(--text-primary)', marginBottom: 8, lineHeight: 1.1,
              }}>
                {activeFeature.title}
              </h3>

              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 14 }}>
                {activeFeature.desc}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {activeFeature.metrics.map((m) => (
                  <span key={m} className="badge badge-accent" style={{ fontSize: 9.5, padding: '3px 9px' }}>
                    {m}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive 4-Option Switcher */}
          <div className="auth-feature-grid" style={{ position: 'relative', zIndex: 1 }}>
            {SHOWCASE_FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              const isSelected = activeFeatureIdx === idx;
              return (
                <button
                  key={feat.id}
                  type="button"
                  onClick={() => setActiveFeatureIdx(idx)}
                  className="auth-feature-btn motion-card"
                  style={{
                    textAlign: 'left',
                    padding: '12px 14px',
                    borderRadius: 16,
                    cursor: 'pointer',
                    background: isSelected ? 'var(--surface-3)' : 'var(--surface-1)',
                    border: `1px solid ${isSelected ? 'var(--accent-border)' : 'var(--border)'}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Icon size={15} style={{ color: isSelected ? 'var(--accent)' : 'var(--text-muted)' }} />
                    <span style={{
                      width: 6, height: 6, borderRadius: '50%',
                      background: isSelected ? 'var(--accent)' : 'var(--surface-4)',
                    }} />
                  </div>
                  <div style={{
                    fontSize: 11.5, fontWeight: 700,
                    color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}>
                    {feat.tag.split('·')[1]?.trim() || feat.title}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* RIGHT PANE: Integrated Editorial Auth Panel */}
        <section ref={formPaneRef} className="auth-form-pane">
          <div style={{ width: '100%', maxWidth: 420 }}>
            {/* Header */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="text-label" style={{ color: 'var(--accent)' }}>
                  {isLogin ? 'Portal Access' : 'New Registration'}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ShieldCheck size={12} style={{ color: 'var(--accent)' }} /> AES-256
                </span>
              </div>
              <h2 style={{
                fontFamily: 'var(--font-serif)', fontSize: '2.1rem',
                color: 'var(--text-primary)', lineHeight: 1.08,
              }}>
                {isLogin ? 'Welcome back.' : 'Create clinical profile.'}
              </h2>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 6 }}>
                {isLogin
                  ? 'Select your desk role and sign in to continue.'
                  : 'Register as a patient for OPD triage or as a clinician.'}
              </p>
            </div>

            {/* Role Toggle */}
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr',
              padding: 4,
              background: 'var(--surface-2)',
              borderRadius: 14,
              marginBottom: 20,
              border: '1px solid var(--border)',
            }}>
              {['PATIENT', 'DOCTOR'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  style={{
                    padding: '9px 0', fontSize: 11, fontWeight: 700,
                    borderRadius: 10, border: 'none', cursor: 'pointer',
                    transition: 'all .2s',
                    background: role === r ? 'var(--accent)' : 'transparent',
                    color: role === r ? '#0d0d0f' : 'var(--text-secondary)',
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
                marginBottom: 16, padding: '10px 14px', borderRadius: 12,
                background: 'rgba(255,77,77,0.08)', border: '1px solid rgba(255,77,77,0.3)',
                color: 'var(--triage-red)', fontSize: 12, fontWeight: 600,
                display: 'flex', alignItems: 'flex-start', gap: 8,
              }}>
                <span>⚠</span><span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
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
                    <div className="grid-2">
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
                        <label style={lbl}>
                          ABHA ID <span style={{ color: 'var(--text-muted)', textTransform: 'none', fontWeight: 400 }}>(Optional)</span>
                        </label>
                        <input name="abhaId" style={{ ...inp, fontFamily: 'monospace' }}
                          placeholder="XX-XXXX-XXXX-XXXX" maxLength={19}
                          value={formData.abhaId} onChange={handleChange} />
                        {formData.abhaId && !/^\d{2}-\d{4}-\d{4}-\d{4}$/.test(formData.abhaId) && (
                          <p style={{ fontSize: 10, color: 'var(--triage-amber)', marginTop: 4, fontWeight: 600 }}>
                            Format: XX-XXXX-XXXX-XXXX
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid-2">
                      <div>
                        <label style={lbl}>Specialization</label>
                        <input name="specialization" required style={inp} placeholder="General Physician"
                          value={formData.specialization} onChange={handleChange} />
                      </div>
                      <div>
                        <label style={lbl}>License No.</label>
                        <input name="licenseNumber" required style={inp} placeholder="MCI-19482-A"
                          value={formData.licenseNumber} onChange={handleChange} />
                      </div>
                    </div>
                  )}
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{
                  marginTop: 8, width: '100%', padding: '14px 20px',
                  fontSize: 13.5, fontWeight: 800,
                  opacity: loading ? 0.6 : 1,
                }}
              >
                {loading ? (
                  <span style={{
                    display: 'inline-block', width: 15, height: 15,
                    border: '2px solid #0d0d0f', borderTopColor: 'transparent',
                    borderRadius: '50%', animation: 'spin 0.7s linear infinite',
                  }} />
                ) : (
                  <>
                    <span>{isLogin ? t('auth.signIn', 'Sign In to Workspace') : t('auth.register', 'Create Account')}</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            {/* Toggle login/register */}
            <div style={{
              marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--hairline)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8,
            }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {isLogin ? 'New to VAIDYcare-AI?' : 'Already have an account?'}
              </span>
              <button
                type="button"
                onClick={() => { setIsLogin(!isLogin); setError(''); }}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: 12, fontWeight: 700, color: 'var(--accent)',
                }}
              >
                {isLogin ? 'Create an account →' : 'Sign in instead →'}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ── BOTTOM NAVBAR (Desktop Editorial Dock + Mobile Quick Bar) ── */}
      <footer className="vaidy-bottom-nav">
        {/* Desktop Bottom Bar */}
        <div className="desktop-only" style={{
          width: '100%', maxWidth: 1480, margin: '0 auto', padding: '10px 24px',
          alignItems: 'center', justifyContent: 'space-between', gap: 16,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 11, color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
              <Sparkles size={12} style={{ color: 'var(--accent)' }} />
              VAIDYcare-AI Clinical Platform
            </span>
            <span>·</span>
            <span>ABDM / ABHA Ready</span>
            <span>·</span>
            <span>Multilingual Voice Engine</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => { setRole('PATIENT'); setIsLogin(true); }}
              className={`bottom-nav-pill ${role === 'PATIENT' ? 'active' : ''}`}
            >
              <UserCheck size={12} /> Patient Kiosk
            </button>
            <button
              type="button"
              onClick={() => { setRole('DOCTOR'); setIsLogin(true); }}
              className={`bottom-nav-pill ${role === 'DOCTOR' ? 'active' : ''}`}
            >
              <Stethoscope size={12} /> Doctor Desk
            </button>
          </div>
        </div>

        {/* Mobile Bottom App Dock */}
        <div className="mobile-only" style={{
          width: '100%', padding: '8px 12px',
          alignItems: 'center', justifyContent: 'space-around', gap: 4,
        }}>
          <button
            type="button"
            onClick={() => {
              setRole('PATIENT');
              window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
            }}
            className={`bottom-nav-pill ${role === 'PATIENT' ? 'active' : ''}`}
          >
            <UserCheck size={13} /> Patient
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('DOCTOR');
              window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
            }}
            className={`bottom-nav-pill ${role === 'DOCTOR' ? 'active' : ''}`}
          >
            <Stethoscope size={13} /> Doctor
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveFeatureIdx((p) => (p + 1) % SHOWCASE_FEATURES.length);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="bottom-nav-pill"
          >
            <Mic size={13} /> Features
          </button>
          <button
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="bottom-nav-pill"
          >
            <Sparkles size={13} /> {isLogin ? 'Register' : 'Login'}
          </button>
        </div>
      </footer>
    </div>
  );
}
