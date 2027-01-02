import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Flashlight, RefreshCw } from 'lucide-react';

/**
 * Fast, lightweight QR camera scanner for Expo-day check-in.
 * - Uses native hardware BarcodeDetector when supported (instant lock on Android Chrome).
 * - Automatically falls back to lazy-loaded jsQR (works on iOS Safari, Firefox, desktops).
 * - Includes 1.5s per-code cooldown so holding a QR steadily doesn't spam requests.
 */
export function QrScannerPanel({ onScan, disabled = false }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const onScanRef = useRef(onScan);
  const disabledRef = useRef(disabled);
  const lastScanRef = useRef({ code: '', time: 0 });

  const [cameraActive, setCameraActive] = useState(true);
  const [facingMode, setFacingMode] = useState('environment');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scannerEngine, setScannerEngine] = useState('');

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);

  const stopCamera = () => {
    cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchSupported(false);
    setTorchOn(false);
  };

  useEffect(() => {
    if (!cameraActive) {
      stopCamera();
      return undefined;
    }

    let cancelled = false;
    let detector = null;
    let jsQR = null;
    let lastDecodeAt = 0;

    const handleDetected = (rawValue) => {
      if (!rawValue || disabledRef.current) return;
      const now = Date.now();
      // 1.5s cooldown per identical code prevents rapid duplicate hits
      if (lastScanRef.current.code === rawValue && now - lastScanRef.current.time < 1500) {
        return;
      }
      lastScanRef.current = { code: rawValue, time: now };
      onScanRef.current?.(rawValue);
    };

    const start = async () => {
      setCameraError('');
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera is not supported on this browser/connection. Use HTTPS or manual search below.');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }

        const [track] = stream.getVideoTracks();
        const caps = track?.getCapabilities?.();
        setTorchSupported(Boolean(caps?.torch));

        if ('BarcodeDetector' in window) {
          try {
            const formats = await window.BarcodeDetector.getSupportedFormats?.();
            if (!formats || formats.includes('qr_code')) {
              detector = new window.BarcodeDetector({ formats: ['qr_code'] });
              setScannerEngine('Hardware');
            }
          } catch {
            detector = null;
          }
        }

        if (!detector) {
          const mod = await import('jsqr');
          jsQR = mod.default;
          setScannerEngine('Compatible');
        }

        let frameCount = 0;
        let cachedCtx = null;

        const scanLoop = async (ts) => {
          if (cancelled) return;
          const v = videoRef.current;
          // Pause decoding while tab is hidden; throttle to ~10 Hz to keep phones cool
          if (!document.hidden && v && v.readyState >= 2 && ts - lastDecodeAt >= 100) {
            lastDecodeAt = ts;
            frameCount += 1;
            try {
              if (detector) {
                const codes = await detector.detect(v);
                if (codes?.[0]?.rawValue) {
                  handleDetected(codes[0].rawValue);
                }
              } else if (jsQR) {
                const canvas = canvasRef.current;
                if (canvas && v.videoWidth && v.videoHeight) {
                  if (!cachedCtx) {
                    cachedCtx = canvas.getContext('2d', { willReadFrequently: true });
                  }
                  if (cachedCtx) {
                    // Center-crop to the aiming guide (~67% fewer pixels/frame for faster locks);
                    // run a full-frame pass every 4th tick as fallback.
                    const fullPass = frameCount % 4 === 0;
                    const vw = v.videoWidth;
                    const vh = v.videoHeight;
                    const cropSize = Math.min(vw, vh) * 0.68;
                    const sx = fullPass ? 0 : Math.round((vw - cropSize) * 0.5);
                    const sy = fullPass ? 0 : Math.round((vh - cropSize) * 0.5);
                    const sw = fullPass ? vw : Math.round(cropSize);
                    const sh = fullPass ? vh : Math.round(cropSize);
                    const targetW = fullPass ? Math.min(560, sw) : Math.min(340, sw);
                    const targetH = Math.max(1, Math.round((sh * targetW) / sw));

                    if (canvas.width !== targetW || canvas.height !== targetH) {
                      canvas.width = targetW;
                      canvas.height = targetH;
                    }
                    cachedCtx.drawImage(v, sx, sy, sw, sh, 0, 0, targetW, targetH);
                    const imgData = cachedCtx.getImageData(0, 0, targetW, targetH);
                    const result = jsQR(imgData.data, targetW, targetH, {
                      inversionAttempts: 'dontInvert',
                    });
                    if (result?.data) {
                      handleDetected(result.data);
                    }
                  }
                }
              }
            } catch {
              // Ignore single-frame decode errors
            }
          }
          rafRef.current = requestAnimationFrame(scanLoop);
        };

        rafRef.current = requestAnimationFrame(scanLoop);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err?.name === 'NotAllowedError'
            ? 'Camera permission denied. Allow camera access or use the manual search below.'
            : err?.name === 'NotFoundError'
              ? 'No camera found on this device. Use the manual search below.'
              : err?.message || 'Unable to start camera. Use the manual search below.';
        setCameraError(msg);
      }
    };

    start();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [cameraActive, facingMode]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      // Ignore torch error
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.2)]" />
          <h2 className="text-sm font-extrabold text-navy">Live QR Scanner</h2>
          {scannerEngine && cameraActive && !cameraError && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
              {scannerEngine}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {torchSupported && cameraActive && !cameraError && (
            <button
              type="button"
              onClick={toggleTorch}
              title="Toggle flashlight"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                torchOn
                  ? 'border-amber-300 bg-amber-100 text-amber-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Flashlight className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Torch</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            title="Switch camera"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-navy hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Flip</span>
          </button>
          <button
            type="button"
            onClick={() => setCameraActive((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-navy hover:bg-slate-50"
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-3.5 w-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Camera className="h-3.5 w-3.5" />
                <span>Resume</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="relative flex aspect-[4/3] max-h-[340px] w-full items-center justify-center bg-[#06122B]">
        {cameraActive && !cameraError ? (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            {/* Crisp aiming guide */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div className="relative h-48 w-48 rounded-2xl border-2 border-white/75 shadow-[0_0_0_9999px_rgba(6,18,43,0.42)] sm:h-52 sm:w-52">
                <span className="absolute -left-0.5 -top-0.5 h-6 w-6 rounded-tl-xl border-l-4 border-t-4 border-gold" />
                <span className="absolute -right-0.5 -top-0.5 h-6 w-6 rounded-tr-xl border-r-4 border-t-4 border-gold" />
                <span className="absolute -bottom-0.5 -left-0.5 h-6 w-6 rounded-bl-xl border-b-4 border-l-4 border-gold" />
                <span className="absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-br-xl border-b-4 border-r-4 border-gold" />
              </div>
            </div>
          </>
        ) : (
          <div className="max-w-xs px-5 text-center text-xs leading-relaxed text-slate-200">
            <CameraOff className="mx-auto mb-2.5 h-8 w-8 text-slate-400" />
            <p className="font-bold text-white">
              {cameraError ? 'Camera Unavailable' : 'Camera Paused'}
            </p>
            <p className="mt-1 text-slate-300">
              {cameraError || 'Tap Resume above, or use the manual search fallback below.'}
            </p>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
}

export default QrScannerPanel;
