export type LanguageCode = 'en-IN' | 'hi-IN' | 'te-IN';

export type PlatformName =
  | 'Swiggy'
  | 'Zomato'
  | 'Zepto'
  | 'Blinkit'
  | 'Rapido'
  | 'Uber'
  | 'Ola'
  | 'Porter';

export type ExpenseCategory = 'fuel' | 'food' | 'repair' | 'other';

export type ParsedIntent =
  | { intent: 'log_expense'; category: ExpenseCategory; amount: number; raw: string }
  | { intent: 'log_earning'; amount: number; platform?: PlatformName; raw: string }
  | { intent: 'log_tip'; amount: number; platform?: PlatformName; raw: string }
  | { intent: 'report_delay'; minutes: number; platform?: PlatformName; raw: string }
  | { intent: 'report_wrong_address'; platform?: PlatformName; raw: string }
  | { intent: 'query_net_today'; raw: string }
  | { intent: 'query_best_app'; raw: string }
  | { intent: 'confirm_yes'; raw: string }
  | { intent: 'confirm_no'; raw: string }
  | { intent: 'cancel'; raw: string }
  | { intent: 'emergency'; raw: string }
  | {
      intent: 'unknown';
      reason: 'empty' | 'low_confidence' | 'missing_amount' | 'missing_minutes' | 'unrecognized';
      raw: string;
    };

export type EntryKind = 'earning' | 'tip' | 'expense' | 'dispute';

export type DisputeType = 'delay' | 'wrong_address';

export interface RiderEntry {
  id: string;
  kind: EntryKind;
  timestamp: string; // ISO string
  amount?: number;
  category?: ExpenseCategory;
  platform?: PlatformName;
  disputeType?: DisputeType;
  minutes?: number;
  gps?: string;
  complaintDraft?: string;
  transcript: string;
}

export interface RiderSettings {
  language: LanguageCode;
  voiceReplies: boolean;
  shiftHoursToday: number;
}
