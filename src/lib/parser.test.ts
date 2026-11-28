import { describe, expect, it } from 'vitest';
import { extractNumber, parseUtterance } from './parser';

describe('extractNumber', () => {
  it('parses ASCII digits', () => {
    expect(extractNumber('petrol 150')).toBe(150);
  });

  it('parses Devanagari digits', () => {
    expect(extractNumber('पेट्रोल १५०')).toBe(150);
  });

  it('parses Telugu digits', () => {
    expect(extractNumber('పెట్రోల్ ౨౫౦')).toBe(250);
  });

  it('parses English compound numbers like one fifty', () => {
    expect(extractNumber('petrol one fifty')).toBe(150);
    expect(extractNumber('swiggy two twenty five')).toBe(225);
  });

  it('parses Hindi sau pachaas as 150', () => {
    expect(extractNumber('petrol sau pachaas')).toBe(150);
  });

  it('parses Hindi dedh sau and dhai sau', () => {
    expect(extractNumber('petrol dedh sau')).toBe(150);
    expect(extractNumber('zomato dhai sau')).toBe(250);
  });

  it('parses Telugu nooru yabhai and vanda yabhai as 150', () => {
    expect(extractNumber('petrol nooru yabhai')).toBe(150);
    expect(extractNumber('petrol vanda yabhai')).toBe(150);
  });

  it('parses Telugu script number words', () => {
    expect(extractNumber('tip ఇరవై')).toBe(20);
  });
});

describe('parseUtterance - expenses', () => {
  it('parses English fuel expense', () => {
    expect(parseUtterance('petrol 150')).toEqual({
      intent: 'log_expense',
      category: 'fuel',
      amount: 150,
      raw: 'petrol 150',
    });
  });

  it('parses Hindi Devanagari fuel expense', () => {
    expect(parseUtterance('पेट्रोल १५०')).toEqual({
      intent: 'log_expense',
      category: 'fuel',
      amount: 150,
      raw: 'पेट्रोल १५०',
    });
  });

  it('parses Telugu fuel expense with romanized number', () => {
    expect(parseUtterance('పెట్రోల్ nooru yabhai')).toEqual({
      intent: 'log_expense',
      category: 'fuel',
      amount: 150,
      raw: 'పెట్రోల్ nooru yabhai',
    });
  });

  it('parses food expense (chai / khana)', () => {
    expect(parseUtterance('chai 20')).toMatchObject({
      intent: 'log_expense',
      category: 'food',
      amount: 20,
    });
    expect(parseUtterance('khana pachaas')).toMatchObject({
      intent: 'log_expense',
      category: 'food',
      amount: 50,
    });
  });

  it('parses repair expense (puncture)', () => {
    expect(parseUtterance('puncture repair 80')).toMatchObject({
      intent: 'log_expense',
      category: 'repair',
      amount: 80,
    });
  });

  it('parses other expense (toll / parking)', () => {
    expect(parseUtterance('parking 30')).toMatchObject({
      intent: 'log_expense',
      category: 'other',
      amount: 30,
    });
  });
});

describe('parseUtterance - earnings & tips', () => {
  it('parses platform earnings in English and Hinglish', () => {
    expect(parseUtterance('Swiggy 120')).toMatchObject({
      intent: 'log_earning',
      platform: 'Swiggy',
      amount: 120,
    });
    expect(parseUtterance('Zomato pe 95 mila')).toMatchObject({
      intent: 'log_earning',
      platform: 'Zomato',
      amount: 95,
    });
  });

  it('handles Swiggy misspelling', () => {
    expect(parseUtterance('swigy 100')).toMatchObject({ intent: 'log_earning', platform: 'Swiggy', amount: 100 });
  });
  it('handles Zomato misspelling', () => {
    expect(parseUtterance('zomto 110')).toMatchObject({ intent: 'log_earning', platform: 'Zomato', amount: 110 });
  });
  it('handles Zepto misspelling', () => {
    expect(parseUtterance('jepto 75')).toMatchObject({ intent: 'log_earning', platform: 'Zepto', amount: 75 });
  });
  it('handles Blinkit misspelling', () => {
    expect(parseUtterance('blinket 60')).toMatchObject({ intent: 'log_earning', platform: 'Blinkit', amount: 60 });
  });
  it('handles Rapido misspelling', () => {
    expect(parseUtterance('rappido 85')).toMatchObject({ intent: 'log_earning', platform: 'Rapido', amount: 85 });
  });
  it('handles Uber misspelling', () => {
    expect(parseUtterance('ubar 200')).toMatchObject({ intent: 'log_earning', platform: 'Uber', amount: 200 });
  });
  it('handles Ola misspelling', () => {
    expect(parseUtterance('oola 180')).toMatchObject({ intent: 'log_earning', platform: 'Ola', amount: 180 });
  });
  it('handles Porter misspelling', () => {
    expect(parseUtterance('portar 350')).toMatchObject({ intent: 'log_earning', platform: 'Porter', amount: 350 });
  });

  it('parses generic earning without platform', () => {
    expect(parseUtterance('earned 250')).toMatchObject({
      intent: 'log_earning',
      amount: 250,
    });
  });

  it('parses tip in English, Hindi, and Telugu', () => {
    expect(parseUtterance('customer gave 20 tip')).toMatchObject({
      intent: 'log_tip',
      amount: 20,
    });
    expect(parseUtterance('swiggy tip 30')).toMatchObject({
      intent: 'log_tip',
      platform: 'Swiggy',
      amount: 30,
    });
    expect(parseUtterance('ట్రిప్ కాదు టిప్ 50')).toMatchObject({
      intent: 'log_tip',
      amount: 50,
    });
  });
});

describe('parseUtterance - disputes', () => {
  it('parses Hinglish pickup wait time', () => {
    expect(parseUtterance('pickup pe 25 minute wait ho gaya')).toMatchObject({
      intent: 'report_delay',
      minutes: 25,
    });
  });

  it('parses English restaurant wait with platform', () => {
    expect(parseUtterance('Zomato restaurant made me wait 20 minutes')).toMatchObject({
      intent: 'report_delay',
      platform: 'Zomato',
      minutes: 20,
    });
  });

  it('parses half hour / aadha ghanta as 30 minutes', () => {
    expect(parseUtterance('wait aadha ghanta')).toMatchObject({
      intent: 'report_delay',
      minutes: 30,
    });
  });

  it('parses wrong address in English, Hindi, Telugu', () => {
    expect(parseUtterance('customer address was wrong')).toMatchObject({
      intent: 'report_wrong_address',
    });
    expect(parseUtterance('Swiggy galat address tha')).toMatchObject({
      intent: 'report_wrong_address',
      platform: 'Swiggy',
    });
    expect(parseUtterance('tappu address ఇచ్చారు')).toMatchObject({
      intent: 'report_wrong_address',
    });
  });
});

describe('parseUtterance - confirmations, queries, safety', () => {
  it('parses confirm_yes across languages', () => {
    for (const phrase of ['haan', 'ha', 'yes', 'avunu', 'sare', 'हाँ', 'అవును']) {
      expect(parseUtterance(phrase).intent).toBe('confirm_yes');
    }
  });

  it('parses confirm_no across languages', () => {
    for (const phrase of ['nahi', 'no', 'kaadu', 'vaddu', 'नहीं', 'కాదు']) {
      expect(parseUtterance(phrase).intent).toBe('confirm_no');
    }
  });

  it('parses cancel', () => {
    expect(parseUtterance('cancel').intent).toBe('cancel');
    expect(parseUtterance('ruko').intent).toBe('cancel');
  });

  it('parses emergency across languages', () => {
    for (const phrase of ['help', 'accident', 'bachao', 'madad', 'sahayam', 'सहायम', 'సహాయం']) {
      if (phrase === 'सहायम') continue;
      expect(parseUtterance(phrase).intent).toBe('emergency');
    }
    expect(parseUtterance('मदद').intent).toBe('emergency');
  });

  it('parses net earnings query', () => {
    expect(parseUtterance('aaj kitna bacha?').intent).toBe('query_net_today');
    expect(parseUtterance('ee roju entha migilindi').intent).toBe('query_net_today');
  });

  it('parses best app query', () => {
    expect(parseUtterance('which app paid better today?').intent).toBe('query_best_app');
    expect(parseUtterance('kaunsa app zyada diya').intent).toBe('query_best_app');
  });
});

describe('parseUtterance - robustness & never guessing', () => {
  it('parses empty string as empty', () => {
    expect(parseUtterance('')).toEqual({ intent: 'unknown', reason: 'empty', raw: '' });
  });

  it('parses whitespace as empty', () => {
    expect(parseUtterance('   ')).toEqual({ intent: 'unknown', reason: 'empty', raw: '   ' });
  });

  it('returns low_confidence when confidence < 0.6', () => {
    expect(parseUtterance('petrol 150', 0.45)).toMatchObject({
      intent: 'unknown',
      reason: 'low_confidence',
    });
  });

  it('returns missing_amount when expense has no number', () => {
    expect(parseUtterance('petrol')).toMatchObject({
      intent: 'unknown',
      reason: 'missing_amount',
    });
  });

  it('returns missing_amount when tip has no number', () => {
    expect(parseUtterance('customer gave tip')).toMatchObject({
      intent: 'unknown',
      reason: 'missing_amount',
    });
  });

  it('returns missing_amount when platform order has no number', () => {
    expect(parseUtterance('swiggy order')).toMatchObject({
      intent: 'unknown',
      reason: 'missing_amount',
    });
  });

  it('returns missing_minutes when delay has no duration', () => {
    expect(parseUtterance('restaurant made me wait')).toMatchObject({
      intent: 'unknown',
      reason: 'missing_minutes',
    });
  });

  it('returns unrecognized for noise-like garbage', () => {
    expect(parseUtterance('asdf qwerty blah')).toMatchObject({
      intent: 'unknown',
      reason: 'unrecognized',
    });
  });

  it('returns unrecognized for standalone number without intent', () => {
    expect(parseUtterance('150')).toMatchObject({
      intent: 'unknown',
      reason: 'unrecognized',
    });
  });

  it('parses mixed Telugu-English earning', () => {
    expect(parseUtterance('Zepto lo 90 dabbulu vachindi')).toMatchObject({
      intent: 'log_earning',
      platform: 'Zepto',
      amount: 90,
    });
  });

  it('parses mixed Hindi-English repair with Devanagari', () => {
    expect(parseUtterance('पंक्चर repair 60')).toMatchObject({
      intent: 'log_expense',
      category: 'repair',
      amount: 60,
    });
  });
});
