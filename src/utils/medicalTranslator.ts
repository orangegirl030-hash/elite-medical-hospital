// Real-time Medical Bilingual Interpreter (Arabic ⇄ English)
// High-speed, zero-latency dictionary and pattern translator for Telemedicine consultations.

export interface TranslationResult {
  original: string;
  translated: string;
  sourceLang: 'ar' | 'en';
  targetLang: 'ar' | 'en';
}

export interface QuickPhrase {
  id: string;
  categoryAr: string;
  categoryEn: string;
  textAr: string;
  textEn: string;
}

export const QUICK_MEDICAL_PHRASES: QuickPhrase[] = [
  // Greetings & Check-in
  {
    id: 'p1',
    categoryAr: 'التحية والمقدمة',
    categoryEn: 'Greetings & Check-in',
    textAr: 'مرحباً دكتور، أشكرك على وقتك في هذه الاستشارة.',
    textEn: 'Hello Doctor, thank you for your time in this consultation.',
  },
  {
    id: 'p2',
    categoryAr: 'التحية والمقدمة',
    categoryEn: 'Greetings & Check-in',
    textAr: 'أهلاً بك، أنا أسمعك وأراك بوضوح. كيف تشعر اليوم؟',
    textEn: 'Welcome, I can hear and see you clearly. How are you feeling today?',
  },

  // Symptoms & Pain
  {
    id: 'p3',
    categoryAr: 'الأعراض والألم',
    categoryEn: 'Symptoms & Pain',
    textAr: 'أشعر بألم وضغط في الصدر مع ضيق خفيف في التنفس.',
    textEn: 'I feel chest pain and pressure with slight shortness of breath.',
  },
  {
    id: 'p4',
    categoryAr: 'الأعراض والألم',
    categoryEn: 'Symptoms & Pain',
    textAr: 'الألم مستمر منذ يومين ويزداد تدريجياً في المساء.',
    textEn: 'The pain has been persistent for two days and worsens in the evening.',
  },
  {
    id: 'p5',
    categoryAr: 'الأعراض والألم',
    categoryEn: 'Symptoms & Pain',
    textAr: 'أعاني من صداع شديد ودوخة مستمرة منذ الصباح.',
    textEn: 'I have a severe headache and constant dizziness since morning.',
  },
  {
    id: 'p6',
    categoryAr: 'الأعراض والألم',
    categoryEn: 'Symptoms & Pain',
    textAr: 'على مقياس من 1 إلى 10، ما هي شدة الألم التي تشعر بها؟',
    textEn: 'On a scale from 1 to 10, how would you rate your pain intensity?',
  },

  // Medical History & Medications
  {
    id: 'p7',
    categoryAr: 'الأدوية والتاريخ المرضي',
    categoryEn: 'Medications & History',
    textAr: 'هل تتناول أي أدوية منتظمة أو لديك حساسية من البنسلين؟',
    textEn: 'Are you taking regular medications, or do you have any penicillin allergy?',
  },
  {
    id: 'p8',
    categoryAr: 'الأدوية والتاريخ المرضي',
    categoryEn: 'Medications & History',
    textAr: 'أتناول علاج الضغط بانتظام، وقراءاتي اليوم 130 على 85.',
    textEn: 'I take blood pressure medication regularly; my reading today was 130 over 85.',
  },
  {
    id: 'p9',
    categoryAr: 'الأدوية والتاريخ المرضي',
    categoryEn: 'Medications & History',
    textAr: 'ليس لدي أي حساسية دوائية معروفة حتى الآن.',
    textEn: 'I do not have any known drug allergies to date.',
  },

  // Clinical Instructions & Follow-up
  {
    id: 'p10',
    categoryAr: 'التعليمات والمتابعة',
    categoryEn: 'Instructions & Follow-up',
    textAr: 'سأرسل لك وصفة طبية إلكترونية فوراً في بوابتك الإلكترونية.',
    textEn: 'I will issue an electronic e-prescription directly to your patient portal.',
  },
  {
    id: 'p11',
    categoryAr: 'التعليمات والمتابعة',
    categoryEn: 'Instructions & Follow-up',
    textAr: 'يُفضل إجراء فحص مخبري ومراجعتي خلال أسبوع لمتابعة التحسن.',
    textEn: 'I recommend routine lab testing and a follow-up review within one week.',
  },
  {
    id: 'p12',
    categoryAr: 'التعليمات والمتابعة',
    categoryEn: 'Instructions & Follow-up',
    textAr: 'في حال تفاقمت الأعراض أو اشتد الألم، يرجى التوجه فوراً لقسم الطوارئ.',
    textEn: 'If symptoms escalate or pain worsens, please proceed directly to the Emergency Room.',
  },
];

// Bidirectional exact phrases lookup
const EXACT_AR_TO_EN = new Map<string, string>();
const EXACT_EN_TO_AR = new Map<string, string>();

QUICK_MEDICAL_PHRASES.forEach((p) => {
  EXACT_AR_TO_EN.set(p.textAr.trim().toLowerCase(), p.textEn);
  EXACT_EN_TO_AR.set(p.textEn.trim().toLowerCase(), p.textAr);
});

// Common Medical Terms Dictionary
const VOCAB_AR_TO_EN: [RegExp, string][] = [
  [/مرحباً|أهلاً|السلام عليكم/gi, 'Hello'],
  [/دكتور|طبيب|استشاري/gi, 'Doctor'],
  [/أشكرك|شكراً/gi, 'Thank you'],
  [/ألم|وجع/gi, 'pain'],
  [/شديد|حاد/gi, 'severe'],
  [/خفيف|بسيط/gi, 'mild'],
  [/في الصدر|بالصدر/gi, 'in the chest'],
  [/في البطن|بالمعدة/gi, 'in the abdomen'],
  [/في الرأس|صداع/gi, 'headache'],
  [/في الحلق|بالحلق/gi, 'in the throat'],
  [/في الظهر|بالظهر/gi, 'in the back'],
  [/في الركبة|بالمفصل/gi, 'in the joint'],
  [/ضيق تنفس|صعوبة بالتنفس/gi, 'shortness of breath'],
  [/حرارة|حمى/gi, 'fever'],
  [/سعال|كحة/gi, 'cough'],
  [/دوخة|دوار/gi, 'dizziness'],
  [/غثيان|استفراغ/gi, 'nausea'],
  [/ضغط الدم/gi, 'blood pressure'],
  [/السكر|السكري/gi, 'blood sugar'],
  [/نبض|القلب/gi, 'heart rate'],
  [/حساسية/gi, 'allergy'],
  [/دواء|علاج|أدوية/gi, 'medication'],
  [/وصفة طبية/gi, 'prescription'],
  [/فحص دم|تحليل دم/gi, 'blood test'],
  [/أشعة|سونار/gi, 'radiology scan'],
  [/طوارئ/gi, 'emergency'],
  [/مستشفى/gi, 'hospital'],
  [/منذ يومين/gi, 'for two days'],
  [/منذ أسبوع/gi, 'for a week'],
  [/منذ الصباح/gi, 'since morning'],
  [/نعم|أجل/gi, 'yes'],
  [/لا/gi, 'no'],
  [/واضح|مفهوم/gi, 'clear'],
  [/تحسن|أفضل/gi, 'better'],
  [/أسوأ/gi, 'worse'],
];

const VOCAB_EN_TO_AR: [RegExp, string][] = [
  [/\b(hello|hi|welcome)\b/gi, 'مرحباً'],
  [/\bdoctor\b/gi, 'دكتور'],
  [/\bthank you|thanks\b/gi, 'شكراً لك'],
  [/\b(chest pain)\b/gi, 'ألم في الصدر'],
  [/\b(shortness of breath|difficulty breathing)\b/gi, 'ضيق في التنفس'],
  [/\bheadache\b/gi, 'صداع'],
  [/\bdizziness|dizzy\b/gi, 'دوخة'],
  [/\bfever|temperature\b/gi, 'حمى / حرارة'],
  [/\bcough\b/gi, 'سعال'],
  [/\bnausea\b/gi, 'غثيان'],
  [/\bpain\b/gi, 'ألم'],
  [/\bsevere\b/gi, 'شديد'],
  [/\bmild\b/gi, 'خفيف'],
  [/\bblood pressure\b/gi, 'ضغط الدم'],
  [/\bblood sugar|glucose\b/gi, 'سكر الدم'],
  [/\bheart rate|pulse\b/gi, 'نبض القلب'],
  [/\ballergy|allergies\b/gi, 'حساسية'],
  [/\bmedication|medicine|drugs\b/gi, 'أدوية / علاج'],
  [/\bprescription\b/gi, 'وصفة طبية'],
  [/\bblood test|lab\b/gi, 'تحليل دم / مختبر'],
  [/\bradiology|x-ray|scan\b/gi, 'أشعة'],
  [/\bemergency room|er\b/gi, 'قسم الطوارئ'],
  [/\bhospital\b/gi, 'المستشفى'],
  [/\byes\b/gi, 'نعم'],
  [/\bno\b/gi, 'لا'],
  [/\bclear\b/gi, 'واضح'],
  [/\bhow are you feeling\b/gi, 'كيف تشعر؟'],
  [/\bscale from 1 to 10\b/gi, 'مقياس من 1 إلى 10'],
];

/**
 * Instant Medical Translator between Arabic and English.
 * Fallback-resilient, offline-safe, and medical-context aware.
 */
export function translateMedicalText(
  text: string,
  direction: 'ar_to_en' | 'en_to_ar'
): string {
  const trimmed = text.trim();
  if (!trimmed) return '';

  const lower = trimmed.toLowerCase();

  // 1. Check Exact Match in Quick Phrase Book
  if (direction === 'ar_to_en') {
    const exact = EXACT_AR_TO_EN.get(lower);
    if (exact) return exact;
  } else {
    const exact = EXACT_EN_TO_AR.get(lower);
    if (exact) return exact;
  }

  // 2. Pattern and Vocabulary Translation
  let result = trimmed;
  if (direction === 'ar_to_en') {
    // Check key symptom / greeting combinations
    if (result.includes('ألم') && result.includes('صدر')) {
      return 'I have chest pain and need clinical evaluation.';
    }
    if (result.includes('صداع') && result.includes('دوخة')) {
      return 'I am experiencing a severe headache accompanied by dizziness.';
    }
    if (result.includes('ضغط') && result.includes('عالي')) {
      return 'My blood pressure reading is high today.';
    }
    if (result.includes('سكر') && result.includes('مرتفع')) {
      return 'My blood glucose level is elevated.';
    }
    if (result.includes('حساسية') && result.includes('بنسلين')) {
      return 'I have a known penicillin allergy.';
    }
    if (result.includes('وصفة') || result.includes('علاج')) {
      return 'Can you please review my prescription medication?';
    }

    // Token substitutions
    for (const [regex, replacement] of VOCAB_AR_TO_EN) {
      result = result.replace(regex, replacement);
    }
  } else {
    // English to Arabic patterns
    if (lower.includes('chest pain') || lower.includes('chest pressure')) {
      return 'أشعر بألم وضغط في منطقة الصدر.';
    }
    if (lower.includes('shortness of breath') || lower.includes('breathless')) {
      return 'أعاني من صعوبة وضيق في التنفس.';
    }
    if (lower.includes('headache') && lower.includes('dizzy')) {
      return 'لدي صداع حاد وشعور مستمر بالدوار.';
    }
    if (lower.includes('blood pressure')) {
      return 'أود فحص ومتابعة قراءات ضغط الدم.';
    }
    if (lower.includes('prescription')) {
      return 'سأرسل لك الوصفة الطبية المعتمدة إلكترونياً.';
    }
    if (lower.includes('emergency')) {
      return 'يرجى التوجه فوراً لأقرب قسم طوارئ في المستشفى.';
    }

    for (const [regex, replacement] of VOCAB_EN_TO_AR) {
      result = result.replace(regex, replacement);
    }
  }

  return result;
}
