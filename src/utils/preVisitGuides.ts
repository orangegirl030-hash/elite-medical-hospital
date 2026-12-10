// Pre-Visit Preparation Guide — shared data layer
// Used by BookingPage, PatientPortalPage, and Telemedicine consultation flow.

export interface PreVisitPrep {
  specialInstructionAr: string;
  specialInstructionEn: string;
  itemsAr: string[];
  itemsEn: string[];
  telemedicineSpecialAr?: string;
  telemedicineSpecialEn?: string;
  telemedicineItemsAr?: string[];
  telemedicineItemsEn?: string[];
  disclaimerAr?: string;
  disclaimerEn?: string;
}

export const TELEMEDICINE_DEFAULT_DISCLAIMER_AR =
  'ملاحظة طبية هامة: استشارة الفيديو عن بُعد مخصصة للتقييم الأولي، المتابعة، ومراجعة الفحوصات والخطط العلاجية. في حال رأى الطبيب ضرورة إجراء فحص سريري مباشر أو فحص بالأجهزة، سيتم توجيهك لحجز زيارة حضورية في المستشفى.';
export const TELEMEDICINE_DEFAULT_DISCLAIMER_EN =
  'Important Clinical Note: Video consultation is designed for preliminary assessment, follow-up, and treatment review. If physical examination or specialized diagnostics are needed, you will be guided to an in-hospital visit.';

export const DEPARTMENT_PREPARATION_GUIDELINES: Record<string, PreVisitPrep> = {
  'dept-lab': {
    specialInstructionAr:
      'الصيام لمدة 8 إلى 12 ساعة قبل موعد سحب العينات (يُسمح بشرب الماء العذب فقط).',
    specialInstructionEn:
      'Fast for 8 to 12 hours prior to lab sampling (plain water is permitted).',
    itemsAr: [
      'تجنب تناول المشروبات المنبهة أو السكريات صباح يوم التحليل.',
      'الاستمرار في تناول أدوية الضغط والأدوية المزمنة الأساسية ما لم يوصِ الطبيب بخلاف ذلك.',
      'إحضار أي وصفات أو طلبات تحاليل صادرة من استشاريين سابقين.',
    ],
    itemsEn: [
      'Avoid caffeinated drinks or sugary beverages on the morning of testing.',
      'Continue essential blood pressure or chronic medications unless instructed otherwise.',
      'Bring any lab order sheets or referral notes issued by prior specialists.',
    ],
    telemedicineSpecialAr:
      'تجهيز نتائج الفحوصات المخبرية السابقة وصور تقارير الدم لرفعها أو عرضها أمام الكاميرا أثناء الاستشارة.',
    telemedicineSpecialEn:
      'Prepare prior lab test files, PDF results, or clear photos to display or discuss during the video call.',
    telemedicineItemsAr: [
      'التأكد من تشغيل الكاميرا والميكروفون في مكان هادئ ومضاء جيداً.',
      'تدوين أسماء كافة الأدوية والمكملات الحالية ومواعيد تناولها لمراجعة تأثيرها مع الطبيب.',
      'في حال طلب الطبيب تحاليل جديدة، ستحصل على إشعار ورمز إلكتروني للتوجه للمختبر لاحقاً.',
    ],
    telemedicineItemsEn: [
      'Verify camera and microphone readiness in a quiet, well-lit private room.',
      'List all current medications and supplements to review metabolic interactions.',
      'If additional lab work is ordered, an electronic lab requisition code will be generated.',
    ],
  },
  'dept-cardiology': {
    specialInstructionAr:
      'إحضار كافة تقارير تخطيط القلب (ECG) وسونار القلب (Echo) وقائمة أدويتك وجرعاتها بدقة.',
    specialInstructionEn:
      'Bring prior ECG/Echo reports and an updated list of your cardiac medications and doses.',
    itemsAr: [
      'ارتداء ملابس فضفاضة ومريحة مكونة من قطعتين لتسهيل الفحص السريري والتخطيط.',
      'تجنب التدخين أو شرب القهوة قبل موعد فحص الجهد بساعتين على الأقل.',
      'إبلاغ التمريض بأي دعامات قلبية أو منظم ضربات قلب (Pacemaker) لديك فور وصولك.',
    ],
    itemsEn: [
      'Wear loose-fitting two-piece clothing for convenient clinical exam and electrode placement.',
      'Avoid smoking or coffee for at least 2 hours prior to cardiac stress evaluation.',
      'Notify the clinical team immediately if you have stents or an implanted pacemaker.',
    ],
    telemedicineSpecialAr:
      'تجهيز قراءات جهاز قياس ضغط الدم المنزلي وسجل النبض لأحدث أسبوعين، مع الاحتفاظ بجهاز الضغط قريباً منك.',
    telemedicineSpecialEn:
      'Keep your home blood pressure log and pulse readings handy, with your cuff accessible during the call.',
    telemedicineItemsAr: [
      'فحص سرعة الإنترنت والتواجد في غرفة معزولة عن الضجيج قبل موعد المكالمة بـ 10 دقائق.',
      'تجهيز تقارير القسطرة، هولتر النبض، أو الإيكو السابقة بصيغة رقمية أو ورقية واضحة.',
      'ملاحظة: في حال ظهور أعراض طارئة كألم الصدر الحاد أو ضيق التنفس الشديد، يجب التوجه فوراً للطوارئ.',
    ],
    telemedicineItemsEn: [
      'Test your internet speed and join from a private, quiet space 10 minutes before the call.',
      'Have previous echocardiogram, Holter, or catheterization reports accessible.',
      'Note: If experiencing acute chest tightness or sudden breathlessness, seek immediate emergency care.',
    ],
  },
  'dept-internal': {
    specialInstructionAr:
      'إحضار ملف التاريخ المرضي وسجل قراءات السكر والضغط المنزلية لأحدث أسبوعين.',
    specialInstructionEn:
      'Bring medical history records and your home glucose / blood pressure log for the past 2 weeks.',
    itemsAr: [
      'تدوين كافة الأعراض ومواعيد ظهورها والأسئلة التي تود طرحها على الاستشاري.',
      'إحضار علب الأدوية الفعلية أو تصويرها بالهاتف للتأكد من تفاعلاتها.',
      'الصيام قد يكون مطلوباً في حال رغب الطبيب في طلب تحاليل فورية.',
    ],
    itemsEn: [
      'List all current symptoms, onset timeline, and key questions for the physician.',
      'Bring actual medication boxes or clear photos to review potential interactions.',
      'Fasting may be helpful if same-day blood chemistry tests are ordered.',
    ],
    telemedicineSpecialAr:
      'تجهيز علب الأدوية الفعلية أو قائمة الجرعات، وتدوين جدول قياسات السكر التراكمي أو الضغط المنزلي.',
    telemedicineSpecialEn:
      'Gather physical medication bottles or an exact dose list, plus recent home blood glucose/pressure logs.',
    telemedicineItemsAr: [
      'التأكد من وضوح إضاءة الكاميرا للوجه لإتاحة تقييم الطبيب للمظهر العام والشحوب إن وُجد.',
      'إعداد أسئلتك المحددة وملاحظات الحساسية الدوائية قبل بدء المكالمة.',
      'قد يوصي الطبيب بفحوصات مخبرية حضورية مكملة بناءً على التقييم السريري عن بُعد.',
    ],
    telemedicineItemsEn: [
      'Ensure adequate facial lighting for the doctor to evaluate general clinical appearance.',
      'Have your key questions and recorded drug allergies organized before joining.',
      'The physician may request supplementary in-person diagnostic labs based on your consultation.',
    ],
  },
  'dept-ophthalmology': {
    specialInstructionAr:
      'يُفضل اصطحاب مرافق وعدم القيادة بعد الفحص في حال تم إجراء توسيع لقاع العين بقطرات التوسيع.',
    specialInstructionEn:
      'An accompanying driver is recommended; avoid driving if pupil-dilating drops are administered.',
    itemsAr: [
      'إحضار النظارات الطبية الحالية والسابقة وعلبة العدسات اللاصقة إن كنت تستخدمها.',
      'إزالة العدسات اللاصقة اللينة قبل الفحص بساعتين (أو الصلبة قبلها بـ 24 ساعة).',
      'إحضار نظارة شمسية للوقاية من الضوء بعد فحص قاع العين.',
    ],
    itemsEn: [
      'Bring current and old eyeglasses as well as your contact lens case.',
      'Remove soft contact lenses 2 hours before the visit (or rigid lenses 24 hours prior).',
      'Bring sunglasses to mitigate light sensitivity following pupil dilation.',
    ],
    telemedicineSpecialAr:
      'الجلوس في مواجهة إضاءة طبيعية واضحة بدون توهج مباشر، مع ارتداء نظارتك الطبية المعتادة.',
    telemedicineSpecialEn:
      'Sit in front of soft, natural frontal lighting without glare, wearing your current prescription glasses.',
    telemedicineItemsAr: [
      'تجهيز وصفات مقاس النظر السابقة وأسماء قطرات العيون المستخدمة ومواعيدها.',
      'تجنب فرك العين قبل أو أثناء المكالمة للتمكن من تقييم أي احمرار أو إفرازات عبر الكاميرا.',
      'ملاحظة: فحص قاع العين وضغط العين الداخلي يتطلب زيارة العيادة بالأجهزة المتخصصة.',
    ],
    telemedicineItemsEn: [
      'Keep your current refractive eyeglass prescription and eye drops at hand.',
      'Refrain from rubbing eyes to allow accurate visual inspection of conjunctival redness.',
      'Note: Detailed fundus and intraocular pressure checks necessitate an in-clinic device examination.',
    ],
  },
  'dept-orthopedics': {
    specialInstructionAr:
      'إحضار كافة أقراص الأشعة السابقة (X-Ray / MRI) وتقارير الإصابات أو الجراحات السابقة.',
    specialInstructionEn:
      'Bring previous radiographic discs (X-Ray/MRI) and prior surgical/injury operative notes.',
    itemsAr: [
      'ارتداء ملابس أو أحذية رياضية مريحة تسهل فحص المفصل أو العضو المصاب وحركته.',
      'إحضار أي دعامات أو مشدات أو عكازات طبية تستخدمها حالياً.',
      'تجهيز وصف دقيق لطبيعة الألم والأوقات التي يشتد فيها.',
    ],
    itemsEn: [
      'Wear comfortable athletic clothing and footwear allowing unhindered joint mobility testing.',
      'Bring any orthopedic braces, splints, or orthotics currently utilized.',
      'Be prepared to describe pain triggers, severity, and functional limitations.',
    ],
    telemedicineSpecialAr:
      'توفير مساحة كافية أمام الكاميرا تسمح للطبيب بمراقبة مشيتك أو مجال حركة المفصل المصاب عند الطلب.',
    telemedicineSpecialEn:
      'Ensure sufficient open floor space in view of your camera so the doctor can observe joint range of motion.',
    telemedicineItemsAr: [
      'ارتداء ملابس مريحة تكشف المفصل المعني (مثل ركبة أو كتف) لسهولة الفحص البصري.',
      'تجهيز تقارير الرنين المغناطيسي (MRI) والأشعة السينية ورفعها أو إتاحتها للمناقشة.',
      'تحديد مقياس شدة الألم من 1 إلى 10 ومحفزات الحركة الأكثر إزعاجاً.',
    ],
    telemedicineItemsEn: [
      'Wear clothing that allows comfortable visual inspection of the affected joint (knee, shoulder).',
      'Have MRI and X-ray radiologist reports open for review on your screen or on hand.',
      'Rate your pain severity on a 1-to-10 scale and note specific functional limitations.',
    ],
  },
  'dept-dental': {
    specialInstructionAr:
      'تنظيف وتفريش الأسنان جيداً واستخدام الخيط الطبي قبل الحضور للعيادة.',
    specialInstructionEn:
      'Thoroughly brush and floss teeth prior to arriving at the dental clinic.',
    itemsAr: [
      'تناول وجبة خفيفة قبل الحضور ما لم يُطلب تخدير كلي أو تعليمات صيام محددة مسبقاً.',
      'إبلاغ طبيب الأسنان عن أي أدوية مميعة للدم (مثل الأسبرين أو الوارفارين) أو حساسية للبنسلين.',
      'إحضار صور الأشعة البانورامية السابقة للأسنان إن وُجدت.',
    ],
    itemsEn: [
      'Have a light meal prior to arrival unless intravenous sedation was planned.',
      'Disclose all blood-thinning medications (e.g. aspirin, warfarin) and penicillin allergies.',
      'Bring prior panoramic dental X-rays if taken within the last 12 months.',
    ],
    telemedicineSpecialAr:
      'استخدام مصباح هاتف إضافي أو إضاءة مباشرة إذا طلب الطبيب تسليط الضوء على السن أو اللثة المتألمة.',
    telemedicineSpecialEn:
      'Have a small flashlight or smartphone torch ready if the dentist needs directed illumination on the oral cavity.',
    telemedicineItemsAr: [
      'تنظيف الأسنان والمضمضة بالماء الفاتر قبل مكالمة الفيديو لتوضيح الرؤية.',
      'تجهيز صورة الأشعة البانورامية أو تقارير علاج العصب السابقة لمشاركتها.',
      'ملاحظة: الإجراءات العلاجية كالحشوات، التنظيف، والخلع تستلزم زيارة العيادة السريرية.',
    ],
    telemedicineItemsEn: [
      'Brush and rinse with warm water prior to the call for optimal oral visualization.',
      'Have prior dental X-rays or treatment plans ready on your device.',
      'Note: Clinical treatments (fillings, hygiene scaling, extractions) require an in-person dental suite visit.',
    ],
  },
  'dept-pediatrics': {
    specialInstructionAr: 'إحضار دفتر التطعيمات الوطني والسجل الصحي الشامل للطفل.',
    specialInstructionEn:
      'Bring the national child vaccination passport and pediatric health record.',
    itemsAr: [
      'تدوين وزن الطفل الأخير وأي حساسية تجاه الأدوية أو الأطعمة.',
      'اصطحاب اللعبة المفضلة للطفل أو مهدئ خفيف لتوفير الراحة والهدوء أثناء الفحص.',
      'إحضار قائمة بمواعيد ودرجات الحرارة في حال وجود حمى أو عدوى حديثة.',
    ],
    itemsEn: [
      'Note recent child weight and any known drug, formula, or food allergies.',
      "Bring the child's favorite toy or comfort item to ease clinical examination anxiety.",
      'Keep a record of recent fever peaks and administered antipyretic timings.',
    ],
    telemedicineSpecialAr:
      'تواجد الطفل بالقرب منك في بيئة هادئة ومريحة ومضاءة، مع قياس درجة حرارته ووزنه الحديث قبل الاتصال.',
    telemedicineSpecialEn:
      'Have the child comfortably seated nearby in a warm, quiet room with recent temperature and weight recorded.',
    telemedicineItemsAr: [
      'تجهيز كرت التطعيمات وجدول أدوية خافض الحرارة وجرعاتها بالأوقات.',
      'اصطحاب لعبة أو قصة محببة لإبقاء الطفل مستقراً أثناء استماع الطبيب لصوته ونشاطه.',
      'في حال وجود طفح جلدي، تأكد من توجيه إضاءة واضحة ومباشرة دون ظلال.',
    ],
    telemedicineItemsEn: [
      'Have vaccination records and recent antipyretic administration times prepared.',
      'Keep a calming toy nearby so the pediatrician can observe interaction and breathing rhythm.',
      'For skin rashes, position the camera under clear lighting without heavy shadows.',
    ],
  },
  'dept-obgyn': {
    specialInstructionAr:
      'إحضار كرت متابعة الحمل، صور السونار السابقة، وتاريخ آخر دورة شهرية بدقة.',
    specialInstructionEn:
      'Bring antenatal tracking card, prior ultrasound scans, and exact last menstrual period date.',
    itemsAr: [
      'شرب كمية كافية من الماء قبل الفحص التلفزيوني (السونار) في حال طُلب امتلاء المثانة.',
      'إحضار كافة الفحوصات الجينية والتحاليل الدورية المجراة خلال الحمل.',
      'تدوين أي أعراض طارئة أو استفسارات تتعلق بخطة الولادة أو العلاج.',
    ],
    itemsEn: [
      'Hydrate adequately if a pelvic ultrasound requiring a full bladder is scheduled.',
      'Bring recent prenatal genetic screenings, blood counts, and antibody titers.',
      'Note any unusual symptoms, contractions, or birth plan inquiries for the obstetrician.',
    ],
    telemedicineSpecialAr:
      'تجهيز تاريخ آخر دورة شهرية وسجل قراءات وزن الحامل وضغط الدم، مع إبقاء كرت المتابعة بجانبك.',
    telemedicineSpecialEn:
      'Have your exact last menstrual period date, blood pressure log, and prenatal passport ready.',
    telemedicineItemsAr: [
      'تجهيز صور أحدث فحص سونار وتقارير الهيموجلوبين وسكر الحمل لمناقشتها.',
      'تدوين كافة التساؤلات المتعلقة بحركة الجنين، المكملات الغذائية، أو خطة الولادة.',
      'ملاحظة: السونار التفصيلي وتخطيط نبض الجنين (CTG) يتطلبان زيارة المستشفى حضورياً.',
    ],
    telemedicineItemsEn: [
      'Have your recent ultrasound scan reports and gestational glucose labs at hand.',
      'Write down questions regarding fetal movements, prenatal vitamins, and birth preferences.',
      'Note: Detailed anatomical ultrasound and fetal monitoring (CTG) require clinical attendance.',
    ],
  },
  'dept-dermatology': {
    specialInstructionAr:
      'تجنب وضع أي مساحيق تجميلية أو كريمات علاجية ملونة على موضع الفحص يوم الموعد.',
    specialInstructionEn:
      'Avoid makeup, foundation, or pigmented medicated creams on the exam area on visit day.',
    itemsAr: [
      'إزالة طلاء الأظافر في حال كان الفحص يشمل الأظافر أو تساقط الشعر المصاحب.',
      'إحضار أسماء أو عينات المستحضرات الجلدية ومستحضرات العناية التي تستخدمها بانتظام.',
      'تصوير الطفح الجلدي بالهاتف في لحظات ظهوره القصوى إن كان يختفي تدريجياً.',
    ],
    itemsEn: [
      'Remove nail polish if nail pathology or systemic hair loss is being assessed.',
      'Bring exact names or packages of topical skincare regimens and steroids used.',
      'Take clear smartphone photos of flare-ups if the rash fluctuates during the day.',
    ],
    telemedicineSpecialAr:
      'الجلوس بجوار نافذة ذات ضوء طبيعي ساطع أو إضاءة بيضاء بدون فلاتر تجميلية في الكاميرا، مع التقاط صور مقربة عالية الدقة مسبقاً.',
    telemedicineSpecialEn:
      'Sit near bright natural light without beauty camera filters, and snap clear macro phone photos of lesions beforehand.',
    telemedicineItemsAr: [
      'تنظيف موضع الجلد المصاب وإزالة مساحيق التجميل والزيوت لتسهيل التقييم البصري.',
      'تجهيز أسماء الكريمات الموضعية والمضادات الحيوية أو الكورتيزون المستخدمة سابقاً.',
      'تحديد مدة ظهور الآفة الجلدية وما إذا كانت مصحوبة بحكة أو حرقة أو ألم.',
    ],
    telemedicineItemsEn: [
      'Gently cleanse the affected area, removing cosmetic cover-up for true color assessment.',
      'Keep boxes or names of current topical ointments and steroids ready for review.',
      'Note when the lesion began and whether it is accompanied by itching or burning.',
    ],
  },
  'dept-ent': {
    specialInstructionAr:
      'تجنب استخدام قطرات الأذن أو بخاخات الأنف المزيلة للاحتقان قبل الفحص بساعتين.',
    specialInstructionEn:
      'Avoid ear drops or decongestant nasal sprays for 2 hours before examination.',
    itemsAr: [
      'إحضار تقارير تخطيط السمع (Audiogram) السابقة وصور الأشعة المقطعية للجيوب الأنفية إن وُجدت.',
      'إبلاغ الطبيب بوجود دوار أو طنين أو مشاكل في التوازن.',
      'تدوين أوقات ومحفزات الحساسية الموسمية أو التنفسية.',
    ],
    itemsEn: [
      'Bring prior audiometry hearing tests and CT scans of the sinuses/mastoid if available.',
      'Inform the consultant about any vertigo spells, tinnitus, or balance disturbances.',
      'Document seasonal triggers, allergen exposures, or vocal strain symptoms.',
    ],
    telemedicineSpecialAr:
      'استخدام سماعات رأس مزودة بميكروفون نقي لضمان سماع الطبيب بوضوح دون صدى ولتقييم جودة الصوت وبحة الحنجرة.',
    telemedicineSpecialEn:
      'Use a headset with a clear microphone for optimal acoustics and accurate vocal quality assessment.',
    telemedicineItemsAr: [
      'التواجد في مكان مغلق وخالٍ من صدى الصوت ومكيفات الهواء المزعجة.',
      'تجهيز نتائج تخطيط السمع أو صور الأشعة السابقة للجيوب الأنفية.',
      'ملاحظة: تنظيف الأذن وفحص طبلة الأذن أو منظار الحنجرة الصلب يتطلب حضوراً سريرياً.',
    ],
    telemedicineItemsEn: [
      'Join from a quiet indoor space away from fan or air conditioning noise.',
      'Keep audiograms and CT sinus imaging reports available on your screen.',
      'Note: Ear canal cleaning, otoscopy, and rigid laryngoscopy require an in-person clinic visit.',
    ],
  },
  'dept-surgery': {
    specialInstructionAr:
      'إحضار تقارير المنظار والفحوصات المخبرية وقائمة الأدوية الموصوفة.',
    specialInstructionEn:
      'Bring prior endoscopy, imaging, pathology reports, and comprehensive medication profile.',
    itemsAr: [
      'الالتزام الصارم بتعليمات الصيام التي يحددها الفريق الجراحي (عادة 6-8 ساعات عن الطعام).',
      'إبلاغ الجراح فوراً عن تناول مميعات الدم أو مكملات الأعشاب الغذائية.',
      'اصطحاب مرافق بالغ لتلقي التعليمات الجراحية والمرافقة المنزلية بعد الاستشارة.',
    ],
    itemsEn: [
      'Strictly observe fasting guidelines if a minor same-day procedure is planned (6-8 hours).',
      'Disclose all antiplatelet/anticoagulant drugs and herbal supplements.',
      'Have an adult companion accompany you to assist with clinical instructions.',
    ],
    telemedicineSpecialAr:
      'تجهيز تقارير الفحوصات التشخيصية، تقارير الخزعات (Biopsy)، والأشعة المقطعية لمناقشة الخطة الجراحية بدقة.',
    telemedicineSpecialEn:
      'Have all diagnostic imaging discs, pathology biopsy reports, and operative history files ready.',
    telemedicineItemsAr: [
      'تدوين كافة الأدوية المزمنة ومميعات الدم (مثل الأسبرين، وارفارين، أو بلافيكس).',
      'إعداد أسئلتك حول موعد الجراحة، فترة التعافي المتوقعة، والتحضيرات المطلوبة.',
      'ملاحظة: الفحص الجراحي الملموس وتحديد جاهزية التخدير يتطلبان مراجعة المستشفى حضورياً.',
    ],
    telemedicineItemsEn: [
      'Disclose all anticoagulant medications, platelet inhibitors, and herbal remedies.',
      'Prepare inquiries regarding surgery scheduling, hospital stay, and post-op recovery.',
      'Note: Tactile clinical palpation and anesthesia clearance require an in-hospital consultation.',
    ],
  },
};

export const DEFAULT_PREPARATION_GUIDELINE: PreVisitPrep = {
  specialInstructionAr:
    'الوصول إلى مكتب الاستقبال قبل الموعد بـ 15 دقيقة لإتمام فتح الملف السريري والتحقق من الهوية.',
  specialInstructionEn:
    'Arrive at the reception desk 15 minutes before your slot for clinical check-in and ID verification.',
  itemsAr: [
    'إحضار أصل الهوية الوطنية / الإقامة وبطاقة التأمين الطبي المعتمدة (إن وُجدت).',
    'إحضار أي تقارير طبية سابقة أو فحوصات مخبرية وأشعة ذات صلة بالشكوى.',
    'تدوين قائمة الأدوية الحالية مع الجرعات لإطلاع الطبيب عليها بدقة.',
  ],
  itemsEn: [
    'Bring original National ID / Iqama and approved medical insurance card (if applicable).',
    'Bring any previous medical reports, lab results, or radiological imaging related to your visit.',
    'List current medications and dosages for thorough physician review.',
  ],
  telemedicineSpecialAr:
    'اختبار الكاميرا والميكروفون وسرعة الإنترنت، والتواجد في غرفة خاصة هادئة ومضاءة جيداً قبل الموعد بـ 10 دقائق.',
  telemedicineSpecialEn:
    'Test your camera, microphone, and internet connection in a quiet, well-lit private space 10 minutes prior.',
  telemedicineItemsAr: [
    'تجهيز بطاقة الهوية الوطنية والتأمين الصحي في حال طلب الطبيب التحقق من البيانات.',
    'تجهيز الفحوصات والتقارير الطبية السابقة على الهاتف أو الكمبيوتر لعرضها فوراً.',
    'تدوين الأعراض الحالية والأدوية وقائمة الاستفسارات للطبيب لضمان استثمار وقت الاستشارة.',
  ],
  telemedicineItemsEn: [
    'Have your National ID and insurance credentials ready for digital verification.',
    'Keep digital copies or paper prints of recent medical lab reports nearby.',
    'List your current symptoms and questions to make the most of your consultation slot.',
  ],
};

/**
 * Resolve the preparation guide tailored to department AND appointment type (in_person vs telemedicine).
 */
export function getPreVisitGuide(
  departmentId?: string,
  appointmentType: 'in_person' | 'telemedicine' = 'in_person'
): {
  specialInstructionAr: string;
  specialInstructionEn: string;
  itemsAr: string[];
  itemsEn: string[];
  disclaimerAr?: string;
  disclaimerEn?: string;
} {
  const base =
    (departmentId && DEPARTMENT_PREPARATION_GUIDELINES[departmentId]) ||
    DEFAULT_PREPARATION_GUIDELINE;

  if (appointmentType === 'telemedicine') {
    return {
      specialInstructionAr:
        base.telemedicineSpecialAr ||
        DEFAULT_PREPARATION_GUIDELINE.telemedicineSpecialAr!,
      specialInstructionEn:
        base.telemedicineSpecialEn ||
        DEFAULT_PREPARATION_GUIDELINE.telemedicineSpecialEn!,
      itemsAr: [
        ...(base.telemedicineItemsAr ||
          DEFAULT_PREPARATION_GUIDELINE.telemedicineItemsAr!),
      ],
      itemsEn: [
        ...(base.telemedicineItemsEn ||
          DEFAULT_PREPARATION_GUIDELINE.telemedicineItemsEn!),
      ],
      disclaimerAr: TELEMEDICINE_DEFAULT_DISCLAIMER_AR,
      disclaimerEn: TELEMEDICINE_DEFAULT_DISCLAIMER_EN,
    };
  }

  return {
    specialInstructionAr: base.specialInstructionAr,
    specialInstructionEn: base.specialInstructionEn,
    itemsAr: base.itemsAr,
    itemsEn: base.itemsEn,
  };
}
