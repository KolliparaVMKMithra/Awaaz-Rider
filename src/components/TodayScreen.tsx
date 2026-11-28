import type { TodayStats } from '../lib/storage';

interface TodayScreenProps {
  stats: TodayStats;
  shiftHours: number;
  hasEntries: boolean;
  onLoadDemo: () => void;
}

export function TodayScreen({ stats, shiftHours, hasEntries, onLoadDemo }: TodayScreenProps) {
  const maxAppTotal = Math.max(...stats.platformBreakdown.map((p) => p.total), 1);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
        <p className="text-base font-medium uppercase tracking-wider text-slate-400">
          Net Earnings Today
        </p>
        <div className="mt-2 flex items-baseline justify-between gap-3">
          <span
            data-testid="net-earnings"
            className={`text-4xl font-extrabold tracking-tight ${
              stats.netEarnings >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            ₹{stats.netEarnings}
          </span>
          <span className="rounded-xl bg-amber-500/15 px-3 py-1.5 text-xl font-bold text-amber-300">
            ₹{stats.perHour}/hr
          </span>
        </div>
        <p className="mt-2 text-base text-slate-400">
          Based on {shiftHours}h shift • Earnings + Tips − Expenses
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-base text-slate-400">Earnings</p>
          <p className="mt-1 text-2xl font-bold text-slate-50">₹{stats.totalEarnings}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-base text-slate-400">Tips</p>
          <p className="mt-1 text-2xl font-bold text-emerald-300">+₹{stats.totalTips}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-base text-slate-400">Expenses</p>
          <p className="mt-1 text-2xl font-bold text-rose-300">−₹{stats.totalExpenses}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <p className="text-base text-slate-400">Disputes</p>
          <p className="mt-1 text-2xl font-bold text-amber-300">{stats.disputeCount}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
        <h2 className="text-xl font-bold text-slate-100">By Platform</h2>
        {stats.platformBreakdown.length === 0 ? (
          <div className="mt-3 space-y-3">
            <p className="text-lg text-slate-400">No platform earnings logged today yet.</p>
            {!hasEntries && (
              <button
                type="button"
                onClick={onLoadDemo}
                className="min-h-[56px] w-full rounded-xl bg-amber-500 px-4 text-xl font-bold text-slate-950 active:scale-[0.99]"
              >
                Load Demo Data
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {stats.platformBreakdown.map((item) => {
              const pct = Math.max(8, Math.round((item.total / maxAppTotal) * 100));
              return (
                <div key={item.platform} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xl">
                    <span className="font-semibold text-slate-100">
                      {item.platform}{' '}
                      <span className="text-base font-normal text-slate-400">
                        ({item.count})
                      </span>
                    </span>
                    <span className="font-bold text-emerald-300">₹{item.total}</span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
