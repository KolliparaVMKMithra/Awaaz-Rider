import type { PlatformName, RiderEntry, RiderSettings } from '../types';
import { generateComplaintDraft } from './i18n';

const ENTRIES_KEY = 'awaaz_rider_entries_v1';
const SETTINGS_KEY = 'awaaz_rider_settings_v1';

export const DEFAULT_SETTINGS: RiderSettings = {
  language: 'en-IN',
  voiceReplies: true,
  shiftHoursToday: 6,
};

export function loadEntries(): RiderEntry[] {
  try {
    const raw = localStorage.getItem(ENTRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEntries(entries: RiderEntry[]): void {
  try {
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings(): RiderSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<RiderSettings>;
    return {
      language: parsed.language ?? DEFAULT_SETTINGS.language,
      voiceReplies: parsed.voiceReplies ?? DEFAULT_SETTINGS.voiceReplies,
      shiftHoursToday: parsed.shiftHoursToday ?? DEFAULT_SETTINGS.shiftHoursToday,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: RiderSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function createSeedEntries(): RiderEntry[] {
  const now = Date.now();
  const ts = (minsAgo: number) => new Date(now - minsAgo * 60_000).toISOString();
  const disputeTs = ts(95);
  const disputeGps = '17.4432° N, 78.3511° E';

  return [
    {
      id: 'seed-1',
      kind: 'earning',
      platform: 'Swiggy',
      amount: 340,
      timestamp: ts(210),
      transcript: 'Swiggy 340',
    },
    {
      id: 'seed-2',
      kind: 'earning',
      platform: 'Zomato',
      amount: 265,
      timestamp: ts(160),
      transcript: 'Zomato pe 265 mila',
    },
    {
      id: 'seed-3',
      kind: 'earning',
      platform: 'Zepto',
      amount: 190,
      timestamp: ts(120),
      transcript: 'Zepto 190',
    },
    {
      id: 'seed-4',
      kind: 'dispute',
      disputeType: 'delay',
      platform: 'Zomato',
      minutes: 22,
      timestamp: disputeTs,
      gps: disputeGps,
      transcript: 'Zomato restaurant made me wait 22 minutes',
      complaintDraft: generateComplaintDraft({
        disputeType: 'delay',
        platform: 'Zomato',
        minutes: 22,
        timestamp: disputeTs,
        gps: disputeGps,
      }),
    },
    {
      id: 'seed-5',
      kind: 'expense',
      category: 'fuel',
      amount: 150,
      timestamp: ts(65),
      transcript: 'petrol 150',
    },
    {
      id: 'seed-6',
      kind: 'tip',
      platform: 'Swiggy',
      amount: 40,
      timestamp: ts(30),
      transcript: 'Swiggy tip 40',
    },
    {
      id: 'seed-7',
      kind: 'expense',
      category: 'food',
      amount: 35,
      timestamp: ts(15),
      transcript: 'chai nashta 35',
    },
  ];
}

export interface PlatformBreakdown {
  platform: PlatformName | 'Other';
  total: number;
  count: number;
}

export interface TodayStats {
  totalEarnings: number;
  totalTips: number;
  totalExpenses: number;
  netEarnings: number;
  perHour: number;
  disputeCount: number;
  platformBreakdown: PlatformBreakdown[];
}

export function isSameLocalDay(iso: string, ref = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export function computeTodayStats(entries: RiderEntry[], shiftHoursToday: number): TodayStats {
  const todayEntries = entries.filter((e) => isSameLocalDay(e.timestamp));
  let totalEarnings = 0;
  let totalTips = 0;
  let totalExpenses = 0;
  let disputeCount = 0;

  const byPlatform = new Map<PlatformName | 'Other', { total: number; count: number }>();

  for (const entry of todayEntries) {
    if (entry.kind === 'earning') {
      const amt = entry.amount ?? 0;
      totalEarnings += amt;
      const key = entry.platform ?? 'Other';
      const prev = byPlatform.get(key) ?? { total: 0, count: 0 };
      byPlatform.set(key, { total: prev.total + amt, count: prev.count + 1 });
    } else if (entry.kind === 'tip') {
      const amt = entry.amount ?? 0;
      totalTips += amt;
      if (entry.platform) {
        const prev = byPlatform.get(entry.platform) ?? { total: 0, count: 0 };
        byPlatform.set(entry.platform, { total: prev.total + amt, count: prev.count + 1 });
      }
    } else if (entry.kind === 'expense') {
      totalExpenses += entry.amount ?? 0;
    } else if (entry.kind === 'dispute') {
      disputeCount += 1;
    }
  }

  const netEarnings = totalEarnings + totalTips - totalExpenses;
  const hours = Math.max(shiftHoursToday, 1);
  const perHour = Math.round(netEarnings / hours);

  const platformBreakdown: PlatformBreakdown[] = Array.from(byPlatform.entries())
    .map(([platform, data]) => ({ platform, ...data }))
    .sort((a, b) => b.total - a.total);

  return {
    totalEarnings,
    totalTips,
    totalExpenses,
    netEarnings,
    perHour,
    disputeCount,
    platformBreakdown,
  };
}
