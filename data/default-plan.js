const DAYS = [
  { id: 'sat', label: 'السبت' },
  { id: 'sun', label: 'الأحد' },
  { id: 'mon', label: 'الإثنين' },
  { id: 'tue', label: 'الثلاثاء' },
  { id: 'wed', label: 'الأربعاء' },
  { id: 'thu', label: 'الخميس' }
];

const CATEGORIES = [
  { id: 'design', label: 'تصميم' },
  { id: 'video', label: 'فيديو' },
  { id: 'ad', label: 'إعلان ممول' },
  { id: 'reviews', label: 'آراء عملاء' },
  { id: 'offers', label: 'عروض ومبيعات' },
  { id: 'strategy', label: 'تطوير وإدارة' },
  { id: 'report', label: 'تقرير' },
  { id: 'catalog', label: 'كتالوج' }
];

const BRANCHES = [
  { id: 'all', label: 'عام / كل الفروع' },
  { id: 'new_store', label: 'المحل الجديد' },
  { id: 'sky', label: 'فرع سكاي' },
  { id: 'blaban', label: 'فرع بلبن' },
  { id: 'jordan', label: 'فرع الأردنية' }
];

function createDefaultPlan() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    brand: {
      name: 'المغازي',
      subtitle: 'هواتف وإكسسوارات الهواتف',
      planTitle: 'خطة التسويق — ٤ أسابيع'
    },
    days: DAYS,
    categories: CATEGORIES,
    branches: BRANCHES,
    weeks: [
      {
        id: 'w1',
        number: 1,
        title: 'الأسبوع ١',
        subtitle: 'الإطلاق، الافتتاح وتصوير الفروع',
        minBudget: 2500,
        maxBudget: 3000,
        currency: 'ج.م',
        focus: 'تشويق الافتتاح، إبراز التحول قبل وبعد الفرش، إطلاق الإعلانات الممولة الأولى، وتغطية فرعي سكاي وبلبن.',
        tasks: [
          {
            id: 'w1-t1',
            day: 'sat',
            title: 'تصميم فيسبوك (١): بوست تشويقي "قريباً" للافتتاح',
            category: 'design',
            branch: 'new_store',
            note: 'تصميم جذاب بهوية المغازي (أزرق غامق وأصفر) يثير الفضول قبل الافتتاح.',
            done: false
          },
          {
            id: 'w1-t2',
            day: 'sat',
            title: 'تنفيذ تصميمين للمحل الجديد',
            category: 'design',
            branch: 'new_store',
            note: 'عرض المكان والخدمات الجديدة مع توضيح الموقع ومواعيد العمل.',
            done: false
          },
          {
            id: 'w1-t3',
            day: 'sun',
            title: 'تصميم فيسبوك (٢): عرض الافتتاح',
            category: 'design',
            branch: 'new_store',
            note: 'توضيح أقوى خصومات وهدايا الافتتاح برسالة واضحة ومباشرة.',
            done: false
          },
          {
            id: 'w1-t4',
            day: 'sun',
            title: 'تصوير ومونتاج فيديو الافتتاح قبل وبعد الفرش',
            category: 'video',
            branch: 'new_store',
            note: 'إظهار نقلة التجهيز والديكور والمنتجات بطريقة ديناميكية مشوقة.',
            done: false
          },
          {
            id: 'w1-t5',
            day: 'mon',
            title: 'تصميم فيسبوك (٣): تهنئة وعرض رأس السنة',
            category: 'design',
            branch: 'all',
            note: 'ربط موسم رأس السنة بعروض الموبايلات والإكسسوارات.',
            done: false
          },
          {
            id: 'w1-t6',
            day: 'mon',
            title: 'إطلاق إعلان ممول لفيديو الافتتاح',
            category: 'ad',
            branch: 'new_store',
            note: 'تحديد الجمهور المستهدف جغرافياً وتفعيل رسائل الصفحة.',
            done: false
          },
          {
            id: 'w1-t7',
            day: 'tue',
            title: 'تصوير ونشر فيديو لفرع سكاي',
            category: 'video',
            branch: 'sky',
            note: 'استعراض التشكيلة والخدمات المتوفرة داخل فرع سكاي.',
            done: false
          },
          {
            id: 'w1-t8',
            day: 'tue',
            title: 'متابعة الإعلان الممول وتحديث الكرييتف',
            category: 'ad',
            branch: 'new_store',
            note: 'مراجعة تكلفة الرسالة وتحسين التصميم أو النص الإعلاني حسب الأداء.',
            done: false
          },
          {
            id: 'w1-t9',
            day: 'wed',
            title: 'تصوير ونشر فيديو لفرع بلبن',
            category: 'video',
            branch: 'blaban',
            note: 'إبراز تجربة العميل وأحدث الأجهزة والإكسسوارات في فرع بلبن.',
            done: false
          },
          {
            id: 'w1-t10',
            day: 'wed',
            title: 'إطلاق حملة على تصميمات تصوير المنتجات',
            category: 'ad',
            branch: 'all',
            note: 'حملة مركزة على صور حقيقية واحترافية للهواتف والإكسسوارات.',
            done: false
          },
          {
            id: 'w1-t11',
            day: 'thu',
            title: 'تقرير الأسبوع الأول (الرسائل، المصاريف، عدد الفيديوهات، العائد)',
            category: 'report',
            branch: 'all',
            note: 'توثيق صافي الإنفاق مقابل الرسائل والمبيعات المحققة لوضع أساس الأسبوع الثاني.',
            done: false
          }
        ]
      },
      {
        id: 'w2',
        number: 2,
        title: 'الأسبوع ٢',
        subtitle: 'العروض، قياس الأداء ودراسة المنافسين',
        minBudget: 3000,
        maxBudget: 4000,
        currency: 'ج.م',
        focus: 'توسيع محتوى الفيديو بالعروض، تفعيل نظام KPIs، بناء ثقة العملاء من سكاي، والتواجد في فرع الأردنية.',
        tasks: [
          {
            id: 'w2-t1',
            day: 'sat',
            title: 'إعداد نظام KPIs للمبيعات والتسويق',
            category: 'strategy',
            branch: 'all',
            note: 'تحديد مؤشرات الرسائل، تكلفة العميل، معدل الإغلاق، ومبيعات كل فرع.',
            done: false
          },
          {
            id: 'w2-t2',
            day: 'sat',
            title: 'دراسة المنافسين وعروضهم في السوق',
            category: 'strategy',
            branch: 'all',
            note: 'تحليل الأسعار، الباقات، وأسلوب الإعلان لاستخلاص نقاط تفوق المغازي.',
            done: false
          },
          {
            id: 'w2-t3',
            day: 'sun',
            title: 'تصوير ونشر فيديو عروض (١) و (٢)',
            category: 'video',
            branch: 'all',
            note: 'التركيز على أفضل هواتف وإكسسوارات مبيعاً مع سعر واضح ودعوة للتواصل.',
            done: false
          },
          {
            id: 'w2-t4',
            day: 'sun',
            title: 'تصوير آراء العملاء في فرع سكاي',
            category: 'reviews',
            branch: 'sky',
            note: 'لقاءات قصيرة عفوية مع عملاء سعداء بتجربتهم والخدمة.',
            done: false
          },
          {
            id: 'w2-t5',
            day: 'mon',
            title: 'تصوير فيديو (١) لفرع الأردنية',
            category: 'video',
            branch: 'jordan',
            note: 'جولة سريعة تبرز التنوع وتوافر الأجهزة الأصلية والإكسسوارات.',
            done: false
          },
          {
            id: 'w2-t6',
            day: 'mon',
            title: 'مونتاج ونشر فيديو آراء عملاء سكاي',
            category: 'reviews',
            branch: 'sky',
            note: 'إضافة ترجمة واضحة وهوية بصرية قوية لتعزيز المصداقية.',
            done: false
          },
          {
            id: 'w2-t7',
            day: 'tue',
            title: 'تصوير ونشر فيديو عروض (٣) و (٤)',
            category: 'video',
            branch: 'all',
            note: 'استكمال سلسلة الـ ٤ فيديوهات الأسبوعية بزوايا تسويقية مختلفة.',
            done: false
          },
          {
            id: 'w2-t8',
            day: 'tue',
            title: 'إرسال عروض مخصصة حسب اهتمام العملاء (دفعة ١)',
            category: 'offers',
            branch: 'all',
            note: 'تصنيف الرسائل حسب الفئة المطلوبة (هاتف / سماعة / إكسسوار) وإرسال العرض المناسب.',
            done: false
          },
          {
            id: 'w2-t9',
            day: 'wed',
            title: 'تصوير فيديو (٢) لفرع الأردنية',
            category: 'video',
            branch: 'jordan',
            note: 'تسليط الضوء على عروض الأردنية الحصرية أو تجربة شراء عميل.',
            done: false
          },
          {
            id: 'w2-t10',
            day: 'wed',
            title: 'متابعة تفاعل العملاء مع العروض المرسلة',
            category: 'offers',
            branch: 'all',
            note: 'تسجيل العملاء الجاهزين للشراء وتحديث قائمة الاهتمامات.',
            done: false
          },
          {
            id: 'w2-t11',
            day: 'thu',
            title: 'التقرير الأسبوعي الثاني (مؤشرات KPIs والنتائج)',
            category: 'report',
            branch: 'all',
            note: 'مقارنة الأداء بالأسبوع الأول واستخراج أفضل نوع فيديو وإعلان.',
            done: false
          }
        ]
      },
      {
        id: 'w3',
        number: 3,
        title: 'الأسبوع ٣',
        subtitle: 'تغطية الفروع ورفع نسبة التحويل',
        minBudget: 5500,
        maxBudget: 6200,
        currency: 'ج.م',
        focus: 'مضاعفة الانتشار عبر ٦ تصميمات لكل الفروع و٣ فيديوهات، تطوير الردود، وقياس التحويل لعميل فعلي.',
        tasks: [
          {
            id: 'w3-t1',
            day: 'sat',
            title: 'تصميمين لفرع سكاي (٢ من أصل ٦ تصميمات)',
            category: 'design',
            branch: 'sky',
            note: 'محتوى مخصص لجمهور فرع سكاي يبرز أبرز العروض والمنتجات.',
            done: false
          },
          {
            id: 'w3-t2',
            day: 'sat',
            title: 'فحص الردود على العملاء وتطويرها',
            category: 'strategy',
            branch: 'all',
            note: 'مراجعة المحادثات، سرعة الرد، وتجهيز سكريبتات إغلاق احترافية.',
            done: false
          },
          {
            id: 'w3-t3',
            day: 'sun',
            title: 'تصميمين لفرع بلبن (٤ من أصل ٦ تصميمات)',
            category: 'design',
            branch: 'blaban',
            note: 'إبراز منتجات مميزة ودعوة واضحة لزيارة فرع بلبن.',
            done: false
          },
          {
            id: 'w3-t4',
            day: 'sun',
            title: 'تصوير آراء العملاء في فرع بلبن',
            category: 'reviews',
            branch: 'blaban',
            note: 'توثيق تجارب حقيقية لعملاء بلبن لدعم الإعلانات والثقة.',
            done: false
          },
          {
            id: 'w3-t5',
            day: 'mon',
            title: 'تصميمين لفرع الأردنية (٦ من أصل ٦ تصميمات)',
            category: 'design',
            branch: 'jordan',
            note: 'استكمال باقة الـ ٦ تصميمات (تصميمان لكل فرع).',
            done: false
          },
          {
            id: 'w3-t6',
            day: 'mon',
            title: 'تصوير ونشر الفيديو الأول (١ من ٣)',
            category: 'video',
            branch: 'all',
            note: 'فيديو إبداعي عالي التفاعل يدعم الحملات الممولة هذا الأسبوع.',
            done: false
          },
          {
            id: 'w3-t7',
            day: 'tue',
            title: 'تصوير ونشر الفيديو الثاني (٢ من ٣)',
            category: 'video',
            branch: 'all',
            note: 'مقارنة أو استعراض مميزات هاتف وإكسسواراته بأسلوب سهل وسريع.',
            done: false
          },
          {
            id: 'w3-t8',
            day: 'tue',
            title: 'مونتاج ونشر آراء عملاء فرع بلبن',
            category: 'reviews',
            branch: 'blaban',
            note: 'تعزيز الدليل الاجتماعي في الحملات الممولة الموجهة للفرع.',
            done: false
          },
          {
            id: 'w3-t9',
            day: 'wed',
            title: 'تصوير ونشر الفيديو الثالث (٣ من ٣)',
            category: 'video',
            branch: 'all',
            note: 'فيديو ختامي يدفع العميل لاتخاذ قرار الشراء أو زيارة الفرع.',
            done: false
          },
          {
            id: 'w3-t10',
            day: 'wed',
            title: 'قياس نسبة التحويل لعميل فعلي وإرسال عروض',
            category: 'offers',
            branch: 'all',
            note: 'حساب كم رسالة تحولت لزيارة أو شراء، وإعادة استهداف المهتمين بعروض جديدة.',
            done: false
          },
          {
            id: 'w3-t11',
            day: 'thu',
            title: 'التقرير الأسبوعي الثالث (نسبة التحويل وأداء الفروع)',
            category: 'report',
            branch: 'all',
            note: 'ملخص الإنفاق والعائد ونسبة التحويل لكل فرع مع تحسينات الأسبوع الأخير.',
            done: false
          }
        ]
      },
      {
        id: 'w4',
        number: 4,
        title: 'الأسبوع ٤',
        subtitle: 'الباكدج، الاستبدال، الكتالوج والولاء',
        minBudget: 5500,
        maxBudget: 6200,
        currency: 'ج.م',
        focus: 'تعظيم قيمة الفاتورة بعرض الباكدج والاستبدال، تسهيل التصفح بالكتالوج الإلكتروني، وترسيخ الثقة والولاء.',
        tasks: [
          {
            id: 'w4-t1',
            day: 'sat',
            title: 'تصميمين مع CTA لعرض الباكدج (سماعة + سكرينة + جراب مع أي موبايل جديد)',
            category: 'design',
            branch: 'all',
            note: 'تصميم واضح للقيمة المضافة مع زر دعوة مباشرة للرسائل أو الحجز.',
            done: false
          },
          {
            id: 'w4-t2',
            day: 'sat',
            title: 'إطلاق عرض استبدال القديم بجديد مع دفع الفرق',
            category: 'offers',
            branch: 'all',
            note: 'شرح شروط التقييم والاستبدال السريع لجذب العملاء الراغبين في الترقية.',
            done: false
          },
          {
            id: 'w4-t3',
            day: 'sun',
            title: 'إعداد ونشر الكتالوج الإلكتروني بالأسعار',
            category: 'catalog',
            branch: 'all',
            note: 'تنظيم الأقسام والأسعار المحدثة لتسهيل الطلب السريع من الموبايل.',
            done: false
          },
          {
            id: 'w4-t4',
            day: 'sun',
            title: 'تجهيز عروض خاصة للعملاء الدائمين',
            category: 'offers',
            branch: 'all',
            note: 'مكافآت وخصومات حصرية لتشجيع تكرار الشراء والتوصية بالمتجر.',
            done: false
          },
          {
            id: 'w4-t5',
            day: 'mon',
            title: 'تصوير محتوى صور للعروض والباكدج',
            category: 'design',
            branch: 'all',
            note: 'صور واقعية للباكدج كامل (هاتف + سماعة + سكرينة + جراب) بجودة عالية.',
            done: false
          },
          {
            id: 'w4-t6',
            day: 'mon',
            title: 'إرسال عروض العملاء الدائمين والترويج للكتالوج',
            category: 'offers',
            branch: 'all',
            note: 'حملة مباشرة لقاعدة العملاء السابقة مع رابط الكتالوج الإلكتروني.',
            done: false
          },
          {
            id: 'w4-t7',
            day: 'tue',
            title: 'تصوير محتوى فيديو للعروض والاستبدال',
            category: 'video',
            branch: 'all',
            note: 'فيديو يشرح ببساطة كيف تستفيد من الباكدج أو تبدّل موبايلك القديم.',
            done: false
          },
          {
            id: 'w4-t8',
            day: 'tue',
            title: 'تصوير فيديوهات ثقة العملاء',
            category: 'reviews',
            branch: 'all',
            note: 'تجميع قصص نجاح ولقطات تسليم الأجهزة لإزالة أي تردد عند العميل الجديد.',
            done: false
          },
          {
            id: 'w4-t9',
            day: 'wed',
            title: 'تصوير ونشر فيديو خدمة ما بعد البيع والضمان',
            category: 'video',
            branch: 'all',
            note: 'إظهار التزام المغازي بالدعم والضمان بعد استلام الجهاز.',
            done: false
          },
          {
            id: 'w4-t10',
            day: 'wed',
            title: 'متابعة تفاعل عروض الباكدج والاستبدال والكتالوج',
            category: 'ad',
            branch: 'all',
            note: 'تحسين استهداف الإعلانات على أكثر العروض تحويلاً للرسائل والمبيعات.',
            done: false
          },
          {
            id: 'w4-t11',
            day: 'thu',
            title: 'التقرير الأسبوعي وترتيب أحداث الشهر القادم',
            category: 'report',
            branch: 'all',
            note: 'تقييم الشهر بالكامل (الإنفاق، المبيعات، العائد) وبناء خطة ومناسبات الشهر القادم.',
            done: false
          }
        ]
      }
    ]
  };
}

module.exports = { createDefaultPlan, DAYS, CATEGORIES, BRANCHES };
