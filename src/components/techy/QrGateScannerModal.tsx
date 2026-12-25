import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  CheckCircle2,
  QrCode,
  Search,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import type { RegistrationRecord, TeamRegistrationRecord } from '../../services/api';
import { useDialogA11y } from '../../hooks/useDialogA11y';

interface QrGateScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  registrations: RegistrationRecord[];
  teams: TeamRegistrationRecord[];
  onCheckInPass: (regId: string, currentCheckedIn: boolean) => Promise<void>;
  onCheckInTeam: (teamId: string, currentCheckedIn: boolean) => Promise<void>;
}

/**
 * Extracts a TechySheikhpura Pass ID or Team ID from scanned URLs
 * (`.../verify?q=TS26-GECS-...`) or plain text strings.
 */
function extractScannedId(rawText: string): string {
  const clean = rawText.trim();
  if (!clean) return '';

  try {
    if (clean.startsWith('http://') || clean.startsWith('https://')) {
      const parsed = new URL(clean);
      const q = parsed.searchParams.get('q');
      if (q) return q.trim().toUpperCase();
    }
  } catch {
    // Fall through to pattern matching
  }

  const idMatch = clean.match(/TS26-(?:GECS|TEAM)-[A-Z0-9-]+/i);
  if (idMatch) {
    return idMatch[0].toUpperCase();
  }
  return clean.toUpperCase();
}

export const QrGateScannerModal: React.FC<QrGateScannerModalProps> = ({
  isOpen,
  onClose,
  registrations,
  teams,
  onCheckInPass,
  onCheckInTeam,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [scannedId, setScannedId] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [processingCheckIn, setProcessingCheckIn] = useState(false);

  useDialogA11y(isOpen, dialogRef, onClose);

  useEffect(() => {
    if (!isOpen) return;

    let stopped = false;
    let stream: MediaStream | null = null;
    let intervalId: number | null = null;

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera API unavailable in this browser. Use manual ID lookup below.');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
        });
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
          setCameraActive(true);
          setCameraError(null);
        }

        intervalId = window.setInterval(() => {
          const vid = videoRef.current;
          const canvas = canvasRef.current;
          if (!vid || !canvas || vid.readyState < 2) return;

          const width = vid.videoWidth;
          const height = vid.videoHeight;
          if (!width || !height) return;

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return;

          ctx.drawImage(vid, 0, 0, width, height);
          const imageData = ctx.getImageData(0, 0, width, height);
          const code = jsQR(imageData.data, width, height, { inversionAttempts: 'dontInvert' });
          if (code && code.data) {
            const extracted = extractScannedId(code.data);
            if (extracted) {
              setScannedId(extracted);
              setManualInput(extracted);
            }
          }
        }, 220);
      } catch {
        setCameraError('Camera permission denied or unavailable. Enter Pass ID / Team ID manually below.');
        setCameraActive(false);
      }
    };

    void startCamera();

    return () => {
      stopped = true;
      if (intervalId !== null) window.clearInterval(intervalId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      setCameraActive(false);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const lookupTerm = scannedId.trim().toUpperCase();
  const matchedPass = lookupTerm
    ? registrations.find(
        (r) =>
          r.regId.toUpperCase() === lookupTerm ||
          r.rollNo.toUpperCase() === lookupTerm
      )
    : undefined;
  const matchedTeam = lookupTerm
    ? teams.find(
        (t) =>
          t.teamId.toUpperCase() === lookupTerm ||
          t.leaderRoll.toUpperCase() === lookupTerm ||
          t.teamName.toUpperCase() === lookupTerm
      )
    : undefined;

  const handleManualLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const extracted = extractScannedId(manualInput);
    if (extracted) {
      setScannedId(extracted);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-scanner-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="max-w-lg w-full rounded-3xl bg-[#090613] border border-fuchsia-500/45 shadow-[0_0_50px_rgba(217,70,239,0.22)] overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-300">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 id="gate-scanner-title" className="text-base font-black font-display text-white">
                Gate QR Check-In Scanner
              </h2>
              <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold">
                {cameraActive ? 'Live Camera Scanning Active' : 'Camera / Manual Lookup Mode'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Live Camera Viewport */}
          <div className="relative rounded-2xl overflow-hidden bg-black border border-white/15 aspect-video flex items-center justify-center">
            <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            <canvas ref={canvasRef} className="hidden" />
            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center bg-black/80 text-xs font-mono text-slate-300">
                <Camera className="w-8 h-8 text-fuchsia-400" />
                <span>{cameraError || 'Initializing camera feed...'}</span>
              </div>
            )}
            {cameraActive && (
              <div className="pointer-events-none absolute inset-6 border-2 border-dashed border-emerald-400/70 rounded-2xl shadow-[0_0_25px_rgba(52,211,153,0.2)]" />
            )}
          </div>

          {/* Manual Input Fallback */}
          <form onSubmit={handleManualLookup} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Scan QR or enter TS26-GECS / TS26-TEAM ID"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#020003] border border-white/15 text-xs text-white font-mono focus:border-fuchsia-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-mono font-bold transition-colors"
            >
              Find
            </button>
          </form>

          {/* Lookup Result Panel */}
          {lookupTerm && !matchedPass && !matchedTeam && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/35 text-rose-200 text-xs font-mono flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                No pass or squad matched <strong>{lookupTerm}</strong> in dashboard records.
              </span>
            </div>
          )}

          {matchedPass && (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#130720] to-[#06030b] border border-fuchsia-500/40 space-y-3 text-xs font-mono">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300 font-bold">
                  {matchedPass.regId}
                </span>
                <span className={matchedPass.checkedIn ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                  {matchedPass.checkedIn ? 'CHECKED IN ✓' : 'PENDING GATE ENTRY'}
                </span>
              </div>
              <div>
                <strong className="text-white text-sm font-sans block">{matchedPass.fullName}</strong>
                <span className="text-slate-300">
                  {matchedPass.rollNo} • {matchedPass.passName}
                </span>
              </div>
              <button
                type="button"
                disabled={processingCheckIn}
                onClick={async () => {
                  setProcessingCheckIn(true);
                  try {
                    await onCheckInPass(matchedPass.regId, matchedPass.checkedIn);
                  } finally {
                    setProcessingCheckIn(false);
                  }
                }}
                className={`w-full py-2.5 rounded-xl font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                  matchedPass.checkedIn
                    ? 'bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-[0_0_20px_rgba(16,185,129,0.25)] hover:opacity-95'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{matchedPass.checkedIn ? 'Revoke Check-In' : 'Approve Gate Check-In'}</span>
              </button>
            </div>
          )}

          {matchedTeam && (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#061812] to-[#06030b] border border-emerald-500/40 space-y-3 text-xs font-mono">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold inline-flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {matchedTeam.teamId}
                </span>
                <span className={matchedTeam.checkedIn ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                  {matchedTeam.checkedIn ? 'SQUAD CHECKED IN ✓' : 'PENDING GATE ENTRY'}
                </span>
              </div>
              <div>
                <strong className="text-white text-sm font-sans block">{matchedTeam.teamName}</strong>
                <span className="text-slate-300">
                  {matchedTeam.eventTitle} • {matchedTeam.leaderName} ({matchedTeam.members.length + 1} members)
                </span>
              </div>
              <button
                type="button"
                disabled={processingCheckIn}
                onClick={async () => {
                  setProcessingCheckIn(true);
                  try {
                    await onCheckInTeam(matchedTeam.teamId, matchedTeam.checkedIn);
                  } finally {
                    setProcessingCheckIn(false);
                  }
                }}
                className={`w-full py-2.5 rounded-xl font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                  matchedTeam.checkedIn
                    ? 'bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-[0_0_20px_rgba(16,185,129,0.25)] hover:opacity-95'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{matchedTeam.checkedIn ? 'Revoke Squad Check-In' : 'Approve Squad Check-In'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
