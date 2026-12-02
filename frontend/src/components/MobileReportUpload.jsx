import React, { useState } from 'react';
import { API_BASE } from '../utils/api';
import { Camera, Upload, CheckCircle2, FileText } from 'lucide-react';
import CameraCaptureModal from './CameraCaptureModal';

export default function MobileReportUpload({ token }) {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);

  const handleFiles = (e) => {
    if (!e.target.files) return;
    const items = Array.from(e.target.files).map((file) => ({
      file,
      name: file.name,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    }));
    setFiles((prev) => [...prev, ...items]);
    setError('');
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      setError('Please take a photo or choose a report first.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('documents', f.file));
      const res = await fetch(`${API_BASE}/api/intake/upload-by-token/${encodeURIComponent(token)}`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Upload failed.');
      }
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100svh',
      background: 'var(--canvas)',
      color: 'var(--text-primary)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    }}>
      <div className="card" style={{ width: '100%', maxWidth: 520, padding: 'clamp(22px, 4vw, 36px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 10, background: 'var(--accent)',
              color: 'var(--accent-text)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-serif)', fontWeight: 900, fontSize: 18,
            }}>V+</div>
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', fontWeight: 700 }}>
              VAIDY<span style={{ color: 'var(--accent)' }}>care</span>-AI
            </span>
          </div>
          <span className="badge badge-accent" style={{ fontFamily: 'monospace', fontSize: 12 }}>
            {token}
          </span>
        </div>

        {result ? (
          <div style={{ textAlign: 'center', padding: '18px 0' }}>
            <CheckCircle2 size={54} style={{ color: 'var(--triage-green)', margin: '0 auto 12px' }} />
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.9rem', marginBottom: 8 }}>
              Report Sent to Doctor!
            </h2>
            <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 20 }}>
              {result.addedCount} file(s) uploaded and analyzed for <strong>{result.patientName || 'Patient'}</strong> (Token <strong>{result.tokenNumber}</strong>).
            </p>
            <button
              type="button"
              onClick={() => { setFiles([]); setResult(null); }}
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px 20px' }}
            >
              Upload Another Report
            </button>
          </div>
        ) : (
          <>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.7rem, 4vw, 2.2rem)', marginBottom: 8 }}>
              Upload Report or Prescription
            </h1>
            <p style={{ fontSize: 14.5, color: 'var(--text-secondary)', marginBottom: 20, lineHeight: 1.55 }}>
              Tap <strong>Take Photo</strong> to click a picture of your paper report or prescription. It goes straight to your doctor.
            </p>

            {/* Big Layman-Friendly 1-Tap Camera + Gallery Buttons */}
            <div className="grid-2" style={{ gap: 12, marginBottom: 18 }}>
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                className="btn btn-primary"
                style={{ padding: '16px 14px', cursor: 'pointer', flexDirection: 'column', gap: 6, borderRadius: 18 }}
              >
                <Camera size={24} />
                <span>Take Photo</span>
              </button>
              <label className="btn btn-surface" style={{ padding: '16px 14px', cursor: 'pointer', flexDirection: 'column', gap: 6, borderRadius: 18 }}>
                <Upload size={24} />
                <span>Choose File / PDF</span>
                <input type="file" multiple accept="image/*,.pdf" onChange={handleFiles} style={{ display: 'none' }} />
              </label>
            </div>

            {files.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 10, marginBottom: 18 }}>
                {files.map((item, idx) => (
                  <div key={idx} style={{
                    borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)',
                    background: 'var(--surface-2)', aspectRatio: '1 / 1', position: 'relative',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {item.preview ? (
                      <img src={item.preview} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <FileText size={28} style={{ color: 'var(--accent)' }} />
                    )}
                    <button
                      type="button"
                      onClick={() => setFiles((p) => p.filter((_, i) => i !== idx))}
                      style={{
                        position: 'absolute', top: 4, right: 4, width: 22, height: 22,
                        borderRadius: '50%', border: 'none', background: 'var(--triage-red)',
                        color: '#fff', fontSize: 11, fontWeight: 800, cursor: 'pointer',
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div style={{
                marginBottom: 14, padding: '10px 14px', borderRadius: 12,
                background: 'rgba(255,77,77,0.1)', border: '1px solid rgba(255,77,77,0.35)',
                color: 'var(--triage-red)', fontSize: 13, fontWeight: 600,
              }}>
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading || files.length === 0}
              className="btn btn-primary"
              style={{ width: '100%', padding: '15px 20px', opacity: (uploading || files.length === 0) ? 0.55 : 1 }}
            >
              {uploading ? 'Analyzing & Sending...' : `Send ${files.length || ''} Report(s) to Doctor →`}
            </button>
          </>
        )}
      </div>
      <CameraCaptureModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => {
          setFiles((prev) => [...prev, { file, name: file.name, preview: URL.createObjectURL(file) }]);
          setError('');
        }}
      />
    </div>
  );
}
