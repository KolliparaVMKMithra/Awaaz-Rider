import type { ExpenseCategory, LanguageCode, ParsedIntent, PlatformName } from '../types';

export const LANGUAGE_LABELS: Record<LanguageCode, { name: string; native: string }> = {
  'en-IN': { name: 'English (India)', native: 'English' },
  'hi-IN': { name: 'Hindi', native: 'हिन्दी' },
  'te-IN': { name: 'Telugu', native: 'తెలుగు' },
};

export interface SampleChip {
  label: string;
  utterance: string;
  lang: LanguageCode;
}

export const SAMPLE_CHIPS: Record<LanguageCode, SampleChip[]> = {
  'en-IN': [
    { label: 'Petrol 150', utterance: 'petrol 150', lang: 'en-IN' },
    { label: 'Swiggy 120', utterance: 'Swiggy 120', lang: 'en-IN' },
    { label: 'Tip 20', utterance: 'customer gave 20 tip', lang: 'en-IN' },
    { label: 'Wait 25 min', utterance: 'restaurant made me wait 25 minutes', lang: 'en-IN' },
    { label: 'Wrong address', utterance: 'customer address was wrong', lang: 'en-IN' },
    { label: 'Best app?', utterance: 'which app paid better today?', lang: 'en-IN' },
  ],
  'hi-IN': [
    { label: 'पेट्रोल 150', utterance: 'petrol 150', lang: 'hi-IN' },
    { label: 'स्विगी 140', utterance: 'Swiggy pe 140 mila', lang: 'hi-IN' },
    { label: '25 मिनट वेट', utterance: 'pickup pe 25 minute wait ho gaya', lang: 'hi-IN' },
    { label: 'गलत पता', utterance: 'galat address tha', lang: 'hi-IN' },
    { label: 'आज कितना बचा?', utterance: 'aaj kitna bacha?', lang: 'hi-IN' },
  ],
  'te-IN': [
    { label: 'పెట్రోల్ 150', utterance: 'petrol nooru yabhai', lang: 'te-IN' },
    { label: 'జెప్టో 90', utterance: 'Zepto lo 90 dabbulu vachindi', lang: 'te-IN' },
    { label: 'టిప్ 30', utterance: 'tip 30', lang: 'te-IN' },
    { label: 'తప్పు అడ్రస్', utterance: 'tappu address', lang: 'te-IN' },
    { label: 'ఈ రోజు ఎంత?', utterance: 'ee roju entha migilindi', lang: 'te-IN' },
  ],
};

const CATEGORY_LABELS: Record<ExpenseCategory, Record<LanguageCode, string>> = {
  fuel: { 'en-IN': 'Petrol', 'hi-IN': 'पेट्रोल', 'te-IN': 'పెట్రోల్' },
  food: { 'en-IN': 'Food', 'hi-IN': 'खाना', 'te-IN': 'భోజనం' },
  repair: { 'en-IN': 'Repair', 'hi-IN': 'रिपेयर', 'te-IN': 'రిపేర్' },
  other: { 'en-IN': 'Expense', 'hi-IN': 'खर्च', 'te-IN': 'ఖర్చు' },
};

export function formatConfirmationPrompt(intent: ParsedIntent, lang: LanguageCode): string {
  switch (intent.intent) {
    case 'log_expense': {
      const cat = CATEGORY_LABELS[intent.category][lang];
      if (lang === 'hi-IN') return `${cat} ${intent.amount} रुपये, सही है?`;
      if (lang === 'te-IN') return `${cat} ${intent.amount} రూపాయలు, సరైనదేనా?`;
      return `${cat} ${intent.amount} rupees, correct?`;
    }
    case 'log_earning': {
      const app = intent.platform ? `${intent.platform} ` : '';
      if (lang === 'hi-IN') return `${app}कमाई ${intent.amount} रुपये, सही है?`;
      if (lang === 'te-IN') return `${app}సంపాదన ${intent.amount} రూపాయలు, సరైనదేనా?`;
      return `${app}earning ${intent.amount} rupees, correct?`;
    }
    case 'log_tip': {
      const app = intent.platform ? `${intent.platform} ` : '';
      if (lang === 'hi-IN') return `${app}टिप ${intent.amount} रुपये, सही है?`;
      if (lang === 'te-IN') return `${app}టిప్ ${intent.amount} రూపాయలు, సరైనదేనా?`;
      return `${app}tip ${intent.amount} rupees, correct?`;
    }
    case 'report_delay': {
      const app = intent.platform ? `${intent.platform} ` : '';
      if (lang === 'hi-IN') return `${app}${intent.minutes} मिनट इंतज़ार रिपोर्ट सेव करें?`;
      if (lang === 'te-IN') return `${app}${intent.minutes} నిమిషాలు ఆలస్యం రిపోర్ట్ సేవ్ చేయాలా?`;
      return `${app}wait ${intent.minutes} minutes. Save dispute report?`;
    }
    case 'report_wrong_address': {
      const app = intent.platform ? `${intent.platform} ` : '';
      if (lang === 'hi-IN') return `${app}गलत पता रिपोर्ट सेव करें?`;
      if (lang === 'te-IN') return `${app}తప్పు అడ్రస్ రిపోర్ట్ సేవ్ చేయాలా?`;
      return `${app}wrong address report. Save?`;
    }
    default:
      return '';
  }
}

export function getRetryMessage(lang: LanguageCode): string {
  if (lang === 'hi-IN') return 'माफ़ कीजिए, समझ नहीं आया। फिर से बोलें।';
  if (lang === 'te-IN') return 'క్షమించండి, అర్థం కాలేదు. మళ్ళీ చెప్పండి.';
  return "Sorry, didn't catch that. Say it again.";
}

export function getSavedMessage(lang: LanguageCode): string {
  if (lang === 'hi-IN') return 'सेव हो गया।';
  if (lang === 'te-IN') return 'సేవ్ అయింది.';
  return 'Saved.';
}

export function getDiscardedMessage(lang: LanguageCode): string {
  if (lang === 'hi-IN') return 'रद्द किया गया। फिर से बोलें।';
  if (lang === 'te-IN') return 'రద్దు చేయబడింది. మళ్ళీ ప్రయత్నించండి.';
  return 'Discarded. Try again.';
}

export function getSimulatedGps(): string {
  // Realistic Hyderabad/Bengaluru delivery corridor coordinates with slight jitter
  const lat = (17.4401 + (Math.random() - 0.5) * 0.02).toFixed(4);
  const lng = (78.3489 + (Math.random() - 0.5) * 0.02).toFixed(4);
  return `${lat}° N, ${lng}° E`;
}

export function generateComplaintDraft(params: {
  disputeType: 'delay' | 'wrong_address';
  platform?: PlatformName;
  minutes?: number;
  timestamp: string;
  gps: string;
}): string {
  const app = params.platform ?? 'Delivery Partner';
  const timeStr = new Date(params.timestamp).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  if (params.disputeType === 'delay') {
    return (
      `Subject: Pickup Wait Time Dispute (${app})\n` +
      `Time: ${timeStr}\n` +
      `Location (GPS): ${params.gps}\n\n` +
      `Hello Support Team,\n` +
      `I arrived on time at the pickup location, but the order was delayed by ${params.minutes ?? 15} minutes. ` +
      `Please waive any late-delivery penalty and credit the applicable wait-time compensation.\n\n` +
      `Thank you.`
    );
  }

  return (
    `Subject: Wrong Customer Address Report (${app})\n` +
    `Time: ${timeStr}\n` +
    `Location (GPS): ${params.gps}\n\n` +
    `Hello Support Team,\n` +
    `The customer's pinned delivery address was incorrect/unreachable at the recorded GPS location. ` +
    `Please mark this order accordingly and ensure no rider penalty is applied.\n\n` +
    `Thank you.`
  );
}
