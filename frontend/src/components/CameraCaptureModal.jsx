import React, { useEffect, useRef, useState } from 'react';
import { Camera, X, RotateCcw } from 'lucide-react';

export default function CameraCaptureModal({ isOpen, onClose, onCapture }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [error, setError] = useState('');
  const [facingMode, setFacingMode] = useState('environment');
  const [ready, setReady] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setReady(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      setError('');
      setReady(false);
      stopStream();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError('Live camera requires HTTPS or localhost. Use "Choose from Device" below.');
        return;
      }

      try {
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          });
        } catch {
          // Fallback for laptop webcams that reject facingMode constraint
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setReady(true);
        }
      } catch (err) {
        setError(
          err?.name === 'NotAllowedError'
            ? 'Camera permission denied. Please allow camera access in your browser or choose a photo below.'
            : 'Could not open camera on this device. You can choose a photo below.'
        );
      }
    };

    startCamera();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isOpen, facingMode]);

  if (!isOpen) return null;

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `rx-photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
        onCapture(file);
        onClose();
      },
      'image/jpeg',
      0.92
    );
  };

  const handleFallbackFile = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onCapture(file);
      onClose();
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    }}>
      <div className="card" style={{ width: '100%', maxWidth: 540, padding: 20, position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Camera size={18} style={{ color: 'var(--accent)' }} />
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.35rem', color: 'var(--text-primary)' }}>
              Click Report / Rx Photo
            </span>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost" style={{ padding: '6px 10px' }}>
            <X size={16} />
          </button>
        </div>

        {error ? (
          <div style={{
            padding: 18, borderRadius: 14, marginBottom: 14,
            background: 'rgba(255,77,77,0.1)', border: '1px solid rgba(255,77,77,0.35)',
            color: 'var(--triage-red)', fontSize: 13.5, fontWeight: 600, lineHeight: 1.5,
          }}>
            {error}
          </div>
        ) : (
          <div style={{
            borderRadius: 16, overflow: 'hidden', background: '#000',
            border: '1px solid var(--border)', aspectRatio: '4 / 3',
            marginBottom: 14, position: 'relative',
          }}>
            <video
              ref={videoRef}
              playsInline
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            {!ready && (
              <div style={{
                position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', fontSize: 13, fontWeight: 600,
              }}>
                Starting camera...
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {!error && (
            <>
              <button
                type="button"
                onClick={handleSnap}
                disabled={!ready}
                className="btn btn-primary"
                style={{ flex: '2 1 180px', padding: '12px 18px', opacity: ready ? 1 : 0.5 }}
              >
                <Camera size={16} /> Capture Photo
              </button>
              <button
                type="button"
                onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                className="btn btn-surface"
                style={{ flex: '1 1 110px', padding: '12px 14px' }}
              >
                <RotateCcw size={15} /> Flip
              </button>
            </>
          )}
          <label className="btn btn-ghost" style={{ flex: '1 1 160px', padding: '12px 14px', cursor: 'pointer' }}>
            Choose from Device
            <input type="file" accept="image/*" capture="environment" onChange={handleFallbackFile} style={{ display: 'none' }} />
          </label>
        </div>
      </div>
    </div>
  );
}
