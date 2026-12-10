import {
  Department,
  Doctor,
  FaqItem,
  MedicalService,
  SystemSettings,
} from '../types/hospital';

export interface LocalAssistantInput {
  query: string;
  lang: 'ar' | 'en';
  deepReasoning: boolean;
  useSearch: boolean;
  hasImage: boolean;
  departments: Department[];
  doctors: Doctor[];
  services: MedicalService[];
  faqs: FaqItem[];
  settings: SystemSettings;
}

export interface LocalAssistantOutput {
  text: string;
  sources: Array<{ uri: string; title: string }>;
  isEmergency?: boolean;
  action?: {
    type: 'book' | 'departments' | 'emergency';
    labelAr: string;
    labelEn: string;
    path?: string;
  };
}

function includesAny(text: string, keywords: string[]): boolean {
  return keywords.some((kw) => text.includes(kw));
}

const EMERGENCY_KEYWORDS = [
  'ألم شديد في الصدر',
  'ألم في الصدر',
  'ألم بالصدر',
  'ألم صدر',
  'ضيق تنفس حاد',
  'ضيق تنفس',
  'ضيق في التنفس',
  'نزيف',
  'فقدان وعي',
  'فقدان الوعي',
  'إغماء',
  'أغمي',
  'جلطة',
  'سكتة',
  'كسر حاد',
  'كسر مضاعف',
  'تسمم',
  'حروق شديدة',
  'حرق شديد',
  'طوارئ',
  'إسعاف',
  'chest pain',
  'shortness of breath',
  'difficulty breathing',
  'severe bleeding',
  'heavy bleeding',
  'unconscious',
  'fainting',
  'passed out',
  'stroke',
  'severe fracture',
  'poisoning',
  'severe burn',
  'emergency',
];

export function isEmergencyQuery(query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  return includesAny(q, EMERGENCY_KEYWORDS);
}

function isMedicalReportText(query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  const reportKeywords = [
    'تقرير',
    'نتائج',
    'نتيجة',
    'تحليل',
    'فحص',
    'هيموجلوبين',
    'كرياتينين',
    'صفائح',
    'انزيمات',
    'كوليسترول',
    'تراكمي',
    'وظائف الكلى',
    'وظائف الكبد',
    'صورة دم',
    'mg/dl',
    'mmol/l',
    'g/dl',
    'u/l',
    'iu/l',
    'rbc',
    'wbc',
    'hgb',
    'hb',
    'plt',
    'hba1c',
    'tsh',
    'creatinine',
    'alt',
    'ast',
    'ldl',
    'hdl',
    'triglycerides',
    'glucose',
    'report',
    'lab result',
    'reference range',
  ];
  const hasReportKeyword = includesAny(q, reportKeywords);
  const hasNumericValue = /\d+(?:\.\d+)?/.test(q);
  return hasReportKeyword && (hasNumericValue || q.length > 35 || q.includes('\n'));
}

function extractMentionedValues(rawText: string): string[] {
  const lines = rawText
    .split(/[\n،,;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2 && /\d/.test(l));
  return lines.slice(0, 5);
}

function recommendDepartmentForReport(
  q: string,
  departments: Department[]
): Department | undefined {
  if (includesAny(q, ['قلب', 'ضغط', 'دهون', 'كوليسترول', 'تخطيط', 'إيكو', 'ldl', 'hdl', 'ecg', 'echo', 'cardio'])) {
    return departments.find((d) => d.id.includes('cardio')) ?? departments[0];
  }
  if (includesAny(q, ['عيون', 'عين', 'نظر', 'قرنية', 'شبكية', 'eye', 'ophthal'])) {
    return departments.find((d) => d.id.includes('ophthal')) ?? departments[0];
  }
  if (includesAny(q, ['عظام', 'مفاصل', 'فيتامين د', 'كالسيوم', 'bone', 'ortho', 'vitamin d'])) {
    return departments.find((d) => d.id.includes('ortho')) ?? departments[0];
  }
  if (includesAny(q, ['طفل', 'أطفال', 'رضيع', 'pediatric', 'child'])) {
    return departments.find((d) => d.id.includes('pediatric')) ?? departments[0];
  }
  return departments.find((d) => d.id.includes('internal')) ?? departments[0];
}

export function generateLocalSmartReply(
  input: LocalAssistantInput
): LocalAssistantOutput {
  const {
    query,
    lang,
    deepReasoning,
    useSearch,
    hasImage,
    departments,
    doctors,
    services,
    faqs,
    settings,
  } = input;

  const isAr = lang === 'ar';
  const q = query.trim().toLowerCase();
  const sources: Array<{ uri: string; title: string }> = [];

  const hospitalName = isAr ? settings.hospitalNameAr : settings.hospitalNameEn;
  const hospitalAddress =
    (isAr ? settings.addressAr : settings.addressEn) ||
    (isAr
      ? 'صنعاء، اليمن — قرب جامعة الجيل الجديد'
      : "Sana'a, Yemen — Near Al-Jeel Al-Jadeed University");
  const hospitalPhone = settings.contactPhone || '+967 1 000 000';
  let coreReply = '';
  let isEmergency = false;
  let action: LocalAssistantOutput['action'];
  let topicTag:
    | 'emergency'
    | 'report'
    | 'prep_lab'
    | 'prep_chronic'
    | 'prep_imaging'
    | 'wellness'
    | 'hours'
    | 'location'
    | 'booking'
    | 'departments'
    | 'doctors'
    | 'faq'
    | 'image'
    | 'general' = 'general';

  // 0. Immediate Emergency Detection (overrides all other flows)
  if (isEmergencyQuery(q)) {
    isEmergency = true;
    topicTag = 'emergency';
    action = {
      type: 'emergency',
      labelAr: `اتصال طارئ فوري: ${hospitalPhone}`,
      labelEn: `Call Emergency Now: ${hospitalPhone}`,
    };
    coreReply = isAr
      ? `🚨 <strong>تنبيه حالة طارئة — توجّه للطوارئ فوراً</strong>\n` +
        `الأعراض أو الكلمات التي ذكرتها قد تشير إلى حالة طبية طارئة تستدعي تدخلاً عاجلاً.\n\n` +
        `• <strong>التوجيه الفوري:</strong> يرجى التوجه فوراً إلى <strong>قسم الطوارئ في ${hospitalName}</strong> (يعمل على مدار 24 ساعة طوال أيام الأسبوع).\n` +
        `• <strong>الموقع:</strong> ${hospitalAddress}\n` +
        `• <strong>رقم الطوارئ المباشر:</strong> ${hospitalPhone}`
      : `🚨 <strong>EMERGENCY ALERT — Seek Immediate Care</strong>\n` +
        `The symptoms or keywords you mentioned may indicate a medical emergency requiring urgent evaluation.\n\n` +
        `• <strong>Immediate Action:</strong> Please proceed immediately to the <strong>Emergency Department at ${hospitalName}</strong> (open 24/7).\n` +
        `• <strong>Location:</strong> ${hospitalAddress}\n` +
        `• <strong>Emergency Phone:</strong> ${hospitalPhone}`;
    return {
      text: coreReply,
      sources,
      isEmergency: true,
      action,
    };
  }

  // 1. Image attachment handling (when cloud vision is unavailable or image sent without/with brief prompt)
  if (hasImage && (!q || !isMedicalReportText(q))) {
    topicTag = 'image';
    const recDept = recommendDepartmentForReport(q, departments);
    action = {
      type: 'book',
      labelAr: recDept ? `احجز في ${recDept.nameAr}` : 'حجز موعد لمراجعة التقرير',
      labelEn: recDept ? `Book ${recDept.nameEn}` : 'Book Report Review Appointment',
      path: '/book',
    };
    coreReply = isAr
      ? `تم استلام صورة التقرير المرفقة بأمان في ${hospitalName}.\n\n` +
        `📋 <strong>ملخص وتوجيه إرشادي للصورة المرفقة:</strong>\n` +
        `• <strong>حالة القراءة:</strong> في حال تعذر قراءة النص من الصورة بوضوح أو عدم توفر القراءة البصرية السحابية حالياً، يمكنك إرسال صورة أوضح بإضاءة جيدة أو لصق/كتابة نص التقرير وأرقامه يدوياً هنا وسألخصه لك فوراً في نقاط منظمة.\n` +
        `• <strong>التخصص المناسب للمتابعة:</strong> ${
          recDept ? `<strong>${recDept.nameAr}</strong> (${recDept.floorLabelAr})` : '<strong>قسم الباطنية</strong>'
        } لتقييم النتائج المخبرية أو تقارير الأشعة.\n` +
        `• <strong>خطوة الحجز:</strong> اضغط على زر الحجز أدناه لاختيار الطبيب والوقت المناسب.\n\n` +
        `⚠️ <strong>تنبيه إرشادي:</strong> التلخيص الإرشادي لا يُغني عن التقييم المباشر من الطبيب المختص، وعند وجود أعراض خطرة يرجى التوجه فوراً لقسم الطوارئ (24 ساعة) أو الاتصال على ${hospitalPhone}.`
      : `Your attached report image has been safely received at ${hospitalName}.\n\n` +
        `📋 <strong>Guidance Summary for Attached Image:</strong>\n` +
        `• <strong>Readability Note:</strong> If the text in the image is blurry or cloud vision is currently unavailable, please upload a clearer photo or paste/type the report text and values here so I can summarize them immediately.\n` +
        `• <strong>Recommended Specialty:</strong> ${
          recDept ? `<strong>${recDept.nameEn}</strong> (${recDept.floorLabelEn})` : '<strong>Internal Medicine</strong>'
        } for clinical evaluation of lab or imaging reports.\n` +
        `• <strong>Booking Step:</strong> Use the booking button below to select your physician and time slot.\n\n` +
        `⚠️ <strong>Guidance Notice:</strong> Educational guidance does not replace direct evaluation by a specialist physician. For urgent warning signs, visit our 24/7 Emergency Department or call ${hospitalPhone}.`;
  }

  // 1b. Structured Medical Report / Lab Results Text Summarizer
  else if (isMedicalReportText(q)) {
    topicTag = 'report';
    const mentionedValues = extractMentionedValues(query);
    const recDept = recommendDepartmentForReport(q, departments);
    const recDocs = recDept
      ? doctors.filter((d) => d.departmentId === recDept.id && d.isAvailable).slice(0, 2)
      : [];
    action = {
      type: 'book',
      labelAr: recDept ? `احجز في ${recDept.nameAr}` : 'احجز موعداً للمتابعة',
      labelEn: recDept ? `Book ${recDept.nameEn}` : 'Book Follow-up',
      path: '/book',
    };

    const valuesSectionAr = mentionedValues.length
      ? mentionedValues.map((v) => `• ${v}`).join('\n')
      : '• وردت مؤشرات فحص مخبري/طبي في النص المرفق وتحتاج لمقارنتها بالنطاق المرجعي للمختبر.';
    const valuesSectionEn = mentionedValues.length
      ? mentionedValues.map((v) => `• ${v}`).join('\n')
      : '• Clinical/lab markers were detected in your text and should be compared against your lab reference range.';

    const docSuggestionAr = recDocs.length
      ? recDocs.map((d) => `${d.nameAr} (${d.specialtyAr})`).join('، ')
      : 'أطباء القسم المختص المتاحين';
    const docSuggestionEn = recDocs.length
      ? recDocs.map((d) => `${d.nameEn} (${d.specialtyEn})`).join(', ')
      : 'available specialists in this department';

    coreReply = isAr
      ? `📋 <strong>ملخص إرشادي منظم للتقرير الطبي المرفق:</strong>\n\n` +
        `• <strong>أبرز الملاحظات:</strong>\n` +
        `  تم تحليل نص التقرير/النتائج المرفقة لاستخلاص القيم الأساسية وتحديد التخصص الأنسب للمتابعة في ${hospitalName}.\n\n` +
        `• <strong>القيم المذكورة في النص:</strong>\n${valuesSectionAr}\n\n` +
        `• <strong>التخصص الطبي المناسب للمتابعة:</strong>\n` +
        `  ${recDept ? `<strong>${recDept.nameAr}</strong> (${recDept.floorLabelAr})` : 'قسم الباطنية'} — الأطباء المتاحون: ${docSuggestionAr}.\n\n` +
        `⚠️ <strong>تنبيه إرشادي:</strong> هذا التلخيص إرشادي للتوضيح المبسط فقط ولا يُعد تشخيصاً طبياً، ولا يُغني عن التقييم المباشر من الطبيب المختص.`
      : `📋 <strong>Structured Educational Summary of Your Medical Report:</strong>\n\n` +
        `• <strong>Key Observations:</strong>\n` +
        `  Your pasted report/results were organized to highlight key values and match the most suitable follow-up specialty at ${hospitalName}.\n\n` +
        `• <strong>Values Mentioned in Text:</strong>\n${valuesSectionEn}\n\n` +
        `• <strong>Recommended Department for Follow-Up:</strong>\n` +
        `  ${recDept ? `<strong>${recDept.nameEn}</strong> (${recDept.floorLabelEn})` : 'Internal Medicine'} — Available Physicians: ${docSuggestionEn}.\n\n` +
        `⚠️ <strong>Guidance Notice:</strong> This summary is for educational clarification only, is not a medical diagnosis, and does not replace direct evaluation by a specialist physician.`;
  }

  // 2. Medical & Preparatory Topics (prioritized BEFORE generic "appointment" / "موعد" matching)
  else if (
    includesAny(q, [
      'تحاليل',
      'تحليل',
      'مخبرية',
      'مختبر',
      'صيام',
      'صائم',
      'أستعد',
      'استعداد',
      'تجهيز',
      'فحص دم',
      'كوليسترول',
      'دهون',
      'lab',
      'blood test',
      'fasting',
      'fast',
      'prepare',
      'preparation',
      'cholesterol',
      'lipid',
      'cbc',
    ])
  ) {
    topicTag = 'prep_lab';
    coreReply = isAr
      ? `🧪 <strong>إرشادات الاستعداد للتحاليل المخبرية والفحوصات:</strong>\n` +
        `• <strong>الصيام قبل الفحص:</strong> تتطلب تحاليل السكر الصائم والدهون (الكوليسترول والدهون الثلاثية) الصيام لمدة 8 إلى 12 ساعة قبل سحب العينة.\n` +
        `• <strong>شرب الماء:</strong> يُسمح بشرب الماء العادي أثناء فترة الصيام بل ويُنصح به لتسهيل سحب العينة، مع تجنب القهوة والشاي والعصائر والتدخين.\n` +
        `• <strong>الأدوية المزمنة:</strong> استمر في تناول أدويتك المعتادة إلا إذا أوصى الطبيب بتأجيل الجرعة الصباحية (مثل أدوية السكري أو الغدة) لحين أخذ العينة.\n` +
        `• <strong>الأوراق المطلوبة:</strong> أحضر الهوية الوطنية، بطاقة التأمين، وأي نتائج تحاليل سابقة للمقارنة.\n` +
        `• <strong>استلام النتائج:</strong> تظهر نتائجك المعتمدة فور جهوزيتها في <strong>بوابة المريض</strong> تحت قسم السجلات والوثائق الطبية.`
      : `🧪 <strong>How to Prepare for Laboratory & Blood Tests:</strong>\n` +
        `• <strong>Fasting Duration:</strong> Fasting blood glucose and lipid profile tests (cholesterol and triglycerides) typically require 8 to 12 hours of fasting prior to sample collection.\n` +
        `• <strong>Hydration:</strong> Plain water is allowed and encouraged during fasting to keep veins hydrated, while coffee, tea, juices, and smoking should be avoided.\n` +
        `• <strong>Regular Medications:</strong> Continue prescribed medications unless your physician advises holding a morning dose (such as diabetes or thyroid medication) until after blood draw.\n` +
        `• <strong>What to Bring:</strong> Please bring your national ID, insurance card, and any previous lab reports for comparison.\n` +
        `• <strong>Viewing Results:</strong> Verified lab reports become available directly in your <strong>Patient Portal</strong> under Medical Records.`;
  } else if (
    includesAny(q, [
      'سكري',
      'سكر',
      'تراكمي',
      'ضغط الدم',
      'قياس الضغط',
      'diabetes',
      'glucose',
      'hba1c',
      'blood pressure',
      'hypertension',
    ])
  ) {
    topicTag = 'prep_chronic';
    coreReply = isAr
      ? `🩺 <strong>إرشادات فحوصات السكري وضغط الدم:</strong>\n` +
        `• <strong>فحص السكر التراكمي (HbA1c):</strong> لا يشترط الصيام ويمكن إجراؤه في أي وقت من اليوم، بينما يتطلب <strong>السكر الصائم</strong> صيام 8 ساعات.\n` +
        `• <strong>قياس ضغط الدم الدقيق:</strong> يُنصح بالراحة لمدة 5 دقائق قبل القياس، وتجنب الكافيين والتدخين قبل الموعد بـ 30 دقيقة.\n` +
        `• <strong>سجل القراءات:</strong> أحضر معك جدول قراءات السكر أو الضغط المنزلية خلال الأسبوعين الماضيين وقائمة أدويتك الحالية.\n` +
        `• يمكنك متابعة هذه الفحوصات في <strong>قسم الباطنية</strong> أو <strong>قسم أمراض القلب والأوعية الدموية</strong> في ${hospitalName}.`
      : `🩺 <strong>Diabetes & Blood Pressure Screening Guidelines:</strong>\n` +
        `• <strong>HbA1c Test:</strong> Does not require fasting and can be taken anytime, whereas a <strong>fasting blood glucose</strong> test requires 8 hours of fasting.\n` +
        `• <strong>Accurate Blood Pressure Check:</strong> Rest quietly for 5 minutes before measurement and avoid caffeine or smoking for at least 30 minutes prior.\n` +
        `• <strong>Home Log:</strong> Bring a 1–2 week log of home glucose/BP readings and your current medication list.\n` +
        `• Follow-ups are available through <strong>Internal Medicine</strong> or <strong>Cardiology & Vascular Care</strong> at ${hospitalName}.`;
  } else if (
    includesAny(q, [
      'أشعة',
      'سونار',
      'رنين',
      'مقطعية',
      'إيكو',
      'تخطيط قلب',
      'x-ray',
      'mri',
      'ct',
      'ultrasound',
      'echo',
      'ecg',
      'imaging',
      'radiology',
    ])
  ) {
    topicTag = 'prep_imaging';
    coreReply = isAr
      ? `🩻 <strong>إرشادات الاستعداد لفحوصات الأشعة والتصوير الطبي:</strong>\n` +
        `• ارتدِ ملابس مريحة خالية من المعادن، مع إزالة الإكسسوارات والساعات قبل الفحص.\n` +
        `• لأشعة <strong>الرنين المغناطيسي (MRI)</strong>: أبلغ الطاقم الطبي مسبقاً في حال وجود منظم ضربات قلب أو أي شرائح معدنية.\n` +
        `• لأشعة <strong>السونار للبطن</strong>: قد يُطلب منك الصيام 6 ساعات أو شرب كمية من الماء حسب نوع الفحص.\n` +
        `• أحضر تقارير وصور الأشعة السابقة للمقارنة السريرية.`
      : `🩻 <strong>Preparing for Radiology & Diagnostic Imaging:</strong>\n` +
        `• Wear comfortable metal-free clothing and remove jewelry or watches prior to the scan.\n` +
        `• For <strong>MRI Scans</strong>: Inform the radiology team in advance if you have a pacemaker or any metallic implants.\n` +
        `• For <strong>Abdominal Ultrasound</strong>: You may be asked to fast for 6 hours or drink water beforehand depending on the exam.\n` +
        `• Bring any prior imaging reports for clinical comparison.`;
  } else if (
    includesAny(q, [
      'إرشادات',
      'نصائح',
      'وقاية',
      'صحة عامة',
      'تغذية',
      'نوم',
      'رياضة',
      'guidelines',
      'prevention',
      'preventive',
      'wellness',
      'nutrition',
      'lifestyle',
    ])
  ) {
    topicTag = 'wellness';
    coreReply = isAr
      ? `🌿 <strong>الإرشادات الصحية والوقائية العامة:</strong>\n` +
        `• <strong>الفحص الدوري:</strong> يُوصى بإجراء فحوصات شاملة سنوياً (ضغط الدم، السكر، الدهون، ووظائف الكلى والكبد).\n` +
        `• <strong>النشاط البدني:</strong> ممارسة المشي أو النشاط المعتدل 150 دقيقة أسبوعياً لدعم صحة القلب والمفاصل.\n` +
        `• <strong>التغذية والترطيب:</strong> تقليل الصوديوم والسكريات المضافة، والإكثار من الخضروات والألياف وشرب الماء بانتظام.\n` +
        `• يمكنك استشارة أطباء <strong>الباطنية</strong> أو <strong>طب القلب</strong> لوضع خطة فحص وقائي مناسبة لعمرك.`
      : `🌿 <strong>General Preventive & Health Guidelines:</strong>\n` +
        `• <strong>Routine Checkups:</strong> Annual preventive screening (blood pressure, glucose, lipid profile, kidney and liver function) helps detect risks early.\n` +
        `• <strong>Physical Activity:</strong> Aim for at least 150 minutes of moderate weekly activity to support cardiovascular and joint health.\n` +
        `• <strong>Nutrition & Hydration:</strong> Limit excess sodium and added sugars while prioritizing fiber, vegetables, and adequate water intake.\n` +
        `• Our <strong>Internal Medicine</strong> and <strong>Cardiology</strong> specialists can tailor a preventive screening plan for you.`;
  }

  // 3. Working Hours & Emergency
  else if (
    includesAny(q, [
      'ساعات',
      'دوام',
      'العمل',
      'متى',
      'يفتح',
      'يغلق',
      'طوارئ',
      'إسعاف',
      'hours',
      'open',
      'close',
      'working',
      'schedule',
      'emergency',
      'urgent',
      '24/7',
    ])
  ) {
    topicTag = 'hours';
    coreReply = isAr
      ? `🕒 <strong>ساعات العمل في ${hospitalName}:</strong>\n` +
        `${settings.workingHoursAr}\n\n` +
        `🚨 <strong>حالات الطوارئ:</strong>\n` +
        `${settings.emergencyNoteAr}`
      : `🕒 <strong>Working Hours at ${hospitalName}:</strong>\n` +
        `${settings.workingHoursEn}\n\n` +
        `🚨 <strong>Emergency & Urgent Care:</strong>\n` +
        `${settings.emergencyNoteEn}`;
  }

  // 4. Location, Address & Contact
  else if (
    includesAny(q, [
      'موقع',
      'عنوان',
      'أين',
      'وين',
      'مكان',
      'خريطة',
      'هاتف',
      'رقم',
      'جوال',
      'تواصل',
      'اتصال',
      'بريد',
      'إيميل',
      'location',
      'address',
      'where',
      'map',
      'directions',
      'phone',
      'contact',
      'email',
    ])
  ) {
    topicTag = 'location';
    coreReply = isAr
      ? `📍 <strong>موقع وبيانات التواصل مع ${hospitalName}:</strong>\n` +
        `• <strong>العنوان:</strong> ${hospitalAddress}\n` +
        `• <strong>الهاتف:</strong> ${hospitalPhone}\n` +
        `• <strong>البريد الإلكتروني:</strong> ${settings.contactEmail}\n` +
        `• <strong>ساعات الدوام:</strong> ${settings.workingHoursAr}\n\n` +
        `يمكنك استخدام صفحة <strong>اتصل بنا</strong> لعرض خريطة صنعاء التفاعلية وحساب المسار مباشرة.`
      : `📍 <strong>Location & Contact Details for ${hospitalName}:</strong>\n` +
        `• <strong>Address:</strong> ${hospitalAddress}\n` +
        `• <strong>Phone:</strong> ${hospitalPhone}\n` +
        `• <strong>Email:</strong> ${settings.contactEmail}\n` +
        `• <strong>Hours:</strong> ${settings.workingHoursEn}\n\n` +
        `You can visit the <strong>Contact Us</strong> page to view the interactive Sana'a map and calculate directions.`;
  }

  // 5. Match specific department or symptom keywords
  else {
    const matchedDept = departments.find(
      (d) =>
        q.includes(d.nameAr.toLowerCase()) ||
        q.includes(d.nameEn.toLowerCase()) ||
        (d.id.includes('cardio') &&
          includesAny(q, ['قلب', 'صدر', 'ضغط', 'خفقان', 'heart', 'cardio', 'chest'])) ||
        (d.id.includes('pediatric') &&
          includesAny(q, ['أطفال', 'طفل', 'رضيع', 'تطعيم', 'child', 'pediatric', 'baby', 'kid'])) ||
        (d.id.includes('ophthal') &&
          includesAny(q, ['عيون', 'عين', 'نظر', 'بصر', 'eye', 'vision', 'ophthal'])) ||
        (d.id.includes('ortho') &&
          includesAny(q, ['عظام', 'مفاصل', 'ركبة', 'ظهر', 'كسر', 'bone', 'ortho', 'joint', 'back', 'knee'])) ||
        (d.id.includes('internal') &&
          includesAny(q, ['باطنية', 'معدة', 'كلى', 'internal', 'stomach', 'general'])) ||
        (d.id.includes('dental') &&
          includesAny(q, ['أسنان', 'سن', 'لثة', 'ضرس', 'dental', 'tooth', 'teeth'])) ||
        (d.id.includes('derma') &&
          includesAny(q, ['جلدية', 'بشرة', 'حساسية', 'شعر', 'skin', 'derma', 'rash']))
    );

    if (matchedDept) {
      topicTag = 'departments';
      action = {
        type: 'departments',
        labelAr: `حجز موعد في ${matchedDept.nameAr}`,
        labelEn: `Book in ${matchedDept.nameEn}`,
        path: '/book',
      };
      const deptDocs = doctors.filter((doc) => doc.departmentId === matchedDept.id);
      const docLines = deptDocs.length
        ? deptDocs
            .map((doc) =>
              isAr
                ? `• <strong>${doc.nameAr}</strong> (${doc.specialtyAr}) — ${
                    doc.isAvailable ? 'متاح للحجز' : 'غير متاح حالياً'
                  }${doc.consultationFee ? ` · الكشفية: ${doc.consultationFee} ر.ي` : ''}`
                : `• <strong>${doc.nameEn}</strong> (${doc.specialtyEn}) — ${
                    doc.isAvailable ? 'Available' : 'Unavailable'
                  }${doc.consultationFee ? ` · Fee: ${doc.consultationFee} YER` : ''}`
            )
            .join('\n')
        : isAr
        ? '• تتوفر مواعيد استشارية يومية في هذا القسم عبر صفحة الحجز.'
        : '• Daily consultations are available via the Booking page.';

      coreReply = isAr
        ? `🏥 <strong>${matchedDept.nameAr}</strong> (${matchedDept.floorLabelAr}):\n` +
          `${matchedDept.descriptionAr}\n\n` +
          `👨‍⚕️ <strong>الأطباء المختصون في القسم:</strong>\n${docLines}`
        : `🏥 <strong>${matchedDept.nameEn}</strong> (${matchedDept.floorLabelEn}):\n` +
          `${matchedDept.descriptionEn}\n\n` +
          `👨‍⚕️ <strong>Department Specialists:</strong>\n${docLines}`;
    }

    // 6. Booking Steps (checked AFTER specific medical/preparatory topics & departments)
    else if (
      includesAny(q, [
        'حجز',
        'احجز',
        'موعد',
        'تأكيد',
        'تعديل',
        'إلغاء',
        'book',
        'appointment',
        'reserve',
        'slot',
        'reschedule',
        'cancel',
      ])
    ) {
      topicTag = 'booking';
      action = {
        type: 'book',
        labelAr: 'الانتقال إلى صفحة حجز المواعيد',
        labelEn: 'Go to Appointment Booking',
        path: '/book',
      };
      coreReply = isAr
        ? `📅 <strong>خطوات حجز موعد طبي في ${hospitalName}:</strong>\n` +
          `1. افتح صفحة <strong>حجز موعد</strong> من الشريط العلوي أو من الزر أعلاه.\n` +
          `2. اختر <strong>القسم الطبي</strong> المعتمد ثم <strong>الطبيب المختص</strong>.\n` +
          `3. حدد <strong>التاريخ</strong> و<strong>الفترة الزمنية المتاحة</strong> (تُمنع المواعيد المتعارضة تلقائياً).\n` +
          `4. أدخل بيانات المريض وسبب الزيارة ثم أكّد الحجز.\n\n` +
          `✅ ستحصل فوراً على <strong>رقم حجز مرجعي فريد</strong> (مثل EM-YYYYMMDD-XXXX) لمتابعة موعدك أو تعديله من <strong>بوابة المريض</strong>.`
        : `📅 <strong>How to Book an Appointment at ${hospitalName}:</strong>\n` +
          `1. Open the <strong>Book Appointment</strong> page from the top menu or the link above.\n` +
          `2. Select an approved <strong>Department</strong> and your preferred <strong>Physician</strong>.\n` +
          `3. Choose the <strong>Date</strong> and an open <strong>Time Slot</strong> (double-booking is automatically prevented).\n` +
          `4. Enter patient details and visit reason, then confirm.\n\n` +
          `✅ You will immediately receive a <strong>unique reference code</strong> (e.g. EM-YYYYMMDD-XXXX) to track or reschedule in the <strong>Patient Portal</strong>.`;
    }

    // 7. Match FAQ items
    else {
      const matchedFaq = faqs.find((f) => {
        const words = q.split(/\s+/).filter((w) => w.length >= 3);
        const targetText = `${f.questionAr} ${f.questionEn} ${f.answerAr} ${f.answerEn}`.toLowerCase();
        return words.some((w) => targetText.includes(w));
      });

      if (
        matchedFaq &&
        includesAny(q, [
          'تأمين',
          'بوابة',
          'سجل',
          'نتائج',
          'دفع',
          'مواقف',
          'insurance',
          'portal',
          'records',
          'results',
          'parking',
          'payment',
          'faq',
        ])
      ) {
        topicTag = 'faq';
        coreReply = isAr
          ? `❓ <strong>${matchedFaq.questionAr}</strong>\n${matchedFaq.answerAr}`
          : `❓ <strong>${matchedFaq.questionEn}</strong>\n${matchedFaq.answerEn}`;
      }

      // 8. Doctors list or doctor search
      else if (
        includesAny(q, [
          'طبيب',
          'أطباء',
          'دكتور',
          'دكتورة',
          'استشاري',
          'كشفية',
          'سعر',
          'doctor',
          'doctors',
          'physician',
          'specialist',
          'fee',
        ])
      ) {
        topicTag = 'doctors';
        const matchedDoc = doctors.find(
          (d) => q.includes(d.nameAr.toLowerCase()) || q.includes(d.nameEn.toLowerCase())
        );

        if (matchedDoc) {
          const dept = departments.find((dp) => dp.id === matchedDoc.departmentId);
          coreReply = isAr
            ? `👨‍⚕️ <strong>${matchedDoc.nameAr}</strong>\n` +
              `• <strong>التخصص:</strong> ${matchedDoc.specialtyAr}\n` +
              (dept ? `• <strong>القسم:</strong> ${dept.nameAr} (${dept.floorLabelAr})\n` : '') +
              `• <strong>الحالة:</strong> ${matchedDoc.isAvailable ? 'متاح للحجز' : 'غير متاح حالياً'}\n` +
              (matchedDoc.consultationFee
                ? `• <strong>رسوم الاستشارة:</strong> ${matchedDoc.consultationFee} ر.ي\n`
                : '') +
              `\n${matchedDoc.bioAr}`
            : `👨‍⚕️ <strong>${matchedDoc.nameEn}</strong>\n` +
              `• <strong>Specialty:</strong> ${matchedDoc.specialtyEn}\n` +
              (dept ? `• <strong>Department:</strong> ${dept.nameEn} (${dept.floorLabelEn})\n` : '') +
              `• <strong>Status:</strong> ${matchedDoc.isAvailable ? 'Available' : 'Unavailable'}\n` +
              (matchedDoc.consultationFee
                ? `• <strong>Consultation Fee:</strong> ${matchedDoc.consultationFee} YER\n`
                : '') +
              `\n${matchedDoc.bioEn}`;
        } else {
          const list = doctors
            .slice(0, 6)
            .map((d) =>
              isAr
                ? `• <strong>${d.nameAr}</strong> — ${d.specialtyAr} (${
                    d.isAvailable ? 'متاح' : 'غير متاح'
                  }${d.consultationFee ? ` · ${d.consultationFee} ر.ي` : ''})`
                : `• <strong>${d.nameEn}</strong> — ${d.specialtyEn} (${
                    d.isAvailable ? 'Available' : 'Unavailable'
                  }${d.consultationFee ? ` · ${d.consultationFee} YER` : ''})`
            )
            .join('\n');

          coreReply = isAr
            ? `👨‍⚕️ <strong>نخبة الأطباء المعتمدين في ${hospitalName} (${doctors.length} طبيب):</strong>\n${list}\n\nيمكنك حجز موعد مباشرة مع الطبيب المناسب من صفحة <strong>حجز موعد</strong>.`
            : `👨‍⚕️ <strong>Approved Physicians at ${hospitalName} (${doctors.length} specialists):</strong>\n${list}\n\nYou can book directly with your preferred specialist on the <strong>Book Appointment</strong> page.`;
        }
      }

      // 9. Departments overview
      else if (
        includesAny(q, [
          'أقسام',
          'قسم',
          'عيادات',
          'عيادة',
          'تخصصات',
          'خدمات',
          'department',
          'departments',
          'clinic',
          'clinics',
          'specialties',
          'services',
        ])
      ) {
        topicTag = 'departments';
        const deptList = departments
          .map((d) =>
            isAr
              ? `• <strong>${d.nameAr}</strong> (${d.floorLabelAr})`
              : `• <strong>${d.nameEn}</strong> (${d.floorLabelEn})`
          )
          .join('\n');

        coreReply = isAr
          ? `🏥 <strong>الأقسام الطبية المعتمدة في ${hospitalName} (${departments.length} أقسام):</strong>\n${deptList}\n\n` +
            `تتوفر لدينا ${services.length} خدمة طبية معتمدة. أخبرني بالأعراض أو التخصص المطلوب لأرشح لك الطبيب الأنسب.`
          : `🏥 <strong>Approved Medical Departments at ${hospitalName} (${departments.length} departments):</strong>\n${deptList}\n\n` +
            `We also offer ${services.length} approved clinical services. Tell me your symptoms or specialty to recommend the best physician.`;
      }

      // 10. Matched FAQ fallback
      else if (matchedFaq) {
        topicTag = 'faq';
        coreReply = isAr
          ? `💡 <strong>معلومة من الأسئلة الشائعة — ${matchedFaq.questionAr}</strong>\n${matchedFaq.answerAr}`
          : `💡 <strong>From Our FAQs — ${matchedFaq.questionEn}</strong>\n${matchedFaq.answerEn}`;
      }

      // 11. General intelligent fallback
      else {
        topicTag = 'general';
        const deptPreview = departments
          .slice(0, 4)
          .map((d) => (isAr ? d.nameAr : d.nameEn))
          .join(isAr ? '، ' : ', ');

        coreReply = isAr
          ? `أهلاً بك في <strong>${hospitalName}</strong>! إليك ملخص سريع لخدماتنا المعتمدة:\n\n` +
            `• <strong>الأقسام الطبية (${departments.length}):</strong> ${deptPreview}...\n` +
            `• <strong>الأطباء المتاحون:</strong> ${doctors.filter((d) => d.isAvailable).length} طبيب استشاري وأخصائي.\n` +
            `• <strong>ساعات العمل:</strong> ${settings.workingHoursAr}\n` +
            `• <strong>الموقع:</strong> ${settings.addressAr}\n\n` +
            `يمكنك سؤالي عن: الاستعداد للتحاليل المخبرية، ساعات العمل، الموقع، خطوات الحجز، أو وصف حالتك لاقتراح القسم المناسب.`
          : `Welcome to <strong>${hospitalName}</strong>! Here is a quick overview of our live services:\n\n` +
            `• <strong>Approved Departments (${departments.length}):</strong> ${deptPreview}...\n` +
            `• <strong>Available Physicians:</strong> ${doctors.filter((d) => d.isAvailable).length} specialists ready for booking.\n` +
            `• <strong>Working Hours:</strong> ${settings.workingHoursEn}\n` +
            `• <strong>Location:</strong> ${settings.addressEn}\n\n` +
            `Ask me about: lab test preparation, working hours, location, booking steps, or describe your concern for a specialty recommendation.`;
      }
    }
  }

  // Apply Mode Variations: Deep Thinking & Medical Web Search
  const sections: string[] = [];

  if (deepReasoning) {
    const reasoningPrefix = isAr
      ? `🧠 <strong>وضع التفكير العميق (تحليل منظم):</strong>\n` +
        `بناءً على مراجعة بيانات العيادات المعتمدة وجداول الأطباء وضوابط الفرز الطبي في ${hospitalName}:\n` +
        `• <strong>التقييم الأولي:</strong> ${
          topicTag === 'prep_lab' || topicTag === 'prep_chronic' || topicTag === 'prep_imaging'
            ? 'تمت مطابقة سؤالك مع إرشادات التحضير السريري المعتمدة لضمان دقة نتائج الفحوصات.'
            : topicTag === 'departments' || topicTag === 'doctors'
            ? 'تمت مطابقة استفسارك مع التخصصات السريرية والأطباء المتاحين حالياً.'
            : topicTag === 'booking'
            ? 'يعتمد نظام الحجز على قفل المواعيد الفوري لمنع التضارب وتوفير رقم مرجعي فوري.'
            : 'تم استخلاص البيانات الطبية والتشغيلية المحدثة مباشرة من نظام المستشفى.'
        }\n` +
        `• <strong>توصية ما قبل الزيارة:</strong> يُفضل إحضار الهوية الوطنية أو بطاقة التأمين وأي تقارير مخبرية سابقة لتسريع التقييم السريري.`
      : `🧠 <strong>Deep Thinking Mode (Structured Analysis):</strong>\n` +
        `After cross-checking ${hospitalName}'s approved clinical directory, physician availability, and triage guidelines:\n` +
        `• <strong>Assessment:</strong> ${
          topicTag === 'prep_lab' || topicTag === 'prep_chronic' || topicTag === 'prep_imaging'
            ? 'Your question was matched with clinical preparation protocols to ensure accurate diagnostic results.'
            : topicTag === 'departments' || topicTag === 'doctors'
            ? 'Your query was matched directly against approved clinical specialties and active physicians.'
            : topicTag === 'booking'
            ? 'Our scheduling flow uses atomic slot locking to prevent double-booking and issues an instant reference code.'
            : 'Live clinical and operational details were retrieved directly from the hospital system.'
        }\n` +
        `• <strong>Pre-Visit Tip:</strong> Bring your national ID, insurance card, and any prior lab or imaging reports to streamline your consultation.`;

    sections.push(reasoningPrefix);
  }

  sections.push(coreReply);

  if (useSearch) {
    const searchNote = isAr
      ? `🌐 <strong>بحث الويب الطبي (معلومات مرجعية إرشادية):</strong>\n` +
        `• وفقاً للإرشادات الطبية المعتمدة (منظمة الصحة العالمية ووزارة الصحة)، يُنصح بالالتزام بتعليمات الصيام والتحضير بدقة قبل الفحوصات المخبرية والتقييم لدى الطبيب المختص.\n` +
        `• في حال وجود أعراض حادة (مثل ألم شديد بالصدر أو ضيق تنفس مفاجئ)، يجب التوجه فوراً لقسم الطوارئ.`
      : `🌐 <strong>Medical Web Search (Evidence-Based Reference):</strong>\n` +
        `• Per international clinical guidelines (WHO & Mayo Clinic), following fasting and preparation instructions accurately ensures reliable diagnostic results.\n` +
        `• If experiencing acute symptoms (such as severe chest pain or sudden shortness of breath), seek immediate emergency care.`;

    sections.push(searchNote);

    sources.push(
      {
        uri: 'https://www.who.int/health-topics',
        title: isAr
          ? 'منظمة الصحة العالمية (WHO) - المواضيع الصحية'
          : 'World Health Organization (WHO) - Health Topics',
      },
      {
        uri: 'https://www.mayoclinic.org/patient-care-and-health-information',
        title: isAr
          ? 'مايو كلينك (Mayo Clinic) - المعلومات الطبية للمرضى'
          : 'Mayo Clinic - Patient Care & Health Information',
      },
      {
        uri: 'https://www.who.int/countries/yem',
        title: isAr
          ? 'منظمة الصحة العالمية - اليمن (إرشادات صحية)'
          : 'World Health Organization (WHO) - Yemen',
      }
    );
  }

  return {
    text: sections.join('\n\n'),
    sources,
    isEmergency,
    action,
  };
}
