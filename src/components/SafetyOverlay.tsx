import { AlertTriangle, MapPin, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getSimulatedGps } from '../lib/i18n';

interface SafetyOverlayProps {
  onClose: () => void;
}

export function SafetyOverlay({ onClose }: SafetyOverlayProps) {
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [gps] = useState(() => getSimulatedGps());

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-red-700 p-6 text-white"
    >
      <div className="w-full max-w-[430px] flex items-center justify-between">
        <span className="inline-flex items-center gap-2 text-xl font-bold uppercase tracking-wider">
          <AlertTriangle className="h-7 w-7" />
          Emergency SOS
        </span>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[56px] min-w-[56px] inline-flex items-center justify-center rounded-xl bg-red-900/70"
          aria-label="Close SOS"
        >
          <X className="h-7 w-7" />
        </button>
      </div>

      <div className="w-full max-w-[430px] text-center space-y-5">
        {secondsLeft > 0 ? (
          <>
            <p className="text-2xl font-bold">Sharing live location in</p>
            <div className="text-8xl font-black tabular-nums">{secondsLeft}</div>
            <p className="text-xl font-semibold text-red-100">
              Say “cancel” or tap below to stop
            </p>
          </>
        ) : (
          <div className="rounded-2xl bg-red-950/60 p-6 space-y-3 border border-red-400/40">
            <p className="text-2xl font-extrabold">
              Live location shared with saved contacts
            </p>
            <p className="inline-flex items-center justify-center gap-2 text-lg text-red-100">
              <MapPin className="h-5 w-5" />
              {gps}
            </p>
            <p className="text-base text-red-200">
              (Simulated demo — nothing real is sent)
            </p>
          </div>
        )}
      </div>

      <div className="w-full max-w-[430px]">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[64px] w-full rounded-2xl bg-white px-6 text-2xl font-black text-red-700 shadow-lg active:scale-[0.99]"
        >
          {secondsLeft > 0 ? 'CANCEL SOS' : 'DISMISS'}
        </button>
      </div>
    </div>
  );
}
