/* EEMP BRAND STUDIO — Bilingual i18n dictionary (Arabic first / RTL default, English second / LTR). */
(function () {
  'use strict';

  var STORAGE_KEY = 'eemp_lang';
  var currentLang = (function () {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'ar') return saved;
    } catch (e) { /* noop */ }
    return 'ar';
  })();

  var DISC_AR = {
    'All': 'الكل',
    'Spatial Identity': 'الهوية المكانية',
    'Material Systems': 'الأنظمة المادية',
    'Editorial Film': 'الأفلام التحريرية',
    'Digital Flagship': 'المنصات الرقمية'
  };

  var STRINGS = {
    ar: {
      skip: 'تخطي إلى المحتوى',
      menu: 'القائمة',
      close: 'إغلاق',
      navHome: 'الرئيسية',
      navWork: 'الأعمال',
      navAbout: 'الاستوديو',
      navLab: 'المختبر',
      navPortal: 'بوابة العملاء',
      navPlatform: 'المنصة',
      navJournal: 'المجلة',
      navContact: 'تواصل معنا',
      themeLabel: 'السمة',
      cycleTheme: 'تبديل القالب',
      startBrief: 'ابدأ موجزاً',
      openCur: 'عرض',
      readCur: 'قراءة',
      nextCur: 'التالي',

      // Home
      heroHeading: 'صناعة الهوية،\nمتصلة بالنمو المتكامل.',
      heroTagFallback: 'استوديو علامات تجارية مستقل متعدد المستأجرين متصل بمنصة التسويق الشاملة EEMP. أربعة وعشرون متخصصاً بين مونتريال وميلانو.',
      exploreWork: 'استكشف الأعمال',
      openLabLink: 'المختبر الإبداعي (طبقات وفيديو) ←',
      platformSetupLink: 'إعداد المنصة و EEMP ←',
      indexHeading: 'أعمال مختارة،\nمن 2023 حتى الآن.',
      indexLabel: 'الفهرس',
      viewSalon: 'معرض',
      viewStrip: 'شريط',
      viewIndex: 'قائمة',
      methodHeading: 'أربع مراحل،\nمنصة واحدة.',
      methodLabel: 'المنهجية',
      seasonLabel: 'في ورش العمل هذا الموسم',

      // Work
      workHeading: 'ثماني مهام،\nبإجابات ملموسة.',
      workLabel: 'الأرشيف',
      workDek: 'بدأت كل مهمة هنا على طاولات العمل بين مونتريال وميلانو. صفّ حسب التخصص أو رتّب حسب السنة.',
      sortLabel: 'الترتيب',
      sortNew: 'الأحدث',
      sortOld: 'الأقدم',
      sortAz: 'أ–ي',
      longRead: 'قراءة مطوّلة',
      readCase: 'اقرأ دراسة الحالة',
      seeProject: 'استعرض المشروع',
      allWorkBack: '← جميع الأعمال',
      nextCase: 'المشروع التالي',
      inShort: 'باختصار',
      chapters: 'الفصول',
      credits: 'فريق العمل',

      // Studio / About
      servicesHeading: 'أربعة تخصصات،\nونواة EEMP واحدة.',
      servicesLabel: 'الخدمات',
      servicesDek: 'يمزج كل مشروع بين التفكير المكاني والحرفية المادية والهندسة الرقمية الدقيقة — متزامناً مباشرة مع مساحة عمل المستأجر في EEMP.',
      estimateJump: 'احسب النطاق والجدول الزمني ↓',
      configEempLink: 'إعداد تكامل EEMP ←',
      estHeading: 'حاسبة النطاق\nوالجدول الزمني.',
      estLabel: 'التخطيط',
      estDek: 'اختر المخرجات المطلوبة لنمذجة المدة الواقعية ومراحل التنفيذ المتوازية ونطاق الاستثمار التقديري — ثم انقلها مباشرة إلى موجز مشروعك أو مساحة عمل المستأجر.',
      estPresets: 'مشاريع نموذجية',
      estClear: 'مسح',
      estCadence: 'الإيقاع',
      paceStandard: 'قياسي',
      paceAccelerated: 'متسارع',
      paceUnhurried: 'هادئ',
      estFootprint: 'النطاق الجغرافي',
      marketSingle: 'سوق واحد',
      marketMulti: 'متعدد الأسواق',
      peopleHeading: 'الفريق\nحول الطاولة.',
      peopleExtra: 'بالإضافة إلى أربعة عشر معمارياً ومصمم خطوط ومنتجاً ومهندس تسويق عبر الورشتين.',
      citiesHeading: 'مدينتان،\nبفارق ست ساعات.',
      principlesLabel: 'خمس ركائز نلتزم بها',
      clientsLabel: 'شركاء المسيرة',
      clientsDek: 'قائمة مختارة من الفنادق والحرفيين والناشرين والمؤسسات التي وثقت بـ EEMP Brand Studio منذ 2016.',

      // Creative Lab
      labHeading: 'الطبقات القابلة للتعديل\nواستوديو الفيديو.',
      labLabel: 'المختبر الإبداعي',
      labDek: 'ولّد رسوماً متجهة متعددة الطبقات (SVG) قابلة للتعديل الكامل عبر Nano Banana 3، وحوّل الصور أو النصوص إلى مقاطع فيديو سينمائية (16:9 و 9:16) عبر Gemini Omni Flash.',
      labToPlatform: 'افتح تحليلات المنصة ←',
      labToBrief: 'افتح مساعد الموجز ←',

      // Client Portal
      portalHeading: 'بوابة العملاء الآمنة\nواعتماد المراحل.',
      portalLabel: 'بوابة العملاء',
      portalDek: 'مساحة موثّقة لأصحاب المصلحة المدعوين لمراجعة المخرجات الجارية، والتوقيع على المراحل، وتصدير حزمة العلامة التجارية، وإدارة الحساب والصورة الشخصية وكلمة المرور.',
      openPortalLink: 'افتح بوابة العملاء ←',

      // Platform
      platformHeading: 'مساحات متعددة المستأجرين\nوتكامل EEMP.',
      platformLabel: 'المنصة',
      platformDek: 'أنشئ مساحات استوديو معزولة لكل مستأجر مع هوية مرئية مخصصة، وبوابة عملاء آمنة، وتحليلات فورية، وتصدير حزمة العلامة التجارية، ومزامنة EEMP.',
      openBriefLink: 'افتح مساعد الموجز الذكي ←',
      tabAnalytics: '01 الإيرادات والتحويل',
      tabTenants: '02 المساحات والصلاحيات',
      tabEemp: '03 تكامل EEMP والـ SDK',
      tabPipeline: '04 خط الموجزات والسجل',
      tabPortalAdmin: '05 بوابة العملاء والحساب',
      tabBrandExport: '06 تصدير العلامة التجارية',
      signedInPrefix: 'مسجل الدخول',
      previewBlueprint: 'معاينة المنصة · سجّل الدخول لإدارة مساحات حية',
      previewDesc: 'سجّل الدخول عبر Google لإنشاء مساحات متعددة المستأجرين وحفظ إعدادات EEMP ومزامنة الموجزات في Firestore.',
      signInGoogle: 'تسجيل الدخول عبر Google',
      loadSamples: 'تحميل مساحات تجريبية',
      signOut: 'تسجيل الخروج',
      kpiActiveTenant: 'المستأجر النشط',
      kpiEempOrg: 'مؤسسة EEMP',
      kpiEempMods: 'وحدات EEMP',
      kpiPipeline: 'خط موجزات المستأجر',
      briefsUnit: 'موجز',
      syncEventsLogged: 'حدث مزامنة مسجل',

      // Contact
      contactHeading: 'حوّل ملاحظاتك الأولية\nإلى موجز جاهز لـ EEMP.',
      contactLabel: 'مساعد الموجز',
      contactDek: 'شارك أهدافك أو تحدياتك الأولية أدناه ليقوم مساعد Gemini بصياغة موجز مشروع منظم ومربوط مباشرة بقنوات حملات EEMP ومؤشرات الإسناد.',
      skipLetter: 'الانتقال مباشرة لرسالة التواصل ↓',
      manageTenantLink: 'إدارة المستأجر ومزامنة EEMP ←',
      tryExample: 'جرّب مثالاً جاهزاً',
      brandOrgLabel: 'العلامة التجارية أو المؤسسة',
      timingLabel: 'التوقيت أو الموقع المستهدف',
      goalsLabel: 'الأهداف والتحديات والسياق العام',
      goalsPlaceholder: 'أخبرنا بما تبنيه حالياً، وما الذي يحتاج إلى تطوير، ومن هو جمهورك المستهدف، وأهم مواعيد الإطلاق...',
      draftBriefBtn: 'صياغة موجز منظم',
      draftingBriefBtn: 'جارٍ صياغة الموجز…',
      dearStudio: 'إلى الاستوديو',
      sealAndSend: 'إرسال الرسالة',
      beforeYouWrite: 'قبل أن تكتب لنا.',
      notesLabel: 'ملاحظات',
      platformDeskTitle: 'مكتب EEMP',
      platformDeskSub: 'تأهيل المستأجرين وتكامل واجهات EEMP.',

      // Journal
      journalHeading: 'مذكرات من\nورشتي العمل.',
      journalLabel: 'المجلة',
      journalDek: 'رسائل ومقالات حول الطباعة المكانية والورق الفاخر والتصوير التحريري وبناء المنصات الرقمية المتصلة بـ EEMP.',
      allDispatches: '← جميع المقالات',
      nextDispatch: 'المقال التالي',
      minRead: 'دقائق قراءة',

      // Footer
      localTime: 'التوقيت المحلي',
      writeToUs: 'راسلنا',
      activeWorkspace: 'المساحة النشطة',
      backToTop: 'العودة للأعلى',
      footerSub: 'EEMP Brand Studio — استوديو علامات تجارية متعدد المستأجرين لمنصة التسويق الشاملة.',
      daylight: 'نهاراً',
      afterDark: 'ليلاً'
    },
    en: {
      skip: 'Skip to content',
      menu: 'Menu',
      close: 'Close',
      navHome: 'Index',
      navWork: 'Work',
      navAbout: 'Studio',
      navLab: 'Lab',
      navPortal: 'Client Portal',
      navPlatform: 'Platform',
      navJournal: 'Journal',
      navContact: 'Contact',
      themeLabel: 'Theme',
      cycleTheme: 'Switch theme',
      startBrief: 'Start a brief',
      openCur: 'Open',
      readCur: 'Read',
      nextCur: 'Next',

      heroHeading: 'Brand craft, wired\ninto end-to-end growth.',
      heroTagFallback: 'An independent multi-tenant brand studio wired into EEMP (End-to-End Marketing Platform). Twenty-four people between Montreal and Milan.',
      exploreWork: 'Explore the work',
      openLabLink: 'Creative Lab (Layers & Video) \u2192',
      platformSetupLink: 'Multi-tenant & EEMP setup \u2192',
      indexHeading: 'Selected work,\n2023 to now.',
      indexLabel: 'Index',
      viewSalon: 'Salon',
      viewStrip: 'Strip',
      viewIndex: 'Index',
      methodHeading: 'Four phases,\none platform.',
      methodLabel: 'Method',
      seasonLabel: 'In the workshops this season',

      workHeading: 'Eight commissions,\nanswered.',
      workLabel: 'Archive',
      workDek: 'Every commission here began across EEMP Brand Studio\u2019s Montreal and Milan worktables. Filter by practice or sort by year, and hover a title to bring its plate forward.',
      sortLabel: 'Sort',
      sortNew: 'Newest',
      sortOld: 'Oldest',
      sortAz: 'A\u2013Z',
      longRead: 'Long read',
      readCase: 'Read the case',
      seeProject: 'See the project',
      allWorkBack: '\u2190 All work',
      nextCase: 'Next case',
      inShort: 'In short',
      chapters: 'Chapters',
      credits: 'Credits',

      servicesHeading: 'Four practices,\none EEMP core.',
      servicesLabel: 'Services',
      servicesDek: 'Every engagement blends spatial thinking, physical craft, and measured digital engineering \u2014 synchronized directly with your tenant\u2019s EEMP workspace.',
      estimateJump: 'Estimate scope & timeline \u2193',
      configEempLink: 'Configure EEMP integration \u2192',
      estHeading: 'Scope & timeline\nestimator.',
      estLabel: 'Planning',
      estDek: 'Select the deliverables you have in mind to model realistic studio duration, parallel phase cadence, and an indicative investment range \u2014 then carry into a brief or commit directly to your tenant workspace.',
      estPresets: 'Typical commissions',
      estClear: 'Clear',
      estCadence: 'Cadence',
      paceStandard: 'Standard',
      paceAccelerated: 'Accelerated',
      paceUnhurried: 'Unhurried',
      estFootprint: 'Footprint',
      marketSingle: 'Single Market',
      marketMulti: 'Multi-Region',
      peopleHeading: 'The people\nat the table.',
      peopleExtra: 'Plus fourteen architects, typographers, producers, and marketing engineers across both workshops.',
      citiesHeading: 'Two cities,\nsix hours apart.',
      principlesLabel: 'Five things we hold to',
      clientsLabel: 'In good company',
      clientsDek: 'A partial list of the hotels, makers, publishers, and institutions who have trusted EEMP Brand Studio since 2016.',

      labHeading: 'Editable layers\n& video studio.',
      labLabel: 'Creative Lab',
      labDek: 'Generate editable layered SVG graphics with Nano Banana 3, animate uploaded photos into motion, and create 16:9 or 9:16 brand films from text with Gemini Omni Flash.',
      labToPlatform: 'Open Platform analytics \u2192',
      labToBrief: 'Open Brief Assistant \u2192',

      portalHeading: 'Secure client portal\n& milestone sign-off.',
      portalLabel: 'Client Portal',
      portalDek: 'An invite-only workspace where client stakeholders review ongoing deliverables, sign off on locked milestones, export multi-format brand kits, and manage their profile and password.',
      openPortalLink: 'Open Client Portal \u2192',

      platformHeading: 'Multi-tenant workspaces\n& EEMP setup.',
      platformLabel: 'Platform',
      platformDek: 'Provision isolated brand studio tenants with white-label identity tokens, secure client portal governance, multi-theme templates, brand kit export, and verified EEMP routing.',
      openBriefLink: 'Open Gemini Brief Assistant \u2192',
      tabAnalytics: '01 Revenue & Conversion',
      tabTenants: '02 Workspaces & RBAC',
      tabEemp: '03 EEMP Integration & SDK',
      tabPipeline: '04 Brief Pipeline & Logs',
      tabPortalAdmin: '05 Portal & Account Panel',
      tabBrandExport: '06 Brand Export',
      signedInPrefix: 'Signed in',
      previewBlueprint: 'Preview blueprint \u00b7 Sign in to manage live tenants',
      previewDesc: 'Sign in with Google to provision isolated multi-tenant workspaces, save EEMP integration rules, and sync briefs into Firestore.',
      signInGoogle: 'Sign in with Google',
      loadSamples: 'Load sample tenants',
      signOut: 'Sign out',
      kpiActiveTenant: 'Active tenant',
      kpiEempOrg: 'EEMP organization',
      kpiEempMods: 'EEMP modules',
      kpiPipeline: 'Tenant pipeline',
      briefsUnit: 'briefs',
      syncEventsLogged: 'EEMP sync events logged',

      contactHeading: 'Turn rough notes into\nan EEMP-ready brief.',
      contactLabel: 'Brief Assistant',
      contactDek: 'Share rough goals, constraints, or half-formed ideas below. Our Gemini-powered brief assistant shapes them into a studio-ready project brief mapped directly to EEMP campaign channels and attribution KPIs.',
      skipLetter: 'Skip straight to inquiry letter \u2193',
      manageTenantLink: 'Manage tenant & EEMP sync \u2192',
      tryExample: 'Try an example',
      brandOrgLabel: 'Brand or organization',
      timingLabel: 'Target timing or location',
      goalsLabel: 'Rough goals, challenges, or context',
      goalsPlaceholder: 'Tell us what you are building, what feels outdated or fragmented today, who needs to care, and any key launch milestones...',
      draftBriefBtn: 'Draft structured brief',
      draftingBriefBtn: 'Drafting brief\u2026',
      dearStudio: 'Dear Studio',
      sealAndSend: 'Seal and send',
      beforeYouWrite: 'Before you write.',
      notesLabel: 'Notes',
      platformDeskTitle: 'EEMP Desk',
      platformDeskSub: 'Multi-tenant onboarding & EEMP API inquiries.',

      journalHeading: 'Notes from\ntwo workshops.',
      journalLabel: 'Journal',
      journalDek: 'Occasional dispatches on spatial typography, wet-strength paper stocks, dawn photography, and building EEMP-connected digital flagships between Montreal and Milan.',
      allDispatches: '\u2190 All dispatches',
      nextDispatch: 'Next dispatch',
      minRead: 'min read',

      localTime: 'Local time',
      writeToUs: 'Write to us',
      activeWorkspace: 'Active workspace',
      backToTop: 'Back to top',
      footerSub: 'EEMP Brand Studio \u2014 Multi-Tenant Brand Studio for the End-to-End Marketing Platform.',
      daylight: 'Daylight',
      afterDark: 'After dark'
    }
  };

  function applyDocDir(lang) {
    document.documentElement.lang = lang === 'en' ? 'en' : 'ar';
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  }

  applyDocDir(currentLang);

  window.EEMP_I18N = {
    getLang: function () { return currentLang; },
    isAr: function () { return currentLang === 'ar'; },
    setLang: function (next) {
      var normalized = next === 'en' ? 'en' : 'ar';
      if (normalized === currentLang) return normalized;
      currentLang = normalized;
      try { localStorage.setItem(STORAGE_KEY, normalized); } catch (e) { /* noop */ }
      applyDocDir(normalized);
      window.dispatchEvent(new CustomEvent('eemp-lang-change', { detail: { lang: normalized } }));
      return normalized;
    },
    t: function (key) {
      var dict = STRINGS[currentLang] || STRINGS.ar;
      return dict[key] != null ? dict[key] : (STRINGS.en[key] || key);
    },
    disc: function (name) {
      if (currentLang === 'ar' && DISC_AR[name]) return DISC_AR[name];
      return name;
    }
  };
})();
