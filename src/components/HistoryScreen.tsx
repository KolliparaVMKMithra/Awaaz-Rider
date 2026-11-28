import { Check, Copy, MapPin, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import type { RiderEntry } from '../types';

interface HistoryScreenProps {
  entries: RiderEntry[];
  onLoadDemo: () => void;
}

export function HistoryScreen({ entries, onLoadDemo }: HistoryScreenProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Fallback for non-secure contexts
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    }
  };

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 text-center space-y-4">
        <p className="text-xl text-slate-300">No entries or complaints yet.</p>
        <button
          type="button"
          onClick={onLoadDemo}
          className="min-h-[56px] w-full rounded-xl bg-amber-500 px-5 text-xl font-bold text-slate-950"
        >
          Load Demo Data
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {entries.map((entry) => {
        const time = new Date(entry.timestamp).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        });

        return (
          <div
            key={entry.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-lg px-2.5 py-0.5 text-sm font-bold uppercase ${
                      entry.kind === 'earning'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : entry.kind === 'tip'
                          ? 'bg-sky-500/20 text-sky-300'
                          : entry.kind === 'expense'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {entry.kind === 'dispute'
                      ? entry.disputeType === 'delay'
                        ? 'Wait Dispute'
                        : 'Wrong Address'
                      : entry.kind}
                  </span>
                  {entry.platform && (
                    <span className="text-base font-semibold text-slate-200">{entry.platform}</span>
                  )}
                  {entry.category && (
                    <span className="text-base capitalize text-slate-300">{entry.category}</span>
                  )}
                  <span className="text-sm text-slate-400">{time}</span>
                </div>
                <p className="mt-1.5 text-lg text-slate-300 break-words">“{entry.transcript}”</p>
              </div>

              {entry.amount !== undefined && (
                <span
                  className={`shrink-0 text-2xl font-extrabold ${
                    entry.kind === 'expense' ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {entry.kind === 'expense' ? '−' : '+'}₹{entry.amount}
                </span>
              )}
              {entry.minutes !== undefined && (
                <span className="shrink-0 text-xl font-bold text-amber-300">
                  {entry.minutes}m
                </span>
              )}
            </div>

            {entry.kind === 'dispute' && entry.complaintDraft && (
              <div className="rounded-xl border border-amber-500/30 bg-slate-950 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 text-sm text-amber-300">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <ShieldAlert className="h-4 w-4" />
                    English Support Draft
                  </span>
                  {entry.gps && (
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <MapPin className="h-3.5 w-3.5" />
                      {entry.gps}
                    </span>
                  )}
                </div>
                <pre className="whitespace-pre-wrap font-sans text-base leading-relaxed text-slate-200">
                  {entry.complaintDraft}
                </pre>
                <button
                  type="button"
                  onClick={() => handleCopy(entry.id, entry.complaintDraft!)}
                  className="min-h-[56px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-xl font-bold text-slate-950 active:scale-[0.99]"
                >
                  {copiedId === entry.id ? (
                    <>
                      <Check className="h-6 w-6" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-6 w-6" />
                      Copy Complaint
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
