import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageSwitcher({ position = 'top-right', variant = 'default' }) {
  const { lang, setLang, LANGUAGES } = useLanguage();

  const positionClass = {
    'top-right': 'fixed top-4 right-4 z-50',
    'top-left': 'fixed top-4 left-4 z-50',
    'inline': 'relative inline-block',
  }[position] || 'relative inline-block';

  return (
    <div className={positionClass}>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        title="Change Language"
        style={{
          background: variant === 'pill' ? 'var(--surface-2)' : 'var(--surface-3)',
          border: '1px solid var(--border)',
          color: 'var(--text-primary)',
          fontSize: '12px',
          fontWeight: 600,
          borderRadius: variant === 'pill' ? '9999px' : '10px',
          padding: variant === 'pill' ? '7px 14px' : '6px 10px',
          outline: 'none',
          cursor: 'pointer',
          minWidth: '124px',
          transition: 'border-color 0.18s',
        }}
      >
        {LANGUAGES.map(l => (
          <option key={l.code} value={l.code} style={{ background: 'var(--surface-2)', color: 'var(--text-primary)' }}>
            {l.native} ({l.code.toUpperCase()})
          </option>
        ))}
      </select>
    </div>
  );
}
