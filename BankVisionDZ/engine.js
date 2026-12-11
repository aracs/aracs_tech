/* Bank Vision DZ — Simulation engine: state, seed, helpers, calculations, charts, IO */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'bankvision_dz_state_v2';
  const SESSION_KEY = 'bankvision_dz_session_v2';

  /* ---------- i18n ---------- */
  const DICT = {
    tagline: ['Banking Performance Management & Analysis', 'نظام إدارة وتحليل الأداء البنكي'],
    loginTitle: ['Welcome back', 'مرحباً بعودتك'],
    loginSub: ['Sign in to the performance intelligence platform', 'سجّل الدخول إلى منصة ذكاء الأداء'],
    loginKicker: ['Secure workspace', 'مساحة عمل آمنة'],
    loginShowEyebrow: ['Performance intelligence', 'ذكاء الأداء'],
    loginShowTitle: ['Every branch. Every metric. One clear view.', 'كل فرع. كل مؤشر. رؤية واحدة واضحة.'],
    loginShowSub: ['The performance command centre for analysts, branch leaders and executives — calm, precise and always in scope.', 'مركز قيادة الأداء للمحللين وقادة الفروع والمسؤولين التنفيذيين — هادئ ودقيق وضمن النطاق دائماً.'],
    loginSecure: ['Local demo session', 'جلسة تجريبية محلية'],
    loginPreviewLabel: ['Net performance index', 'مؤشر الأداء الصافي'],
    loginPreviewAchieved: ['Achieved', 'المحقق'],
    loginPreviewTarget: ['Target', 'المستهدف'],
    loginPreviewRisk: ['At risk', 'معرض للخطر'],
    loginLocalNote: ['Runs entirely in your browser — nothing leaves this device.', 'يعمل بالكامل داخل متصفحك — لا تغادر البيانات هذا الجهاز.'],
    loginFootNote: ['Browser simulation · v1.0', 'محاكاة في المتصفح · الإصدار 1.0'],
    loginFeatData: ['Unified data', 'بيانات موحّدة'],
    loginFeatDataSub: ['Records, operations and validation in one place.', 'السجلات والعمليات والتحقق في مكان واحد.'],
    loginFeatKpi: ['Live KPI intelligence', 'ذكاء فوري للمؤشرات'],
    loginFeatKpiSub: ['Targets, achievement and trends computed instantly.', 'المستهدفات ونسب التحقيق والاتجاهات تُحسب فورياً.'],
    loginFeatSecure: ['Role-aware security', 'أمان حسب الدور'],
    loginFeatSecureSub: ['Scoped access and a complete local audit trail.', 'وصول محدّد النطاق وسجل تدقيق محلي كامل.'],
    loginMetricRecords: ['records', 'سجل'],
    loginMetricKpis: ['KPIs', 'مؤشر'],
    loginMetricBranches: ['branches', 'فرع'],
    goodMorning: ['Good morning', 'صباح الخير'],
    goodAfternoon: ['Good afternoon', 'مساء الخير'],
    goodEvening: ['Good evening', 'طاب مساؤك'],
    pulseTitle: ['Performance pulse', 'نبض الأداء'],
    pulseSub: ['A live read on revenue, margin and momentum across your scope.', 'قراءة حية للإيرادات والهامش والزخم ضمن نطاقك.'],
    quickActions: ['Quick actions', 'إجراءات سريعة'],
    momentum: ['Momentum', 'الزخم'],
    username: ['Username', 'اسم المستخدم'],
    password: ['Password', 'كلمة المرور'],
    signIn: ['Sign in', 'تسجيل الدخول'],
    demoAccounts: ['Demo accounts', 'حسابات تجريبية'],
    useAdmin: ['Use admin', 'استخدم المدير'],
    demoHint: ['All data is simulated locally in your browser. Any password from the list works for the matching username.', 'كل البيانات محاكاة محلياً داخل متصفحك. أي كلمة مرور من القائمة تعمل مع اسم المستخدم المقابل.'],
    loginNewHere: ['New to the platform?', 'جديد على المنصة؟'],
    loginCreateAccount: ['Create an account', 'إنشاء حساب'],
    loginSignupKicker: ['Self-service access', 'وصول ذاتي'],
    loginSignupTitle: ['Create your account', 'أنشئ حسابك'],
    loginSignupSub: ['Choose your role, set a password and start exploring immediately.', 'اختر دورك، عيّن كلمة مرور، وابدأ الاستكشاف فوراً.'],
    loginFullName: ['Full name', 'الاسم الكامل'],
    loginFullNamePh: ['e.g. Amine Saadi', 'مثال: أمين سعدي'],
    loginEmailOpt: ['Email (optional)', 'البريد الإلكتروني (اختياري)'],
    loginConfirmPass: ['Confirm password', 'تأكيد كلمة المرور'],
    loginRole: ['Role', 'الدور'],
    loginBranch: ['Branch', 'الفرع'],
    loginAllBranches: ['All branches', 'كل الفروع'],
    loginHaveAccount: ['Already have an account?', 'لديك حساب بالفعل؟'],
    loginCreateBtn: ['Create account', 'إنشاء الحساب'],
    loginSignupNote: ['Your account is stored only in this browser. No data leaves this device.', 'يُحفظ حسابك داخل هذا المتصفح فقط. لا تغادر أي بيانات هذا الجهاز.'],
    suErrName: ['Please enter your full name.', 'يرجى إدخال اسمك الكامل.'],
    suErrUser: ['Username must be 3–20 characters using letters, numbers, dot, dash or underscore.', 'يجب أن يكون اسم المستخدم من 3 إلى 20 حرفاً باستخدام الحروف والأرقام والنقطة والشرطة أو الشرطة السفلية.'],
    suErrUserTaken: ['That username is already taken.', 'اسم المستخدم مستخدم بالفعل.'],
    suErrEmail: ['Please enter a valid email address.', 'يرجى إدخال بريد إلكتروني صالح.'],
    suErrPass: ['Password must be at least 6 characters.', 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'],
    suErrPassMatch: ['Passwords do not match.', 'كلمتا المرور غير متطابقتين.'],
    suErrBranch: ['Branch managers need a specific branch.', 'يحتاج مدير الفرع إلى فرع محدد.'],
    suErrRole: ['That role cannot be self-assigned.', 'لا يمكن تعيين هذا الدور ذاتياً.'],
    suSuccess: ['Account created — welcome aboard!', 'تم إنشاء الحساب — مرحباً بك!'],
    simulationBadge: ['Simulation MVP', 'نسخة محاكاة'],
    systemOnline: ['System online', 'النظام متصل'],
    workspace: ['Workspace', 'مساحة العمل'],
    search: ['Search pages, KPIs, branches...', 'ابحث في الصفحات والمؤشرات والفروع...'],
    profile: ['My profile', 'ملفي الشخصي'],
    settings: ['Settings', 'الإعدادات'],
    backupData: ['Backup data', 'نسخ احتياطي'],
    restoreData: ['Restore data', 'استعادة البيانات'],
    logout: ['Sign out', 'تسجيل الخروج'],
    simDisclaimer: ['Simulation environment — no real banking data', 'بيئة محاكاة — لا توجد بيانات بنكية حقيقية'],
    dashboard: ['Dashboard', 'لوحة القيادة'],
    data: ['Banking data', 'البيانات البنكية'],
    operations: ['Operations', 'العمليات التشغيلية'],
    financial: ['Financial analysis', 'التحليل المالي'],
    operational: ['Operational analysis', 'التحليل التشغيلي'],
    kpis: ['KPI engine', 'محرك المؤشرات'],
    benchmark: ['Benchmarking', 'المقارنة المرجعية'],
    bsc: ['Balanced scorecard', 'بطاقة الأداء المتوازن'],
    goals: ['Goals & plans', 'الأهداف والخطط'],
    gaps: ['Gap analysis', 'تحليل الانحرافات'],
    alerts: ['Alerts', 'التنبيهات'],
    insights: ['AI & insights', 'التحليل الذكي'],
    reports: ['Reports', 'التقارير'],
    admin: ['System administration', 'إدارة النظام'],
    overview: ['Overview', 'نظرة عامة'],
    analysis: ['Analysis', 'التحليل'],
    strategy: ['Strategy', 'الاستراتيجية'],
    intelligence: ['Intelligence', 'الذكاء والدعم'],
    system: ['System', 'النظام'],
    add: ['Add', 'إضافة'],
    edit: ['Edit', 'تعديل'],
    remove: ['Delete', 'حذف'],
    view: ['View', 'عرض'],
    save: ['Save', 'حفظ'],
    cancel: ['Cancel', 'إلغاء'],
    close: ['Close', 'إغلاق'],
    confirm: ['Confirm', 'تأكيد'],
    searchPh: ['Search...', 'بحث...'],
    all: ['All', 'الكل'],
    period: ['Period', 'الفترة'],
    branch: ['Branch', 'الفرع'],
    status: ['Status', 'الحالة'],
    target: ['Target', 'المستهدف'],
    actual: ['Actual', 'الفعلي'],
    achievement: ['Achievement', 'نسبة التحقيق'],
    deviation: ['Deviation', 'الانحراف'],
    trend: ['Trend', 'الاتجاه'],
    value: ['Value', 'القيمة'],
    name: ['Name', 'الاسم'],
    code: ['Code', 'الرمز'],
    type: ['Type', 'النوع'],
    owner: ['Owner', 'المسؤول'],
    date: ['Date', 'التاريخ'],
    actions: ['Actions', 'الإجراءات'],
    noData: ['No data to display', 'لا توجد بيانات لعرضها'],
    total: ['Total', 'الإجمالي'],
    revenue: ['Revenue', 'الإيرادات'],
    costs: ['Costs', 'التكاليف'],
    profit: ['Net profit', 'صافي الربح'],
    margin: ['Profit margin', 'هامش الربح'],
    loans: ['Loans', 'القروض'],
    deposits: ['Deposits', 'الودائع'],
    customers: ['Customers', 'العملاء'],
    transactions: ['Transactions', 'العمليات'],
    processing: ['Processing time', 'زمن المعالجة'],
    satisfaction: ['Satisfaction', 'رضا العملاء'],
    staff: ['Staff', 'الموظفون'],
    npl: ['NPL', 'الدين المعدوم'],
    liquidity: ['Liquidity', 'السيولة'],
    assets: ['Assets', 'الأصول'],
    quarter: ['Quarter', 'الربع'],
    monthly: ['Monthly', 'شهري'],
    quarterly: ['Quarterly', 'فصلي'],
    yearly: ['Yearly', 'سنوي'],
    currentVsPrevious: ['Current vs previous period', 'الحالي مقابل الفترة السابقة'],
    previous: ['Previous', 'السابق'],
    lastYear: ['Same period last year', 'نفس الفترة من السنة الماضية'],
    best: ['Best performer', 'الأفضل أداءً'],
    gap: ['Gap', 'الفجوة'],
    rank: ['Rank', 'الترتيب'],
    formula: ['Formula', 'المعادلة'],
    source: ['Data source', 'مصدر البيانات'],
    definition: ['Definition', 'التعريف'],
    method: ['Calculation method', 'طريقة الاحتساب'],
    active: ['Active', 'مفعل'],
    inactive: ['Inactive', 'معطل'],
    successSave: ['Saved successfully', 'تم الحفظ بنجاح'],
    successDelete: ['Deleted successfully', 'تم الحذف بنجاح'],
    confirmDelete: ['Are you sure you want to delete this item?', 'هل أنت متأكد من حذف هذا العنصر؟'],
    required: ['Please complete all required fields', 'يرجى إكمال جميع الحقول المطلوبة'],
    comingSoon: ['This feature is being prepared in the simulation', 'هذه الميزة قيد التجهيز في المحاكاة'],

    quickActions: ['Quick actions', 'إجراءات سريعة'],
    addData: ['Add record', 'إضافة سجل'],
    importData: ['Import file', 'استيراد ملف'],
    newReport: ['New report', 'تقرير جديد'],
    runAnalysis: ['Run analysis', 'تشغيل التحليل'],
    kpiHighlights: ['KPI highlights', 'أبرز المؤشرات'],
    revenueCostTrend: ['Revenue & cost trend', 'اتجاه الإيرادات والتكاليف'],
    branchShare: ['Revenue share by branch', 'حصة الفروع من الإيرادات'],
    branchLeaderboard: ['Branch leaderboard', 'ترتيب الفروع'],
    recentAlerts: ['Recent alerts', 'أحدث التنبيهات'],
    recentActivity: ['Recent activity', 'آخر النشاطات'],
    viewAll: ['View all', 'عرض الكل'],

    records: ['Records', 'السجلات'],
    validation: ['Data quality', 'جودة البيانات'],
    imports: ['Imports', 'الاستيراد'],
    addRecord: ['Add record', 'إضافة سجل'],
    approve: ['Approve', 'اعتماد'],
    reject: ['Reject', 'رفض'],
    approveAll: ['Approve all valid', 'اعتماد الكل الصالح'],
    rejectAll: ['Reject all invalid', 'رفض الكل غير الصالح'],
    pendingApproval: ['Pending approval', 'بانتظار الاعتماد'],
    approved: ['Approved', 'معتمد'],
    rejected: ['مرفوض', 'مرفوض'],
    valid: ['Valid', 'صالح'],
    invalid: ['Invalid', 'غير صالح'],
    issues: ['Issues', 'ملاحظات'],
    source: ['Source', 'المصدر'],
    manual: ['Manual', 'يدوي'],
    import: ['Import', 'استيراد'],
    fileImport: ['Import Excel / CSV', 'استيراد Excel / CSV'],
    dropHere: ['Drop your file here or click to browse', 'أسقط الملف هنا أو انقر للاختيار'],
    supportedFormats: ['CSV, TXT, XLSX supported · headers are auto-detected', 'يدعم CSV و TXT و XLSX · يتم كشف العناوين تلقائياً'],
    importResult: ['Import result', 'نتيجة الاستيراد'],
    rowsFound: ['Rows found', 'صفوف تم العثور عليها'],
    validRows: ['Valid rows', 'صفوف صالحة'],
    invalidRows: ['Invalid rows', 'صفوف غير صالحة'],
    duplicates: ['Duplicates', 'صفوف مكررة'],
    downloadTemplate: ['Download template', 'تحميل قالب'],

    customersTab: ['Customers', 'العملاء'],
    loansTab: ['Loans & financing', 'القروض والتمويل'],
    depositsTab: ['Deposits & investments', 'الودائع والاستثمارات'],
    transactionsTab: ['Transactions', 'العمليات المصرفية'],
    requestsTab: ['Files & requests', 'الملفات والطلبات'],
    segment: ['Segment', 'الفئة'],
    amount: ['Amount', 'المبلغ'],
    duration: ['Duration (months)', 'المدة (أشهر)'],
    rate: ['Rate %', 'نسبة الفائدة'],
    instrument: ['Instrument', 'الأداة'],
    processed: ['Processed', 'تمت المعالجة'],
    opened: ['Opened', 'تاريخ الفتح'],

    kpiLibrary: ['KPI library', 'مكتبة المؤشرات'],
    newKpi: ['New KPI', 'مؤشر جديد'],
    category: ['Category', 'الفئة'],
    unit: ['Unit', 'الوحدة'],
    direction: ['Direction', 'الاتجاه'],
    higherBetter: ['Higher is better', 'الأعلى أفضل'],
    lowerBetter: ['Lower is better', 'الأدنى أفضل'],
    warningLimit: ['Warning limit', 'حد التحذير'],
    criticalLimit: ['Critical limit', 'حد الحرج'],
    calculate: ['Calculate', 'احتساب'],
    kpiDetails: ['KPI details', 'تفاصيل المؤشر'],
    calculationTrace: ['Calculation trace', 'خطوات الاحتساب'],
    history: ['History', 'السجل الزمني'],
    availableFields: ['Available fields', 'الحقول المتاحة'],
    performanceLevel: ['Performance level', 'مستوى الأداء'],
    excellent: ['Excellent', 'ممتاز'],
    good: ['Good', 'جيد'],
    warning: ['Warning', 'تحذير'],
    critical: ['Critical', 'حرج'],

    benchmarkView: ['Comparison view', 'عرض المقارنة'],
    byBranch: ['By branch', 'حسب الفرع'],
    byPeriod: ['By period', 'حسب الفترة'],
    rankingTable: ['Ranking table', 'جدول الترتيب'],
    periodComparison: ['Period comparison', 'مقارنة الفترات'],
    gapMatrix: ['Branch gap matrix', 'مصفوفة فجوات الفروع'],
    createBenchmarkReport: ['Create benchmark report', 'إنشاء تقرير مقارنة'],

    objectives: ['Strategic objectives', 'الأهداف الاستراتيجية'],
    financialPerspective: ['Financial', 'المالي'],
    customerPerspective: ['Customer', 'العملاء'],
    internalPerspective: ['Internal processes', 'العمليات الداخلية'],
    learningPerspective: ['Learning & growth', 'التعلم والنمو'],
    addObjective: ['Add objective', 'إضافة هدف'],
    correctiveAction: ['Corrective action', 'إجراء تصحيحي'],
    linkedKpis: ['Linked KPIs', 'المؤشرات المرتبطة'],

    newGoal: ['New goal', 'هدف جديد'],
    goalTitle: ['Goal title', 'عنوان الهدف'],
    duePeriod: ['Due period', 'الفترة المستهدفة'],
    progress: ['Progress', 'التقدم'],
    achieved: ['Achieved', 'محقق'],
    atRisk: ['At risk', 'عرض للخطر'],
    late: ['Late', 'متأخر'],
    notStarted: ['Not started', 'لم يبدأ'],
    addAction: ['Add corrective action', 'إضافة إجراء تصحيحي'],
    markAchieved: ['Mark achieved', 'وضع كمحقق'],

    gapOverview: ['Gap overview', 'نظرة عامة على الفجوات'],
    topGaps: ['Top performance gaps', 'أكبر فجوات الأداء'],
    createGoal: ['Create corrective goal', 'إنشاء هدف تصحيحي'],
    gapTrend: ['Gap trend vs previous period', 'تطور الفجوة مقابل الفترة السابقة'],

    createRule: ['Create alert rule', 'إنشاء قاعدة تنبيه'],
    alertRules: ['Alert rules', 'قواعد التنبيه'],
    condition: ['Condition', 'الشرط'],
    below: ['Falls below', 'أقل من'],
    above: ['Exceeds', 'أعلى من'],
    recipients: ['Recipients', 'المستلمون'],
    acknowledge: ['Acknowledge', 'إشعار بالاستلام'],
    resolve: ['Resolve', 'معالجة'],
    acknowledged: ['Acknowledged', 'تم الاستلام'],
    resolved: ['معالج', 'معالج'],
    open: ['Open', 'مفتوح'],
    high: ['High', 'مرتفع'],
    medium: ['Medium', 'متوسط'],
    low: ['Low', 'منخفض'],

    insightIntro: ['Insights are generated from simulated data. They show basis and limits and are not confirmed facts or final decisions.', 'تُولَّد الرؤى من بيانات محاكاة. تعرض الأساس والحدود ولا تُعد حقائق مؤكدة أو قرارات نهائية.'],
    runAgain: ['Re-run analysis', 'إعادة التحليل'],
    trendAnalysis: ['Trend analysis', 'تحليل الاتجاهات'],
    anomalyDetection: ['Anomaly detection', 'كشف القيم غير الطبيعية'],
    correlations: ['Indicator correlations', 'العلاقات بين المؤشرات'],
    forecast: ['Forecast (indicative)', 'التنبؤ (إرشادي)'],
    recommendations: ['Recommendations', 'التوصيات'],
    confidence: ['Confidence', 'درجة الثقة'],
    basis: ['Basis', 'الأساس'],
    limits: ['Limits', 'الحدود'],
    declining: ['Declining', 'تراجع'],
    improving: ['Improving', 'تحسن'],
    stable: ['Stable', 'مستقر'],

    reportBuilder: ['Report builder', 'منشئ التقارير'],
    reportTitle: ['Report title', 'عنوان التقرير'],
    sections: ['Sections to include', 'الأقسام المضمنة'],
    preview: ['Preview', 'معاينة'],
    generateSave: ['Generate & save', 'إنشاء وحفظ'],
    saveTemplate: ['Save as template', 'حفظ كقالب'],
    exportPdf: ['Export PDF', 'تصدير PDF'],
    exportExcel: ['Export Excel', 'تصدير Excel'],
    reportHistory: ['Report history', 'سجل التقارير'],
    templates: ['Templates', 'قوالب'],
    noTemplate: ['No template', 'بدون قالب'],
    createdBy: ['Created by', 'أعدّه'],
    createdAt: ['Created at', 'تاريخ الإنشاء'],
    summarySection: ['Executive summary', 'ملخص إداري'],
    financialSection: ['Financial performance', 'الأداء المالي'],
    operationalSection: ['Operational performance', 'الأداء التشغيلي'],
    branchSection: ['Branch comparison', 'مقارنة الفروع'],
    bscSection: ['Balanced scorecard', 'بطاقة الأداء المتوازن'],
    gapSection: ['Gap analysis', 'تحليل الانحرافات'],
    alertSection: ['Alerts', 'التنبيهات'],

    organizations: ['Organizations', 'المؤسسات'],
    branchesTab: ['Branches', 'الفروع'],
    usersTab: ['Users', 'المستخدمون'],
    rolesTab: ['Roles & permissions', 'الأدوار والصلاحيات'],
    integrations: ['Integrations', 'التكاملات'],
    backups: ['Backups', 'النسخ الاحتياطي'],
    auditLog: ['Audit log', 'سجل التدقيق'],
    health: ['System health', 'حالة النظام'],
    generalSettings: ['General settings', 'الإعدادات العامة'],
    language: ['Language', 'اللغة'],
    theme: ['Theme', 'المظهر'],
    light: ['Light', 'فاتح'],
    dark: ['Dark', 'داكن'],
    deployment: ['Deployment', 'نموذج النشر'],
    onPremise: ['On-premise (simulated)', 'داخل البنية المحلية (محاكاة)'],
    dedicatedCloud: ['Dedicated cloud (simulated)', 'سحابة مخصصة (محاكاة)'],
    testConnection: ['Test connection', 'اختبار الاتصال'],
    syncNow: ['Sync now', 'مزامنة الآن'],
    createBackup: ['Create backup', 'إنشاء نسخة'],
    restoreBackup: ['Restore backup', 'استعادة نسخة'],
    runDiagnostics: ['Run diagnostics', 'تشغيل الفحص'],
    permissions: ['Permissions', 'الصلاحيات'],
    read: ['Read', 'قراءة'],
    create: ['Create', 'إضافة'],
    update: ['Edit', 'تعديل'],
    delete: ['Delete', 'حذف'],
    export: ['Export', 'تصدير'],
    scope: ['Access scope', 'نطاق الوصول'],
    allOrgs: ['All organizations', 'كل المؤسسات'],
    orgScope: ['Organization', 'المؤسسة'],
    branchScope: ['Own branch', 'الفرع الخاص'],
    activeUsers: ['Active users', 'المستخدمون النشطون'],
    usernameLbl: ['Username', 'اسم المستخدم'],
    role: ['Role', 'الدور'],
    disable: ['Disable', 'تعطيل'],
    enable: ['Enable', 'تفعيل'],
    modules: ['Modules', 'الوحدات'],
    lastBackup: ['Last backup', 'آخر نسخة احتياطية'],
    storageUsed: ['Storage used', 'المساحة المستخدمة'],
    uptime: ['Uptime', 'وقت التشغيل'],
    errors: ['Errors', 'الأخطاء'],
    endpoint: ['API endpoint', 'عنوان API'],
    apiKey: ['API key', 'مفتاح API'],
    enabled: ['Enabled', 'مفعل'],
    disabled: ['Disabled', 'معطل'],
    lastSync: ['Last sync', 'آخر مزامنة'],
    newOrganization: ['New organization', 'مؤسسة جديدة'],
    newBranch: ['New branch', 'فرع جديد'],
    newUser: ['New user', 'مستخدم جديد'],
    newRole: ['New role', 'دور جديد'],
    region: ['Region', 'المنطقة'],
    manager: ['Manager', 'المدير'],
    profileTitle: ['User profile', 'ملف المستخدم'],
    mySettings: ['My settings', 'إعداداتي'],
    settingsIntro: ['Tune the workspace to your taste. Your role decides what you can reach.', 'خصّص مساحة العمل حسب ذوقك. دورك يحدد ما يمكنك الوصول إليه.'],
    appearance: ['Appearance', 'المظهر'],
    appearanceHint: ['Theme, language and motion preferences.', 'تفضيلات المظهر واللغة والحركة.'],
    themeHint: ['Pick the look that suits your environment.', 'اختر المظهر المناسب لبيئتك.'],
    languageHint: ['Choose the interface language.', 'اختر لغة الواجهة.'],
    workspacePrefs: ['Workspace', 'مساحة العمل'],
    workspaceHint: ['Defaults for your daily flow.', 'الإعدادات الافتراضية لسير عملك اليومي.'],
    landingPage: ['Landing page', 'صفحة البداية'],
    landingHint: ['Where you land after signing in.', 'الصفحة التي تُفتح بعد تسجيل الدخول.'],
    reduceMotion: ['Reduce motion', 'تقليل الحركة'],
    reduceMotionHint: ['Minimise animations and transitions.', 'تقليل الحركات والانتقالات.'],
    compactMode: ['Compact density', 'كثافة مدمجة'],
    compactHint: ['Fit more rows on screen.', 'عرض المزيد من الصفوف على الشاشة.'],
    yourAccess: ['Your access', 'صلاحياتك'],
    yourAccessHint: ['Assigned by your administrator.', 'تُحدَّد من قبل مدير النظام.'],
    accessManaged: ['Modules and permissions are managed centrally. Contact an administrator to request changes.', 'تُدار الوحدات والصلاحيات مركزياً. تواصل مع مدير النظام لطلب تغييرات.'],
    openModule: ['Open module', 'فتح الوحدة'],
    adminArea: ['Administration', 'الإدارة'],
    adminAreaHint: ['Organizations, users, roles, integrations and backups.', 'المؤسسات والمستخدمون والأدوار والتكاملات والنسخ الاحتياطي.'],
    openAdmin: ['Open system settings', 'فتح إعدادات النظام'],
    preferencesSaved: ['Personal settings saved', 'تم حفظ الإعدادات الشخصية'],
    resetDemo: ['Reset demo data', 'إعادة بيانات العرض'],
    resetConfirm: ['Reset all simulated data to the original demo state?', 'إعادة كل بيانات المحاكاة إلى حالة العرض الأصلية؟'],
    recordUpdated: ['Record updated — KPIs recalculated', 'تم تحديث السجل — أُعيد احتساب المؤشرات'],
    completeness: ['Completeness', 'الاكتمال'],
    updated: ['Updated', 'آخر تحديث'],
    inprogress: ['In progress', 'قيد التنفيذ'],
    ontrack: ['On track', 'على المسار'],
    atrisk: ['At risk', 'عرضة للخطر'],
    notstarted: ['Not started', 'لم يبدأ'],
    processed: ['Processed', 'تمت المعالجة'],
    completed: ['Completed', 'مكتمل'],
    underreview: ['Under review', 'قيد المراجعة'],
    noissues: ['No issues', 'لا ملاحظات'],
    totalRecords: ['Total records', 'إجمالي السجلات'],
    pendingRecords: ['Pending records', 'سجلات معلقة'],
    currentPeriod: ['Current period', 'الفترة الحالية'],
    periodDelta: ['Period change', 'تغير الفترة'],
    compare: ['Compare', 'مقارنة'],
    allBranches: ['All branches', 'كل الفروع'],
    allKpis: ['All KPIs', 'كل المؤشرات'],
    insightsSummary: ['Analytical summary', 'ملخص تحليلي'],
    exportInsights: ['Export insights', 'تصدير الرؤى'],
    dismiss: ['Dismiss', 'تجاهل'],
    createGoalFromInsight: ['Create goal from insight', 'إنشاء هدف من الرؤية'],
    reportPeriod: ['Reporting period', 'فترة التقرير'],
    reportBranch: ['Reporting scope', 'نطاق التقرير'],
    includeCharts: ['Include charts', 'تضمين الرسوم البيانية'],
    generate: ['Generate', 'إنشاء'],
    openReport: ['Open report', 'فتح التقرير'],
    deleteReport: ['Delete report', 'حذف التقرير'],
    templateName: ['Template name', 'اسم القالب'],
    notes: ['Notes', 'ملاحظات'],
    correctiveNote: ['Corrective action details', 'تفاصيل الإجراء التصحيحي'],
    selectKpi: ['Select KPI', 'اختر مؤشراً'],
    somethingWrong: ['Something went wrong', 'حدث خطأ ما'],
    filter: ['Filter', 'تصفية'],
    resetFilters: ['Reset filters', 'إعادة تعيين'],
    dateFrom: ['From', 'من'],
    dateTo: ['To', 'إلى'],
    users: ['Users', 'المستخدمون'],
    roles: ['Roles', 'الأدوار'],
    noPermission: ['You do not have permission for this action', 'ليست لديك صلاحية لهذا الإجراء'],
    importDone: ['Import completed', 'اكتمل الاستيراد'],
    generated: ['Generated', 'تم الإنشاء'],
    lastUpdated: ['Last updated', 'آخر تحديث'],
    objective: ['Objective', 'الهدف'],
    perspective: ['Perspective', 'البعد'],
    score: ['Score', 'الدرجة'],
    overall: ['Overall', 'الإجمالي'],
    noRules: ['No alert rules configured', 'لا توجد قواعد تنبيه'],
    toggle: ['Toggle', 'تبديل'],
    syncComplete: ['Synchronization completed (simulated)', 'اكتملت المزامنة (محاكاة)'],
    connectionOk: ['Connection successful (simulated)', 'الاتصال ناجح (محاكاة)'],
    diagnosticsDone: ['Diagnostics completed', 'اكتمل الفحص'],
    backupCreated: ['Backup created and downloaded', 'تم إنشاء النسخة الاحتياطية وتنزيلها'],
    restoreDone: ['Backup restored successfully', 'تمت استعادة النسخة بنجاح'],
    invalidBackup: ['Invalid backup file', 'ملف نسخة احتياطية غير صالح'],
  };

  function t(key, vars) {
    const entry = DICT[key];
    let s = entry ? entry[state.settings.lang === 'ar' ? 1 : 0] : key;
    if (vars) Object.keys(vars).forEach(k => { s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]); });
    return s;
  }

  /* ---------- helpers ---------- */
  const uid = (prefix = 'id') => prefix + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const round = (v, d = 1) => { const p = Math.pow(10, d); return Math.round((Number(v) || 0) * p) / p; };
  const num = v => { const n = parseFloat(String(v ?? '').replace(/[^\d.\-]/g, '')); return Number.isFinite(n) ? n : 0; };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = obj => obj ? (obj[state.settings.lang] || obj.en || '') : '';

  function fmt(v, unit) {
    if (!Number.isFinite(Number(v))) return '—';
    const n = Number(v);
    if (unit === '%') return round(n, 1).toLocaleString('en-US') + '%';
    if (unit === 'currency') return fmtCompact(n);
    if (unit === 'minutes') return round(n, 1).toLocaleString('en-US') + ' ' + (state.settings.lang === 'ar' ? 'د' : 'min');
    if (unit === 'number' && Math.abs(n) >= 1000) return fmtCompact(n);
    return round(n, Math.abs(n) < 10 ? 2 : 1).toLocaleString('en-US');
  }
  function fmtCompact(n) {
    const abs = Math.abs(n);
    const suf = state.settings.lang === 'ar' ? ['', 'ألف', 'مليون', 'مليار'] : ['', 'K', 'M', 'B'];
    if (abs >= 1e9) return round(n / 1e9, 2).toLocaleString('en-US') + ' ' + suf[3];
    if (abs >= 1e6) return round(n / 1e6, 2).toLocaleString('en-US') + ' ' + suf[2];
    if (abs >= 1e3) return round(n / 1e3, 1).toLocaleString('en-US') + ' ' + suf[1];
    return round(n, 0).toLocaleString('en-US');
  }
  function fmtDate(iso, withTime) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return String(iso);
    return d.toLocaleDateString(state.settings.lang === 'ar' ? 'ar-DZ' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + (withTime ? ' · ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '');
  }
  function periodLabel(p) {
    if (!p) return t('all');
    if (/^\d{4}-\d{2}$/.test(p)) {
      const [y, m] = p.split('-').map(Number);
      const name = new Date(y, m - 1, 1).toLocaleDateString(state.settings.lang === 'ar' ? 'ar-DZ' : 'en-US', { month: 'short' });
      return `${name} ${y}`;
    }
    if (/^\d{4}-Q[1-4]$/.test(p)) return p.slice(0, 4) + ' ' + t('quarter') + ' ' + p.slice(-1);
    return p;
  }
  const prevPeriod = p => {
    if (!p) return '';
    let m = p.match(/^(\d{4})-(\d{2})$/);
    if (m) { let y = +m[1], mo = +m[2] - 1; if (mo === 0) { y--; mo = 12; } return `${y}-${String(mo).padStart(2, '0')}`; }
    m = p.match(/^(\d{4})-Q([1-4])$/);
    if (m) { let y = +m[1], q = +m[2] - 1; if (q === 0) { y--; q = 4; } return `${y}-Q${q}`; }
    return String(+p - 1);
  };
  const yoyPeriod = p => {
    if (!p) return '';
    const m = String(p).match(/^(\d{4})/);
    return m ? String(+m[1] - 1) + String(p).slice(4) : '';
  };

  /* ---------- seed data ---------- */
  const BRANCH_NAMES = [
    ['Algiers Central', 'الجزائر المركزية'], ['Oran', 'وهران'], ['Constantine', 'قسنطينة'],
    ['Annaba', 'عنابة'], ['Tlemcen', 'تلمسان']
  ];
  const KPI_SEED = [
    { code: 'NET_MARGIN', name: ['Net profit margin', 'هامش الربح الصافي'], cat: 'financial', unit: '%', formula: '(revenue-costs)/revenue*100', target: 32, dir: 'up', warn: 28, crit: 22, source: ['Financial records: revenue, costs', 'السجلات المالية: الإيرادات والتكاليف'], def: ['Net profit as a percentage of total revenue', 'صافي الربح كنسبة من إجمالي الإيرادات'] },
    { code: 'REVENUE_GROWTH', name: ['Revenue growth', 'نمو الإيرادات'], cat: 'financial', unit: '%', formula: '(revenue-prevRevenue)/prevRevenue*100', target: 8, dir: 'up', warn: 4, crit: 0, source: ['Approved monthly financial records', 'السجلات المالية الشهرية المعتمدة'], def: ['Change in revenue compared with previous period', 'التغير في الإيرادات مقارنة بالفترة السابقة'] },
    { code: 'COST_RATIO', name: ['Cost / revenue ratio', 'نسبة التكاليف إلى الإيرادات'], cat: 'financial', unit: '%', formula: 'costs/revenue*100', target: 62, dir: 'down', warn: 70, crit: 78, source: ['Financial records: costs, revenue', 'السجلات المالية: التكاليف والإيرادات'], def: ['Operating costs as a share of revenue', 'التكاليف التشغيلية كحصة من الإيرادات'] },
    { code: 'LOAN_DEPOSIT', name: ['Loan to deposit ratio', 'نسبة القروض إلى الودائع'], cat: 'financial', unit: '%', formula: 'loans/deposits*100', target: 68, dir: 'up', warn: 60, crit: 52, source: ['Credit and deposit portfolios', 'محافظ القروض والودائع'], def: ['Loans divided by deposits — financing intensity', 'القروض مقسومة على الودائع — كثافة التمويل'] },
    { code: 'NPL_RATIO', name: ['Non-performing loans ratio', 'نسبة الديون المعدومة'], cat: 'financial', unit: '%', formula: 'npl/loans*100', target: 4, dir: 'down', warn: 5.5, crit: 7, source: ['Credit quality records', 'سجلات جودة الائتمان'], def: ['Share of loans classified as non-performing', 'حصة القروض المصنفة كديون معدومة'] },
    { code: 'LIQUIDITY', name: ['Liquidity coverage', 'غطاء السيولة'], cat: 'financial', unit: '%', formula: 'liquidAssets/deposits*100', target: 24, dir: 'up', warn: 20, crit: 16, source: ['Balance sheet simulation', 'محاكاة الميزانية العمومية'], def: ['Liquid assets relative to deposits', 'الأصول السائلة مقارنة بالودائع'] },
    { code: 'ROA', name: ['Return on assets', 'العائد على الأصول'], cat: 'financial', unit: '%', formula: '(revenue-costs)/assets*100', target: 3.2, dir: 'up', warn: 2.5, crit: 1.8, source: ['Financial records and assets', 'السجلات المالية والأصول'], def: ['Net profit divided by total assets', 'صافي الربح مقسوماً على إجمالي الأصول'] },
    { code: 'CUSTOMER_GROWTH', name: ['Customer growth', 'نمو العملاء'], cat: 'financial', unit: '%', formula: '(customers-prevCustomers)/prevCustomers*100', target: 4, dir: 'up', warn: 2, crit: 0, source: ['Customer master data', 'بيانات العملاء الرئيسية'], def: ['Growth in active customer base', 'نمو قاعدة العملاء النشطين'] },
    { code: 'AVG_PROCESSING', name: ['Average processing time', 'متوسط زمن المعالجة'], cat: 'operational', unit: 'minutes', formula: 'processingMinutes/requests', target: 18, dir: 'down', warn: 24, crit: 32, source: ['Requests and operations log', 'سجل الطلبات والعمليات'], def: ['Average minutes needed to process a request', 'متوسط الدقائق اللازمة لمعالجة الطلب'] },
    { code: 'REQUEST_RATE', name: ['Request handling rate', 'معدل معالجة الطلبات'], cat: 'operational', unit: '%', formula: '(requests-lateRequests)/requests*100', target: 92, dir: 'up', warn: 86, crit: 78, source: ['Requests log', 'سجل الطلبات'], def: ['Share of requests completed on time', 'حصة الطلبات المنجزة في الوقت المحدد'] },
    { code: 'PRODUCTIVITY', name: ['Revenue per employee', 'الإيرادات لكل موظف'], cat: 'operational', unit: 'currency', formula: 'revenue/staff', target: 9500, dir: 'up', warn: 8200, crit: 7000, source: ['HR and financial records', 'سجلات الموارد البشرية والمالية'], def: ['Revenue generated per staff member', 'الإيرادات المحققة لكل موظف'] },
    { code: 'SERVICE_QUALITY', name: ['Service quality score', 'مؤشر جودة الخدمة'], cat: 'operational', unit: 'number', formula: 'satisfaction', target: 88, dir: 'up', warn: 82, crit: 75, source: ['Customer satisfaction surveys', 'استبيانات رضا العملاء'], def: ['Average customer satisfaction score (0–100)', 'متوسط درجة رضا العملاء (0-100)'] },
    { code: 'LATE_FILES', name: ['Late files ratio', 'نسبة الملفات المتأخرة'], cat: 'operational', unit: '%', formula: 'lateRequests/requests*100', target: 8, dir: 'down', warn: 14, crit: 22, source: ['Requests log', 'سجل الطلبات'], def: ['Share of files processed after target time', 'حصة الملفات المعالجة بعد الوقت المستهدف'] },
    { code: 'TRANSACTION_VOLUME', name: ['Transaction volume', 'حجم العمليات'], cat: 'operational', unit: 'number', formula: 'transactions', target: 13000, dir: 'up', warn: 11000, crit: 9000, source: ['Operations log', 'سجل العمليات'], def: ['Number of banking operations completed', 'عدد العمليات المصرفية المنجزة'] }
  ];
  const ROLE_SEED = [
    { id: 'r_admin', name: ['System administrator', 'مدير النظام'], modules: ['dashboard','data','operations','financial','operational','kpis','benchmark','bsc','goals','gaps','alerts','insights','reports','admin'], perms: { read: 1, create: 1, edit: 1, delete: 1, export: 1, admin: 1 }, scope: 'all' },
    { id: 'r_exec', name: ['Executive management', 'الإدارة العليا'], modules: ['dashboard','financial','operational','kpis','benchmark','bsc','goals','gaps','alerts','insights','reports'], perms: { read: 1, create: 0, edit: 0, delete: 0, export: 1, admin: 0 }, scope: 'all' },
    { id: 'r_branch', name: ['Branch manager', 'مدير فرع'], modules: ['dashboard','operations','kpis','benchmark','goals','alerts'], perms: { read: 1, create: 1, edit: 1, delete: 0, export: 0, admin: 0 }, scope: 'branch' },
    { id: 'r_analyst', name: ['Financial analyst', 'المحلل المالي'], modules: ['dashboard','financial','operational','kpis','benchmark','bsc','gaps','insights','reports'], perms: { read: 1, create: 1, edit: 1, delete: 0, export: 1, admin: 0 }, scope: 'org' },
    { id: 'r_perf', name: ['Performance analyst', 'محلل الأداء'], modules: ['dashboard','operational','kpis','benchmark','bsc','goals','gaps','alerts','reports'], perms: { read: 1, create: 1, edit: 1, delete: 0, export: 1, admin: 0 }, scope: 'org' },
    { id: 'r_data', name: ['Data officer', 'مسؤول البيانات'], modules: ['dashboard','data','operations','kpis','alerts'], perms: { read: 1, create: 1, edit: 1, delete: 1, export: 1, admin: 0 }, scope: 'org' }
  ];
  const USER_SEED = [
    ['admin', 'System Administrator', 'مدير النظام', 'r_admin', null, 'admin123'],
    ['ceo', 'Karim Benali', 'كريم بن علي', 'r_exec', null, 'ceo123'],
    ['branch_oran', 'Nadia Haddad', 'نادية حداد', 'r_branch', 'b_oran', 'oran123'],
    ['analyst', 'Yacine Brahimi', 'ياسين براهيمي', 'r_analyst', null, 'analyst123'],
    ['perf', 'Sofia Amrani', 'صوفيا عمراني', 'r_perf', null, 'perf123'],
    ['data', 'Omar Fellah', 'عمر فلاح', 'r_data', null, 'data123']
  ];

  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function seedState() {
    const rand = rng(20260401);
    const org = { id: 'o_bvdz', name: ['Bank Vision DZ', 'بنك فيجن الجزائر'], code: 'BVDZ', active: true };
    const branches = BRANCH_NAMES.map((n, i) => ({
      id: 'b_' + ['algers','oran','constantine','annaba','tlemcen'][i],
      orgId: org.id, name: { en: n[0], ar: n[1] }, code: 'BR-0' + (i + 1),
      region: ['Central', 'West', 'East', 'East', 'West'][i], manager: ['Mr. L. Amrani','Ms. N. Haddad','Mr. R. Boudiaf','Ms. S. Cherif','Mr. A. Mebarki'][i], active: true
    }));
    const users = USER_SEED.map((u, i) => ({
      id: 'u_' + u[0], username: u[0], password: u[5],
      name: { en: u[1], ar: u[2] }, roleId: u[3], orgId: org.id, branchId: u[4],
      active: true, color: ['#164e63','#4c1d95','#0f766e','#9a3412','#1e3a8a','#3f6212'][i]
    }));
    const kpis = KPI_SEED.map((k, i) => ({
      id: 'k_' + k.code.toLowerCase(), code: k.code, name: { en: k.name[0], ar: k.name[1] },
      category: k.cat, unit: k.unit, formula: k.formula, target: k.target, direction: k.dir,
      warn: k.warn, crit: k.crit, source: { en: k.source[0], ar: k.source[1] },
      definition: { en: k.def[0], ar: k.def[1] }, active: true, orgId: org.id, seedIndex: i
    }));
    const records = [];
    const months = [];
    const base = new Date(2025, 6, 1);
    for (let i = 0; i < 13; i++) { const d = new Date(base.getFullYear(), base.getMonth() + i, 1); months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); }
    branches.forEach((b, bi) => {
      months.forEach((p, mi) => {
        const growth = 1 + mi * 0.018 + bi * 0.008;
        const seasonal = 1 + Math.sin((mi + bi) * 0.9) * 0.045;
        const revenue = Math.round((1850000 + bi * 145000) * growth * seasonal * (0.96 + rand() * 0.09));
        const costs = Math.round(revenue * (0.63 + (bi % 3) * 0.018 + (rand() - 0.5) * 0.035));
        const deposits = Math.round((82000000 + bi * 5500000) * (1 + mi * 0.011) * (0.98 + rand() * 0.04));
        const loans = Math.round(deposits * (0.64 + bi * 0.012 + (rand() - 0.5) * 0.05));
        const assets = Math.round(deposits * (1.24 + rand() * 0.08));
        const liquidAssets = Math.round(deposits * (0.23 + (rand() - 0.5) * 0.035));
        const customers = Math.round((41000 + bi * 3100) * (1 + mi * 0.008) * (0.99 + rand() * 0.02));
        const transactions = Math.round((9800 + bi * 700) * growth * (0.95 + rand() * 0.11));
        const staff = 38 + bi * 7;
        const requests = Math.round(760 + bi * 65 + mi * 8 + rand() * 90);
        const lateRequests = Math.round(requests * (0.08 + (bi % 4) * 0.015 + (rand() - 0.5) * 0.04));
        const processingMinutes = Math.round(requests * (16 + (bi % 4) * 2.4 + (rand() - 0.5) * 4));
        const satisfaction = round(clamp(87 - (bi % 4) * 2 + (rand() - 0.5) * 4, 60, 98), 1);
        const npl = Math.round(loans * (0.032 + (bi % 4) * 0.006 + (rand() - 0.5) * 0.01));
        records.push({
          id: 'rec_' + bi + '_' + mi, type: 'financial', orgId: org.id, branchId: b.id, period: p,
          revenue, costs, loans, deposits, assets, liquidAssets, customers, transactions, staff,
          requests, lateRequests, processingMinutes, satisfaction, npl,
          status: 'approved', source: 'manual', createdBy: 'u_data',
          createdAt: new Date(2025, 6 + mi, 3, 9, bi).toISOString(),
          updatedAt: new Date(2025, 6 + mi, 3, 9, bi).toISOString(), issues: []
        });
      });
    });
    // a few pending records with quality issues
    const pending = [
      { branchId: 'b_oran', period: '2026-07', revenue: 2310000, costs: 1410000, requests: 820, lateRequests: 66, satisfaction: 82.4 },
      { branchId: 'b_annaba', period: '2026-07', revenue: 0, costs: 1180000, requests: 690, lateRequests: 49, satisfaction: 79.2 }
    ];
    pending.forEach((p, i) => {
      const full = records.find(r => r.branchId === p.branchId && r.period === '2026-07') || records[0];
      const safe = records.filter(r => !(r.branchId === p.branchId && r.period === p.period));
      records.push({ ...full, ...p, id: 'rec_pending_' + i, source: 'import', status: 'pending', createdBy: 'u_data', issues: validateRecord({ ...full, ...p, id: 'rec_pending_' + i }, safe) });
    });
    // the pending records above replace the two approved rows for those branches in 2026-07
    for (let i = records.length - 1; i >= 0; i--) {
      const r = records[i];
      if (r.status === 'approved' && r.period === '2026-07' && (r.branchId === 'b_oran' || r.branchId === 'b_annaba')) records.splice(i, 1);
    }

    const goals = [
      { id: 'g1', title: { en: 'Improve net profit margin to 34%', ar: 'رفع هامش الربح الصافي إلى 34٪' }, orgId: org.id, branchId: null, kpiId: 'k_net_margin', target: 34, period: '2026-09', owner: 'u_ceo', status: 'inprogress', corrective: [], createdAt: '2026-07-02T08:00:00Z' },
      { id: 'g2', title: { en: 'Reduce average processing time below 18 min', ar: 'خفض متوسط زمن المعالجة إلى أقل من 18 دقيقة' }, orgId: org.id, branchId: 'b_constantine', kpiId: 'k_avg_processing', target: 18, period: '2026-08', owner: 'u_perf', status: 'late', corrective: [{ text: 'Automate request routing', by: 'u_perf', at: '2026-07-20T10:00:00Z' }], createdAt: '2026-06-10T08:00:00Z' },
      { id: 'g3', title: { en: 'Grow customer base by 5%', ar: 'زيادة قاعدة العملاء بنسبة 5٪' }, orgId: org.id, branchId: null, kpiId: 'k_customer_growth', target: 5, period: '2026-10', owner: 'u_analyst', status: 'inprogress', corrective: [], createdAt: '2026-07-05T08:00:00Z' }
    ];
    const bsc = [
      { id: 'bsc1', perspective: 'financial', objective: { en: 'Sustainable profitable growth', ar: 'نمو ربحي مستدام' }, kpiIds: ['k_net_margin','k_roa'], target: 34, owner: 'u_ceo', corrective: '', status: 'ontrack' },
      { id: 'bsc2', perspective: 'financial', objective: { en: 'Optimize funding structure', ar: 'تحسين هيكل التمويل' }, kpiIds: ['k_loan_deposit'], target: 70, owner: 'u_analyst', corrective: '', status: 'ontrack' },
      { id: 'bsc3', perspective: 'customer', objective: { en: 'Leading customer satisfaction', ar: 'ريادة رضا العملاء' }, kpiIds: ['k_service_quality'], target: 90, owner: 'u_perf', corrective: 'Launch service quality training', status: 'atrisk' },
      { id: 'bsc4', perspective: 'customer', objective: { en: 'Expand active customer base', ar: 'توسيع قاعدة العملاء النشطين' }, kpiIds: ['k_customer_growth'], target: 5, owner: 'u_analyst', corrective: '', status: 'ontrack' },
      { id: 'bsc5', perspective: 'internal', objective: { en: 'Operational excellence', ar: 'التميز التشغيلي' }, kpiIds: ['k_avg_processing','k_request_rate'], target: 92, owner: 'u_perf', corrective: 'Review approval workflow', status: 'atrisk' },
      { id: 'bsc6', perspective: 'internal', objective: { en: 'Strong credit risk control', ar: 'رقابة قوية على المخاطر الائتمانية' }, kpiIds: ['k_npl_ratio'], target: 4, owner: 'u_analyst', corrective: '', status: 'ontrack' },
      { id: 'bsc7', perspective: 'learning', objective: { en: 'Higher staff productivity', ar: 'رفع إنتاجية الموظفين' }, kpiIds: ['k_productivity'], target: 10000, owner: 'u_ceo', corrective: '', status: 'ontrack' },
      { id: 'bsc8', perspective: 'learning', objective: { en: 'Digital skills development', ar: 'تطوير المهارات الرقمية' }, kpiIds: ['k_transaction_volume'], target: 14000, owner: 'u_perf', corrective: '', status: 'ontrack' }
    ];
    const alerts = [
      { id: 'a1', type: 'goal', severity: 'high', title: { en: 'Goal deadline approaching', ar: 'اقتراب موعد تحقيق الهدف' }, message: { en: '"Reduce average processing time below 18 min" is marked late in Constantine.', ar: 'هدف «خفض متوسط زمن المعالجة» متأخر في قسنطينة.' }, kpiId: 'k_avg_processing', branchId: 'b_constantine', period: '2026-08', status: 'open', recipients: ['u_perf','u_ceo'], createdAt: '2026-07-12T09:12:00Z' },
      { id: 'a2', type: 'data', severity: 'medium', title: { en: 'Invalid data detected', ar: 'تم اكتشاف بيانات غير صالحة' }, message: { en: 'Zero revenue recorded in Annaba for 2026-07. Record is not approved.', ar: 'تم تسجيل إيرادات صفرية في عنابة لشهر 2026-07. السجل غير معتمد.' }, kpiId: null, branchId: 'b_annaba', period: '2026-07', status: 'open', recipients: ['u_data'], createdAt: '2026-07-14T11:30:00Z' },
      { id: 'a3', type: 'kpi', severity: 'high', title: { en: 'KPI below critical threshold', ar: 'مؤشر دون الحد الحرج' }, message: { en: 'Service quality score fell below 75 in the latest simulated period.', ar: 'انخفض مؤشر جودة الخدمة إلى أقل من 75 في آخر فترة محاكاة.' }, kpiId: 'k_service_quality', branchId: 'b_tlemcen', period: '2026-07', status: 'acknowledged', recipients: ['u_perf'], createdAt: '2026-07-15T08:45:00Z' }
    ];
    const rules = [
      { id: 'ar1', kpiId: 'k_npl_ratio', condition: 'above', threshold: 6, recipients: ['u_analyst','u_ceo'], active: true },
      { id: 'ar2', kpiId: 'k_request_rate', condition: 'below', threshold: 85, recipients: ['u_perf'], active: true },
      { id: 'ar3', kpiId: 'k_service_quality', condition: 'below', threshold: 80, recipients: ['u_perf','u_ceo'], active: true }
    ];

    const cust = [], loans = [], deposits = [], txns = [], requests = [];
    const names = ['Company Alpha','Beta Trading','Sahara Industries','Mediterranean Co.','Atlas Logistics','Nile Foods','Oran textiles','Constantine Tech'];
    for (let i = 0; i < 24; i++) {
      const br = branches[i % branches.length];
      cust.push({ id: 'c' + i, name: names[i % names.length] + ' ' + (i + 1), code: 'CL-' + String(1001 + i), branchId: br.id, segment: ['Corporate','SME','Retail'][i % 3], opened: '2024-' + String(1 + i % 12).padStart(2, '0') + '-15', status: i % 7 === 0 ? 'inactive' : 'active' });
      if (i % 2 === 0) loans.push({ id: 'l' + i, customerId: 'c' + i, branchId: br.id, type: ['Term loan','Trade finance','SME facility'][i % 3], amount: 1200000 + i * 78000, duration: 12 + (i % 4) * 12, rate: 5.5 + (i % 5) * 0.4, status: i % 5 === 0 ? 'under review' : 'active', date: '2026-0' + (1 + i % 6) + '-10' });
      deposits.push({ id: 'd' + i, customerId: 'c' + i, branchId: br.id, instrument: ['Time deposit','Savings','Certificate of deposit'][i % 3], amount: 850000 + i * 54000, rate: 2 + (i % 4) * 0.5, date: '2026-0' + (1 + i % 6) + '-05', status: 'active' });
      txns.push({ id: 't' + i, branchId: br.id, channel: ['Branch','Mobile','ATM','Online'][i % 4], type: ['Transfer','Deposit','Withdrawal','Payment'][i % 4], amount: 25000 + i * 4200, date: '2026-07-' + String(1 + i % 27).padStart(2, '0'), status: 'processed' });
      requests.push({ id: 'q' + i, customerId: 'c' + i, branchId: br.id, type: ['Account opening','Credit file','Card request','Statement'][i % 4], opened: '2026-07-' + String(1 + i % 25).padStart(2, '0'), processed: i % 4 === 0 ? 'no' : 'yes', minutes: 12 + i % 21, status: i % 4 === 0 ? 'pending' : 'completed' });
    }

    return {
      version: 2, orgs: [org], branches, users, roles: ROLE_SEED.map(r => ({ ...r, name: { en: r.name[0], ar: r.name[1] } })), kpis, records,
      goals, bsc, alerts, alertRules: rules,
      operations: { customers: cust, loans, deposits, transactions: txns, requests },
      kpiHistory: [], imports: [], audit: [
        { id: uid('log'), at: '2026-07-15T08:45:00Z', userId: 'u_data', action: 'import', entity: 'records', details: 'Monthly data import — 2 records pending review' },
        { id: uid('log'), at: '2026-07-12T09:12:00Z', userId: 'u_ceo', action: 'create', entity: 'goal', details: 'Strategic profit margin goal created' },
        { id: uid('log'), at: '2026-07-01T07:00:00Z', userId: 'u_admin', action: 'system', entity: 'settings', details: 'Simulation environment initialized' }
      ],
      settings: {
        lang: 'en', theme: 'light', orgId: org.id, branchId: 'all', period: '2026-07',
        granularity: 'monthly', deployment: 'onprem', backupFreq: 'Daily',
        landing: 'dashboard', reduceMotion: false, compact: false,
        integration: { endpoint: 'https://api.bankvision.dz/v1/performance', key: 'demo-key-••••••', enabled: false, lastSync: null, log: [] },
        lastBackup: '2026-07-14T02:00:00Z', modules: {}
      },
      reports: [], reportHistory: [], reportTemplates: [], insights: [], savedAt: new Date().toISOString()
    };
  }

  /* ---------- state ---------- */
  let state;
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.version === 2) {
          // Older seeds stored role names as [en, ar] arrays.
          if (Array.isArray(s.roles)) s.roles.forEach(r => { if (Array.isArray(r.name)) r.name = { en: r.name[0], ar: r.name[1] }; });
          return s;
        }
      }
    } catch (e) { console.warn('State load failed', e); }
    const fresh = seedState();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch (e) {}
    return fresh;
  }
  function save() {
    state.savedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { console.warn('Save failed', e); }
  }
  function reset() {
    state = seedState(); save(); return state;
  }
  function getSession() {
    try { const s = localStorage.getItem(SESSION_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }
  function setSession(userId) {
    try { userId ? localStorage.setItem(SESSION_KEY, JSON.stringify({ userId, at: new Date().toISOString() })) : localStorage.removeItem(SESSION_KEY); } catch (e) {}
  }
  function currentUser() { const s = getSession(); return s ? state.users.find(u => u.id === s.userId) || null : null; }
  function currentRole() { const u = currentUser(); return u ? state.roles.find(r => r.id === u.roleId) : null; }
  function can(action, module) {
    const r = currentRole(); if (!r) return false;
    if (r.scope === 'all' || r.perms.admin) return true;
    if (module && r.modules && !r.modules.includes(module)) return false;
    return !!r.perms[action];
  }
  function allowedBranchIds() {
    const u = currentUser(), r = currentRole();
    if (!u || !r) return [];
    if (r.scope === 'all' || r.perms.admin) return state.branches.map(b => b.id);
    if (r.scope === 'branch') return [u.branchId].filter(Boolean);
    return state.branches.filter(b => b.orgId === u.orgId).map(b => b.id);
  }
  function log(action, entity, details, userId) {
    state.audit.unshift({ id: uid('log'), at: new Date().toISOString(), userId: userId || (currentUser() || {}).id || 'system', action, entity, details: String(details || '') });
    if (state.audit.length > 500) state.audit.length = 500;
  }

  /* ---------- validation ---------- */
  const NUMERIC_FIELDS = ['revenue','costs','loans','deposits','assets','liquidAssets','customers','transactions','staff','requests','lateRequests','processingMinutes','satisfaction','npl'];
  function validateRecord(rec, all) {
    const issues = [];
    const must = ['branchId','period','revenue','costs'];
    must.forEach(f => { if (rec[f] === undefined || rec[f] === null || rec[f] === '') issues.push('missing:' + f); });
    NUMERIC_FIELDS.forEach(f => {
      if (rec[f] === undefined || rec[f] === '' || rec[f] === null) return;
      const n = Number(rec[f]);
      if (!Number.isFinite(n)) issues.push('format:' + f);
      else if (n < 0) issues.push('negative:' + f);
    });
    if (Number(rec.revenue) === 0 && Number(rec.costs) > 0) issues.push('unrealistic:revenue');
    if (Number(rec.requests) > 0 && Number(rec.lateRequests) > Number(rec.requests)) issues.push('unrealistic:lateRequests');
    if (Number(rec.satisfaction) > 100) issues.push('unrealistic:satisfaction');
    if (rec.period && !/^\d{4}-(0[1-9]|1[0-2])$/.test(rec.period)) issues.push('format:period');
    if ((all || state.records).some(r => r.id !== rec.id && r.branchId === rec.branchId && r.period === rec.period && r.status !== 'rejected')) issues.push('duplicate:branch+period');
    return [...new Set(issues)];
  }
  function issueLabel(code) {
    const [kind, field] = code.split(':');
    const names = { missing: 'Missing value', format: 'Invalid format', negative: 'Negative value', unrealistic: 'Unrealistic value', duplicate: 'Duplicate record' };
    return (names[kind] || kind) + (field ? ' · ' + field : '');
  }

  /* ---------- aggregation & KPI engine ---------- */
  const FIELD_AGG = {
    revenue: 'sum', costs: 'sum', loans: 'sum', deposits: 'sum', assets: 'sum', liquidAssets: 'sum',
    customers: 'sum', transactions: 'sum', staff: 'sum', requests: 'sum', lateRequests: 'sum',
    processingMinutes: 'sum', npl: 'sum', satisfaction: 'avg'
  };
  function aggregate(records) {
    const out = {};
    Object.keys(FIELD_AGG).forEach(f => { out[f] = 0; });
    if (!records || !records.length) return out;
    let satSum = 0, satCount = 0;
    records.forEach(r => {
      Object.keys(FIELD_AGG).forEach(f => {
        if (f === 'satisfaction') { if (r[f] !== undefined && r[f] !== '') { satSum += Number(r[f]); satCount++; } }
        else out[f] += Number(r[f]) || 0;
      });
    });
    out.satisfaction = satCount ? satSum / satCount : 0;
    return out;
  }
  // Safe arithmetic expression parser (numbers, identifiers, + - * / ( ), min, max)
  function evaluate(expr, vars) {
    const src = String(expr || '').replace(/\s+/g, '');
    if (!src) return NaN;
    let pos = 0;
    function peek() { return src[pos]; }
    function parseExpr() {
      let v = parseTerm();
      while (peek() === '+' || peek() === '-') { const op = src[pos++]; const r = parseTerm(); v = op === '+' ? v + r : v - r; }
      return v;
    }
    function parseTerm() {
      let v = parseUnary();
      while (peek() === '*' || peek() === '/') { const op = src[pos++]; const r = parseUnary(); v = op === '*' ? v * r : (r === 0 ? NaN : v / r); }
      return v;
    }
    function parseUnary() {
      if (peek() === '-') { pos++; return -parseUnary(); }
      if (peek() === '+') { pos++; return parseUnary(); }
      return parsePrimary();
    }
    function parsePrimary() {
      if (peek() === '(') { pos++; const v = parseExpr(); if (peek() === ')') pos++; return v; }
      let id = '';
      while (/[A-Za-z0-9_]/.test(peek() || '')) id += src[pos++];
      if ((id === 'min' || id === 'max') && peek() === '(') {
        pos++; const a = parseExpr(); if (peek() === ',') pos++; const b = parseExpr(); if (peek() === ')') pos++;
        return id === 'min' ? Math.min(a, b) : Math.max(a, b);
      }
      if (/^\d*\.?\d+$/.test(id)) return Number(id);
      return vars[id] !== undefined ? Number(vars[id]) : 0;
    }
    try { const v = parseExpr(); return Number.isFinite(v) ? v : NaN; } catch (e) { return NaN; }
  }
  function periodRecords(filters) {
    const f = filters || {};
    const branchIds = f.branchIds || allowedBranchIds();
    const period = f.period !== undefined ? f.period : state.settings.period;
    return state.records.filter(r => r.status === 'approved' && branchIds.includes(r.branchId) && (!period || period === 'all' || r.period === period));
  }
  function varsFor(records, period) {
    const a = aggregate(records);
    const v = { ...a };
    const pp = prevPeriod(period), yp = yoyPeriod(period);
    const prev = aggregate(state.records.filter(r => r.status === 'approved' && r.period === pp && records.length && branchIdsOf(records).includes(r.branchId)));
    const yoy = aggregate(state.records.filter(r => r.status === 'approved' && r.period === yp && records.length && branchIdsOf(records).includes(r.branchId)));
    Object.keys(prev).forEach(k => { v['prev' + cap(k)] = prev[k]; v['yoy' + cap(k)] = yoy[k]; });
    return v;
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function branchIdsOf(records) { return [...new Set(records.map(r => r.branchId))]; }
  function statusOf(kpi, value) {
    if (!Number.isFinite(value)) return 'neutral';
    const lowerBetter = kpi.direction === 'down';
    if (lowerBetter) {
      if (value >= kpi.crit) return 'critical';
      if (value >= kpi.warn) return 'warning';
      return 'good';
    }
    if (value <= kpi.crit) return 'critical';
    if (value <= kpi.warn) return 'warning';
    return 'good';
  }
  function computeKpi(kpi, filters) {
    const f = filters || {};
    const period = f.period !== undefined ? f.period : state.settings.period;
    const branchIds = f.branchIds || allowedBranchIds();
    const recs = state.records.filter(r => r.status === 'approved' && branchIds.includes(r.branchId) && (!period || period === 'all' || r.period === period));
    const vars = varsFor(recs, period);
    const value = evaluate(kpi.formula, vars);
    const prevRecs = state.records.filter(r => r.status === 'approved' && branchIds.includes(r.branchId) && r.period === prevPeriod(period));
    const prevValue = evaluate(kpi.formula, varsFor(prevRecs, prevPeriod(period)));
    const achievement = kpi.target ? clamp((kpi.direction === 'down' ? kpi.target / Math.max(value, 0.0001) : value / kpi.target) * 100, 0, 999) : 0;
    const deviation = value - kpi.target;
    const status = statusOf(kpi, value);
    const trend = prevValue ? (value - prevValue) / Math.abs(prevValue) * 100 : 0;
    return { kpi, value, target: kpi.target, achievement, deviation, status, trend, prevValue, vars,
      trace: [
        formulaTrace(kpi.formula, vars),
        `${t('source')}: ${L(kpi.source)}`,
        `${t('method')}: ${kpi.direction === 'down' ? 'target / actual' : 'actual / target'} × 100`
      ] };
  }
  function formulaTrace(formula, vars) {
    return String(formula).replace(/[A-Za-z_][A-Za-z0-9_]*/g, m => vars[m] !== undefined ? `${m}=${round(vars[m], 2)}` : m);
  }
  function kpiSeries(kpi, filters, count) {
    const n = count || 6; const f = filters || {};
    const branchIds = f.branchIds || allowedBranchIds();
    const periods = allPeriods().slice(-n);
    return periods.map(p => {
      const recs = state.records.filter(r => r.status === 'approved' && branchIds.includes(r.branchId) && r.period === p);
      return { period: p, value: evaluate(kpi.formula, varsFor(recs, p)) };
    });
  }
  function allPeriods() { return [...new Set(state.records.filter(r => r.status === 'approved').map(r => r.period))].sort(); }
  function aggregateByBranch(records) {
    return state.branches.filter(b => allowedBranchIds().includes(b.id)).map(b => {
      const rs = records.filter(r => r.branchId === b.id);
      return { branch: b, data: aggregate(rs), count: rs.length };
    });
  }
  function groupRecords(records, granularity) {
    const map = new Map();
    records.forEach(r => {
      let key = r.period;
      if (granularity === 'quarterly' && /^\d{4}-\d{2}$/.test(r.period)) key = r.period.slice(0, 4) + '-Q' + Math.ceil(Number(r.period.slice(5)) / 3);
      if (granularity === 'yearly') key = r.period.slice(0, 4);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    });
    return [...map.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]))).map(([period, rs]) => ({ period, data: aggregate(rs) }));
  }
  function evalAt(kpi, data, period) {
    const v = { ...data };
    const pp = prevPeriod(period), yp = yoyPeriod(period);
    const branches = [...new Set([])];
    Object.keys(data).forEach(k => { v['prev' + cap(k)] = 0; v['yoy' + cap(k)] = 0; });
    return evaluate(kpi.formula, v);
  }

  /* ---------- charts (SVG / DOM strings) ---------- */
  const PALETTE = ['#0d9488','#1d4ed8','#b45309','#7c3aed','#be123c','#0f766e','#4338ca','#a16207'];
  function lineChart(series, labels, opts) {
    const o = opts || {}; const w = 760, h = 280, pl = 52, pr = 14, pt = 14, pb = 34;
    const iw = w - pl - pr, ih = h - pt - pb;
    const all = series.flatMap(s => s.data.map(v => Number(v) || 0));
    let max = Math.max(1, ...all), min = Math.min(0, ...all);
    if (min < 0) { max = Math.max(Math.abs(min), max); min = -max; }
    const range = max - min || 1;
    const X = i => pl + (labels.length <= 1 ? iw / 2 : i * iw / (labels.length - 1));
    const Y = v => pt + ih - ((v - min) / range) * ih;
    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const y = pt + ih * i / 4, val = max - range * i / 4;
      grid += `<line x1="${pl}" y1="${y}" x2="${w - pr}" y2="${y}" stroke="#e9eff3" stroke-width="1"/><text x="${pl - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#8a99a5">${esc(o.fmt ? o.fmt(val) : round(val, 0))}</text>`;
    }
    let paths = '';
    series.forEach((s, si) => {
      const color = s.color || PALETTE[si % PALETTE.length];
      const pts = s.data.map((v, i) => `${X(i)},${Y(Number(v) || 0)}`).join(' ');
      if (s.area !== false && si === 0) {
        paths += `<polygon points="${pl},${pt + ih} ${pts} ${X(s.data.length - 1)},${pt + ih}" fill="url(#grad${si})"/>`;
      }
      paths += `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      s.data.forEach((v, i) => { paths += `<circle cx="${X(i)}" cy="${Y(Number(v) || 0)}" r="3.3" fill="#fff" stroke="${color}" stroke-width="2"><title>${esc(s.name)} · ${esc(labels[i])}: ${esc(o.fmt ? o.fmt(v) : round(v, 1))}</title></circle>`; });
    });
    let xl = '';
    labels.forEach((l, i) => { if (labels.length < 13 || i % 2 === 0) xl += `<text x="${X(i)}" y="${h - 10}" text-anchor="middle" font-size="10" fill="#8a99a5">${esc(l)}</text>`; });
    return `<svg class="line-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Line chart">
      <defs><linearGradient id="grad0" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${PALETTE[0]}" stop-opacity=".2"/><stop offset="100%" stop-color="${PALETTE[0]}" stop-opacity="0"/></linearGradient></defs>
      ${grid}${paths}<line x1="${pl}" y1="${pt + ih}" x2="${w - pr}" y2="${pt + ih}" stroke="#d9e3e9"/>${xl}</svg>`;
  }
  function barChart(labels, datasets, opts) {
    const o = opts || {}; const max = Math.max(1, ...datasets.flatMap(d => d.data.map(v => Number(v) || 0)));
    const bars = labels.map((l, i) => {
      const cols = datasets.map((d, di) => {
        const v = Number(d.data[i]) || 0; const pct = clamp(v / max * 100, 0, 100);
        return `<div class="bar" style="height:${pct}%;background:${d.color || PALETTE[di % PALETTE.length]}" title="${esc(d.name)} · ${esc(l)}: ${esc(o.fmt ? o.fmt(v) : round(v, 1))}"></div>`;
      }).join('');
      return `<div class="bar-col"><div class="bar-val">${esc(o.fmt ? o.fmt(datasets[0].data[i]) : round(datasets[0].data[i], 0))}</div><div class="bar-track">${cols}</div><div class="bar-lbl" title="${esc(l)}">${esc(l)}</div></div>`;
    }).join('');
    return `<div class="bar-chart">${bars || `<div class="empty">${esc(t('noData'))}</div>`}</div>` +
      `<div class="chart-legend">${datasets.map((d, i) => `<span class="legend-item"><span class="legend-swatch" style="background:${d.color || PALETTE[i % PALETTE.length]}"></span>${esc(d.name)}</span>`).join('')}</div>`;
  }
  function hBars(items, fmtFn) {
    const max = Math.max(1, ...items.map(i => Math.abs(i.value)));
    return `<div class="h-bars">${items.map(i => `<div class="h-bar-row">
      <div class="h-bar-name" title="${esc(i.name)}">${esc(i.name)}</div>
      <div class="h-bar-track"><div class="h-bar-fill" style="width:${clamp(Math.abs(i.value) / max * 100, 0, 100)}%;background:${i.color || PALETTE[0]}"></div></div>
      <div class="h-bar-val">${esc(fmtFn ? fmtFn(i.value) : round(i.value, 1))}</div></div>`).join('')}</div>`;
  }
  function donut(items, centerLabel, centerValue) {
    let acc = 0; const total = items.reduce((s, i) => s + Math.max(0, i.value), 0) || 1;
    const segs = items.map((it, i) => {
      const start = acc / total * 360; acc += Math.max(0, it.value);
      const end = acc / total * 360;
      return `${it.color || PALETTE[i % PALETTE.length]} ${start}deg ${end}deg`;
    }).join(',');
    return `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(${segs})">
      <div class="donut-center"><div><b>${esc(centerValue || fmtCompact(total))}</b><span>${esc(centerLabel || t('total'))}</span></div></div></div>
      <div class="donut-legend">${items.map((it, i) => `<div class="donut-leg-row"><span class="legend-swatch" style="background:${it.color || PALETTE[i % PALETTE.length]}"></span><span>${esc(it.name)}</span><span>${round(it.value / total * 100, 1)}%</span></div>`).join('')}</div></div>`;
  }
  function sparkline(values, color) {
    if (!values.length) return '';
    const max = Math.max(...values), min = Math.min(...values), range = max - min || 1;
    const pts = values.map((v, i) => `${i * 80 / (values.length - 1 || 1)},${28 - (v - min) / range * 24}`).join(' ');
    return `<svg viewBox="0 0 80 30" width="80" height="30" style="display:block"><polyline points="${pts}" fill="none" stroke="${color || '#0d9488'}" stroke-width="2" stroke-linecap="round"/></svg>`;
  }
  function deltaHtml(value, unit, higherBetter) {
    if (!Number.isFinite(value) || Math.abs(value) < 0.05) return `<span class="delta flat">0%</span>`;
    const up = value > 0; const good = higherBetter ? up : !up;
    const arrow = window.BVI ? window.BVI.icon(up ? 'arrow-up-right' : 'arrow-down-right', 'delta-ico', 12) : '';
    return `<span class="delta ${good ? 'up' : 'down'}">${arrow}${Math.abs(round(value, 1))}%</span>`;
  }

  /* ---------- file IO ---------- */
  function download(name, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function csvEscape(v) { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function toCSV(headers, rows) {
    return '\uFEFF' + [headers, ...rows].map(r => r.map(csvEscape).join(',')).join('\r\n');
  }
  function parseCSV(text) {
    text = String(text).replace(/^\uFEFF/, '');
    const delim = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], cell = '', quote = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quote) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quote = false; }
        else cell += c;
      } else if (c === '"') quote = true;
      else if (c === delim) { row.push(cell.trim()); cell = ''; }
      else if (c === '\n') { row.push(cell.trim()); if (row.some(v => v !== '')) rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell.trim()); if (row.some(v => v !== '')) rows.push(row); }
    return rows;
  }
  const HEADER_ALIASES = {
    branch: ['branch','branchid','branch_name','franchise','فرع','الفرع','agence'],
    period: ['period','month','date','periode','فترة','الشهر','شهر'],
    revenue: ['revenue','income','sales','إيرادات','الإيرادات','مداخيل'],
    costs: ['costs','cost','expenses','تكاليف','التكاليف','مصاريف'],
    loans: ['loans','loan','قروض','القروض'],
    deposits: ['deposits','deposit','ودائع','الودائع'],
    assets: ['assets','أصول','الأصول'],
    liquidAssets: ['liquidassets','liquid_assets','liquid','أصول سائلة','سيولة'],
    customers: ['customers','client','clients','عملاء','العملاء'],
    transactions: ['transactions','operations','عمليات','العمليات'],
    staff: ['staff','employees','موظفون','الموظفون'],
    requests: ['requests','طلبات','الطلبات'],
    lateRequests: ['laterequests','late_requests','late','متأخرة','طلبات متأخرة'],
    processingMinutes: ['processingminutes','processing_minutes','minutes','زمن المعالجة','دقائق'],
    satisfaction: ['satisfaction','quality','رضا','جودة'],
    npl: ['npl','nonperforming','ديون معدومة']
  };
  function mapHeaders(headerRow) {
    return headerRow.map(h => {
      const norm = String(h || '').toLowerCase().replace(/[\s\-/()]+/g, '');
      let found = null;
      Object.keys(HEADER_ALIASES).forEach(k => { if (HEADER_ALIASES[k].some(a => norm === a.replace(/[\s\-/()]+/g, ''))) found = k; });
      return found;
    });
  }
  function recordsFromRows(rows) {
    if (!rows.length) return [];
    const headers = mapHeaders(rows[0]);
    if (!headers.includes('branch') || !headers.includes('period')) {
      // assume canonical order: branch,period,revenue,costs,...
      const canonical = ['branch','period','revenue','costs','loans','deposits','assets','liquidAssets','customers','transactions','staff','requests','lateRequests','processingMinutes','satisfaction','npl'];
      rows[0].forEach((h, i) => { if (!headers[i] && canonical[i]) headers[i] = canonical[i]; });
    }
    return rows.slice(1).map((r, idx) => {
      const rec = { id: 'imp_' + Date.now().toString(36) + '_' + idx, orgId: state.settings.orgId, source: 'import', status: 'pending', createdBy: (currentUser() || {}).id || 'system', createdAt: new Date().toISOString(), issues: [] };
      headers.forEach((key, i) => { if (key) rec[key === 'branch' ? 'branchId' : key] = key === 'branch' ? resolveBranch(r[i]) : key === 'period' ? normalizePeriod(r[i]) : num(r[i]); });
      rec.issues = validateRecord(rec, state.records);
      return rec;
    });
  }
  function resolveBranch(val) {
    const v = String(val || '').toLowerCase().trim();
    const b = state.branches.find(x => x.id === v || String(x.code).toLowerCase() === v || x.name.en.toLowerCase() === v || x.name.ar === String(val).trim());
    return b ? b.id : '';
  }
  function normalizePeriod(v) {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{4})[\/\-](\d{1,2})$/); if (m) return m[1] + '-' + m[2].padStart(2, '0');
    m = s.match(/^(\d{1,2})[\/\-](\d{4})$/); if (m) return m[2] + '-' + m[1].padStart(2, '0');
    return s;
  }
  async function readXlsx(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const dv = new DataView(buf.buffer);
    const files = {};
    for (let i = 0; i < dv.byteLength - 4; i++) {
      if (dv.getUint32(i, true) !== 0x04034b50) continue;
      const method = dv.getUint16(i + 8, true);
      let csize = dv.getUint32(i + 18, true);
      const nlen = dv.getUint16(i + 26, true), elen = dv.getUint16(i + 28, true);
      let nameOff = i + 30, dataOff = nameOff + nlen + elen;
      if (csize === 0 && dv.getUint32(i + 42, true)) { csize = dv.getUint32(i + 42, true); dataOff = i + 30 + nlen + elen; }
      if (csize === 0) continue;
      const name = new TextDecoder().decode(buf.slice(nameOff, nameOff + nlen));
      let data = buf.slice(dataOff, dataOff + csize);
      if (method === 8) {
        if (typeof DecompressionStream === 'undefined') throw new Error('XLSX_DECOMPRESS_UNSUPPORTED');
        const ds = new DecompressionStream('deflate-raw');
        const stream = new Blob([data]).stream().pipeThrough(ds);
        data = new Uint8Array(await new Response(stream).arrayBuffer());
      }
      files[name] = new TextDecoder().decode(data);
    }
    const xml = files['xl/worksheets/sheet1.xml'] || files['xl/worksheets/sheet2.xml'];
    if (!xml) throw new Error('NO_SHEET');
    let shared = [];
    if (files['xl/sharedStrings.xml']) {
      const doc = new DOMParser().parseFromString(files['xl/sharedStrings.xml'], 'application/xml');
      shared = [...doc.getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join(''));
    }
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const rows = [];
    [...doc.getElementsByTagName('row')].forEach(r => {
      const cells = [];
      [...r.getElementsByTagName('c')].forEach(c => {
        const ref = c.getAttribute('r') || ''; const letters = ref.replace(/\d/g, '');
        let col = 0; for (const ch of letters) col = col * 26 + (ch.charCodeAt(0) - 64); col = Math.max(0, col - 1);
        const type = c.getAttribute('t'); const vEl = c.getElementsByTagName('v')[0];
        let val = vEl ? vEl.textContent : '';
        if (type === 's') val = shared[Number(val)] || '';
        if (type === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
        cells[col] = val;
      });
      for (let i = 0; i < cells.length; i++) if (cells[i] === undefined) cells[i] = '';
      if (cells.some(v => v !== '')) rows.push(cells);
    });
    return rows;
  }
  async function readImportFile(file) {
    const name = file.name.toLowerCase();
    if (name.endsWith('.xlsx')) return recordsFromRows(await readXlsx(file));
    if (name.endsWith('.xls')) throw new Error('OLD_XLS_UNSUPPORTED');
    return recordsFromRows(parseCSV(await file.text()));
  }

  /* ---------- insights ---------- */
  function computeInsights() {
    const out = [];
    const period = state.settings.period;
    const branchIds = allowedBranchIds();
    state.kpis.filter(k => k.active).forEach(k => {
      const s = kpiSeries(k, { branchIds, period }, 6).filter(p => Number.isFinite(p.value));
      if (s.length < 3) return;
      const vals = s.map(p => p.value);
      const n = vals.length; const sx = (n - 1) * n / 2, sy = vals.reduce((a, b) => a + b, 0);
      const sxx = n * (n - 1) * (2 * n - 1) / 6, sxy = vals.reduce((a, v, i) => a + i * v, 0);
      const slope = (n * sxy - sx * sy) / (sxx || 1);
      const mean = sy / n;
      const sd = Math.sqrt(vals.reduce((a, v) => a + Math.pow(v - mean, 2), 0) / n) || 1;
      const last = vals[vals.length - 1];
      const z = (last - mean) / sd;
      const improving = k.direction === 'down' ? slope < 0 : slope > 0;
      const dir = Math.abs(slope) < Math.abs(mean) * 0.002 ? 'stable' : (improving ? 'improving' : 'declining');
      out.push({ id: uid('ins'), kind: 'trend', kpiId: k.id, title: `${L(k.name)} — ${t(dir)}`,
        body: dir === 'stable' ? `Stable around ${fmt(last, k.unit)} over ${n} periods.` : `${dir === 'improving' ? 'Improving' : 'Declining'} by ${fmt(Math.abs(slope), k.unit)} per period; latest ${fmt(last, k.unit)}.`,
        basis: `Linear trend over ${n} simulated periods (${periodLabel(s[0].period)} to ${periodLabel(s[n-1].period)}).`,
        confidence: Math.abs(slope) / sd > 0.5 ? 'medium' : 'low', at: new Date().toISOString() });
      if (Math.abs(z) > 1.8) out.push({ id: uid('ins'), kind: 'anomaly', kpiId: k.id,
        title: `${L(k.name)} — ${t('anomalyDetection')}`,
        body: `Latest value ${fmt(last, k.unit)} is ${Math.abs(round(z,1))} standard deviations from the ${n}-period mean.`,
        basis: `Mean ${fmt(mean, k.unit)}, SD ${fmt(sd, k.unit)} across ${n} approved simulated periods.`,
        confidence: Math.abs(z) > 2.5 ? 'medium' : 'low', at: new Date().toISOString() });
      out.push({ id: uid('ins'), kind: 'forecast', kpiId: k.id,
        title: `${L(k.name)} — ${t('forecast')}`,
        body: `Indicative next value: ${fmt(last + slope, k.unit)} (simple linear extrapolation).`,
        basis: `Last value ${fmt(last, k.unit)} + trend ${fmt(slope, k.unit)}. No causal model used.`,
        confidence: 'low', at: new Date().toISOString() });
    });
    // correlations between KPI series
    const seriesMap = {};
    state.kpis.filter(k => k.active).forEach(k => { seriesMap[k.id] = kpiSeries(k, { branchIds, period }, 8).map(p => p.value); });
    const ids = Object.keys(seriesMap);
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = seriesMap[ids[i]], b = seriesMap[ids[j]];
      if (a.length !== b.length) continue;
      const ma = a.reduce((x, y) => x + y, 0) / a.length, mb = b.reduce((x, y) => x + y, 0) / b.length;
      const cov = a.reduce((s, v, idx) => s + (v - ma) * (b[idx] - mb), 0);
      const da = Math.sqrt(a.reduce((s, v) => s + Math.pow(v - ma, 2), 0)), db = Math.sqrt(b.reduce((s, v) => s + Math.pow(v - mb, 2), 0));
      const r = da && db ? cov / (da * db) : 0;
      if (Math.abs(r) > 0.72) out.push({ id: uid('ins'), kind: 'correlation', kpiId: ids[i],
        title: `${t('correlations')}: ${L(state.kpis.find(k => k.id === ids[i]).name)} / ${L(state.kpis.find(k => k.id === ids[j]).name)}`,
        body: `Pearson r = ${round(r, 2)} across ${a.length} periods (${r > 0 ? 'positive' : 'inverse'} association).`,
        basis: 'Pearson correlation on simulated period values. Association is not causation.',
        confidence: Math.abs(r) > 0.9 ? 'medium' : 'low', at: new Date().toISOString() });
    }
    // recommendations from gaps
    state.kpis.filter(k => k.active).slice(0, 6).forEach(k => {
      const c = computeKpi(k, { branchIds, period });
      if (c.achievement < 92) out.push({ id: uid('ins'), kind: 'recommendation', kpiId: k.id,
        title: `${t('recommendations')}: ${L(k.name)}`,
        body: `Achievement ${round(c.achievement, 1)}% vs target ${fmt(c.target, k.unit)}. Review the weakest branches and assign a corrective action.`,
        basis: `Approved records for ${branchIds.length} branch(es), period ${periodLabel(period)}. Achievement = actual/target.`,
        confidence: 'medium', at: new Date().toISOString() });
    });
    return out;
  }

  /* ---------- exports ---------- */
  function htmlTable(headers, rows) {
    return `<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-family:Arial;font-size:12px"><thead><tr>${headers.map(h => `<th style="background:#eef3f6">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function exportExcel(name, headers, rows) {
    download(name + '.xls', '\uFEFF<html><head><meta charset="utf-8"></head><body>' + htmlTable(headers, rows) + '</body></html>', 'application/vnd.ms-excel;charset=utf-8');
  }
  function exportCSV(name, headers, rows) { download(name + '.csv', toCSV(headers, rows), 'text/csv;charset=utf-8'); }
  function exportPDF(title, bodyHtml) {
    const w = window.open('', '_blank', 'width=1000,height=700');
    const html = `<!doctype html><html dir="${state.settings.lang}"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
      body{font-family:Segoe UI,Arial,sans-serif;color:#16222c;margin:32px;direction:${state.settings.lang}}h1{color:#0f2f46}h2{margin-top:28px;font-size:16px;color:#0f2f46}
      table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #ccd8de;padding:7px;text-align:inherit}th{background:#eef3f6}
      .meta{color:#617382;font-size:12px;margin-bottom:20px}.card{border:1px solid #dbe5eb;border-radius:8px;padding:12px;margin:10px 0}
      @page{margin:18mm}</style></head><body><h1>${esc(title)}</h1><div class="meta">Bank Vision DZ · ${esc(fmtDate(new Date().toISOString(), true))} · ${esc(t('simDisclaimer'))}</div>${bodyHtml}</body></html>`;
    if (w) { w.document.write(html); w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 350); }
    else download(title.replace(/[^\w\-]+/g, '_') + '.html', html, 'text/html;charset=utf-8');
  }

  /* ---------- bootstrap ---------- */
  state = load();

  global.BVE = {
    STORAGE_KEY, SESSION_KEY, DICT, t, uid, clamp, round, num, esc, L, fmt, fmtCompact, fmtDate, periodLabel, prevPeriod, yoyPeriod,
    seedState, get state() { return state; }, set state(v) { state = v; },
    load, save, reset, getSession, setSession, currentUser, currentRole, can, allowedBranchIds, log,
    NUMERIC_FIELDS, validateRecord, issueLabel, FIELD_AGG, aggregate, evaluate, periodRecords, varsFor, computeKpi,
    formulaTrace, kpiSeries, allPeriods, aggregateByBranch, groupRecords, evalAt, statusOf,
    PALETTE, lineChart, barChart, hBars, donut, sparkline, deltaHtml,
    download, toCSV, parseCSV, recordsFromRows, readImportFile, HEADER_ALIASES,
    computeInsights, htmlTable, exportExcel, exportCSV, exportPDF
  };
})(window);
