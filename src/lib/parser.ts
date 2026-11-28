import type { ExpenseCategory, ParsedIntent, PlatformName } from '../types';

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const TELUGU_DIGITS: Record<string, string> = {
  '౦': '0',
  '౧': '1',
  '౨': '2',
  '౩': '3',
  '౪': '4',
  '౫': '5',
  '౬': '6',
  '౭': '7',
  '౮': '8',
  '౯': '9',
};

/**
 * Multi-language number word lookup table (English, Hindi/Hinglish, Devanagari, Telugu romanized & script).
 */
const NUMBER_WORDS: Record<string, number> = {
  // English 0-19
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  // English tens
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,

  // Hindi romanized
  ek: 1,
  do: 2,
  teen: 3,
  chaar: 4,
  char: 4,
  paanch: 5,
  panch: 5,
  chhe: 6,
  che: 6,
  saat: 7,
  aath: 8,
  ath: 8,
  nau: 9,
  das: 10,
  gyarah: 11,
  barah: 12,
  terah: 13,
  chaudah: 14,
  pandrah: 15,
  solah: 16,
  satrah: 17,
  atharah: 18,
  unnis: 19,
  bees: 20,
  bis: 20,
  ikkees: 21,
  ikkis: 21,
  baees: 22,
  bais: 22,
  teyees: 23,
  teis: 23,
  chaubees: 24,
  chaubis: 24,
  pachchees: 25,
  pachis: 25,
  chhabbees: 26,
  chhabbis: 26,
  sattaees: 27,
  sattais: 27,
  atthaees: 28,
  atthais: 28,
  untees: 29,
  untis: 29,
  tees: 30,
  tis: 30,
  ikattees: 31,
  ikattis: 31,
  battees: 32,
  battis: 32,
  taintees: 33,
  taintis: 33,
  chautees: 34,
  chautis: 34,
  paintees: 35,
  paintis: 35,
  chhattees: 36,
  chhattis: 36,
  saintees: 37,
  saintis: 37,
  adtees: 38,
  adtis: 38,
  untaalis: 39,
  untalis: 39,
  chaalees: 40,
  chalis: 40,
  iktaalis: 41,
  iktalis: 41,
  bayaalis: 42,
  bayalis: 42,
  taintaalis: 43,
  taintalis: 43,
  chawaalis: 44,
  chawalis: 44,
  paintaalis: 45,
  paintalis: 45,
  chhiyaalis: 46,
  chhiyalis: 46,
  saintaalis: 47,
  saintalis: 47,
  adtaalis: 48,
  adtalis: 48,
  unchaas: 49,
  unchas: 49,
  pachaas: 50,
  pachas: 50,
  ikyaawan: 51,
  ikyawan: 51,
  baawan: 52,
  bawan: 52,
  tirpan: 53,
  chauwan: 54,
  pachpan: 55,
  chhappan: 56,
  sattaawan: 57,
  satawan: 57,
  atthaawan: 58,
  athawan: 58,
  unsath: 59,
  unsat: 59,
  saath: 60,
  sath: 60,
  iksath: 61,
  iksat: 61,
  baasath: 62,
  basat: 62,
  tirsath: 63,
  tirsat: 63,
  chausath: 64,
  chausat: 64,
  painsath: 65,
  painsat: 65,
  chiyaasath: 66,
  chhiyasath: 66,
  sadsath: 67,
  sadsat: 67,
  adsath: 68,
  adsat: 68,
  unhattar: 69,
  sattar: 70,
  ikhattar: 71,
  bahattar: 72,
  tihattar: 73,
  chauhattar: 74,
  pachattar: 75,
  chhihattar: 76,
  sathattar: 77,
  athhattar: 78,
  unyaasi: 79,
  unasi: 79,
  assi: 80,
  ikyaasi: 81,
  ikyasi: 81,
  bayaasi: 82,
  bayasi: 82,
  tiraasi: 83,
  tirasi: 83,
  chauraasi: 84,
  chaurasi: 84,
  pachaasi: 85,
  pachasi: 85,
  chiyaasi: 86,
  chhiyasi: 86,
  sataasi: 87,
  satasi: 87,
  atthaasi: 88,
  athasi: 88,
  navaasi: 89,
  nawasi: 89,
  nabbe: 90,
  ikyaanve: 91,
  ikyanve: 91,
  baanve: 92,
  banve: 92,
  tiraanve: 93,
  tiranve: 93,
  chauraanve: 94,
  chauranve: 94,
  panchaanve: 95,
  panchanve: 95,
  chiyaanve: 96,
  chhiyanve: 96,
  sataanve: 97,
  satanve: 97,
  atthaanve: 98,
  athanve: 98,
  ninyaanve: 99,
  ninyanve: 99,
  dedhsau: 150,
  dhaisau: 250,

  // Hindi Devanagari
  'एक': 1,
  'दो': 2,
  'तीन': 3,
  'चार': 4,
  'पांच': 5,
  'पाँच': 5,
  'छह': 6,
  'सात': 7,
  'आठ': 8,
  'नौ': 9,
  'दस': 10,
  'ग्यारह': 11,
  'बारह': 12,
  'तेरह': 13,
  'चौदह': 14,
  'पंद्रह': 15,
  'बीस': 20,
  'पच्चीस': 25,
  'तीस': 30,
  'चालीस': 40,
  'पचास': 50,
  'साठ': 60,
  'सत्तर': 70,
  'अस्सी': 80,
  'नब्बे': 90,

  // Telugu romanized
  okati: 1,
  oka: 1,
  rendu: 2,
  moodu: 3,
  naalugu: 4,
  nalugu: 4,
  aidu: 5,
  aaru: 6,
  edu: 7,
  enimidi: 8,
  tommidi: 9,
  padi: 10,
  padihenu: 15,
  iravai: 20,
  muppai: 30,
  nalabhai: 40,
  yabhai: 50,
  ebhai: 50,
  aravai: 60,
  debbai: 70,
  enabhai: 80,
  tombai: 90,

  // Telugu script
  'ఒకటి': 1,
  'రెండు': 2,
  'మూడు': 3,
  'నాలుగు': 4,
  'ఐదు': 5,
  'ఆరు': 6,
  'ఏడు': 7,
  'ఎనిమిది': 8,
  'తొమ్మిది': 9,
  'పది': 10,
  'పదిహేను': 15,
  'ఇరవై': 20,
  'ముప్పై': 30,
  'నలభై': 40,
  'యాభై': 50,
  'అరవై': 60,
  'డెబ్బై': 70,
  'ఎనభై': 80,
  'తొంభై': 90,
};

const HUNDRED_WORDS = new Set([
  'hundred',
  'sau',
  'सौ',
  'nooru',
  'vanda',
  'vandalu',
  'vandala',
  'నూరు',
  'వంద',
  'వందల',
]);

const THOUSAND_WORDS = new Set([
  'thousand',
  'hazaar',
  'hazar',
  'हजार',
  'हज़ार',
  'veyyi',
  'velu',
  'వెయ్యి',
  'వేలు',
]);

const PLATFORM_ALIASES: Record<PlatformName, string[]> = {
  Swiggy: ['swiggy', 'swigi', 'swigy', 'swiggi', 'स्विगी', 'స్విగ్గీ'],
  Zomato: ['zomato', 'jomato', 'zomatto', 'zomto', 'ज़ोमैटो', 'जोमैटो', 'జొమాటో'],
  Zepto: ['zepto', 'jepto', 'zeptoo', 'जेप्टो', 'జెప్టో'],
  Blinkit: ['blinkit', 'blinket', 'blikit', 'ब्लिंकिट', 'బ్లింకిట్'],
  Rapido: ['rapido', 'rappido', 'रैपिडो', 'రాపిడో'],
  Uber: ['uber', 'ubar', 'उबर', 'ఉబర్'],
  Ola: ['ola', 'oola', 'ओला', 'ఓలా'],
  Porter: ['porter', 'portar', 'पोर्टर', 'పోర్టర్'],
};

const EMERGENCY_KEYWORDS = [
  'help',
  'accident',
  'sos',
  'bachao',
  'madad',
  'crash',
  'gir gaya',
  'chot',
  'बचाओ',
  'मदद',
  'एक्सीडेंट',
  'sahayam',
  'pramadam',
  'కాపాడండి',
  'సహాయం',
  'యాక్సిడెంట్',
];

const CONFIRM_YES_KEYWORDS = [
  'haan',
  'ha',
  'han',
  'yes',
  'yeah',
  'yep',
  'ok',
  'okay',
  'correct',
  'right',
  'save',
  'avunu',
  'aunu',
  'sare',
  'sari',
  'theek hai',
  'thik hai',
  'theek',
  'sahi',
  'हाँ',
  'हां',
  'सही',
  'ठीक',
  'అవును',
  'సరే',
];

const CONFIRM_NO_KEYWORDS = [
  'nahi',
  'nahin',
  'na',
  'no',
  'nope',
  'wrong',
  'galat',
  'kaadu',
  'kadu',
  'vaddu',
  'oddu',
  'mat',
  'discard',
  'नहीं',
  'गलत',
  'కాదు',
  'వద్దు',
];

const CANCEL_KEYWORDS = [
  'cancel',
  'stop',
  'ruko',
  'band karo',
  'aapu',
  'रद्द',
  'रुको',
  'ఆపు',
  'క్యాన్సిల్',
];

const QUERY_NET_PHRASES = [
  'kitna bacha',
  'aaj kitna',
  'net earnings',
  'how much',
  'today earnings',
  'total today',
  'baki kitna',
  'kamai',
  'entha migilindi',
  'ee roju entha',
  'आज कितना बचा',
  'ఈ రోజు ఎంత',
];

const QUERY_BEST_APP_PHRASES = [
  'which app',
  'best app',
  'paid better',
  'kaunsa app',
  'konsa app',
  'kis app',
  'zyada diya',
  'ye app',
  'edi ekkuva',
  'better today',
  'कौन सा ऐप',
  'ఏ యాప్',
];

const WRONG_ADDRESS_PHRASES = [
  'wrong address',
  'galat address',
  'galat pata',
  'address galat',
  'address wrong',
  'location wrong',
  'galat location',
  'pin wrong',
  'tappu address',
  'address tappu',
  'wrong location',
  'गलत पता',
  'गलत एड्रेस',
  'తప్పు అడ్రస్',
];

const DELAY_KEYWORDS = [
  'wait',
  'waiting',
  'waited',
  'waits',
  'delay',
  'delayed',
  'ruka',
  'rukna',
  'intezar',
  'vechi',
  'aagalsi',
  'इंतजार',
  'ఆలస్యం',
];

const WEAK_DELAY_KEYWORDS = ['late', 'लेट'];
const TIME_UNIT =
  /(min|mins|minutes?|minit|hours?|hrs?|ghanta|ghante|ganta|मिनट|घंटे|घंटा|నిమిషం|నిమిషాలు|గంట)/;

const TIP_KEYWORDS = ['tip', 'tips', 'baksheesh', 'bakshish', 'टिप', 'టిప్'];

const EXPENSE_CATEGORY_KEYWORDS: Array<{ category: ExpenseCategory; keywords: string[] }> = [
  {
    category: 'fuel',
    keywords: ['petrol', 'fuel', 'diesel', 'cng', 'gas', 'tel', 'पेट्रोल', 'डीजल', 'పెట్రోల్'],
  },
  {
    category: 'food',
    keywords: [
      'food',
      'khana',
      'chai',
      'tea',
      'coffee',
      'nashta',
      'lunch',
      'dinner',
      'breakfast',
      'pani',
      'water',
      'खाना',
      'चाय',
      'नाश्ता',
      'భోజనం',
      'టీ',
      'టిఫిన్',
    ],
  },
  {
    category: 'repair',
    keywords: [
      'repair',
      'puncture',
      'puncher',
      'service',
      'tyre',
      'tire',
      'brake',
      'mechanic',
      'रिपेयर',
      'पंक्चर',
      'రిపేర్',
      'పంక్చర్',
    ],
  },
  {
    category: 'other',
    keywords: ['expense', 'kharcha', 'kharch', 'toll', 'parking', 'fine', 'challan', 'kharchu', 'खर्च', 'ఖర్చు'],
  },
];

const EARNING_KEYWORDS = [
  'earned',
  'earning',
  'earnings',
  'order',
  'delivery',
  'payout',
  'mila',
  'mile',
  'kamaya',
  'kamaye',
  'aaya',
  'aaye',
  'paid',
  'vachindi',
  'ochindi',
  'dabbulu',
  'कमाया',
  'मिला',
  'వచ్చింది',
];

function normalizeDigits(input: string): string {
  return input.replace(/[०-९౦-౯]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? TELUGU_DIGITS[ch] ?? ch);
}

function normalizeText(input: string): string {
  const withAsciiDigits = normalizeDigits(input.toLowerCase().trim());
  return withAsciiDigits
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/[.,!?;:'"₹$()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

const FUZZY_STOPLIST = new Set(['order', 'orders', 'tomato', 'user', 'over', 'cola']);

export function detectPlatform(normalized: string): PlatformName | undefined {
  const collapsed = normalized.replace(/\s+/g, '');
  if (collapsed.includes('blinkit')) return 'Blinkit';

  const tokens = normalized.split(' ');
  for (const [platform, aliases] of Object.entries(PLATFORM_ALIASES) as Array<[PlatformName, string[]]>) {
    for (const alias of aliases) {
      if (tokens.includes(alias)) return platform;
    }
  }

  // Fuzzy match for Latin tokens >= 4 chars
  for (const token of tokens) {
    if (!/^[a-z]{4,}$/.test(token)) continue;
    if (FUZZY_STOPLIST.has(token)) continue;
    for (const [platform, aliases] of Object.entries(PLATFORM_ALIASES) as Array<[PlatformName, string[]]>) {
      const canonical = aliases[0];
      if (token[0] === canonical[0] && levenshtein(token, canonical) <= 1) {
        return platform;
      }
    }
  }
  return undefined;
}

/**
 * Extracts a positive number from digits or multi-language number words.
 * Supports patterns like:
 * - "150", "₹150"
 * - "one fifty" -> 150, "two fifty" -> 250
 * - "sau pachaas" -> 150, "dedh sau" -> 150, "dhai sau" -> 250
 * - "nooru yabhai" -> 150, "vanda yabhai" -> 150
 * - "do sau" -> 200, "paanch sau" -> 500, "ek hazaar" -> 1000
 */
export function extractNumber(rawOrNormalized: string): number | undefined {
  const normalized = normalizeText(rawOrNormalized);
  // Check explicit phrase shortcuts first
  if (/(dedh\s*sau|डेढ़\s*सौ)/.test(normalized)) return 150;
  if (/(dhai\s*sau|ढाई\s*सौ)/.test(normalized)) return 250;

  // Digit match first
  const digitMatch = normalized.match(/\b(\d+(?:\.\d+)?)\b/);
  if (digitMatch) {
    const val = Math.round(Number(digitMatch[1]));
    if (val > 0 && Number.isFinite(val)) return val;
  }

  const tokens = normalized.split(' ');
  let total = 0;
  let current = 0;
  let found = false;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (
      tok === 'do' &&
      !HUNDRED_WORDS.has(tokens[i + 1] ?? '') &&
      !THOUSAND_WORDS.has(tokens[i + 1] ?? '')
    ) {
      continue;
    }
    if (tok === 'a' && i + 1 < tokens.length && HUNDRED_WORDS.has(tokens[i + 1])) {
      current = 1;
      found = true;
      continue;
    }

    if (tok in NUMBER_WORDS) {
      const val = NUMBER_WORDS[tok];
      found = true;
      // Handle "one fifty" (1 followed by 50 -> 150) or "two twenty" (2 followed by 20 -> 220)
      if (current >= 1 && current <= 9 && val >= 10 && val <= 99) {
        current = current * 100 + val;
      } else {
        current += val;
      }
      continue;
    }

    if (HUNDRED_WORDS.has(tok)) {
      found = true;
      current = (current === 0 ? 1 : current) * 100;
      continue;
    }

    if (THOUSAND_WORDS.has(tok)) {
      found = true;
      total += (current === 0 ? 1 : current) * 1000;
      current = 0;
      continue;
    }

    // Stop accumulating if we hit a non-number word after already finding a number
    if (found) break;
  }

  const result = total + current;
  return found && result > 0 ? result : undefined;
}

const COUNT_UNIT =
  /^(orders?|deliver(?:y|ies)|trips?|km|kms|kilometers?|liters?|litres?|ltr|ltrs|hours?|hrs?|min|mins|minutes?)$/;
const CURRENCY = /^(rs|rupees?|rupaye|rupaiye|rupay|rupayalu|inr)$/;

export function extractAmount(normalized: string): number | undefined {
  const tokens = normalized.split(' ');
  const nums = tokens
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => /^\d+(\.\d+)?$/.test(t));
  if (nums.length) {
    const cur = nums.find(
      ({ i }) => CURRENCY.test(tokens[i - 1] ?? '') || CURRENCY.test(tokens[i + 1] ?? ''),
    );
    const pick = cur ?? nums.find(({ i }) => !COUNT_UNIT.test(tokens[i + 1] ?? ''));
    if (!pick) return undefined;
    const v = Math.round(Number(pick.t));
    return v > 0 ? v : undefined;
  }
  return extractNumber(normalized);
}

export function extractMinutes(normalized: string): number | undefined {
  if (/\b(?:an|one|ek|oka)\s+(?:hour|ghanta|ghante|ganta)\b/.test(normalized)) return 60;
  if (/\bdedh\s+(?:ghanta|ghante)\b/.test(normalized)) return 90;
  if (/\bdhai\s+ghante\b/.test(normalized)) return 150;
  if (/(?:aadha\s*ghanta|ardha\s*ganta|half\s*hour|आधा\s*घंटा)/.test(normalized)) return 30;

  const hourMatch = normalized.match(
    /(\d+)\s*(?:hours?|hrs?|ghanta|ghante|ganta|gantalu|घंटे|घंटा|గంట|గంటలు)/,
  );
  const minMatch = normalized.match(
    /(\d+)\s*(?:min|mins|minutes?|minit|मिनट|నిమిషాలు|నిమిషం)/,
  );
  if (hourMatch || minMatch) {
    const h = hourMatch ? Number(hourMatch[1]) : 0;
    const m = minMatch ? Number(minMatch[1]) : 0;
    const total = h * 60 + m;
    return total > 0 ? total : undefined;
  }

  return extractNumber(normalized);
}

const ADDRESS_WORDS = ['address', 'pata', 'location', 'pin', 'पता', 'एड्रेस', 'అడ్రస్'];
const WRONG_WORDS = ['wrong', 'galat', 'tappu', 'incorrect', 'गलत', 'తప్పు'];

function isWrongAddress(tokens: string[], normalized: string): boolean {
  if (containsPhrase(normalized, WRONG_ADDRESS_PHRASES)) return true;
  const hasAddress = containsKeyword(tokens, normalized, ADDRESS_WORDS);
  const hasWrong = containsKeyword(tokens, normalized, WRONG_WORDS);
  return hasAddress && hasWrong;
}

function containsPhrase(normalized: string, phrases: string[]): boolean {
  return phrases.some((phrase) => normalized.includes(phrase));
}

function containsKeyword(tokens: string[], normalized: string, keywords: string[]): boolean {
  return keywords.some((kw) => {
    if (kw.includes(' ')) return normalized.includes(kw);
    return /^[a-z]+$/.test(kw) ? tokens.includes(kw) : normalized.includes(kw);
  });
}

/**
 * Deterministic voice command parser for Awaaz Rider.
 * Never guesses an amount or duration when missing.
 */
export function parseUtterance(rawInput: string, confidence = 1): ParsedIntent {
  const raw = rawInput.trim();
  if (!raw) {
    return { intent: 'unknown', reason: 'empty', raw: rawInput };
  }

  const normalized = normalizeText(raw);
  if (!normalized) {
    return { intent: 'unknown', reason: 'empty', raw };
  }

  const tokens = normalized.split(' ');

  // 1. Emergency (highest priority, beats low-confidence gate)
  if (containsKeyword(tokens, normalized, EMERGENCY_KEYWORDS)) {
    return { intent: 'emergency', raw };
  }

  // 2. Cancel (beats low-confidence gate)
  if (containsKeyword(tokens, normalized, CANCEL_KEYWORDS)) {
    return { intent: 'cancel', raw };
  }

  if (confidence < 0.6) {
    return { intent: 'unknown', reason: 'low_confidence', raw };
  }

  const platform = detectPlatform(normalized);
  const amount = extractAmount(normalized);

  // 3. Short confirmations (only when no amount/expense/dispute intent is present)
  if (tokens.length <= 3 && amount === undefined && !platform) {
    if (containsKeyword(tokens, normalized, CONFIRM_YES_KEYWORDS)) {
      return { intent: 'confirm_yes', raw };
    }
    if (containsKeyword(tokens, normalized, CONFIRM_NO_KEYWORDS)) {
      return { intent: 'confirm_no', raw };
    }
  }

  // 4. Queries
  if (containsPhrase(normalized, QUERY_NET_PHRASES)) {
    return { intent: 'query_net_today', raw };
  }
  if (containsPhrase(normalized, QUERY_BEST_APP_PHRASES)) {
    return { intent: 'query_best_app', raw };
  }

  // 5. Wrong address dispute
  if (isWrongAddress(tokens, normalized)) {
    return { intent: 'report_wrong_address', platform, raw };
  }

  // 6. Delay dispute
  const hasStrongDelay = containsKeyword(tokens, normalized, DELAY_KEYWORDS);
  const hasWeakDelay =
    containsKeyword(tokens, normalized, WEAK_DELAY_KEYWORDS) && TIME_UNIT.test(normalized);
  if (hasStrongDelay || hasWeakDelay) {
    const minutes = extractMinutes(normalized);
    if (minutes === undefined) {
      return { intent: 'unknown', reason: 'missing_minutes', raw };
    }
    return { intent: 'report_delay', minutes, platform, raw };
  }

  // 7. Tip
  if (containsKeyword(tokens, normalized, TIP_KEYWORDS)) {
    if (amount === undefined) {
      return { intent: 'unknown', reason: 'missing_amount', raw };
    }
    return { intent: 'log_tip', amount, platform, raw };
  }

  // 8. Expense
  for (const { category, keywords } of EXPENSE_CATEGORY_KEYWORDS) {
    if (containsKeyword(tokens, normalized, keywords)) {
      if (amount === undefined) {
        return { intent: 'unknown', reason: 'missing_amount', raw };
      }
      return { intent: 'log_expense', category, amount, raw };
    }
  }

  // 9. Earning (explicit earning keyword OR platform + amount)
  if (containsKeyword(tokens, normalized, EARNING_KEYWORDS) || platform) {
    if (amount === undefined) {
      return { intent: 'unknown', reason: 'missing_amount', raw };
    }
    return { intent: 'log_earning', amount, platform, raw };
  }

  return { intent: 'unknown', reason: 'unrecognized', raw };
}
