import { BrowserMultiFormatReader, NotFoundException } from "@zxing/library";
import { useState, useEffect, useRef, useCallback } from "react";

const scannerStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;800&display=swap');

  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    background: #0a0a0f;
    min-height: 100vh;
    font-family: 'Space Mono', monospace;
  }

  .scanner-root {
    min-height: 100vh;
    background: #0a0a0f;
    color: #e8e8f0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    position: relative;
    overflow: hidden;
  }

  .scanner-root::before {
    content: '';
    position: fixed;
    top: -50%;
    left: -50%;
    width: 200%;
    height: 200%;
    background: radial-gradient(ellipse at 30% 20%, rgba(0,255,180,0.04) 0%, transparent 50%),
                radial-gradient(ellipse at 70% 80%, rgba(0,120,255,0.06) 0%, transparent 50%);
    pointer-events: none;
  }

  .grid-bg {
    position: fixed;
    inset: 0;
    background-image: 
      linear-gradient(rgba(0,255,180,0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,255,180,0.03) 1px, transparent 1px);
    background-size: 40px 40px;
    pointer-events: none;
  }

  .card {
    background: rgba(255,255,255,0.03);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 4px;
    padding: 2.5rem;
    width: 100%;
    max-width: 520px;
    position: relative;
    backdrop-filter: blur(10px);
  }

  .card::before {
    content: '';
    position: absolute;
    inset: -1px;
    border-radius: 4px;
    background: linear-gradient(135deg, rgba(0,255,180,0.15), transparent 40%, rgba(0,120,255,0.1));
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask-composite: exclude;
    pointer-events: none;
  }

  .title {
    font-family: 'Syne', sans-serif;
    font-weight: 800;
    font-size: 1.6rem;
    letter-spacing: -0.03em;
    color: #fff;
    margin-bottom: 0.25rem;
  }

  .subtitle {
    font-size: 0.7rem;
    letter-spacing: 0.15em;
    color: rgba(0,255,180,0.7);
    text-transform: uppercase;
    margin-bottom: 2rem;
  }

  .video-wrapper {
    position: relative;
    width: 100%;
    aspect-ratio: 4/3;
    background: #050508;
    border: 1px solid rgba(255,255,255,0.06);
    border-radius: 2px;
    overflow: hidden;
    margin-bottom: 1.5rem;
  }

  .video-wrapper video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .scan-overlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .scan-line {
    position: absolute;
    left: 10%;
    right: 10%;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(0,255,180,0.8), transparent);
    animation: scanMove 2.5s ease-in-out infinite;
    box-shadow: 0 0 8px rgba(0,255,180,0.5);
  }

  @keyframes scanMove {
    0%, 100% { top: 15%; opacity: 0; }
    10% { opacity: 1; }
    90% { opacity: 1; }
    50% { top: 85%; }
  }

  .corner {
    position: absolute;
    width: 18px;
    height: 18px;
    border-color: rgba(0,255,180,0.6);
    border-style: solid;
  }
  .corner-tl { top: 8px; left: 8px; border-width: 2px 0 0 2px; }
  .corner-tr { top: 8px; right: 8px; border-width: 2px 2px 0 0; }
  .corner-bl { bottom: 8px; left: 8px; border-width: 0 0 2px 2px; }
  .corner-br { bottom: 8px; right: 8px; border-width: 0 2px 2px 0; }

  .idle-state {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    color: rgba(255,255,255,0.2);
  }

  .idle-icon {
    width: 48px;
    height: 48px;
    opacity: 0.3;
  }

  .idle-text {
    font-size: 0.7rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .controls {
    display: flex;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
  }

  .btn {
    flex: 1;
    padding: 0.75rem 1rem;
    border: 1px solid;
    border-radius: 2px;
    font-family: 'Space Mono', monospace;
    font-size: 0.75rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    cursor: pointer;
    transition: all 0.15s ease;
    background: transparent;
  }

  .btn-start {
    border-color: rgba(0,255,180,0.5);
    color: rgba(0,255,180,0.9);
  }

  .btn-start:hover:not(:disabled) {
    background: rgba(0,255,180,0.08);
    border-color: rgba(0,255,180,0.8);
    box-shadow: 0 0 16px rgba(0,255,180,0.15);
  }

  .btn-start:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }

  .btn-reset {
    border-color: rgba(255,255,255,0.1);
    color: rgba(255,255,255,0.4);
  }

  .btn-reset:hover {
    border-color: rgba(255,255,255,0.2);
    color: rgba(255,255,255,0.6);
    background: rgba(255,255,255,0.03);
  }

  .select-wrapper {
    margin-bottom: 1.5rem;
  }

  .select-label {
    display: block;
    font-size: 0.65rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.3);
    margin-bottom: 0.5rem;
  }

  .select-wrapper select {
    width: 100%;
    background: rgba(255,255,255,0.03);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 2px;
    color: #e8e8f0;
    font-family: 'Space Mono', monospace;
    font-size: 0.75rem;
    padding: 0.6rem 0.75rem;
    appearance: none;
    cursor: pointer;
    outline: none;
  }

  .select-wrapper select:focus {
    border-color: rgba(0,255,180,0.3);
  }

  .result-section {
    border-top: 1px solid rgba(255,255,255,0.05);
    padding-top: 1.25rem;
  }

  .result-label {
    font-size: 0.65rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.3);
    margin-bottom: 0.5rem;
    display: block;
  }

  .result-box {
    background: #050508;
    border: 1px solid rgba(255,255,255,0.06);
    border-radius: 2px;
    padding: 0.75rem 1rem;
    min-height: 3rem;
    font-size: 0.8rem;
    line-height: 1.6;
    word-break: break-all;
    transition: all 0.3s ease;
  }

  .result-box.has-result {
    border-color: rgba(0,255,180,0.3);
    color: rgba(0,255,180,0.9);
    box-shadow: 0 0 12px rgba(0,255,180,0.06) inset;
  }

  .result-box.has-error {
    border-color: rgba(255,80,80,0.3);
    color: rgba(255,120,120,0.9);
  }

  .result-empty {
    color: rgba(255,255,255,0.15);
    font-style: italic;
  }

  .status-dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    margin-right: 0.5rem;
    vertical-align: middle;
  }

  .status-dot.active {
    background: rgba(0,255,180,0.9);
    box-shadow: 0 0 6px rgba(0,255,180,0.8);
    animation: pulse 1.5s ease-in-out infinite;
  }

  .status-dot.idle { background: rgba(255,255,255,0.2); }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.4; }
  }

  .status-bar {
    display: flex;
    align-items: center;
    font-size: 0.65rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.25);
    margin-bottom: 1.5rem;
  }
`;

export default function BarcodeScanner() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [result, setResult] = useState<string | null>();
  const [error, setError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    const reader = new BrowserMultiFormatReader();
    codeReaderRef.current = reader;

    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then(() => reader.listVideoInputDevices())
      .then((devs) => {
        setDevices(devs);
        if (devs.length > 0) setSelectedDeviceId(devs[0].deviceId);
      })
      .catch(console.error);

    return () => reader.reset();
  }, []);

  const handleStart = useCallback(() => {
    if (!codeReaderRef.current || !selectedDeviceId) return;
    setIsScanning(true);
    setResult(null);
    setError(null);
    codeReaderRef.current.decodeFromVideoDevice(
      selectedDeviceId,
      videoRef.current,
      (res, err) => {
        if (res) setResult(res.getText());
        if (err && !(err instanceof NotFoundException)) {
          setError(err.toString());
        }
      },
    );
  }, [selectedDeviceId]);

  const handleReset = useCallback(() => {
    codeReaderRef.current?.reset();
    setIsScanning(false);
    setResult(null);
    setError(null);
  }, []);

  return (
    <>
      <style>{scannerStyles}</style>
      <div className="scanner-root">
        <div className="grid-bg" />
        <div className="card">
          <h1 className="title">Barcode Scanner</h1>
          <p className="subtitle">1D / 2D Code Reader</p>

          <div className="status-bar">
            <span className={`status-dot ${isScanning ? "active" : "idle"}`} />
            {isScanning ? "Scanning active" : "Camera idle"}
          </div>

          <div className="video-wrapper">
            <video ref={videoRef} muted playsInline />
            {isScanning && (
              <div className="scan-overlay">
                <div className="corner corner-tl" />
                <div className="corner corner-tr" />
                <div className="corner corner-bl" />
                <div className="corner corner-br" />
              </div>
            )}
            {!isScanning && (
              <div className="idle-state">
                <svg
                  className="idle-icon"
                  viewBox="0 0 48 48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <rect x="4" y="4" width="12" height="12" rx="1" />
                  <rect x="32" y="4" width="12" height="12" rx="1" />
                  <rect x="4" y="32" width="12" height="12" rx="1" />
                  <line x1="20" y1="8" x2="28" y2="8" />
                  <line x1="20" y1="12" x2="28" y2="12" />
                  <line x1="8" y1="20" x2="8" y2="28" />
                  <line x1="12" y1="20" x2="12" y2="28" />
                  <line x1="36" y1="20" x2="36" y2="28" />
                  <line x1="40" y1="20" x2="40" y2="28" />
                  <line x1="20" y1="36" x2="28" y2="36" />
                  <line x1="20" y1="40" x2="28" y2="40" />
                  <line x1="24" y1="20" x2="24" y2="28" />
                  <line x1="20" y1="24" x2="28" y2="24" />
                </svg>
                <span className="idle-text">Press start to scan</span>
              </div>
            )}
          </div>

          <div className="controls">
            <button
              className="btn btn-start"
              onClick={handleStart}
              disabled={isScanning}
            >
              {isScanning ? "Scanning…" : "Start"}
            </button>
            <button className="btn btn-reset" onClick={handleReset}>
              Reset
            </button>
          </div>

          {devices.length > 1 && (
            <div className="select-wrapper">
              <label className="select-label">Video source</label>
              <select
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
              >
                {devices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Camera ${d.deviceId.slice(0, 8)}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="result-section">
            <span className="result-label">Result</span>
            <div
              className={`result-box ${result ? "has-result" : error ? "has-error" : ""}`}
            >
              {result || error || (
                <span className="result-empty">Awaiting scan…</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
