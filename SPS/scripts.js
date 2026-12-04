/* =========================================================
   SPS — Smart Performance Sport
   Application shell, data layer, navigation and views.
   ========================================================= */
'use strict';

var DB_KEY = 'sps.db.v2';
var SESSION_KEY = 'sps.session';
var LANG_KEY = 'sps.lang';
var THEME_KEY = 'sps.theme';
var TEAM_PASSWORD = 'Sps@2026';

var state = {
  db: null,
  userId: null,
  lang: 'ar',
  theme: 'dark',
  query: '',
  athleteId: null,
  chatId: null,
  aiThinking: false,
  job: null,
  tab: {},
  filters: { athletes: 'all', exercises: 'all', reports: 'all', videos: 'all' }
};

/* ------------------------- small helpers ------------------------- */

function $(sel, root) { return (root || document).querySelector(sel); }
function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function L(ar, en) { return state.lang === 'ar' ? ar : en; }

function clamp(n, min, max) {
  min = min == null ? 0 : min;
  max = max == null ? 100 : max;
  return Math.max(min, Math.min(max, n));
}

function round(n, d) {
  var f = Math.pow(10, d || 0);
  return Math.round(n * f) / f;
}

function uid(prefix) {
  return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
}

function daysAgo(n) {
  var d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function daysFromNow(n, hour, minute) {
  var d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour == null ? 9 : hour, minute == null ? 0 : minute, 0, 0);
  return d.toISOString();
}

function fmtDate(value) {
  if (!value) return '—';
  var d = new Date(value);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(state.lang === 'ar' ? 'ar-DZ' : 'en-GB', { year: 'numeric', month: 'short', day: '2-digit' });
}

function fmtTime(value) {
  if (!value) return '—';
  var d = new Date(value);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString(state.lang === 'ar' ? 'ar-DZ' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
}

function fmtDateTime(value) {
  if (!value) return '—';
  var d = new Date(value);
  if (isNaN(d.getTime())) return '—';
  return fmtDate(d) + ' · ' + fmtTime(d);
}

function money(n) {
  var v = Number(n || 0).toLocaleString('en-US');
  return L(v + ' دج', v + ' DZD');
}

function initials(name) {
  return String(name || '?').split(' ').filter(Boolean).slice(0, 2).map(function (p) { return p.charAt(0); }).join('').toUpperCase();
}

function hashHue(name) {
  var h = 0, s = String(name || '');
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}

function plural(n, ar, en) { return L(n + ' ' + ar, n + ' ' + en); }

/* ------------------------- i18n ------------------------- */

var T = {
  'app.name': ['SPS', 'SPS'],
  'app.full': ['سمارت بيرفورمانس سبورت', 'Smart Performance Sport'],
  'app.tagline': ['تدرّب بذكاء. حلّل أفضل. تجاوز الحدود.', 'Train Smarter. Analyze Better. Perform Beyond Limits.'],
  'nav.workspace': ['مساحة العمل', 'Workspace'],
  'nav.management': ['الإدارة', 'Management'],
  'nav.account': ['الحساب', 'Account'],
  'nav.dashboard': ['لوحة التحكم', 'Dashboard'],
  'nav.data': ['مركز البيانات', 'Data Center'],
  'nav.performance': ['تحليل الأداء', 'Performance'],
  'nav.video': ['تحليل الفيديو', 'Video Analysis'],
  'nav.ai': ['المدرب الذكي', 'Coach AI'],
  'nav.training': ['التدريب', 'Training'],
  'nav.athletes': ['الرياضيون', 'Athletes'],
  'nav.coaches': ['المدربون', 'Coaches'],
  'nav.experts': ['سوق الخبراء', 'Experts'],
  'nav.bookings': ['الحجوزات', 'Bookings'],
  'nav.reports': ['التقارير', 'Reports'],
  'nav.research': ['مركز الأبحاث', 'Research'],
  'nav.subscription': ['الاشتراك', 'Subscription'],
  'nav.notifications': ['الإشعارات', 'Notifications'],
  'nav.settings': ['الإعدادات', 'Settings'],
  'nav.admin': ['الإدارة', 'Administration'],

  'c.dashboard': ['الرئيسية', 'Overview'],
  'c.login': ['تسجيل الدخول', 'Log in'],
  'c.register': ['إنشاء حساب', 'Sign up'],
  'c.logout': ['تسجيل الخروج', 'Log out'],
  'c.getStarted': ['ابدأ الآن', 'Get started'],
  'c.save': ['حفظ', 'Save'],
  'c.cancel': ['إلغاء', 'Cancel'],
  'c.close': ['إغلاق', 'Close'],
  'c.add': ['إضافة', 'Add'],
  'c.view': ['عرض', 'View'],
  'c.viewAll': ['عرض الكل', 'View all'],
  'c.download': ['تحميل', 'Download'],
  'c.export': ['تصدير', 'Export'],
  'c.print': ['طباعة', 'Print'],
  'c.all': ['الكل', 'All'],
  'c.date': ['التاريخ', 'Date'],
  'c.time': ['الوقت', 'Time'],
  'c.status': ['الحالة', 'Status'],
  'c.actions': ['إجراءات', 'Actions'],
  'c.noData': ['لا توجد بيانات بعد', 'No data yet'],
  'c.search': ['بحث', 'Search'],
  'c.searchAthletes': ['ابحث باسم الرياضي أو الرياضة…', 'Search athletes or sports…'],
  'c.searchAnything': ['ابحث عن رياضي، خبير، تقرير…', 'Search athletes, experts, reports…'],
  'c.filter': ['تصفية', 'Filter'],
  'c.back': ['رجوع', 'Back'],
  'c.confirm': ['تأكيد', 'Confirm'],
  'c.delete': ['حذف', 'Delete'],
  'c.open': ['فتح', 'Open'],
  'c.details': ['التفاصيل', 'Details'],
  'c.overview': ['نظرة عامة', 'Overview'],
  'c.history': ['السجل', 'History'],
  'c.notes': ['ملاحظات', 'Notes'],
  'c.name': ['الاسم', 'Name'],
  'c.email': ['البريد الإلكتروني', 'Email'],
  'c.password': ['كلمة المرور', 'Password'],
  'c.phone': ['الهاتف', 'Phone'],
  'c.city': ['المدينة', 'City'],
  'c.sport': ['الرياضة', 'Sport'],
  'c.role': ['نوع الحساب', 'Account type'],
  'c.roleShort': ['الدور', 'Role'],
  'c.athlete': ['رياضي', 'Athlete'],
  'c.coach': ['مدرب', 'Coach'],
  'c.club': ['نادي', 'Club'],
  'c.expert': ['خبير', 'Expert'],
  'c.researcher': ['باحث', 'Researcher'],
  'c.admin': ['مدير المنصة', 'Administrator'],
  'c.notifications': ['الإشعارات', 'Notifications'],
  'c.settings': ['الإعدادات', 'Settings'],
  'c.profile': ['الملف الشخصي', 'Profile'],
  'c.language': ['اللغة', 'Language'],
  'c.theme': ['المظهر', 'Theme'],
  'c.dark': ['داكن', 'Dark'],
  'c.light': ['فاتح', 'Light'],
  'c.arabic': ['العربية', 'Arabic'],
  'c.english': ['الإنجليزية', 'English'],
  'c.verified': ['موثّق', 'Verified'],
  'c.new': ['جديد', 'New'],
  'c.high': ['مرتفع', 'High'],
  'c.medium': ['متوسط', 'Medium'],
  'c.low': ['منخفض', 'Low'],
  'c.active': ['نشط', 'Active'],
  'c.completed': ['مكتمل', 'Completed'],
  'c.pending': ['قيد الانتظار', 'Pending'],
  'c.cancelled': ['ملغى', 'Cancelled'],
  'c.confirmed': ['مؤكد', 'Confirmed'],
  'c.recovering': ['يتعافى', 'Recovering'],
  'c.professional': ['محترف', 'Professional'],
  'c.amateur': ['هاوٍ', 'Amateur'],
  'c.semiPro': ['شبه محترف', 'Semi-pro'],
  'c.month': ['شهر', 'month'],
  'c.credits': ['أرصدة', 'credits'],
  'c.today': ['اليوم', 'Today'],
  'c.week': ['أسبوع', 'Week'],
  'c.score': ['النتيجة', 'Score'],
  'c.level': ['المستوى', 'Level'],
  'c.age': ['العمر', 'Age'],
  'c.height': ['الطول', 'Height'],
  'c.weight': ['الوزن', 'Weight'],
  'c.summary': ['الملخص', 'Summary'],
  'c.trend': ['الاتجاه', 'Trend'],
  'c.average': ['المتوسط', 'Average'],
  'c.total': ['الإجمالي', 'Total'],
  'c.notAuthorized': ['غير مصرح لك بالوصول إلى هذه الصفحة.', 'You are not authorized to access this page.'],
  'c.loading': ['جارٍ التحميل…', 'Loading…'],
  'c.saved': ['تم الحفظ', 'Saved'],
  'c.updated': ['تم التحديث', 'Updated'],
  'c.created': ['تم الإنشاء', 'Created'],
  'c.reset': ['إعادة تعيين', 'Reset']
};

function t(key) {
  var entry = T[key];
  return entry ? (state.lang === 'ar' ? entry[0] : entry[1]) : key;
}

/* ------------------------- seed data ------------------------- */

function buildSeed() {
  var users = [
    { id: 'u_admin', name: 'Yacine Bensalem', nameAr: 'ياسين بن سالم', email: 'admin@sps.dz', password: TEAM_PASSWORD, role: 'admin', city: 'Algiers', organization: 'Smart Performance Sport', createdAt: daysAgo(420), status: 'active', consent: true },
    { id: 'u_athlete', name: 'Amine Khelifi', nameAr: 'أمين خليفي', email: 'athlete@sps.dz', password: TEAM_PASSWORD, role: 'athlete', clubId: 'club_asc', city: 'Algiers', createdAt: daysAgo(210), status: 'active', consent: true },
    { id: 'u_coach', name: 'Karim Mansouri', nameAr: 'كريم منصوري', email: 'coach@sps.dz', password: TEAM_PASSWORD, role: 'coach', clubId: 'club_asc', specialty: 'Football performance', specialtyAr: 'أداء كرة القدم', experience: 12, city: 'Algiers', createdAt: daysAgo(320), status: 'active', consent: true },
    { id: 'u_coach2', name: 'Adel Boumediene', nameAr: 'عادل بومدين', email: 'adel@sps.dz', password: TEAM_PASSWORD, role: 'coach', clubId: 'club_riyadi', specialty: 'Athletics & sprinting', specialtyAr: 'ألعاب القوى والعدو', experience: 9, city: 'Oran', createdAt: daysAgo(280), status: 'active', consent: true },
    { id: 'u_coach3', name: 'Meriem Slimani', nameAr: 'مريم سليماني', email: 'meriem@sps.dz', password: TEAM_PASSWORD, role: 'coach', clubId: 'club_champ', specialty: 'Swimming technique', specialtyAr: 'تقنية السباحة', experience: 8, city: 'Constantine', createdAt: daysAgo(190), status: 'active', consent: true },
    { id: 'u_club', name: 'Nadia Cherif', nameAr: 'نادية شريف', email: 'club@sps.dz', password: TEAM_PASSWORD, role: 'club', clubId: 'club_asc', organization: 'Algiers Sporting Club', city: 'Algiers', createdAt: daysAgo(300), status: 'active', consent: true },
    { id: 'u_expert', name: 'Dr. Lina Haddad', nameAr: 'د. لينا حداد', email: 'expert@sps.dz', password: TEAM_PASSWORD, role: 'expert', expertId: 'e1', specialty: 'Sports biomechanics', specialtyAr: 'البيوميكانيك الرياضي', experience: 11, city: 'Oran', createdAt: daysAgo(260), status: 'active', consent: true },
    { id: 'u_researcher', name: 'Dr. Samir Bouzid', nameAr: 'د. سمير بوزيد', email: 'researcher@sps.dz', password: TEAM_PASSWORD, role: 'researcher', organization: 'University of Algiers 2', city: 'Algiers', createdAt: daysAgo(240), status: 'active', consent: true }
  ];

  var clubs = [
    { id: 'club_asc', name: 'Algiers Sporting Club', nameAr: 'النادي الرياضي الجزائري', city: 'Algiers', cityAr: 'الجزائر', founded: 1962, plan: 'club', description: 'A multi-sport club developing elite football and basketball talent with a science-first approach.', descriptionAr: 'نادٍ متعدد الرياضات يطوّر مواهب كرة القدم وكرة السلة النخبوية بمنهجية علمية.' },
    { id: 'club_riyadi', name: 'Riyadi Athletics Academy', nameAr: 'أكاديمية الرياضي لألعاب القوى', city: 'Oran', cityAr: 'وهران', founded: 1998, plan: 'club', description: 'Track & field academy specialized in sprint, jump and youth development.', descriptionAr: 'أكاديمية ألعاب قوى متخصصة في العدو والقفز وتطوير الفئات الشابة.' },
    { id: 'club_champ', name: 'Champions Aquatics', nameAr: 'أبطال الرياضات المائية', city: 'Constantine', cityAr: 'قسنطينة', founded: 2005, plan: 'pro', description: 'Competitive swimming programs with biomechanical stroke analysis.', descriptionAr: 'برامج سباحة تنافسية مع تحليل بيوميكانيكي لحركة السباحة.' },
    { id: 'club_elite', name: 'Elite Tennis Academy', nameAr: 'أكاديمية النخبة للتنس', city: 'Annaba', cityAr: 'عنابة', founded: 2012, plan: 'pro', description: 'High-performance tennis development for junior and professional players.', descriptionAr: 'تطوير تنس عالي الأداء للاعبي الفئات الشابة والمحترفين.' }
  ];

  var athletes = [
    {
      id: 'a1', userId: 'u_athlete', name: 'Amine Khelifi', nameAr: 'أمين خليفي', age: 22, height: 178, weight: 72,
      sport: 'Football', sportAr: 'كرة القدم', position: 'Right winger', positionAr: 'جناح أيمن',
      clubId: 'club_asc', coachId: 'u_coach', experience: 9, level: 'professional', joined: daysAgo(210),
      status: 'active', score: 86, readiness: 91, streak: 12, programId: 'prog1',
      goals: [
        { ar: 'تحسين السرعة القصوى إلى 34 كم/س', en: 'Raise top speed to 34 km/h' },
        { ar: 'تقليل خطر إصابة أوتار الركبة', en: 'Reduce hamstring injury risk' },
        { ar: 'زيادة معدل التهديف من الأجنحة', en: 'Increase scoring output from wide areas' }
      ],
      injuries: [{ id: 'inj1', date: daysAgo(140), area: 'Hamstring', areaAr: 'أوتار الركبة الخلفية', type: 'Grade I strain', typeAr: 'تمزق من الدرجة الأولى', severity: 'moderate', status: 'recovered', notes: 'Returned to full training after 3 weeks. Nordic protocol maintained.', notesAr: 'عاد للتدريب الكامل بعد 3 أسابيع مع الحفاظ على بروتوكول نورديك.' }]
    },
    {
      id: 'a2', name: 'Yasmine Benali', nameAr: 'ياسمين بن علي', age: 21, height: 170, weight: 58,
      sport: 'Athletics', sportAr: 'ألعاب القوى', position: '400m', positionAr: '400 متر',
      clubId: 'club_riyadi', coachId: 'u_coach2', experience: 6, level: 'professional', joined: daysAgo(190),
      status: 'active', score: 82, readiness: 78, streak: 8, programId: 'prog2',
      goals: [{ ar: 'النزول تحت 52 ثانية في 400م', en: 'Break 52 seconds over 400m' }, { ar: 'تحسين اقتصاد الجري', en: 'Improve running economy' }],
      injuries: []
    },
    {
      id: 'a3', name: 'Rachid Meziane', nameAr: 'رشيد مزيان', age: 24, height: 192, weight: 86,
      sport: 'Basketball', sportAr: 'كرة السلة', position: 'Small forward', positionAr: 'جناح صغير',
      clubId: 'club_asc', coachId: 'u_coach', experience: 11, level: 'professional', joined: daysAgo(230),
      status: 'active', score: 78, readiness: 85, streak: 5,
      goals: [{ ar: 'تعزيز قوة الوثب العمودي', en: 'Increase vertical jump power' }, { ar: 'إعادة تأهيل وتر الرضفة', en: 'Rehab the patellar tendon' }],
      injuries: [{ id: 'inj2', date: daysAgo(55), area: 'Left knee', areaAr: 'الركبة اليسرى', type: 'Patellar tendinopathy', typeAr: 'التهاب وتر الرضفة', severity: 'minor', status: 'recovering', notes: 'Load management and isometric protocol. Reassess in 2 weeks.', notesAr: 'إدارة الحمل وبروتوكول أيزومتري. إعادة تقييم بعد أسبوعين.' }]
    },
    {
      id: 'a4', name: 'Salma Bouras', nameAr: 'سلمى بوراس', age: 19, height: 168, weight: 60,
      sport: 'Swimming', sportAr: 'السباحة', position: '200m freestyle', positionAr: '200 متر حرة',
      clubId: 'club_champ', coachId: 'u_coach3', experience: 5, level: 'semi-pro', joined: daysAgo(170),
      status: 'active', score: 74, readiness: 63, streak: 3,
      goals: [{ ar: 'تحسين تماثل ضربة السباحة', en: 'Improve stroke symmetry' }],
      injuries: []
    },
    {
      id: 'a5', name: 'Sofiane Ait Ali', nameAr: 'سفيان آيت علي', age: 26, height: 181, weight: 76,
      sport: 'Football', sportAr: 'كرة القدم', position: 'Central midfielder', positionAr: 'وسط ميدان محوري',
      clubId: 'club_asc', coachId: 'u_coach', experience: 13, level: 'professional', joined: daysAgo(250),
      status: 'recovering', score: 81, readiness: 71, streak: 7, programId: 'prog1',
      goals: [{ ar: 'العودة الآمنة بعد إصابة الكاحل', en: 'Safe return after ankle injury' }],
      injuries: [{ id: 'inj3', date: daysAgo(18), area: 'Right ankle', areaAr: 'الكاحل الأيمن', type: 'Lateral sprain', typeAr: 'التواء جانبي', severity: 'moderate', status: 'recovering', notes: 'No video analysis until cleared. Balance work progressing well.', notesAr: 'لا تحليل فيديو حتى الإفراج الطبي. تمارين التوازن تتقدم جيدًا.' }]
    },
    {
      id: 'a6', name: 'Nour El Houda Saidi', nameAr: 'نور الهدى سعدي', age: 23, height: 176, weight: 68,
      sport: 'Volleyball', sportAr: 'الكرة الطائرة', position: 'Outside hitter', positionAr: 'ضاربة خارجية',
      clubId: 'club_riyadi', coachId: 'u_coach2', experience: 7, level: 'semi-pro', joined: daysAgo(160),
      status: 'active', score: 69, readiness: 88, streak: 14,
      goals: [{ ar: 'رفع ارتفاع الوثب بنسبة 8%', en: 'Increase jump height by 8%' }],
      injuries: []
    },
    {
      id: 'a7', name: 'Mehdi Zerrouki', nameAr: 'مهدي زروقي', age: 20, height: 185, weight: 74,
      sport: 'Athletics', sportAr: 'ألعاب القوى', position: 'Long jump', positionAr: 'الوثب الطويل',
      clubId: 'club_riyadi', coachId: 'u_coach2', experience: 5, level: 'professional', joined: daysAgo(150),
      status: 'active', score: 88, readiness: 94, streak: 9, programId: 'prog2',
      goals: [{ ar: 'تجاوز 7.80م في الوثب الطويل', en: 'Jump beyond 7.80m' }],
      injuries: []
    },
    {
      id: 'a8', name: 'Imane Larbi', nameAr: 'إيمان العربي', age: 25, height: 165, weight: 57,
      sport: 'Tennis', sportAr: 'التنس', position: 'Singles', positionAr: 'فردي',
      clubId: 'club_elite', coachId: 'u_coach2', experience: 12, level: 'professional', joined: daysAgo(200),
      status: 'active', score: 72, readiness: 80, streak: 4,
      goals: [{ ar: 'تحسين سرعة الاستجابة والحركة الجانبية', en: 'Improve reaction and lateral speed' }],
      injuries: []
    }
  ];

  var seeds = { a1: 84, a2: 80, a3: 76, a4: 72, a5: 79, a6: 67, a7: 86, a8: 70 };
  var measurements = [];
  athletes.forEach(function (a, ai) {
    var base = seeds[a.id];
    for (var k = 0; k < 10; k++) {
      var wave = Math.sin(k * 0.7 + ai * 1.3);
      var wave2 = Math.cos(k * 0.5 + ai);
      var trend = k * 0.55;
      measurements.push({
        id: 'm_' + a.id + '_' + k, athleteId: a.id, date: daysAgo((9 - k) * 10 + 2),
        speed: round(clamp(base + trend + wave * 5 + 2), 1),
        strength: round(clamp(base - 4 + trend * 0.8 + wave2 * 6), 1),
        endurance: round(clamp(base - 2 + trend * 0.6 + wave * 4), 1),
        flexibility: round(clamp(base - 10 + trend * 0.5 - wave * 3), 1),
        agility: round(clamp(base + 1 + trend * 0.4 + wave2 * 5), 1),
        balance: round(clamp(base - 6 + trend * 0.7 + wave * 3), 1),
        jump: round(clamp(base - 2 + trend * 0.6 + wave2 * 6), 1),
        reaction: round(clamp(92 - (9 - k) * 0.7 + wave * 2), 1),
        heartRate: Math.round(clamp(180 - k * 1.2 + wave * 6, 120, 205)),
        restingHr: Math.round(clamp(58 - k * 0.4 + wave, 42, 75)),
        load: Math.round(clamp(62 + trend + wave2 * 12, 20, 100)),
        recovery: Math.round(clamp(68 + trend * 0.9 + wave * 7, 30, 98)),
        fatigue: Math.round(clamp(48 - trend * 0.5 - wave * 6, 5, 85)),
        source: k % 4 === 0 ? 'wearable' : 'manual'
      });
    }
  });

  var performance = [];
  athletes.forEach(function (a, ai) {
    for (var k = 0; k < 12; k++) {
      var prog = k / 11;
      var wave = Math.sin(k * 0.8 + ai) * 2.2;
      performance.push({
        id: 'pf_' + a.id + '_' + k, athleteId: a.id, date: daysAgo((11 - k) * 7 + 1),
        overall: round(clamp(a.score - 7 + prog * 7 + wave, 35, 99)),
        physical: round(clamp(a.score - 4 + prog * 6 + wave * 1.2, 35, 99)),
        technical: round(clamp(a.score - 9 + prog * 8 - wave, 35, 99)),
        load: Math.round(clamp(55 + Math.sin(k * 0.55 + ai) * 22 + prog * 6, 20, 100))
      });
    }
  });

  var videos = [
    {
      id: 'v1', title: 'Sprint acceleration — first 10m', titleAr: 'تسارع العدو — أول 10 أمتار',
      athleteId: 'a1', sport: 'Football', sportAr: 'كرة القدم', exercise: 'Sprint acceleration', exerciseAr: 'تسارع العدو',
      angle: 'Side view', angleAr: 'تصوير جانبي', date: daysAgo(2), duration: 12, status: 'ready', progress: 100,
      offset: 0.1, reps: 6, fps: 60, preset: 'sprint',
      findings: [
        { id: 'f1', name: 'Overstriding at ground contact', nameAr: 'تجاوز القدم عند التلامس بالأرض', desc: 'Foot lands significantly ahead of the center of mass, increasing braking forces and hamstring load.', descAr: 'تهبط القدم أمام مركز الكتلة بمسافة كبيرة، ما يزيد قوى الكبح والحمل على أوتار الركبة.', area: 'Foot & ankle', areaAr: 'القدم والكاحل', severity: 'medium', confidence: 86, measurement: 'Contact point +18 cm beyond reference', measurementAr: 'نقطة التلامس +18 سم خارج المرجع', exercises: ['ex_t2', 'ex_s3', 'ex_m2'], progress: 62 },
        { id: 'f2', name: 'Excessive forward trunk lean', nameAr: 'ميل الجذع الأمامي المفرط', desc: 'Torso angle exceeds the reference range during acceleration, reducing force application.', descAr: 'زاوية الجذع تتجاوز النطاق المرجعي أثناء التسارع، ما يقلل تطبيق القوة.', area: 'Trunk', areaAr: 'الجذع', severity: 'low', confidence: 78, measurement: 'Trunk angle 24° vs 18° reference', measurementAr: 'زاوية الجذع 24° مقابل 18° مرجعية', exercises: ['ex_c2', 'ex_t1', 'ex_c1'], progress: 40 }
      ],
      metrics: [
        { label: 'Knee angle at contact', labelAr: 'زاوية الركبة عند التلامس', value: '142°', status: 'watch' },
        { label: 'Trunk lean', labelAr: 'ميل الجذع', value: '24°', status: 'watch' },
        { label: 'Ground contact time', labelAr: 'زمن التلامس بالأرض', value: '0.16 s', status: 'good' },
        { label: 'Step frequency', labelAr: 'تكرار الخطوات', value: '4.6 Hz', status: 'good' }
      ]
    },
    {
      id: 'v2', title: 'Back squat — knee tracking', titleAr: 'القرفصاء الخلفية — محاذاة الركبة',
      athleteId: 'a3', sport: 'Basketball', sportAr: 'كرة السلة', exercise: 'Back squat', exerciseAr: 'القرفصاء الخلفية',
      angle: 'Front 45°', angleAr: 'أمامي 45°', date: daysAgo(5), duration: 18, status: 'ready', progress: 100,
      offset: 0.55, reps: 8, fps: 30, preset: 'squat',
      findings: [
        { id: 'f3', name: 'Dynamic knee valgus', nameAr: 'انحراف الركبة الديناميكي للداخل', desc: 'Knees collapse inward during the descent and ascent, loading the patellofemoral joint.', descAr: 'تنهار الركبتان للداخل أثناء النزول والصعود، ما يزيد الحمل على مفصل الرضفة.', area: 'Knee & hip', areaAr: 'الركبة والورك', severity: 'high', confidence: 91, measurement: 'Valgus collapse 9° at 60° knee flexion', measurementAr: 'انحراف 9° عند ثني الركبة 60°', exercises: ['ex_m3', 'ex_s2', 'ex_s1'], progress: 55 },
        { id: 'f4', name: 'Insufficient squat depth', nameAr: 'عمق القرفصاء غير كافٍ', desc: 'Hip crease remains above knee level, limiting range of motion development.', descAr: 'تبقى ثنية الورك أعلى من مستوى الركبة، ما يحد من تطوير المدى الحركي.', area: 'Hip & ankle', areaAr: 'الورك والكاحل', severity: 'low', confidence: 74, measurement: 'Depth 96° vs 115° target', measurementAr: 'العمق 96° مقابل هدف 115°', exercises: ['ex_m1', 'ex_s1', 'ex_c1'], progress: 30 }
      ],
      metrics: [
        { label: 'Knee valgus', labelAr: 'انحراف الركبة', value: '9°', status: 'risk' },
        { label: 'Squat depth', labelAr: 'عمق القرفصاء', value: '96°', status: 'watch' },
        { label: 'Symmetry', labelAr: 'التماثل', value: '84%', status: 'watch' },
        { label: 'Tempo', labelAr: 'الإيقاع', value: '0.9 s', status: 'watch' }
      ]
    },
    {
      id: 'v3', title: 'Countermovement jump — landing', titleAr: 'قفزة الارتداد — الهبوط',
      athleteId: 'a7', sport: 'Athletics', sportAr: 'ألعاب القوى', exercise: 'CMJ landing', exerciseAr: 'هبوط قفزة الارتداد',
      angle: 'Front view', angleAr: 'تصوير أمامي', date: daysAgo(9), duration: 9, status: 'ready', progress: 100,
      offset: 0.3, reps: 5, fps: 60, preset: 'jump',
      findings: [
        { id: 'f5', name: 'Stiff landing strategy', nameAr: 'استراتيجية هبوط متيبسة', desc: 'Limited knee and hip flexion on landing increases impact forces through the joint.', descAr: 'محدودية ثني الركبة والورك عند الهبوط تزيد قوى الصدمة على المفصل.', area: 'Knee & ankle', areaAr: 'الركبة والكاحل', severity: 'medium', confidence: 83, measurement: 'Peak knee flexion 22° vs 38° reference', measurementAr: 'ذروة ثني الركبة 22° مقابل 38° مرجعية', exercises: ['ex_p2', 'ex_s5', 'ex_p1'], progress: 48 },
        { id: 'f6', name: 'Contralateral hip drop', nameAr: 'هبوط الحوض المقابل', desc: 'Pelvic drop on the swing side indicates limited hip abductor control.', descAr: 'هبوط الحوض في الجانب المتأرجح يشير إلى محدودية تحكم مبعدات الورك.', area: 'Pelvis', areaAr: 'الحوض', severity: 'high', confidence: 88, measurement: 'Pelvic drop 8° (threshold 5°)', measurementAr: 'هبوط الحوض 8° (الحد 5°)', exercises: ['ex_m3', 'ex_s4', 'ex_c2'], progress: 35 }
      ],
      metrics: [
        { label: 'Jump height', labelAr: 'ارتفاع الوثب', value: '48 cm', status: 'good' },
        { label: 'Peak knee flexion', labelAr: 'ذروة ثني الركبة', value: '22°', status: 'risk' },
        { label: 'Landing symmetry', labelAr: 'تماثل الهبوط', value: '91%', status: 'good' },
        { label: 'Time to stabilise', labelAr: 'زمن الاستقرار', value: '2.1 s', status: 'watch' }
      ]
    },
    {
      id: 'v4', title: 'Freestyle stroke — symmetry check', titleAr: 'سباحة حرة — فحص التماثل',
      athleteId: 'a4', sport: 'Swimming', sportAr: 'السباحة', exercise: 'Freestyle stroke', exerciseAr: 'سباحة حرة',
      angle: 'Overhead', angleAr: 'من الأعلى', date: daysAgo(1), duration: 22,       status: 'pending_model', progress: 0, offset: 0.75, reps: 4, fps: 30, preset: 'stroke',
      findings: [],
      metrics: []
    }
  ];

  var exercises = [
    { id: 'ex_m1', name: 'Ankle dorsiflexion wall drill', nameAr: 'تمرين ثني الكاحل نحو الجدار', category: 'Mobility', categoryAr: 'مرونة', muscles: 'Ankle & calf', musclesAr: 'الكاحل والسمانة', equipment: 'Wall, band', equipmentAr: 'جدار، مطاط', desc: 'Improves ankle dorsiflexion for deeper, safer squat and landing positions.', descAr: 'يحسّن ثني الكاحل لوضعيات قرفصاء وهبوط أعمق وأكثر أمانًا.', difficulty: 'beginner' },
    { id: 'ex_m2', name: 'Hip flexor stretch', nameAr: 'إطالة مثنيات الورك', category: 'Mobility', categoryAr: 'مرونة', muscles: 'Hip flexors', musclesAr: 'مثنيات الورك', equipment: 'Mat', equipmentAr: 'سجادة', desc: 'Restores hip extension for a tall, efficient sprint posture.', descAr: 'يستعيد بسط الورك لوضعية عدو مرتفعة وفعالة.', difficulty: 'beginner' },
    { id: 'ex_m3', name: 'Banded lateral walk', nameAr: 'مشي جانبي بالمطاط', category: 'Activation', categoryAr: 'تنشيط', muscles: 'Glute medius', musclesAr: 'الألوية المتوسطة', equipment: 'Resistance band', equipmentAr: 'شريط مقاومة', desc: 'Activates hip abductors to control knee alignment.', descAr: 'ينشط عضلات الورك المبعدة للتحكم بمحاذاة الركبة.', difficulty: 'beginner' },
    { id: 'ex_s1', name: 'Goblet squat', nameAr: 'سكوات الكأس', category: 'Strength', categoryAr: 'قوة', muscles: 'Quads, glutes, core', musclesAr: 'الرباعية والألوية والجذع', equipment: 'Kettlebell', equipmentAr: 'كيتل بيل', desc: 'Builds squat strength with an upright, controlled trunk.', descAr: 'يبني قوة القرفصاء مع جذع مستقيم ومسيطر عليه.', difficulty: 'intermediate' },
    { id: 'ex_s2', name: 'Bulgarian split squat', nameAr: 'سكوات بلغاري', category: 'Strength', categoryAr: 'قوة', muscles: 'Quads, glutes', musclesAr: 'الرباعية والألوية', equipment: 'Bench, dumbbells', equipmentAr: 'مقعد، دمبل', desc: 'Single-leg strength and stability for sprint and change of direction.', descAr: 'قوة واستقرار على ساق واحدة للعدو وتغيير الاتجاه.', difficulty: 'advanced' },
    { id: 'ex_s3', name: 'Nordic hamstring curl', nameAr: 'ثني أوتار الركبة النوردي', category: 'Strength', categoryAr: 'قوة', muscles: 'Hamstrings', musclesAr: 'أوتار الركبة الخلفية', equipment: 'Partner or anchor', equipmentAr: 'شريك أو مثبت', desc: 'Evidence-based hamstring injury prevention exercise.', descAr: 'تمرين مثبت علميًا للوقاية من إصابات أوتار الركبة.', difficulty: 'advanced' },
    { id: 'ex_s4', name: 'Single-leg Romanian deadlift', nameAr: 'الرفعة الرومانية على ساق واحدة', category: 'Strength', categoryAr: 'قوة', muscles: 'Hamstrings, glutes', musclesAr: 'أوتار الركبة والألوية', equipment: 'Dumbbell', equipmentAr: 'دمبل', desc: 'Develops posterior chain balance and hip control.', descAr: 'يطوّر توازن السلسلة الخلفية والتحكم بالورك.', difficulty: 'intermediate' },
    { id: 'ex_s5', name: 'Standing calf raise', nameAr: 'رفع السمانة واقفًا', category: 'Strength', categoryAr: 'قوة', muscles: 'Calves', musclesAr: 'السمانة', equipment: 'Step, dumbbell', equipmentAr: 'درجة، دمبل', desc: 'Builds ankle stiffness for elastic sprint mechanics.', descAr: 'يبني صلابة الكاحل لميكانيكا عدو مرنة.', difficulty: 'beginner' },
    { id: 'ex_p1', name: 'Box jump', nameAr: 'القفز على الصندوق', category: 'Plyometrics', categoryAr: 'قفز', muscles: 'Quads, glutes, calves', musclesAr: 'الرباعية والألوية والسمانة', equipment: 'Plyo box', equipmentAr: 'صندوق قفز', desc: 'Develops explosive triple extension with safe landing mechanics.', descAr: 'يطوّر البسط الثلاثي الانفجاري مع هبوط آمن.', difficulty: 'intermediate' },
    { id: 'ex_p2', name: 'Depth jump to stick', nameAr: 'القفز العميق مع التثبيت', category: 'Plyometrics', categoryAr: 'قفز', muscles: 'Lower body', musclesAr: 'الجزء السفلي', equipment: 'Plyo box', equipmentAr: 'صندوق قفز', desc: 'Trains reactive strength and stable single-leg landing.', descAr: 'يدرّب القوة الارتدادية والهبوط المستقر على ساق واحدة.', difficulty: 'advanced' },
    { id: 'ex_c1', name: 'Dead bug', nameAr: 'ديد باغ', category: 'Core', categoryAr: 'جذع', muscles: 'Deep core', musclesAr: 'الجذع العميق', equipment: 'Mat', equipmentAr: 'سجادة', desc: 'Anti-extension control for trunk stability under fatigue.', descAr: 'تحكم مضاد للتمدد لاستقرار الجذع تحت الإجهاد.', difficulty: 'beginner' },
    { id: 'ex_c2', name: 'Pallof press', nameAr: 'بالوف برس', category: 'Core', categoryAr: 'جذع', muscles: 'Obliques', musclesAr: 'المائلة', equipment: 'Cable or band', equipmentAr: 'كابل أو مطاط', desc: 'Anti-rotation strength to keep hips and shoulders aligned.', descAr: 'قوة مضادة للدوران تحافظ على محاذاة الورك والكتفين.', difficulty: 'intermediate' },
    { id: 'ex_t1', name: 'A-skip drill', nameAr: 'تمرين A-skip', category: 'Technique', categoryAr: 'تقنية', muscles: 'Hip flexors, calves', musclesAr: 'مثنيات الورك والسمانة', equipment: 'Open space', equipmentAr: 'مساحة مفتوحة', desc: 'Reinforces high knee drive and quick ground contact.', descAr: 'يعزز رفع الركبة وسرعة التلامس مع الأرض.', difficulty: 'beginner' },
    { id: 'ex_t2', name: 'Wall sprint drill', nameAr: 'عدو أمام الجدار', category: 'Technique', categoryAr: 'تقنية', muscles: 'Full body', musclesAr: 'كل الجسم', equipment: 'Wall', equipmentAr: 'جدار', desc: 'Improves body angle and front-side mechanics in sprinting.', descAr: 'يحسّن زاوية الجسم وميكانيكا الجانب الأمامي في العدو.', difficulty: 'beginner' }
  ];

  var programs = [
    {
      id: 'prog1', name: 'Speed & Hamstring Resilience', nameAr: 'السرعة ومقاومة إصابات أوتار الركبة',
      goal: 'Raise top speed while protecting the posterior chain', goalAr: 'رفع السرعة القصوى مع حماية السلسلة الخلفية',
      level: 'Professional', levelAr: 'محترف', weeks: 6, assignedTo: ['a1', 'a5'], createdBy: 'u_coach',
      days: [
        { day: 1, focus: 'Acceleration + stiffness', focusAr: 'تسارع + صلابة', exercises: [{ exerciseId: 'ex_t2', sets: 4, reps: '3 × 20 m', rest: '90 s', intensity: 85 }, { exerciseId: 'ex_s3', sets: 3, reps: '6', rest: '60 s', intensity: 70 }, { exerciseId: 'ex_m2', sets: 2, reps: '45 s', rest: '30 s', intensity: 40 }] },
        { day: 2, focus: 'Max velocity', focusAr: 'السرعة القصوى', exercises: [{ exerciseId: 'ex_t1', sets: 5, reps: '30 m', rest: '120 s', intensity: 95 }, { exerciseId: 'ex_p1', sets: 3, reps: '5', rest: '90 s', intensity: 80 }, { exerciseId: 'ex_c2', sets: 3, reps: '10', rest: '45 s', intensity: 55 }] },
        { day: 3, focus: 'Recovery + mobility', focusAr: 'استشفاء + مرونة', exercises: [{ exerciseId: 'ex_r1', sets: 1, reps: '8 min', rest: '—', intensity: 25 }, { exerciseId: 'ex_m1', sets: 2, reps: '12', rest: '30 s', intensity: 30 }, { exerciseId: 'ex_m3', sets: 2, reps: '15', rest: '30 s', intensity: 35 }] }
      ]
    },
    {
      id: 'prog2', name: 'Sprint Power Block', nameAr: 'كتلة قوة العدو',
      goal: 'Convert strength into horizontal power', goalAr: 'تحويل القوة إلى قوة أفقية',
      level: 'Professional', levelAr: 'محترف', weeks: 4, assignedTo: ['a2', 'a7'], createdBy: 'u_coach2',
      days: [
        { day: 1, focus: 'Sprint mechanics', focusAr: 'ميكانيكا العدو', exercises: [{ exerciseId: 'ex_t1', sets: 4, reps: '4 × 40 m', rest: '150 s', intensity: 92 }, { exerciseId: 'ex_s2', sets: 3, reps: '8 / leg', rest: '90 s', intensity: 75 }] },
        { day: 2, focus: 'Elastic power', focusAr: 'قوة مرنة', exercises: [{ exerciseId: 'ex_p1', sets: 4, reps: '5', rest: '90 s', intensity: 80 }, { exerciseId: 'ex_p2', sets: 3, reps: '4', rest: '120 s', intensity: 85 }] },
        { day: 3, focus: 'Posterior chain', focusAr: 'السلسلة الخلفية', exercises: [{ exerciseId: 'ex_s4', sets: 3, reps: '8 / leg', rest: '75 s', intensity: 70 }, { exerciseId: 'ex_s5', sets: 3, reps: '12', rest: '45 s', intensity: 55 }] }
      ]
    }
  ];

  var sessions = [
    { id: 's1', athleteIds: ['a1', 'a3', 'a5'], coachId: 'u_coach', title: 'Acceleration & hamstring block', titleAr: 'كتلة التسارع وأوتار الركبة', date: daysFromNow(1), time: '09:30', duration: 75, type: 'Strength', typeAr: 'قوة', intensity: 'high', location: 'ASC Performance Lab', status: 'scheduled', programId: 'prog1' },
    { id: 's2', athleteIds: ['a2', 'a7'], coachId: 'u_coach2', title: 'Max velocity sprints', titleAr: 'عدو السرعة القصوى', date: daysFromNow(2), time: '10:00', duration: 60, type: 'Sprint', typeAr: 'عدو', intensity: 'high', location: 'Oran track', status: 'scheduled', programId: 'prog2' },
    { id: 's3', athleteIds: ['a4'], coachId: 'u_coach3', title: 'Stroke symmetry session', titleAr: 'جلسة تماثل الضربة', date: daysFromNow(3), time: '16:00', duration: 50, type: 'Technique', typeAr: 'تقنية', intensity: 'moderate', location: 'Champions pool', status: 'scheduled' },
    { id: 's4', athleteIds: ['a1', 'a5'], coachId: 'u_coach', title: 'Recovery & mobility', titleAr: 'استشفاء ومرونة', date: daysAgo(1), time: '08:30', duration: 40, type: 'Recovery', typeAr: 'استشفاء', intensity: 'low', location: 'ASC gym', status: 'completed', programId: 'prog1', coachFeedback: 'Good tissue quality, keep the Nordic protocol.' },
    { id: 's5', athleteIds: ['a3'], coachId: 'u_coach', title: 'Landing mechanics', titleAr: 'ميكانيكا الهبوط', date: daysAgo(2), time: '11:00', duration: 55, type: 'Plyometrics', typeAr: 'قفز', intensity: 'moderate', location: 'ASC gym', status: 'completed' },
    { id: 's6', athleteIds: ['a6'], coachId: 'u_coach2', title: 'Jump testing', titleAr: 'اختبار الوثب', date: daysFromNow(5), time: '09:00', duration: 45, type: 'Testing', typeAr: 'اختبار', intensity: 'moderate', location: 'Riyadi hall', status: 'scheduled' },
    { id: 's7', athleteIds: ['a8'], coachId: 'u_coach2', title: 'Lateral speed & reaction', titleAr: 'السرعة الجانبية والاستجابة', date: daysAgo(4), time: '15:00', duration: 50, type: 'Agility', typeAr: 'رشاقة', intensity: 'high', location: 'Elite courts', status: 'missed' },
    { id: 's8', athleteIds: ['a1', 'a3'], coachId: 'u_coach', title: 'Upper body strength', titleAr: 'قوة الجزء العلوي', date: daysAgo(6), time: '17:00', duration: 65, type: 'Strength', typeAr: 'قوة', intensity: 'moderate', location: 'ASC gym', status: 'completed' }
  ];

  var experts = [
    { id: 'e1', userId: 'u_expert', name: 'Dr. Lina Haddad', nameAr: 'د. لينا حداد', specialty: 'Sports biomechanics', specialtyAr: 'البيوميكانيك الرياضي', qualifications: 'PhD — Human Movement Science', qualificationsAr: 'دكتوراه — علوم الحركة البشرية', experience: 11, languages: ['Arabic', 'French', 'English'], bio: 'Helps sprinters and footballers rebuild mechanics after injury using markerless video analysis.', bioAr: 'تساعد العدائين ولاعبي كرة القدم على إعادة بناء الميكانيكا بعد الإصابة عبر التحليل البصري.', price: 4500, rating: 4.9, reviews: 38, availability: ['10:00', '14:00', '16:00', '18:00'], verified: true },
    { id: 'e2', userId: 'u_e2', name: 'Dr. Yacine Belkacem', nameAr: 'د. ياسين بلقاسم', specialty: 'Sports nutrition', specialtyAr: 'التغذية الرياضية', qualifications: 'MSc — Clinical Nutrition', qualificationsAr: 'ماجستير — التغذية السريرية', experience: 10, languages: ['Arabic', 'French'], bio: 'Match-day fuelling and body composition plans for team-sport athletes.', bioAr: 'خطط تغذية يوم المباراة وتكوين الجسم لرياضيي الرياضات الجماعية.', price: 3500, rating: 4.8, reviews: 26, availability: ['09:00', '11:00', '15:00'], verified: true },
    { id: 'e3', userId: 'u_e3', name: 'Sarah Mansour', nameAr: 'سارة منصور', specialty: 'Physiotherapy & recovery', specialtyAr: 'العلاج الطبيعي والاستشفاء', qualifications: 'DPT — Sports Physiotherapy', qualificationsAr: 'دكتوراه مهنية — علاج طبيعي رياضي', experience: 8, languages: ['Arabic', 'English'], bio: 'Return-to-play protocols, load monitoring and manual therapy for lower-limb injuries.', bioAr: 'بروتوكولات العودة للملاعب ومراقبة الحمل والعلاج اليدوي لإصابات الأطراف السفلية.', price: 4000, rating: 4.7, reviews: 19, availability: ['10:00', '13:00', '17:00'], verified: true },
    { id: 'e4', name: 'Omar Cherifi', nameAr: 'عمر شريفي', specialty: 'Strength & conditioning', specialtyAr: 'القوة والإعداد البدني', qualifications: 'NSCA-CSCS', qualificationsAr: 'NSCA-CSCS', experience: 14, languages: ['Arabic', 'French'], bio: 'Periodised strength blocks for jump and sprint power.', bioAr: 'كتل قوة مُدورة لتطوير قوة الوثب والعدو.', price: 3000, rating: 4.6, reviews: 31, availability: ['08:00', '12:00', '18:00'], verified: false }
  ];

  var reviews = [
    { id: 'r1', expertId: 'e1', author: 'Amine K.', authorAr: 'أمين خ.', rating: 5, text: 'The sprint video review changed my contact mechanics in two sessions.', textAr: 'تحليل فيديو العدو غيّر ميكانيكا التلامس عندي في جلستين.', date: daysAgo(24) },
    { id: 'r2', expertId: 'e1', author: 'Sofiane A.', authorAr: 'سفيان آ.', rating: 5, text: 'Clear, evidence-based cues. Highly recommended.', textAr: 'توجيهات واضحة قائمة على الأدلة. أنصح بها بشدة.', date: daysAgo(46) },
    { id: 'r3', expertId: 'e2', author: 'Yasmine B.', authorAr: 'ياسمين ب.', rating: 4, text: 'Practical nutrition plan that fits training days.', textAr: 'خطة تغذية عملية تناسب أيام التدريب.', date: daysAgo(12) },
    { id: 'r4', expertId: 'e3', author: 'Rachid M.', authorAr: 'رشيد م.', rating: 5, text: 'Returned from knee pain with a structured plan.', textAr: 'عدت من ألم الركبة بخطة منظمة.', date: daysAgo(33) },
    { id: 'r5', expertId: 'e4', author: 'Mehdi Z.', authorAr: 'مهدي ز.', rating: 4, text: 'Jump numbers improved within the block.', textAr: 'تحسنت أرقام الوثب داخل الكتلة.', date: daysAgo(8) }
  ];

  var bookings = [
    { id: 'b1', expertId: 'e1', clientName: 'Amine Khelifi', clientNameAr: 'أمين خليفي', clientUserId: 'u_athlete', date: daysFromNow(2), time: '14:00', duration: 45, price: 4500, commission: 18, status: 'confirmed', meetingUrl: 'sps-room-1', notes: 'Sprint mechanics review.' },
    { id: 'b2', expertId: 'e3', clientName: 'Rachid Meziane', clientNameAr: 'رشيد مزيان', date: daysFromNow(4), time: '10:00', duration: 60, price: 4000, commission: 18, status: 'pending', meetingUrl: 'sps-room-2', notes: 'Knee rehab follow-up.' },
    { id: 'b3', expertId: 'e1', clientName: 'Sofiane Ait Ali', clientNameAr: 'سفيان آيت علي', date: daysAgo(3), time: '16:00', duration: 45, price: 4500, commission: 18, status: 'completed', notes: 'Ankle-safe analysis plan.' },
    { id: 'b4', expertId: 'e2', clientName: 'Yasmine Benali', clientNameAr: 'ياسمين بن علي', date: daysFromNow(1), time: '11:00', duration: 30, price: 3500, commission: 18, status: 'confirmed', meetingUrl: 'sps-room-3', notes: 'Race week fuelling.' },
    { id: 'b5', expertId: 'e4', clientName: 'Mehdi Zerrouki', clientNameAr: 'مهدي زروقي', date: daysAgo(9), time: '12:00', duration: 45, price: 3000, commission: 18, status: 'completed', notes: 'Jump block review.' },
    { id: 'b6', expertId: 'e2', clientName: 'Nour El Houda Saidi', clientNameAr: 'نور الهدى سعدي', date: daysAgo(6), time: '15:00', duration: 30, price: 3500, commission: 18, status: 'cancelled', notes: 'Rescheduled by athlete.' }
  ];

  var reports = [
    {
      id: 'rep1', title: 'Amine Khelifi — 6-week performance review', titleAr: 'أمين خليفي — مراجعة أداء 6 أسابيع',
      type: 'individual', athleteId: 'a1', period: 'Last 6 weeks', periodAr: 'آخر 6 أسابيع', date: daysAgo(2), author: 'Karim Mansouri', score: 86,
      summary: 'Top speed trending up with a stable readiness profile. Hamstring load remains the main risk to manage.', summaryAr: 'السرعة القصوى تتحسن مع استقرار مؤشر الجاهزية. الحمل على أوتار الركبة يبقى الخطر الأساسي الواجب إدارته.',
      points: [
        { ar: 'تحسّن السرعة القصوى بمقدار 1.8% خلال 3 أسابيع.', en: 'Top speed improved 1.8% across 3 weeks.' },
        { ar: 'زمن التلامس بالأرض أقل من 0.17 ث في 4 من 5 محاولات.', en: 'Ground contact under 0.17 s in 4 of 5 trials.' },
        { ar: 'ميل الجذع 24° مقابل مرجع 18° — يحتاج تصحيحًا.', en: 'Trunk lean 24° vs 18° reference — needs correction.' },
        { ar: 'يُنصح بتمارين نورديك مرتين أسبوعيًا.', en: 'Maintain Nordic curls twice per week.' }
      ]
    },
    {
      id: 'rep2', title: 'U16 squad — weekly load & readiness', titleAr: 'فريق تحت 16 — الحمل الأسبوعي والجاهزية',
      type: 'team', clubId: 'club_asc', period: 'Week 24', periodAr: 'الأسبوع 24', date: daysAgo(5), author: 'Karim Mansouri', score: 79,
      summary: 'Squad load is inside the target band; two athletes show readiness below 70 and should train modified.', summaryAr: 'حمل الفريق داخل النطاق المستهدف؛ رياضيان دون 70 في الجاهزية ويحتاجان تدريبًا معدلاً.',
      points: [
        { ar: 'متوسط الحمل الأسبوعي 412 AU مقابل هدف 380–430.', en: 'Weekly load average 412 AU vs target 380–430.' },
        { ar: 'رياضيان تحت 70 جاهزية: سلمى وسفيان.', en: 'Two athletes under 70 readiness: Salma and Sofiane.' },
        { ar: 'لا إصابات جديدة هذا الأسبوع.', en: 'No new injuries this week.' }
      ]
    },
    {
      id: 'rep3', title: 'Knee valgus risk — back squat cohort', titleAr: 'خطر انحراف الركبة — مجموعة القرفصاء',
      type: 'club', clubId: 'club_asc', period: 'Q2', periodAr: 'الربع الثاني', date: daysAgo(11), author: 'Dr. Lina Haddad', score: 74,
      summary: 'Four of nine athletes show dynamic valgus above 8° at 60° knee flexion. Hip abductor programme recommended.', summaryAr: 'أربعة من تسعة رياضيين يظهرون انحرافًا ديناميكيًا أكبر من 8° عند ثني 60°. يُوصى ببرنامج لمبعدات الورك.',
      points: [
        { ar: 'متوسط انحراف الركبة 8.4° (الحد المقبول 5°).', en: 'Average knee valgus 8.4° (threshold 5°).' },
        { ar: 'زمن الهبوط اللامركزي أقصر من المرجع بـ 0.4 ث.', en: 'Eccentric landing time 0.4 s shorter than reference.' },
        { ar: 'برنامج تنشيط الألوية 3 مرات أسبوعيًا لمدة 4 أسابيع.', en: 'Glute activation programme 3×/week for 4 weeks.' }
      ]
    },
    {
      id: 'rep4', title: 'Sprint power comparison — U18 vs U20', titleAr: 'مقارنة قوة العدو — تحت 18 وتحت 20',
      type: 'comparison', clubId: 'club_riyadi', period: 'Season 2026', periodAr: 'موسم 2026', date: daysAgo(15), author: 'Adel Boumediene', score: 81,
      summary: 'U20 group produces 12% more horizontal force at contact while U18 shows better symmetry.', summaryAr: 'مجموعة تحت 20 تنتج قوة أفقية أعلى بـ12% عند التلامس بينما تحت 18 تظهر تماثلًا أفضل.',
      points: [
        { ar: 'القوة الأفقية: 31.2 N/kg مقابل 27.8 N/kg.', en: 'Horizontal force: 31.2 N/kg vs 27.8 N/kg.' },
        { ar: 'التماثل: 94% مقابل 89%.', en: 'Symmetry: 94% vs 89%.' },
        { ar: 'يُنصح بدمج وحدات قفز أعمق لمجموعة تحت 18.', en: 'Add deeper plyometric blocks for the U18 group.' }
      ]
    },
    {
      id: 'rep5', title: 'Hamstring injury prevention: a 12-week protocol', titleAr: 'الوقاية من إصابات أوتار الركبة: بروتوكول 12 أسبوعًا',
      type: 'scientific', clubId: 'club_champ', period: '2025–2026', periodAr: '2025–2026', date: daysAgo(28), author: 'Dr. Samir Bouzid', score: 91,
      summary: 'Nordic curl volume above 24 reps/week reduced reported hamstring complaints by 41% in the cohort.', summaryAr: 'حجم تمارين نورديك فوق 24 تكرارًا أسبوعيًا قلل الشكاوى من أوتار الركبة بنسبة 41% في المجموعة.',
      points: [
        { ar: 'مجموعة التدخل: 34 رياضيًا، 12 أسبوعًا.', en: 'Intervention group: 34 athletes over 12 weeks.' },
        { ar: 'انخفاض الشكاوى من 27% إلى 16%.', en: 'Complaints dropped from 27% to 16%.' },
        { ar: 'لا فرق معنوي في قوة الوثب.', en: 'No significant difference in jump power.' }
      ]
    },
    {
      id: 'rep6', title: 'Platform data quality — Q2 audit', titleAr: 'جودة بيانات المنصة — تدقيق الربع الثاني',
      type: 'scientific', clubId: 'club_asc', period: 'Q2', periodAr: 'الربع الثاني', date: daysAgo(7), author: 'Yacine Bensalem', score: 87,
      summary: 'Wearable sync reliability at 96.4%; 4% of sessions lacked RPE entry, mostly on match days.', summaryAr: 'موثوقية مزامنة الأجهزة 96.4%؛ 4% من الجلسات بلا إدخال RPE، غالبًا في أيام المباريات.',
      points: [
        { ar: '1,284 قياسًا مسجلًا هذا الربع.', en: '1,284 measurements recorded this quarter.' },
        { ar: 'مصدر بيانات الأجهزة يمثل 42% من القياسات.', en: 'Wearable source accounts for 42% of measurements.' },
        { ar: 'يُنصح بتذكير RPE تلقائي بعد الجلسة.', en: 'Add an automatic post-session RPE reminder.' }
      ]
    },
    {
      id: 'rep7', title: 'Landing mechanics — basketball screening', titleAr: 'ميكانيكا الهبوط — فحص كرة السلة',
      type: 'individual', athleteId: 'a3', period: 'Last 3 weeks', periodAr: 'آخر 3 أسابيع', date: daysAgo(4), author: 'Karim Mansouri', score: 76,
      summary: 'Knee valgus and limited eccentrics remain priorities. Jump height is stable but landing control is not.', summaryAr: 'انحراف الركبة ومحدودية اللامركزي يبقيان أولوية. ارتفاع الوثب مستقر لكن التحكم بالهبوط ليس كذلك.',
      points: [
        { ar: 'انحراف الركبة 9° عند ثني 60°.', en: 'Knee valgus 9° at 60° flexion.' },
        { ar: 'زمن اللامركزي 0.9 ث مقابل 1.4 ث مرجعي.', en: 'Eccentric time 0.9 s vs 1.4 s reference.' },
        { ar: 'برنامج قفز مع تثبيت الهبوط لمدة 3 أسابيع.', en: 'Depth jump to stick for 3 weeks.' }
      ]
    },
    {
      id: 'rep8', title: 'Swimming stroke symmetry — freestyle', titleAr: 'تماثل ضربة السباحة — حرة',
      type: 'individual', athleteId: 'a4', period: 'Last month', periodAr: 'آخر شهر', date: daysAgo(1), author: 'Meriem Slimani', score: 72,
      summary: 'Left–right pull symmetry at 84%; elbow drop on the right side reduces catch efficiency.', summaryAr: 'تماثل السحب 84%؛ انخفاض المرفق الأيمن يقلل كفاءة الإمساك بالماء.',
      points: [
        { ar: 'زاوية المرفق 112° مقابل هدف 140°.', en: 'Elbow angle 112° vs 140° target.' },
        { ar: 'التماثل 84% مع ميل للجانب الأيمن.', en: 'Symmetry 84% with a right-side bias.' },
        { ar: 'تحسين التوقيت في المرحلة اللامركزية.', en: 'Improve timing in the eccentric phase.' }
      ]
    }
  ];

  var notifications = [
    { id: 'n1', type: 'analysis', title: 'Video analysis is ready', titleAr: 'تحليل الفيديو جاهز', body: 'Sprint acceleration — first 10m: 2 findings, 1 needs attention.', bodyAr: 'تسارع العدو — أول 10 أمتار: اكتشافان، واحد يحتاج انتباهًا.', date: daysAgo(0.2), read: false, href: '#/app/video/v1' },
    { id: 'n2', type: 'training', title: 'Session tomorrow', titleAr: 'جلسة غدًا', body: 'Acceleration & hamstring block at 09:30 — ASC Performance Lab.', bodyAr: 'كتلة التسارع وأوتار الركبة الساعة 09:30 — مختبر النادي.', date: daysAgo(0.6), read: false, href: '#/app/training' },
    { id: 'n3', type: 'booking', title: 'Booking confirmed', titleAr: 'تم تأكيد الحجز', body: 'Dr. Lina Haddad confirmed your session in 2 days.', bodyAr: 'أكدت د. لينا حداد جلستك بعد يومين.', date: daysAgo(1), read: false, href: '#/app/bookings' },
    { id: 'n4', type: 'coach', title: 'New coach feedback', titleAr: 'ملاحظة جديدة من المدرب', body: 'Recovery session logged — keep the Nordic protocol.', bodyAr: 'تم تسجيل جلسة الاستشفاء — واصل بروتوكول نورديك.', date: daysAgo(1.4), read: true, href: '#/app/training' },
    { id: 'n5', type: 'report', title: 'Monthly report published', titleAr: 'نُشر التقرير الشهري', body: '6-week performance review is available for download.', bodyAr: 'مراجعة أداء 6 أسابيع متاحة للتحميل.', date: daysAgo(2), read: true, href: '#/app/reports/rep1' },
    { id: 'n6', type: 'billing', title: 'Subscription renews soon', titleAr: 'الاشتراك يتجدد قريبًا', body: 'Pro plan renews in 24 days. 14 credits remaining.', bodyAr: 'خطة Pro تتجدد بعد 24 يومًا. 14 رصيدًا متبقٍ.', date: daysAgo(2.5), read: true, href: '#/app/subscription' },
    { id: 'n7', type: 'club', title: 'New squad member', titleAr: 'عضو جديد في الفريق', body: 'Nour El Houda Saidi joined the volleyball group.', bodyAr: 'انضمت نور الهدى سعدي لمجموعة الكرة الطائرة.', date: daysAgo(4), read: true, href: '#/app/athletes' },
    { id: 'n8', type: 'system', title: 'Security check completed', titleAr: 'اكتمل فحص الأمان', body: 'Two-factor authentication is active for your workspace.', bodyAr: 'التحقق بخطوتين مفعّل لمساحة عملك.', date: daysAgo(6), read: true, href: '#/app/settings' }
  ];

  var datasets = [
    { id: 'ds1', name: 'Sprint biomechanics — 240 athletes', nameAr: 'بيوميكانيكا العدو — 240 رياضيًا', records: 18400, sports: ['Athletics', 'Football'], updated: daysAgo(12), access: 'granted', description: 'Anonymised 2D pose metrics from 40 m sprints across three clubs.', descriptionAr: 'قياسات وضعية ثنائية الأبعاد مجهولة من عدوات 40م عبر ثلاثة أندية.' },
    { id: 'ds2', name: 'Youth load & injury cohort', nameAr: 'مجموعة الحمل والإصابة للشباب', records: 9600, sports: ['Football', 'Basketball'], updated: daysAgo(25), access: 'pending', description: 'Weekly load, sleep and injury reports for U16–U20 athletes.', descriptionAr: 'تقارير الحمل الأسبوعي والنوم والإصابات لرياضيي تحت 16–20.' },
    { id: 'ds3', name: 'Landing mechanics screening', nameAr: 'فحص ميكانيكا الهبوط', records: 4200, sports: ['Basketball', 'Volleyball'], updated: daysAgo(48), access: 'request', description: 'Drop-jump trials with knee valgus and symmetry annotations.', descriptionAr: 'تجارب قفز مع تعليقات انحراف الركبة والتماثل.' },
    { id: 'ds4', name: 'Swimming stroke symmetry', nameAr: 'تماثل ضربة السباحة', records: 3100, sports: ['Swimming'], updated: daysAgo(70), access: 'request', description: 'Stroke-rate and elbow-angle series from 120 competitive swimmers.', descriptionAr: 'سلاسل معدل الضربة وزاوية المرفق من 120 سباحًا تنافسيًا.' }
  ];

  var campaigns = [
    { id: 'c1', name: 'Recovery week campaign', brand: 'MoveLab', package: 'gold', impressions: 128400, clicks: 5120, budget: 180000, spent: 142000, start: daysAgo(20), end: daysFromNow(11), status: 'active' },
    { id: 'c2', name: 'Youth academy tryouts', brand: 'ASC Academy', package: 'silver', impressions: 84200, clicks: 2810, budget: 90000, spent: 61000, start: daysAgo(35), end: daysFromNow(4), status: 'active' },
    { id: 'c3', name: 'Winter training kit', brand: 'PeakWear', package: 'silver', impressions: 41000, clicks: 940, budget: 60000, spent: 58000, start: daysAgo(70), end: daysAgo(10), status: 'ended' }
  ];

  var logs = [
    { id: 'l1', user: 'Yacine Bensalem', action: 'Updated platform commission to 18%', actionAr: 'تحديث عمولة المنصة إلى 18%', target: 'Settings', date: daysAgo(1), severity: 'info' },
    { id: 'l2', user: 'Nadia Cherif', action: 'Exported squad performance data', actionAr: 'تصدير بيانات أداء الفريق', target: 'Club ASC', date: daysAgo(2), severity: 'info' },
    { id: 'l3', user: 'Unknown', action: 'Three failed login attempts', actionAr: 'ثلاث محاولات دخول فاشلة', target: 'admin@sps.dz', date: daysAgo(3), severity: 'warning' },
    { id: 'l4', user: 'Yacine Bensalem', action: 'Suspended account spam_user_04', actionAr: 'إيقاف الحساب spam_user_04', target: 'Users', date: daysAgo(5), severity: 'critical' },
    { id: 'l5', user: 'Dr. Samir Bouzid', action: 'Requested anonymised dataset access', actionAr: 'طلب الوصول لمجموعة بيانات مجهولة', target: 'Research', date: daysAgo(6), severity: 'info' },
    { id: 'l6', user: 'Karim Mansouri', action: 'Assigned program to 2 athletes', actionAr: 'تعيين برنامج لرياضيين', target: 'Training', date: daysAgo(8), severity: 'info' }
  ];

  var tickets = [
    { id: 't1', subject: 'Video upload stuck at 40%', subjectAr: 'تحميل الفيديو متوقف عند 40%', user: 'Salma Bouras', status: 'open', priority: 'high', date: daysAgo(1) },
    { id: 't2', subject: 'Invoice VAT number missing', subjectAr: 'الرقم الجبائي مفقود في الفاتورة', user: 'Nadia Cherif', status: 'in-progress', priority: 'medium', date: daysAgo(3) },
    { id: 't3', subject: 'Cannot add a second coach', subjectAr: 'لا يمكن إضافة مدرب ثانٍ', user: 'Adel Boumediene', status: 'resolved', priority: 'low', date: daysAgo(9) },
    { id: 't4', subject: 'Wearable data duplicated', subjectAr: 'بيانات الجهاز مكررة', user: 'Karim Mansouri', status: 'open', priority: 'medium', date: daysAgo(2) }
  ];

  var invoices = [
    { id: 'inv1', date: daysAgo(6), description: 'Pro plan — monthly', descriptionAr: 'خطة Pro — شهري', amount: 4900, status: 'paid', method: 'Card', type: 'subscription' },
    { id: 'inv2', date: daysAgo(22), description: 'Video analysis credits (10)', descriptionAr: 'أرصدة تحليل الفيديو (10)', amount: 2500, status: 'paid', method: 'Card', type: 'credits' },
    { id: 'inv3', date: daysAgo(36), description: 'Expert consultation — Dr. Lina Haddad', descriptionAr: 'استشارة خبير — د. لينا حداد', amount: 4500, status: 'paid', method: 'Card', type: 'consultation' },
    { id: 'inv4', date: daysAgo(2), description: 'Pro plan — next cycle', descriptionAr: 'خطة Pro — الدورة القادمة', amount: 4900, status: 'pending', method: 'Card', type: 'subscription' }
  ];

  var thread = {
    id: 'th1', title: 'Sprint acceleration plan', titleAr: 'خطة تسارع العدو', createdAt: daysAgo(3),
    messages: [
      { id: 'msg1', role: 'assistant', content: L('مرحبًا أمين! أنا المدرب الذكي. أستطيع بناء برنامج تدريبي، تحليل نتائجك أو شرح اكتشافات الفيديو. جرّب: «ابنِ لي برنامجًا لتطوير السرعة».', 'Hi Amine! I am Coach AI. I can build a training block, review your results or explain video findings. Try: “Build me a speed programme”.'), date: daysAgo(3) }
    ]
  };

  return {
    version: 2,
    users: users,
    clubs: clubs,
    athletes: athletes,
    measurements: measurements,
    performance: performance,
    videos: videos,
    exercises: exercises,
    programs: programs,
    sessions: sessions,
    experts: experts,
    reviews: reviews,
    bookings: bookings,
    reports: reports,
    notifications: notifications,
    datasets: datasets,
    campaigns: campaigns,
    logs: logs,
    tickets: tickets,
    invoices: invoices,
    subscription: { plan: 'pro', status: 'active', renews: daysFromNow(24), credits: 14, videosUsed: 6, videosLimit: 20 },
    chat: [thread],
    consent: { injury: true, research: true, wearables: true, marketing: false },
    settings: { commission: 18, adsEnabled: true, maintenance: false, aiMode: 'standard', currency: 'DZD', platformName: 'SPS' }
  };
}

/* ------------------------- persistence ------------------------- */

var memoryStorage = {};

function storeGet(key) {
  try { return localStorage.getItem(key); }
  catch (e) { return memoryStorage[key] || null; }
}

function storeSet(key, value) {
  try { localStorage.setItem(key, value); }
  catch (e) { memoryStorage[key] = value; }
}

function loadDb() {
  var seed = buildSeed();
  try {
    var raw = storeGet(DB_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.version === 2 && Array.isArray(parsed.users)) return parsed;
    }
  } catch (e) { /* fall through to seed */ }
  saveDb(seed);
  return seed;
}

function saveDb(db) {
  try { storeSet(DB_KEY, JSON.stringify(db || state.db)); } catch (e) { /* quota */ }
}

function currentUser() {
  if (!state.userId || !state.db) return null;
  return state.db.users.filter(function (u) { return u.id === state.userId; })[0] || null;
}

function myAthlete(user) {
  user = user || currentUser();
  if (!user) return null;
  return state.db.athletes.filter(function (a) { return a.userId === user.id; })[0] || null;
}

function byId(list, id) { return (list || []).filter(function (x) { return x.id === id; })[0] || null; }
/* =========================================================
   Part 2 — icons, shared UI, shell, router, dashboard & data
   ========================================================= */

var ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  chart: '<path d="M3 20h18"/><path d="M6 20V11"/><path d="M11 20V5"/><path d="M16 20v-6"/><path d="M21 20V8"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-1 5.8A3 3 0 0 0 8 18a3 3 0 0 0 4 2V4.5A2.5 2.5 0 0 0 9 4Z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 1 5.8A3 3 0 0 1 16 18a3 3 0 0 1-4 2"/>',
  dumbbell: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
  users: '<path d="M16 19v-1.5A3.5 3.5 0 0 0 12.5 14h-5A3.5 3.5 0 0 0 4 17.5V19"/><circle cx="10" cy="8" r="3.2"/><path d="M20 19v-1.5a3.5 3.5 0 0 0-2.6-3.4"/><path d="M15.5 5.2a3.2 3.2 0 0 1 0 5.6"/>',
  badge: '<path d="m12 3 2.2 2.2 3-.5.5 3L20 10l-1.3 2.8L20 15l-2.3 2.3-.5 3-3-.5L12 22l-2.2-2.2-3 .5-.5-3L4 15l1.3-2.8L4 10l2.3-2.3.5-3 3 .5Z"/><path d="m9 12 2 2 4-4"/>',
  building: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 21v-4h6v4"/><path d="M8 8h2M14 8h2M8 12h2M14 12h2"/>',
  sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="M18 15l.9 2.1 2.1.9-2.1.9L18 21l-.9-2.1-2.1-.9 2.1-.9Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="m9 15 2 2 4-4"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2"/><path d="M9 10h6M9 14h6M9 18h4"/>',
  graduation: '<path d="m2 9 10-5 10 5-10 5Z"/><path d="M6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/><path d="M22 9v6"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10.5 20a2 2 0 0 0 3 0"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H10a1.7 1.7 0 0 0 1-1.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V10a1.7 1.7 0 0 0 1.6 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 17h10v4H7z"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrowRight: '<path d="M4 12h16"/><path d="m14 6 6 6-6 6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  play: '<path d="M8 5v14l11-7Z"/>',
  upload: '<path d="M12 21V9"/><path d="m7 14 5-5 5 5"/><path d="M4 3h16"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  star: '<path d="m12 3 2.7 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17.3 6.5 20.2l1.1-6.2L3 9.6l6.3-.9Z"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>',
  alert: '<path d="M12 3 2 21h20Z"/><path d="M12 9v5M12 17.5v.5"/>',
  heart: '<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1Z"/>',
  activity: '<path d="M3 12h4l2.5-7 4 14 2.5-7h5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  arrowDown: '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
  send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  flame: '<path d="M12 22c4 0 7-2.7 7-6.5 0-4.5-5-7.5-5-11.5-2 1-3 3-3 5 0-2-2-4-2-4-1.5 2-4 4-4 8.5C5 19.3 8 22 12 22Z"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/>',
  cloudOff: '<path d="m3 3 18 18"/><path d="M17.5 19H7a5 5 0 0 1-1.2-9.9"/><path d="M8.5 5.5A6 6 0 0 1 18 10a4 4 0 0 1 1 7.8"/>',
  dot: '<circle cx="12" cy="12" r="2"/>'
};

function icon(name, size, cls) {
  var s = size || 18;
  return '<svg class="' + (cls || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.dot) + '</svg>';
}

var ALL_ROLES = ['athlete', 'coach', 'club', 'expert', 'researcher', 'admin'];

var STATUS_TONE = {
  active: 'good', completed: 'good', ready: 'good', granted: 'good', paid: 'good', confirmed: 'good', resolved: 'good', recovered: 'good',
  pending: 'warn', processing: 'warn', 'pending_model': 'warn', recovering: 'warn', 'in-progress': 'warn', paused: 'warn', trial: 'warn', open: 'warn',
  failed: 'risk', missed: 'risk', cancelled: 'risk', expired: 'risk', suspended: 'risk', critical: 'risk', high: 'risk',
  low: 'good', medium: 'warn', info: 'brand', watch: 'warn', watchlist: 'warn', risk: 'risk', good: 'good', ready2: 'good', announced: 'brand'
};

var STATUS_LABEL = {
  active: ['نشط', 'Active'], completed: ['مكتمل', 'Completed'], ready: ['جاهز', 'Ready'], granted: ['ممنوح', 'Granted'],
  paid: ['مدفوع', 'Paid'], confirmed: ['مؤكد', 'Confirmed'], resolved: ['محلول', 'Resolved'], recovered: ['متعافٍ', 'Recovered'],
  pending: ['قيد الانتظار', 'Pending'], processing: ['قيد التحليل', 'Processing'], pending_model: ['بانتظار التحليل', 'Needs analysis'],
  recovering: ['يتعافى', 'Recovering'], 'in-progress': ['قيد المعالجة', 'In progress'], paused: ['متوقف', 'Paused'], trial: ['تجريبي', 'Trial'],
  failed: ['فشل', 'Failed'], missed: ['فائت', 'Missed'], cancelled: ['ملغى', 'Cancelled'], expired: ['منتهٍ', 'Expired'],
  suspended: ['موقوف', 'Suspended'], critical: ['حرج', 'Critical'], high: ['مرتفع', 'High'], medium: ['متوسط', 'Medium'], low: ['منخفض', 'Low'],
  scheduled: ['مجدولة', 'Scheduled'], 'not-started': ['لم يبدأ', 'Not started'], requested: ['مطلوب', 'Requested'], request: ['طلب وصول', 'Request access'],
  ended: ['منتهية', 'Ended'], open: ['مفتوحة', 'Open'], info: ['معلومة', 'Info'], warning: ['تحذير', 'Warning'],
  beginner: ['مبتدئ', 'Beginner'], intermediate: ['متوسط', 'Intermediate'], advanced: ['متقدم', 'Advanced'],
  good: ['جيد', 'Good'], watch: ['مراقبة', 'Watch'], risk: ['خطر', 'Risk']
};

function statusTone(s) { return STATUS_TONE[s] || ''; }

function badge(text, tone) {
  return '<span class="badge ' + (tone ? 'badge-' + tone : '') + '">' + esc(text) + '</span>';
}

function statusBadge(status) {
  var label = STATUS_LABEL[status];
  var text = label ? L(label[0], label[1]) : status;
  return badge(text, statusTone(status));
}

function avatarHtml(name, size, extra) {
  var hue = hashHue(name);
  return '<span class="avatar ' + (size || '') + ' ' + (extra || '') + '" style="background:linear-gradient(135deg,hsl(' + hue + ' 80% 56%),hsl(' + ((hue + 42) % 360) + ' 78% 42%))">' + esc(initials(name)) + '</span>';
}

function progressHtml(value, tone) {
  var v = Math.round(clamp(value, 0, 100));
  return '<div class="progress ' + (tone || '') + '"><span style="width:' + v + '%"></span></div>';
}

function emptyHtml(text) {
  return '<div class="empty">' + icon('clipboard', 26) + '<div>' + esc(text || t('c.noData')) + '</div></div>';
}

function pageHead(title, subtitle, actions) {
  return '<div class="page-head"><div><h1>' + title + '</h1>' + (subtitle ? '<p>' + subtitle + '</p>' : '') + '</div>' + (actions ? '<div class="page-actions">' + actions + '</div>' : '') + '</div>';
}

function statCard(o) {
  return '<div class="stat ' + (o.tone ? 'tone-' + o.tone : '') + '">' +
    '<div class="stat-top"><span>' + esc(o.label) + '</span><span class="stat-icon">' + icon(o.icon || 'activity', 16) + '</span></div>' +
    '<div class="stat-value">' + o.value + (o.unit ? ' <small>' + esc(o.unit) + '</small>' : '') + '</div>' +
    '<div class="stat-foot">' + (o.delta ? '<span class="delta ' + (o.deltaDir || 'up') + '">' + icon(o.deltaDir === 'down' ? 'arrowDown' : 'arrowUp', 12) + esc(o.delta) + '</span>' : '') + (o.foot ? '<span>' + esc(o.foot) + '</span>' : '') + '</div>' +
    '</div>';
}

function card(title, body, opts) {
  opts = opts || {};
  return '<section class="card ' + (opts.cls || '') + '">' +
    (title ? '<div class="card-head"><h3>' + title + '</h3>' + (opts.actions || '') + '</div>' : '') +
    '<div class="' + (opts.plain ? '' : 'card-body') + '">' + body + '</div>' +
    '</section>';
}

/* ------------------------- charts ------------------------- */

var chartSeq = 0;

function niceRange(values, opts) {
  opts = opts || {};
  var all = values.filter(function (v) { return typeof v === 'number' && !isNaN(v); });
  var max = opts.max != null ? opts.max : Math.max.apply(null, all.concat([1]));
  var min = opts.min != null ? opts.min : Math.min.apply(null, all.concat([max]));
  var pad = Math.max(3, (max - min) * 0.18);
  return { min: Math.floor(min - pad), max: Math.ceil(max + pad) };
}

function lineChart(series, opts) {
  opts = opts || {};
  var w = 640, h = opts.height || 190, padX = 12, padY = 14;
  var all = [];
  series.forEach(function (s) { all = all.concat(s.values); });
  var range = niceRange(all, opts);
  var span = Math.max(1, range.max - range.min);
  var count = Math.max.apply(null, series.map(function (s) { return s.values.length; }));
  var id = 'grad' + (++chartSeq);
  var grid = '';
  for (var g = 0; g <= 3; g++) {
    var gy = padY + (h - padY * 2) * (g / 3);
    grid += '<line x1="' + padX + '" y1="' + gy.toFixed(1) + '" x2="' + (w - padX) + '" y2="' + gy.toFixed(1) + '" class="grid-line"/>';
  }
  var body = series.map(function (s, si) {
    var pts = s.values.map(function (v, i) {
      var x = padX + (count <= 1 ? 0 : (i * (w - padX * 2)) / (count - 1));
      var y = h - padY - ((v - range.min) / span) * (h - padY * 2);
      return [x, y];
    });
    var line = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var color = s.color || '#3d84ff';
    var out = '';
    if (opts.area !== false && si === 0) {
      var area = line + ' ' + (w - padX) + ',' + (h - padY) + ' ' + padX + ',' + (h - padY);
      out += '<polygon points="' + area + '" fill="url(#' + id + ')"/>';
      out += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + color + '" stop-opacity=".3"/><stop offset="100%" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>';
    }
    out += '<polyline points="' + line + '" fill="none" stroke="' + color + '" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/>';
    if (opts.dots !== false) {
      out += pts.map(function (p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.6" fill="rgb(10 18 36)" stroke="' + color + '" stroke-width="2"/>'; }).join('');
    }
    return out;
  }).join('');
  var legend = series.length > 1 ? '<div class="chart-legend">' + series.map(function (s) {
    return '<span><i style="background:' + (s.color || '#3d84ff') + '"></i>' + esc(s.label || '') + '</span>';
  }).join('') + '</div>' : '';
  return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="chart">' + grid + body + '</svg>' + legend;
}

function radarChart(items, size) {
  var s = size || 240, c = s / 2, r = c - 40;
  var steps = items.length;
  var rings = '';
  for (var ring = 1; ring <= 4; ring++) {
    var rr = (r * ring) / 4;
    var pts = items.map(function (_, i) {
      var ang = -Math.PI / 2 + (i * 2 * Math.PI) / steps;
      return (c + Math.cos(ang) * rr).toFixed(1) + ',' + (c + Math.sin(ang) * rr).toFixed(1);
    }).join(' ');
    rings += '<polygon points="' + pts + '" fill="none" stroke="rgb(148 163 184 / .18)" stroke-width="1"/>';
  }
  var axes = items.map(function (_, i) {
    var ang = -Math.PI / 2 + (i * 2 * Math.PI) / steps;
    return '<line x1="' + c + '" y1="' + c + '" x2="' + (c + Math.cos(ang) * r).toFixed(1) + '" y2="' + (c + Math.sin(ang) * r).toFixed(1) + '" stroke="rgb(148 163 184 / .16)"/>';
  }).join('');
  var dataPts = items.map(function (it, i) {
    var ang = -Math.PI / 2 + (i * 2 * Math.PI) / steps;
    var rr = (clamp(it.value, 0, 100) / 100) * r;
    return [(c + Math.cos(ang) * rr), (c + Math.sin(ang) * rr)];
  });
  var poly = dataPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
  var labels = items.map(function (it, i) {
    var ang = -Math.PI / 2 + (i * 2 * Math.PI) / steps;
    var lx = c + Math.cos(ang) * (r + 20), ly = c + Math.sin(ang) * (r + 20);
    var anchor = Math.abs(Math.cos(ang)) < 0.2 ? 'middle' : (Math.cos(ang) > 0 ? 'start' : 'end');
    return '<text x="' + lx.toFixed(1) + '" y="' + (ly + 3).toFixed(1) + '" text-anchor="' + anchor + '" font-size="9.5" fill="rgb(148 163 184)">' + esc(it.label) + '</text>';
  }).join('');
  return '<svg class="chart" viewBox="0 0 ' + s + ' ' + s + '" style="max-height:280px">' + rings + axes +
    '<polygon points="' + poly + '" fill="rgb(61 132 255 / .22)" stroke="rgb(61 132 255)" stroke-width="2"/>' +
    dataPts.map(function (p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="rgb(34 211 238)"/>'; }).join('') +
    labels + '</svg>';
}

function ringHtml(value, size, label) {
  var s = size || 108, stroke = size ? size * 0.09 : 9, r = (s - stroke) / 2, c = 2 * Math.PI * r;
  var v = clamp(Math.round(value), 0, 100);
  var tone = v >= 78 ? 'rgb(124 255 178)' : v >= 62 ? 'rgb(251 191 36)' : 'rgb(251 113 133)';
  return '<div class="ring-wrap" style="width:' + s + 'px;height:' + s + 'px">' +
    '<svg width="' + s + '" height="' + s + '" viewBox="0 0 ' + s + ' ' + s + '">' +
    '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="rgb(148 163 184 / .18)" stroke-width="' + stroke + '"/>' +
    '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="' + tone + '" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - v / 100)) + '" transform="rotate(-90 ' + s / 2 + ' ' + s / 2 + ')" style="filter:drop-shadow(0 0 6px rgba(61,132,255,.45))"/>' +
    '</svg><div class="ring-label"><b>' + v + '</b>' + (label ? '<span>' + esc(label) + '</span>' : '') + '</div></div>';
}

function barChart(values, opts) {
  opts = opts || {};
  var max = Math.max.apply(null, values.concat([1]));
  var h = opts.height || 70;
  return '<div class="bars" style="height:' + h + 'px">' + values.map(function (v) {
    var pct = Math.round((v / max) * 100);
    return '<span title="' + v + '" style="height:' + Math.max(6, pct) + '%;background:' + (opts.color ? opts.color : 'linear-gradient(180deg, rgb(61 132 255), rgb(61 132 255 / .3))') + '"></span>';
  }).join('') + '</div>';
}

/* ------------------------- modal / toast ------------------------- */

function openModal(opts) {
  var host = $('#modal-host');
  if (!host) return;
  host.innerHTML = '<div class="modal-backdrop" data-action="modal-close"><div class="modal ' + (opts.wide ? 'modal-wide' : '') + '" role="dialog" aria-modal="true" data-stop="1">' +
    '<div class="modal-head"><h3>' + esc(opts.title || '') + '</h3><button class="icon-btn" data-action="modal-close" aria-label="' + esc(t('c.close')) + '">' + icon('x', 16) + '</button></div>' +
    '<div class="modal-body">' + (opts.body || '') + '</div>' +
    (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') +
    '</div></div>';
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  var host = $('#modal-host');
  if (host) host.innerHTML = '';
  document.body.style.overflow = '';
}

function toast(message, tone) {
  var host = $('#toast-host');
  if (!host) return;
  var el = document.createElement('div');
  el.className = 'toast ' + (tone || '');
  el.innerHTML = icon(tone === 'error' ? 'alert' : tone === 'info' ? 'bell' : 'check', 18, 'toast-icon') + '<div>' + esc(message) + '</div>';
  host.appendChild(el);
  setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3800);
}

/* ------------------------- navigation ------------------------- */

var NAV = [
  {
    key: 'nav.workspace', items: [
      { to: '#/app', key: 'nav.dashboard', icon: 'dashboard', roles: ALL_ROLES },
      { to: '#/app/data', key: 'nav.data', icon: 'database', roles: ['athlete', 'coach', 'club', 'admin'] },
      { to: '#/app/performance', key: 'nav.performance', icon: 'chart', roles: ['athlete', 'coach', 'club', 'expert', 'admin'] },
      { to: '#/app/video', key: 'nav.video', icon: 'video', roles: ['athlete', 'coach', 'club', 'expert', 'admin'] },
      { to: '#/app/ai', key: 'nav.ai', icon: 'brain', roles: ['athlete', 'coach', 'club', 'admin'] },
      { to: '#/app/training', key: 'nav.training', icon: 'dumbbell', roles: ['athlete', 'coach', 'club', 'admin'] }
    ]
  },
  {
    key: 'nav.management', items: [
      { to: '#/app/athletes', key: 'nav.athletes', icon: 'users', roles: ['coach', 'club', 'admin'] },
      { to: '#/app/experts', key: 'nav.experts', icon: 'sparkles', roles: ['athlete', 'coach', 'club', 'expert', 'admin'] },
      { to: '#/app/bookings', key: 'nav.bookings', icon: 'calendar', roles: ['athlete', 'coach', 'club', 'expert', 'admin'] }
    ]
  },
  {
    key: 'nav.account', items: [
      { to: '#/app/reports', key: 'nav.reports', icon: 'clipboard', roles: ALL_ROLES },
      { to: '#/app/research', key: 'nav.research', icon: 'graduation', roles: ['researcher', 'admin'] },
      { to: '#/app/subscription', key: 'nav.subscription', icon: 'card', roles: ['athlete', 'coach', 'club', 'expert', 'admin'] },
      { to: '#/app/notifications', key: 'nav.notifications', icon: 'bell', roles: ALL_ROLES },
      { to: '#/app/settings', key: 'nav.settings', icon: 'settings', roles: ALL_ROLES },
      { to: '#/app/admin', key: 'nav.admin', icon: 'shield', roles: ['admin'] }
    ]
  }
];

function hiddenSidebar() { return window.innerWidth <= 1024; }

function render() {
  var user = currentUser();
  var path = routePath();
  var segs = routeSegs();
  var isApp = segs[0] === 'app';

  if (isApp && !user) {
    location.hash = '#/login';
    return;
  }
  if (user && (path === '/login' || path === '/register' || path === '/forgot')) {
    location.hash = '#/app';
    return;
  }

  var app = $('#app');
  if (!app) return;
  if (isApp) {
    app.innerHTML = shellHtml(user, segs);
  } else {
    app.innerHTML = publicPage(path, segs);
  }
  if (isApp) {
    var scrim = $('#scrim');
    if (scrim) scrim.classList.toggle('show', !!state.sidebarOpen);
  }
}

function rerender(keepScroll) {
  var y = window.scrollY;
  render();
  if (keepScroll !== false) requestAnimationFrame(function () { window.scrollTo(0, y); });
}

function routePath() {
  var raw = (location.hash || '#/').replace(/^#/, '');
  if (!raw) raw = '/';
  if (raw.charAt(0) !== '/') raw = '/' + raw;
  return raw.split('?')[0];
}

function routeSegs() { return routePath().split('/').filter(Boolean); }

function isActive(path) {
  var current = routePath();
  if (path === '/app') return current === '/app';
  return current === path || current.indexOf(path + '/') === 0;
}

function navLinkHtml(item, user) {
  var unread = state.db.notifications.filter(function (n) { return !n.read; }).length;
  var extra = item.key === 'nav.notifications' && unread ? '<span class="count">' + unread + '</span>' : '';
  return '<a class="nav-link ' + (isActive(item.to.replace('#', '')) ? 'active' : '') + '" href="' + item.to + '">' + icon(item.icon, 17) + '<span>' + esc(t(item.key)) + '</span>' + extra + '</a>';
}

function shellHtml(user, segs) {
  var nav = NAV.map(function (group) {
    var items = group.items.filter(function (item) { return item.roles.indexOf(user.role) !== -1; });
    if (!items.length) return '';
    return '<div class="nav-group"><div class="nav-title">' + esc(t(group.key)) + '</div>' + items.map(function (item) { return navLinkHtml(item, user); }).join('') + '</div>';
  }).join('');

  var unread = state.db.notifications.filter(function (n) { return !n.read; }).length;
  var page = pageHtml(segs, user);
  var roleName = t('c.' + (user.role === 'admin' ? 'admin' : user.role === 'researcher' ? 'researcher' : user.role === 'expert' ? 'expert' : user.role === 'club' ? 'club' : user.role === 'coach' ? 'coach' : 'athlete'));

  return '<div class="shell">' +
    '<aside class="sidebar' + (state.sidebarOpen ? ' open' : '') + '" id="sidebar">' +
    '<div class="sidebar-head"><a class="brand" href="#/app"><img class="logo-mark" src="https://i.ibb.co/bjBSjfxh/logo.png" alt="SPS logo"><span><span class="brand-name">SPS</span><br><span class="brand-sub">Smart Performance</span></span></a>' +
    '<button class="icon-btn no-desktop" data-action="nav-toggle" aria-label="close">' + icon('x', 16) + '</button></div>' +
    '<div class="sidebar-scroll">' + nav + '</div>' +
    '<div class="sidebar-foot">' +
    '<div class="row" style="gap:9px"><a class="avatar avatar-sm" href="#/app/settings" style="text-decoration:none">' + esc(initials(user.name)) + '</a>' +
    '<div style="min-width:0"><div style="font-size:12px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(state.lang === 'ar' && user.nameAr ? user.nameAr : user.name) + '</div>' +
    '<div class="tiny muted">' + esc(roleName) + '</div></div>' +
    '<button class="icon-btn" style="width:32px;height:32px;margin-inline-start:auto" data-action="logout" title="' + esc(t('c.logout')) + '">' + icon('logout', 15) + '</button></div>' +
    '<div class="tag-secure" style="margin-top:10px"><i></i>' + L('مساحة عمل آمنة', 'Secure workspace') + '</div>' +
    '</div></aside>' +
    '<div class="scrim" id="scrim" data-action="nav-toggle"></div>' +
    '<div class="main">' +
    '<header class="topbar">' +
    '<button class="icon-btn menu-btn" data-action="nav-toggle" aria-label="menu">' + icon('menu', 18) + '</button>' +
    '<div class="search">' + icon('search', 16) + '<input class="input" id="global-search" placeholder="' + esc(t('c.searchAnything')) + '" value="' + esc(state.query) + '" autocomplete="off"></div>' +
    '<div class="topbar-right">' +
    '<button class="icon-btn" data-action="lang" title="' + esc(t('c.language')) + '">' + icon('globe', 17) + '</button>' +
    '<button class="icon-btn" data-action="theme" title="' + esc(t('c.theme')) + '">' + icon(state.theme === 'light' ? 'moon' : 'sun', 17) + '</button>' +
    '<a class="icon-btn" href="#/app/notifications" title="' + esc(t('c.notifications')) + '" style="position:relative">' + icon('bell', 17) + (unread ? '<span style="position:absolute;top:-3px;inset-inline-end:-3px;background:rgb(var(--danger));color:#fff;border-radius:999px;font-size:9px;font-weight:700;min-width:15px;height:15px;display:flex;align-items:center;justify-content:center;padding:0 3px">' + unread + '</span>' : '') + '</a>' +
    '<a class="me" href="#/app/settings" style="text-decoration:none">' + avatarHtml(user.name, 'avatar-sm') + '<span><span class="name">' + esc(state.lang === 'ar' && user.nameAr ? user.nameAr : user.name) + '</span><br><span class="role">' + esc(roleName) + '</span></span></a>' +
    '</div></header>' +
    '<div class="content"><div class="page-enter">' + page + '</div></div>' +
    '</div></div>';
}

function publicPage(path, segs) {
  if (path === '/' || path === '') return landingPage();
  if (path === '/login') return loginPage();
  if (path === '/register') return registerPage();
  if (path === '/forgot') return forgotPage();
  if (segs[0] === 'legal') return legalPage(segs[1] || 'terms');
  return notFoundPage();
}

function guard(roles, user, fn, arg) {
  if (roles.indexOf(user.role) === -1) {
    return '<div class="card card-pad" style="max-width:560px;margin:40px auto;text-align:center">' +
      '<div style="width:54px;height:54px;border-radius:16px;background:rgb(var(--danger) / .12);color:rgb(var(--danger));display:flex;align-items:center;justify-content:center;margin:0 auto 14px">' + icon('lock', 24) + '</div>' +
      '<h2 class="heading-3" style="margin-bottom:8px">' + L('وصول مقيّد', 'Restricted access') + '</h2>' +
      '<p class="muted" style="font-size:13px">' + esc(t('c.notAuthorized')) + '</p>' +
      '<a class="btn btn-secondary" href="#/app" style="margin-top:18px">' + L('العودة للوحة التحكم', 'Back to dashboard') + '</a></div>';
  }
  return fn(user, arg);
}

function pageHtml(segs, user) {
  var section = segs[1] || '';
  var sub = segs[2] || '';
  switch (section) {
    case '': return dashboardPage(user);
    case 'data': return guard(['athlete', 'coach', 'club', 'admin'], user, dataPage);
    case 'performance': return guard(['athlete', 'coach', 'club', 'expert', 'admin'], user, performancePage);
    case 'athletes':
      if (!sub) return guard(['coach', 'club', 'admin'], user, athletesPage);
      return guard(['athlete', 'coach', 'club', 'admin'], user, athleteProfilePage, sub);
    case 'video':
      if (!sub) return guard(['athlete', 'coach', 'club', 'expert', 'admin'], user, videoLabPage);
      return guard(['athlete', 'coach', 'club', 'expert', 'admin'], user, videoDetailPage, sub);
    case 'ai': return guard(['athlete', 'coach', 'club', 'admin'], user, coachAIPage);
    case 'training': return guard(['athlete', 'coach', 'club', 'admin'], user, trainingPage);
    case 'experts':
      if (!sub) return guard(['athlete', 'coach', 'club', 'expert', 'admin'], user, expertsPage);
      return guard(['athlete', 'coach', 'club', 'expert', 'admin'], user, expertProfilePage, sub);
    case 'bookings': return guard(['athlete', 'coach', 'club', 'expert', 'admin'], user, bookingsPage);
    case 'reports':
      if (!sub) return guard(['athlete', 'coach', 'club', 'expert', 'researcher', 'admin'], user, reportsPage);
      return guard(['athlete', 'coach', 'club', 'expert', 'researcher', 'admin'], user, reportDetailPage, sub);
    case 'subscription': return guard(['athlete', 'coach', 'club', 'expert', 'admin'], user, subscriptionPage);
    case 'admin': return guard(['admin'], user, adminPage);
    case 'research': return guard(['researcher', 'admin'], user, researchPage);
    case 'notifications': return notificationsPage(user);
    case 'settings': return settingsPage(user);
    default: return notFoundPage();
  }
}

function squadFor(user) {
  var all = state.db.athletes;
  if (!user) return [];
  if (user.role === 'athlete') return all.filter(function (a) { return a.userId === user.id; });
  if (user.role === 'coach') return all.filter(function (a) { return a.coachId === user.id; });
  if (user.role === 'club') return all.filter(function (a) { return a.clubId === user.clubId; });
  if (user.role === 'admin') return all;
  return [];
}

function pickAthlete(user) {
  var list = squadFor(user);
  if (!list.length) return null;
  if (state.athleteId) {
    var found = list.filter(function (a) { return a.id === state.athleteId; })[0];
    if (found) return found;
  }
  return list[0];
}

function athleteSelectHtml(user, current) {
  var list = squadFor(user);
  if (list.length < 2) return '';
  return '<select class="select" id="athlete-picker" data-action="athlete-change" style="max-width:250px">' + list.map(function (a) {
    return '<option value="' + a.id + '"' + (current && a.id === current.id ? ' selected' : '') + '>' + esc(state.lang === 'ar' ? a.nameAr : a.name) + ' — ' + esc(state.lang === 'ar' ? a.sportAr : a.sport) + '</option>';
  }).join('') + '</select>';
}

function performanceSeries(athleteId) {
  return state.db.performance.filter(function (p) { return p.athleteId === athleteId; }).slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
}

function measurementsFor(athleteId) {
  return state.db.measurements.filter(function (m) { return m.athleteId === athleteId; }).slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
}

var METRICS = [
  { key: 'speed', ar: 'السرعة', en: 'Speed', short: 'SPD', color: '#3d84ff' },
  { key: 'strength', ar: 'القوة', en: 'Strength', short: 'STR', color: '#22d3ee' },
  { key: 'endurance', ar: 'التحمل', en: 'Endurance', short: 'END', color: '#7cffb2' },
  { key: 'flexibility', ar: 'المرونة', en: 'Flexibility', short: 'FLX', color: '#a78bfa' },
  { key: 'agility', ar: 'الرشاقة', en: 'Agility', short: 'AGI', color: '#fbbf24' },
  { key: 'balance', ar: 'التوازن', en: 'Balance', short: 'BAL', color: '#fb7185' },
  { key: 'jump', ar: 'الوثب', en: 'Jump', short: 'JMP', color: '#34d399' },
  { key: 'reaction', ar: 'رد الفعل', en: 'Reaction', short: 'RCT', color: '#f472b6' }
];

function metricLabel(m) { return state.lang === 'ar' ? m.ar : m.en; }

/* ------------------------- dashboard ------------------------- */

function dashboardPage(user) {
  var athletes = squadFor(user);
  var athlete = myAthlete(user) || pickAthlete(user);
  var unread = state.db.notifications.filter(function (n) { return !n.read; }).length;
  var pendingSessions = state.db.sessions.filter(function (s) {
    return s.status === 'scheduled' && new Date(s.date).getTime() >= Date.now() - 86400000;
  }).filter(function (s) {
    return user.role === 'admin' || user.role === 'club' || (user.role === 'coach' && s.coachId === user.id) ||
      (user.role === 'athlete' && athlete && s.athleteIds.indexOf(athlete.id) !== -1);
  }).sort(function (a, b) { return a.date.localeCompare(b.date); });

  var videos = state.db.videos.filter(function (v) {
    return user.role === 'admin' || user.role === 'club' ||
      (user.role === 'coach' && athletes.some(function (a) { return a.id === v.athleteId; })) ||
      (user.role === 'athlete' && athlete && v.athleteId === athlete.id) ||
      (user.role === 'expert' && true);
  });

  var stats = '';
  if (user.role === 'athlete' && athlete) {
    stats = statCard({ label: t('c.score'), value: athlete.score, unit: '/100', icon: 'activity', tone: 'good', delta: '+4.2%', foot: L('مقارنة بالشهر الماضي', 'vs last month') }) +
      statCard({ label: L('الجاهزية', 'Readiness'), value: athlete.readiness + '%', icon: 'heart', tone: athlete.readiness >= 80 ? 'good' : 'warn', delta: athlete.readiness >= 80 ? L('ممتازة', 'Excellent') : L('متوسطة', 'Moderate'), foot: L('مؤشر يومي', 'Daily index') }) +
      statCard({ label: L('جلسات الأسبوع', 'Sessions this week'), value: pendingSessions.length, unit: L('جلسة', 'sessions'), icon: 'calendar', tone: 'cyan', foot: L('المجدولة', 'Scheduled') }) +
      statCard({ label: L('سلسلة الالتزام', 'Training streak'), value: athlete.streak, unit: L('يوم', 'days'), icon: 'flame', tone: 'violet', foot: L('استمر!', 'Keep going') });
  } else if (user.role === 'coach' || user.role === 'club' || user.role === 'admin') {
    var avgScore = athletes.length ? Math.round(athletes.reduce(function (s, a) { return s + a.score; }, 0) / athletes.length) : 0;
    var avgReady = athletes.length ? Math.round(athletes.reduce(function (s, a) { return s + a.readiness; }, 0) / athletes.length) : 0;
    stats = statCard({ label: L('الرياضيون', 'Athletes'), value: athletes.length, icon: 'users', tone: 'cyan', foot: L('في مساحة العمل', 'In workspace') }) +
      statCard({ label: L('متوسط الأداء', 'Average score'), value: avgScore, unit: '/100', icon: 'activity', tone: 'good', delta: '+2.8%', foot: L('هذا الشهر', 'This month') }) +
      statCard({ label: L('متوسط الجاهزية', 'Average readiness'), value: avgReady + '%', icon: 'heart', tone: avgReady >= 78 ? 'good' : 'warn', foot: L('كل الرياضيين', 'Across squad') }) +
      statCard({ label: L('تحليلات الفيديو', 'Video analyses'), value: videos.length, icon: 'video', tone: 'violet', foot: L('محفوظة', 'Stored') });
  } else if (user.role === 'expert') {
    var ex = byId(state.db.experts, user.expertId);
    var myBookings = state.db.bookings.filter(function (b) { return b.expertId === user.expertId; });
    var upcoming = myBookings.filter(function (b) { return b.status === 'confirmed' || b.status === 'pending'; });
    var earnings = myBookings.filter(function (b) { return b.status === 'completed'; }).reduce(function (s, b) { return s + Math.round(b.price * (1 - b.commission / 100)); }, 0);
    stats = statCard({ label: L('التقييم', 'Rating'), value: ex ? ex.rating : '—', unit: L('من 5', 'of 5'), icon: 'star', tone: 'warn', foot: ex ? ex.reviews + L(' تقييم', ' reviews') : '' }) +
      statCard({ label: L('الحجوزات القادمة', 'Upcoming bookings'), value: upcoming.length, icon: 'calendar', tone: 'cyan', foot: L('مؤكدة وقيد الانتظار', 'Confirmed & pending') }) +
      statCard({ label: L('الأرباح', 'Earnings'), value: money(earnings), icon: 'card', tone: 'good', foot: L('بعد العمولة', 'After commission'), small: true }) +
      statCard({ label: L('إجمالي الجلسات', 'Total sessions'), value: myBookings.length, icon: 'badge', tone: 'violet', foot: L('منذ الانضمام', 'Since joining') });
  } else {
    var granted = state.db.datasets.filter(function (d) { return d.access === 'granted'; }).length;
    var records = state.db.datasets.reduce(function (s, d) { return s + d.records; }, 0);
    stats = statCard({ label: L('مجموعات البيانات', 'Datasets'), value: state.db.datasets.length, icon: 'database', tone: 'cyan', foot: L('المتاحة للأبحاث', 'Available for research') }) +
      statCard({ label: L('الوصول الممنوح', 'Granted access'), value: granted, icon: 'lock', tone: 'good', foot: L('مجهولة الهوية', 'Anonymised') }) +
      statCard({ label: L('إجمالي السجلات', 'Total records'), value: records.toLocaleString('en-US'), icon: 'chart', tone: 'violet', foot: L('قياسات مجهولة', 'Anonymised measurements') }) +
      statCard({ label: L('تقارير علمية', 'Scientific reports'), value: state.db.reports.filter(function (r) { return r.type === 'scientific'; }).length, icon: 'file', tone: 'warn', foot: L('منشورة', 'Published') });
  }

  var heroAthlete = athlete && (user.role === 'athlete' || user.role === 'coach');
  var trend = heroAthlete ? performanceSeries(athlete.id) : [];
  var trendSeries = trend.length ? [{ values: trend.map(function (p) { return p.overall; }), color: '#3d84ff', label: L('الأداء العام', 'Overall') }] : [{ values: [68, 70, 72, 71, 74, 76, 75, 78, 80, 79, 82, 84], color: '#3d84ff', label: L('الأداء العام', 'Overall') }];

  var focusItems = athlete ? METRICS.slice(0, 4).map(function (m) {
    var list = measurementsFor(athlete.id);
    return { label: metricLabel(m), value: list[0] ? list[0][m.key] : 0, color: m.color };
  }) : METRICS.slice(0, 4).map(function (m, i) { return { label: metricLabel(m), value: 72 + i * 3, color: m.color }; });

  var focusHtml = focusItems.map(function (f) {
    return '<div class="meter"><div class="meter-top"><span>' + esc(f.label) + '</span><b>' + Math.round(f.value) + '</b></div>' + progressHtml(f.value, f.value < 62 ? 'warn' : '') + '</div>';
  }).join('');

  var sessionRows = pendingSessions.slice(0, 4).map(function (s) {
    var names = s.athleteIds.map(function (id) { var a = byId(state.db.athletes, id); return a ? (state.lang === 'ar' ? a.nameAr : a.name) : ''; }).filter(Boolean).join('، ');
    return '<div class="list-row"><div class="stat-icon" style="width:36px;height:36px;border-radius:10px;background:rgb(var(--brand) / .12);color:rgb(var(--brand-soft));display:flex;align-items:center;justify-content:center">' + icon('calendar', 17) + '</div>' +
      '<div><div class="main-t">' + esc(state.lang === 'ar' ? s.titleAr : s.title) + '</div><div class="sub-t">' + fmtDate(s.date) + ' · ' + esc(s.time) + ' · ' + esc(names || L('جلسة فردية', 'Individual')) + '</div></div>' +
      '<div class="end">' + statusBadge(s.status) + '</div></div>';
  }).join('') || emptyHtml(L('لا جلسات قادمة', 'No upcoming sessions'));

  var videoRows = videos.slice(0, 4).map(function (v) {
    var a = byId(state.db.athletes, v.athleteId);
    return '<a class="list-row" href="#/app/video/' + v.id + '"><div class="stat-icon" style="width:36px;height:36px;border-radius:10px;background:rgb(var(--cyan) / .12);color:rgb(var(--cyan));display:flex;align-items:center;justify-content:center">' + icon('video', 17) + '</div>' +
      '<div><div class="main-t">' + esc(state.lang === 'ar' ? v.titleAr : v.title) + '</div><div class="sub-t">' + (a ? esc(state.lang === 'ar' ? a.nameAr : a.name) : '') + ' · ' + fmtDate(v.date) + '</div></div>' +
      '<div class="end">' + statusBadge(v.status) + '</div></a>';
  }).join('') || emptyHtml(L('لا تحليلات بعد', 'No analyses yet'));

  var notifRows = state.db.notifications.slice(0, 3).map(function (n) {
    return '<a class="list-row" href="' + (n.href || '#/app/notifications') + '">' + (n.read ? '<span style="width:7px;height:7px;flex:0 0 auto"></span>' : '<span class="unread-dot"></span>') +
      '<div><div class="main-t">' + esc(state.lang === 'ar' ? n.titleAr : n.title) + '</div><div class="sub-t">' + esc(state.lang === 'ar' ? n.bodyAr : n.body) + '</div></div>' +
      '<div class="end tiny muted">' + fmtDate(n.date) + '</div></a>';
  }).join('') || emptyHtml();

  return pageHead(
    L('مرحبًا، ', 'Welcome, ') + esc((state.lang === 'ar' && user.nameAr) ? user.nameAr.split(' ')[0] : user.name.split(' ')[0]),
    L('هذه نظرة سريعة على مساحة عملك اليوم، مع أحدث مؤشرات الأداء والجلسات.', 'A quick look at your workspace today, with the latest performance signals and sessions.'),
    '<a class="btn btn-secondary btn-sm" href="#/app/reports">' + icon('clipboard', 14) + L('التقارير', 'Reports') + '</a>'
  ) +
    '<div class="grid g4" style="margin-bottom:16px">' + stats + '</div>' +
    '<div class="grid g-side" style="margin-bottom:16px">' +
    card(L('اتجاه الأداء — 12 أسبوعًا', 'Performance trend — 12 weeks'),
      (user.role === 'researcher' ? '' : '') + lineChart(trendSeries, { height: 200 }) +
      '<div class="row wrap" style="margin-top:12px;gap:8px">' + (athlete ? '<span class="chip">' + esc(state.lang === 'ar' ? athlete.sportAr : athlete.sport) + '</span><span class="chip">' + esc(state.lang === 'ar' ? athlete.positionAr : athlete.position) + '</span>' : '') +
      '<span class="chip chip-active">' + L('مباشر', 'Live') + '</span></div>',
      { actions: athlete ? '<a class="btn btn-ghost btn-sm" href="#/app/performance">' + t('c.viewAll') + icon('arrowRight', 14) + '</a>' : '' }) +
    card(athlete ? L('محاور التركيز', 'Focus areas') : L('مؤشرات المنصة', 'Platform signals'), focusHtml + (athlete ? '<div class="notice" style="margin-top:14px">' + icon('target', 16) + '<div>' + esc(L('أعلى فرصة للتحسن: ', 'Top opportunity: ')) + esc(metricLabel(METRICS[3])) + '</div></div>' : '')) +
    '</div>' +
    '<div class="grid g-side" style="margin-bottom:16px">' +
    card(L('الجلسات القادمة', 'Upcoming sessions'), sessionRows, { actions: '<a class="btn btn-ghost btn-sm" href="#/app/training">' + t('c.viewAll') + '</a>' }) +
    card(L('أحدث تحليلات الفيديو', 'Latest video analyses'), videoRows, { actions: '<a class="btn btn-ghost btn-sm" href="#/app/video">' + t('c.viewAll') + '</a>' }) +
    '</div>' +
    '<div class="grid g-side">' +
    card(L('تنبيهات حديثة', 'Recent notifications'), notifRows, { actions: '<a class="btn btn-ghost btn-sm" href="#/app/notifications">' + t('c.viewAll') + '</a>' }) +
    '<div class="card card-pad">' +
    '<div class="row-between"><h3 class="heading-3">' + L('حسابك', 'Your account') + '</h3>' + badge(L('نشط', 'Active'), 'good') + '</div>' +
    '<div class="row" style="margin-top:14px">' + avatarHtml(user.name, 'avatar-lg') +
    '<div><div style="font-weight:700">' + esc(state.lang === 'ar' && user.nameAr ? user.nameAr : user.name) + '</div><div class="small muted">' + esc(user.email) + '</div><div class="small muted">' + esc(user.organization || (user.role === 'athlete' ? L('رياضي', 'Athlete') : user.role)) + '</div></div></div>' +
    '<div class="divider" style="margin:14px 0"></div>' +
    '<div class="kv"><div><div class="k">' + esc(t('c.role')) + '</div><div class="v">' + esc(t('c.' + user.role)) + '</div></div>' +
    '<div><div class="k">' + esc(t('c.subscription' in T ? 'c.subscription' : 'nav.subscription')) + '</div><div class="v">' + esc(state.db.subscription.plan.toUpperCase()) + '</div></div>' +
    '<div><div class="k">' + L('غير المقروء', 'Unread') + '</div><div class="v">' + unread + '</div></div>' +
    '<div><div class="k">' + L('الحالة', 'Status') + '</div><div class="v" style="color:rgb(var(--accent))">' + L('نشط', 'Active') + '</div></div></div>' +
    '<a class="btn btn-outline btn-block" href="#/app/settings" style="margin-top:16px">' + icon('settings', 15) + t('c.settings') + '</a>' +
    '</div></div>';
}

/* ------------------------- data center ------------------------- */

function dataPage(user) {
  var athlete = pickAthlete(user);
  if (!athlete) return '<div class="card card-pad">' + emptyHtml(L('لا يوجد رياضي مرتبط بحسابك.', 'No athlete linked to your account.')) + '</div>';

  var list = measurementsFor(athlete.id);
  var latest = list[0];
  var prev = list[1];
  var cards = METRICS.map(function (m) {
    var delta = latest && prev ? round(latest[m.key] - prev[m.key], 1) : 0;
    var barTone = latest && latest[m.key] < 62 ? 'warn' : '';
    return '<div class="card card-pad">' +
      '<div class="row-between"><span class="small muted">' + esc(metricLabel(m)) + '</span><span class="badge" style="color:' + m.color + ';border-color:' + m.color + '55;background:' + m.color + '12">' + m.short + '</span></div>' +
      '<div class="row" style="align-items:flex-end;margin:8px 0 10px"><span style="font-size:27px;font-weight:750;letter-spacing:-.02em">' + (latest ? latest[m.key] : '—') + '</span>' +
      (delta !== 0 ? '<span class="delta ' + (delta > 0 ? 'up' : 'down') + '">' + icon(delta > 0 ? 'arrowUp' : 'arrowDown', 11) + Math.abs(delta) + '</span>' : '') + '</div>' +
      progressHtml(latest ? latest[m.key] : 0, barTone) +
      '</div>';
  }).join('');

  var history = list.slice(0, 6).map(function (m) {
    return '<tr><td>' + fmtDate(m.date) + '</td>' +
      ['speed', 'strength', 'endurance', 'flexibility', 'agility', 'balance', 'jump'].map(function (k) { return '<td class="num">' + m[k] + '</td>'; }).join('') +
      '<td>' + '<span class="chip">' + (m.source === 'wearable' ? L('جهاز', 'Wearable') : L('يدوي', 'Manual')) + '</span></td></tr>';
  }).join('');

  return pageHead(
    L('مركز البيانات', 'Data Center'),
    L('قياسات الأداء البدني لكل رياضي، مع السجل الزمني ومصدر البيانات.', 'Physical performance measurements per athlete, with history and source.'),
    athleteSelectHtml(user, athlete) +
    '<button class="btn btn-primary btn-sm" data-action="add-measurement" data-athlete="' + athlete.id + '">' + icon('plus', 14) + L('قياس جديد', 'New measurement') + '</button>'
  ) +
    '<div class="card card-pad" style="margin-bottom:16px"><div class="row wrap" style="gap:14px">' + avatarHtml(athlete.name, 'avatar-lg') +
    '<div class="grow"><div class="heading-3">' + esc(state.lang === 'ar' ? athlete.nameAr : athlete.name) + '</div>' +
    '<div class="small muted">' + esc(state.lang === 'ar' ? athlete.sportAr : athlete.sport) + ' · ' + esc(state.lang === 'ar' ? athlete.positionAr : athlete.position) + ' · ' + athlete.age + ' ' + L('سنة', 'yrs') + '</div></div>' +
    '<div class="row" style="gap:8px"><span class="chip">' + L('الطول', 'Height') + ' ' + athlete.height + ' ' + L('سم', 'cm') + '</span><span class="chip">' + L('الوزن', 'Weight') + ' ' + athlete.weight + ' ' + L('كغ', 'kg') + '</span>' +
    (latest ? '<span class="chip chip-active">' + L('آخر تحديث', 'Updated') + ' ' + fmtDate(latest.date) + '</span>' : '') + '</div></div></div>' +
    '<div class="grid g4" style="margin-bottom:16px">' + cards + '</div>' +
    card(L('سجل القياسات', 'Measurement history'),
      '<div class="table-wrap"><table class="table"><thead><tr><th>' + t('c.date') + '</th>' +
      METRICS.slice(0, 7).map(function (m) { return '<th>' + esc(metricLabel(m)) + '</th>'; }).join('') +
      '<th>' + L('المصدر', 'Source') + '</th></tr></thead><tbody>' + (history || '<tr><td colspan="9">' + emptyHtml() + '</td></tr>') + '</tbody></table></div>',
      { plain: true, actions: '<button class="btn btn-ghost btn-sm" data-action="export-measurements" data-athlete="' + athlete.id + '">' + icon('download', 14) + t('c.export') + '</button>' }) +
    '<div class="notice" style="margin-top:16px">' + icon('shield', 16) + '<div>' + L('تُحفظ القياسات تلقائيًا في ملف الرياضي بعد كل جلسة، ويمكن تصديرها في أي وقت.', 'Measurements are saved to the athlete profile after every session and can be exported at any time.') + '</div></div>';
}

/* ------------------------- performance ------------------------- */

function performancePage(user) {
  var athlete = pickAthlete(user);
  if (!athlete) return '<div class="card card-pad">' + emptyHtml(L('لا يوجد رياضي محدد.', 'No athlete selected.')) + '</div>';
  var perf = performanceSeries(athlete.id);
  var last = perf[perf.length - 1] || { overall: athlete.score, physical: athlete.score, technical: athlete.score, load: 60 };
  var measures = measurementsFor(athlete.id)[0] || {};

  var radarItems = METRICS.slice(0, 6).map(function (m) {
    return { label: metricLabel(m), value: measures[m.key] || 0 };
  });

  var series = [
    { values: perf.map(function (p) { return p.overall; }), color: '#3d84ff', label: L('الإجمالي', 'Overall') },
    { values: perf.map(function (p) { return p.physical; }), color: '#22d3ee', label: L('بدني', 'Physical') },
    { values: perf.map(function (p) { return p.technical; }), color: '#7cffb2', label: L('تقني', 'Technical') }
  ];

  var loadBars = perf.slice(-10).map(function (p) { return p.load; });

  var rows = perf.slice().reverse().slice(0, 8).map(function (p) {
    return '<tr><td>' + fmtDate(p.date) + '</td><td class="num">' + p.overall + '</td><td class="num">' + p.physical + '</td><td class="num">' + p.technical + '</td><td class="num">' + p.load + '</td><td>' + statusBadge(p.load > 80 ? 'high' : p.load > 60 ? 'medium' : 'low') + '</td></tr>';
  }).join('');

  var load = perf.reduce(function (s, p) { return s + p.load; }, 0) / (perf.length || 1);
  var acwr = round((perf.slice(-1)[0] ? perf.slice(-1)[0].load : 60) / Math.max(1, load), 2);

  return pageHead(
    L('تحليل الأداء', 'Performance'),
    L('اجمع بين الأداء البدني والتقني وحمل التدريب لاتخاذ قرارات أفضل.', 'Combine physical, technical and training-load signals to make better decisions.'),
    athleteSelectHtml(user, athlete) +
    '<a class="btn btn-secondary btn-sm" href="#/app/reports">' + icon('clipboard', 14) + L('تقارير', 'Reports') + '</a>'
  ) +
    '<div class="grid g4" style="margin-bottom:16px">' +
    statCard({ label: L('الأداء العام', 'Overall score'), value: last.overall, unit: '/100', icon: 'activity', tone: 'good', delta: '+3.6%' }) +
    statCard({ label: L('البدني', 'Physical'), value: last.physical, unit: '/100', icon: 'dumbbell', tone: 'cyan', delta: '+2.1%' }) +
    statCard({ label: L('التقني', 'Technical'), value: last.technical, unit: '/100', icon: 'target', tone: 'violet', delta: '+1.4%' }) +
    statCard({ label: L('حمل التدريب', 'Training load'), value: last.load, unit: 'AU', icon: 'flame', tone: last.load > 80 ? 'warn' : 'good', foot: L('ACWR ', 'ACWR ') + acwr }) +
    '</div>' +
    '<div class="grid g-side" style="margin-bottom:16px">' +
    card(L('اتجاه الأداء', 'Performance trend'), lineChart(series, { height: 210 }), { actions: '<span class="chip">' + L('12 أسبوعًا', '12 weeks') + '</span>' }) +
    card(L('البصمة البدنية', 'Physical profile'), '<div style="display:flex;justify-content:center">' + radarChart(radarItems, 250) + '</div>') +
    '</div>' +
    '<div class="grid g-side">' +
    card(L('حمل التدريب الأسبوعي', 'Weekly training load'),
      '<div class="row" style="align-items:flex-end;gap:14px"><div><div style="font-size:30px;font-weight:750">' + Math.round(load) + '</div><div class="small muted">AU ' + L('متوسط', 'average') + '</div></div>' +
      '<div class="grow">' + barChart(loadBars, { height: 74 }) + '</div></div>' +
      '<div class="row-between small muted" style="margin-top:8px"><span>' + L('الأسابيع', 'Weeks') + '</span><span>' + L('النطاق المستهدف 380–430 AU', 'Target band 380–430 AU') + '</span></div>',
      { actions: badge(acwr > 1.3 ? L('حمل مرتفع', 'High load') : L('ضمن النطاق', 'In range'), acwr > 1.3 ? 'warn' : 'good') }) +
    card(L('سجل الأداء', 'Performance log'),
      '<div class="table-wrap"><table class="table"><thead><tr><th>' + t('c.date') + '</th><th>' + L('إجمالي', 'Overall') + '</th><th>' + L('بدني', 'Physical') + '</th><th>' + L('تقني', 'Technical') + '</th><th>' + L('حمل', 'Load') + '</th><th>' + t('c.status') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>',
      { plain: true }) +
    '</div>';
}

/* ------------------------- athletes ------------------------- */

function athletesPage(user) {
  var list = squadFor(user);
  var sports = Array.from(new Set(list.map(function (a) { return state.lang === 'ar' ? a.sportAr : a.sport; })));
  var filtered = list.filter(function (a) {
    var q = state.query.trim().toLowerCase();
    var matchesQ = !q || (a.name + ' ' + a.nameAr + ' ' + a.sport + ' ' + a.sportAr + ' ' + a.position).toLowerCase().indexOf(q) !== -1;
    var sport = state.lang === 'ar' ? a.sportAr : a.sport;
    return matchesQ && (state.filters.athletes === 'all' || sport === state.filters.athletes);
  });

  var chips = '<button class="chip ' + (state.filters.athletes === 'all' ? 'chip-active' : '') + '" data-action="filter-athletes" data-value="all">' + t('c.all') + '</button>' +
    sports.map(function (s) { return '<button class="chip ' + (state.filters.athletes === s ? 'chip-active' : '') + '" data-action="filter-athletes" data-value="' + esc(s) + '">' + esc(s) + '</button>'; }).join('');

  var cards = filtered.map(function (a) {
    var club = byId(state.db.clubs, a.clubId);
    var lastMeasure = measurementsFor(a.id)[0];
    return '<a class="card card-pad card-hover" href="#/app/athletes/' + a.id + '">' +
      '<div class="row" style="gap:12px">' + avatarHtml(a.name, 'avatar-lg') +
      '<div style="min-width:0"><div style="font-weight:700">' + esc(state.lang === 'ar' ? a.nameAr : a.name) + '</div>' +
      '<div class="small muted">' + esc(state.lang === 'ar' ? a.sportAr : a.sport) + ' · ' + esc(state.lang === 'ar' ? a.positionAr : a.position) + '</div>' +
      '<div class="small muted">' + esc(club ? (state.lang === 'ar' ? club.nameAr : club.name) : '') + '</div></div>' +
      '<div style="margin-inline-start:auto;text-align:center">' + ringHtml(a.score, 58) + '</div></div>' +
      '<div class="row wrap" style="margin-top:14px;gap:6px">' + statusBadge(a.status) + '<span class="chip">' + a.readiness + '% ' + L('جاهزية', 'ready') + '</span><span class="chip">' + a.age + ' ' + L('سنة', 'yrs') + '</span></div>' +
      '<div class="divider" style="margin:12px 0"></div>' +
      '<div class="row-between tiny muted"><span>' + L('آخر تحديث', 'Updated') + ' ' + (lastMeasure ? fmtDate(lastMeasure.date) : '—') + '</span><span class="table-link">' + t('c.view') + ' →</span></div>' +
      '</a>';
  }).join('') || '<div class="card card-pad" style="grid-column:1/-1">' + emptyHtml(L('لا نتائج مطابقة', 'No matching athletes')) + '</div>';

  return pageHead(
    L('الرياضيون', 'Athletes'),
    L('ادخل إلى ملف أي رياضي لمتابعة القياسات، الإصابات والبرامج.', 'Open any athlete profile to review measurements, injuries and programmes.'),
    '<div class="row">' + badge(list.length + ' ' + L('رياضي', 'athletes'), 'brand') + '</div>'
  ) +
    '<div class="row-between wrap" style="margin-bottom:16px;gap:10px"><div class="scroll-x">' + chips + '</div></div>' +
    '<div class="grid g3">' + cards + '</div>';
}

function athleteProfilePage(user, id) {
  var a = byId(state.db.athletes, id);
  if (!a) return notFoundPage();
  var club = byId(state.db.clubs, a.clubId);
  var coach = byId(state.db.users, a.coachId);
  var program = byId(state.db.programs, a.programId);
  var perf = performanceSeries(a.id);
  var measures = measurementsFor(a.id);
  var sessions = state.db.sessions.filter(function (s) { return s.athleteIds.indexOf(a.id) !== -1; });
  var charts = [{ values: perf.map(function (p) { return p.overall; }), color: '#3d84ff', label: L('الأداء العام', 'Overall') }];

  var goals = a.goals.map(function (g) { return '<li style="display:flex;gap:8px;align-items:flex-start;margin-bottom:8px">' + icon('target', 14) + '<span style="font-size:12.5px">' + esc(state.lang === 'ar' ? g.ar : g.en) + '</span></li>'; }).join('') || '<li class="muted small">' + L('لا أهداف مسجلة', 'No goals recorded') + '</li>';

  var injuries = a.injuries.length ? a.injuries.map(function (inj) {
    return '<div class="finding"><div class="f-top"><div><h4>' + esc(state.lang === 'ar' ? inj.areaAr : inj.area) + ' — ' + esc(state.lang === 'ar' ? inj.typeAr : inj.type) + '</h4><p>' + esc(state.lang === 'ar' ? inj.notesAr : inj.notes) + '</p></div>' + statusBadge(inj.status) + '</div>' +
      '<div class="f-foot"><span>' + fmtDate(inj.date) + '</span>' + badge(L(inj.severity === 'minor' ? 'بسيط' : inj.severity === 'moderate' ? 'متوسط' : 'شديد', inj.severity), inj.severity === 'severe' ? 'risk' : inj.severity === 'moderate' ? 'warn' : 'good') + '</div></div>';
  }).join('') : '<div class="muted small">' + L('لا إصابات مسجلة. سجل نظيف.', 'No recorded injuries. Clean history.') + '</div>';

  var measureRows = measures.slice(0, 5).map(function (m) {
    return '<tr><td>' + fmtDate(m.date) + '</td><td class="num">' + m.speed + '</td><td class="num">' + m.strength + '</td><td class="num">' + m.endurance + '</td><td class="num">' + m.flexibility + '</td><td class="num">' + m.jump + '</td></tr>';
  }).join('');

  return '<a class="btn btn-ghost btn-sm" href="#/app/athletes" style="margin-bottom:10px">' + icon('arrowRight', 14) + t('c.back') + '</a>' +
    '<div class="card card-pad" style="margin-bottom:16px"><div class="row wrap" style="gap:16px">' +
    avatarHtml(a.name, 'avatar-xl') +
    '<div class="grow"><div class="row wrap" style="gap:8px"><h1 class="heading-2">' + esc(state.lang === 'ar' ? a.nameAr : a.name) + '</h1>' + statusBadge(a.status) + '</div>' +
    '<div class="small muted" style="margin-top:4px">' + esc(state.lang === 'ar' ? a.sportAr : a.sport) + ' · ' + esc(state.lang === 'ar' ? a.positionAr : a.position) + ' · ' + esc(club ? (state.lang === 'ar' ? club.nameAr : club.name) : '') + '</div>' +
    '<div class="row wrap" style="gap:6px;margin-top:10px"><span class="chip">' + L('المدرب', 'Coach') + ': ' + esc(coach ? (state.lang === 'ar' && coach.nameAr ? coach.nameAr : coach.name) : '—') + '</span>' +
    '<span class="chip">' + a.age + ' ' + L('سنة', 'yrs') + '</span><span class="chip">' + a.height + ' cm</span><span class="chip">' + a.weight + ' kg</span>' +
    '<span class="chip">' + esc(t('c.' + (a.level === 'semi-pro' ? 'semiPro' : a.level))) + '</span></div></div>' +
    '<div class="row" style="gap:16px">' + ringHtml(a.score, 96, L('الأداء', 'Score')) + ringHtml(a.readiness, 96, L('الجاهزية', 'Ready')) + '</div></div></div>' +
    '<div class="grid g-side" style="margin-bottom:16px">' +
    card(L('اتجاه الأداء', 'Performance trend'), lineChart(charts, { height: 200 })) +
    card(L('الأهداف', 'Goals'), '<ul>' + goals + '</ul><div class="divider" style="margin:12px 0"></div>' +
      '<div class="small muted">' + L('البرنامج الحالي', 'Current programme') + '</div><div style="font-weight:650;margin-top:3px">' + esc(program ? (state.lang === 'ar' ? program.nameAr : program.name) : L('لا برنامج', 'No programme')) + '</div>' +
      (program ? '<a class="btn btn-outline btn-sm" style="margin-top:10px" href="#/app/training">' + L('عرض التدريب', 'View training') + '</a>' : '')) +
    '</div>' +
    '<div class="grid g-side">' +
    card(L('سجل الإصابات', 'Injury history'), '<div class="video-findings">' + injuries + '</div>' +
      '<div class="notice" style="margin-top:12px">' + icon('lock', 14) + '<div>' + L('سجل طبي حساس — متاح للرياضي والمدرب وإدارة النادي فقط.', 'Sensitive medical history — visible to the athlete, coach and club admin only.') + '</div></div>') +
    card(L('أحدث القياسات', 'Latest measurements'), '<div class="table-wrap"><table class="table" style="min-width:520px"><thead><tr><th>' + t('c.date') + '</th><th>SPD</th><th>STR</th><th>END</th><th>FLX</th><th>JMP</th></tr></thead><tbody>' + (measureRows || '') + '</tbody></table></div>' +
      '<div class="divider" style="margin:12px 0"></div><div class="small muted">' + L('الجلسات', 'Sessions') + ': ' + sessions.length + ' · ' + L('آخر جلسة', 'Last') + ' ' + (sessions.length ? fmtDate(sessions[0].date) : '—') + '</div>', { plain: true }) +
    '</div>';
}
/* =========================================================
   Part 3 — video lab, coach AI, training, experts,
            bookings and reports
   ========================================================= */

var stageRAF = null;

function stopStage() {
  if (stageRAF) cancelAnimationFrame(stageRAF);
  stageRAF = null;
}

function initStage() {
  stopStage();
  var canvas = document.getElementById('pose-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;
  var preset = canvas.getAttribute('data-preset') || 'sprint';

  function resize() {
    var rect = canvas.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(320, Math.round(rect.width * dpr));
    canvas.height = Math.max(180, Math.round(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  var start = performance.now();
  function frame(now) {
    if (!document.body.contains(canvas)) { stageRAF = null; return; }
    var w = canvas.width / (window.devicePixelRatio || 1);
    var h = canvas.height / (window.devicePixelRatio || 1);
    drawPose(ctx, w, h, (now - start) / 1000, preset);
    stageRAF = requestAnimationFrame(frame);
  }
  stageRAF = requestAnimationFrame(frame);
}

function drawPose(ctx, w, h, t, preset) {
  ctx.clearRect(0, 0, w, h);
  var s = Math.min(w, h) / 320;
  var cx = w * 0.48, cy = h * 0.56;

  // subtle reference floor
  ctx.strokeStyle = 'rgba(148,163,184,.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w * 0.12, h * 0.88);
  ctx.lineTo(w * 0.88, h * 0.88);
  ctx.stroke();

  var swing = Math.sin(t * 3.2);
  var swing2 = Math.sin(t * 3.2 + Math.PI);
  var lean = preset === 'squat' ? 0.06 : 0.22;
  var bob = Math.sin(t * 6.4) * 3 * s;

  var hip = [cx, cy + bob];
  var shoulder = [cx + lean * 92 * s, cy - 96 * s + bob];
  var head = [shoulder[0] + 10 * s, shoulder[1] - 28 * s];

  var kneeA = [hip[0] + (34 + 26 * swing) * s, hip[1] + 52 * s];
  var ankleA = [kneeA[0] + (14 * swing - 6) * s, hip[1] + (preset === 'squat' ? 74 : 104) * s - Math.max(0, swing) * 18 * s];
  var kneeB = [hip[0] - (30 + 24 * swing2) * s, hip[1] + 52 * s];
  var ankleB = [kneeB[0] + (14 * swing2 - 4) * s, hip[1] + (preset === 'squat' ? 74 : 104) * s - Math.max(0, swing2) * 18 * s];

  var elbowA = [shoulder[0] - 34 * s - 18 * s * swing2, shoulder[1] + 34 * s];
  var handA = [elbowA[0] - 16 * s * swing2, elbowA[1] + 30 * s];
  var elbowB = [shoulder[0] + 32 * s + 18 * s * swing, shoulder[1] + 34 * s];
  var handB = [elbowB[0] + 16 * s * swing, elbowB[1] + 30 * s];

  function line(a, b) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  function joint(p, r) {
    ctx.beginPath();
    ctx.arc(p[0], p[1], r || 4.4 * s, 0, Math.PI * 2);
    ctx.fillStyle = '#e8f5ff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(34,211,238,.9)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  ctx.save();
  ctx.shadowColor = 'rgba(34,211,238,.75)';
  ctx.shadowBlur = 14 * s;
  ctx.strokeStyle = 'rgba(34,211,238,.95)';
  ctx.lineWidth = 4.2 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  line(shoulder, hip);
  line(shoulder, elbowA); line(elbowA, handA);
  line(shoulder, elbowB); line(elbowB, handB);
  line(hip, kneeA); line(kneeA, ankleA);
  line(hip, kneeB); line(kneeB, ankleB);
  ctx.beginPath();
  ctx.arc(head[0], head[1], 13 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  joint(shoulder); joint(hip); joint(kneeA); joint(ankleA); joint(kneeB); joint(ankleB);
  joint(elbowA); joint(handA); joint(elbowB); joint(handB); joint(head, 4 * s);

  // motion vectors
  ctx.strokeStyle = 'rgba(124,255,178,.65)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(ankleA[0] + 18 * s, ankleA[1]);
  ctx.lineTo(ankleA[0] + 62 * s, ankleA[1]);
  ctx.stroke();
  ctx.setLineDash([]);

  // tracking label
  ctx.fillStyle = 'rgba(148,163,184,.85)';
  ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('POSE · 30 FPS · ' + Math.round(86 + Math.sin(t) * 4) + '% CONF', w * 0.6, h * 0.14);
  ctx.fillText('KNEE ' + Math.round(142 + Math.sin(t * 3.2) * 8) + '°', ankleA[0] + 22 * s, h * 0.82);
}

function videoLabPage(user) {
  var athlete = myAthlete(user) || pickAthlete(user);
  var list = state.db.videos.filter(function (v) {
    if (user.role === 'athlete' && athlete) return v.athleteId === athlete.id;
    if (user.role === 'coach') return squadFor(user).some(function (a) { return a.id === v.athleteId; });
    if (user.role === 'club') return squadFor(user).some(function (a) { return a.id === v.athleteId; });
    return true;
  }).filter(function (v) { return state.filters.videos === 'all' || v.status === state.filters.videos; });

  var chips = [['all', t('c.all')], ['ready', L('جاهز', 'Ready')], ['pending_model', L('بانتظار التحليل', 'Needs analysis')]].map(function (c) {
    return '<button class="chip ' + (state.filters.videos === c[0] ? 'chip-active' : '') + '" data-action="filter-videos" data-value="' + c[0] + '">' + esc(c[1]) + '</button>';
  }).join('');

  var cards = list.map(function (v, i) {
    var a = byId(state.db.athletes, v.athleteId);
    var hue = 205 + i * 18;
    return '<a class="card card-hover" href="#/app/video/' + v.id + '" style="overflow:hidden">' +
      '<div class="video-thumb" style="background:linear-gradient(140deg,hsl(' + hue + ' 48% 12%),hsl(' + (hue + 10) + ' 55% 24%) 55%,hsl(' + (hue + 20) + ' 45% 12%))">' +
      '<span class="play">' + icon('play', 18) + '</span>' +
      '<span class="thumb-meta"><span class="thumb-tag">' + esc(state.lang === 'ar' ? v.sportAr : v.sport) + '</span><span class="thumb-tag">' + v.duration + 's</span><span class="thumb-tag">' + v.fps + ' fps</span></span></div>' +
      '<div class="card-body"><div class="row-between" style="align-items:flex-start;gap:8px"><div><div style="font-weight:650;font-size:13.5px">' + esc(state.lang === 'ar' ? v.titleAr : v.title) + '</div>' +
      '<div class="small muted" style="margin-top:3px">' + esc(a ? (state.lang === 'ar' ? a.nameAr : a.name) : '') + ' · ' + fmtDate(v.date) + '</div></div>' + statusBadge(v.status) + '</div>' +
      '<div class="row wrap" style="margin-top:12px;gap:6px"><span class="chip">' + v.findings.length + ' ' + L('اكتشاف', 'findings') + '</span><span class="chip">' + esc(state.lang === 'ar' ? v.angleAr : v.angle) + '</span>' +
      (v.findings.length ? '<span class="chip chip-active">' + L('تقرير جاهز', 'Report ready') + '</span>' : '') + '</div></div></a>';
  }).join('') || '<div class="card card-pad" style="grid-column:1/-1">' + emptyHtml(L('لا فيديوهات في هذا التصنيف', 'No videos in this filter')) + '</div>';

  return pageHead(
    L('تحليل الفيديو', 'Video Analysis'),
    L('ارفع مقطعًا وشغّل تحليل الوضعية لاكتشاف مخاطر الإصابة وتحسين الميكانيكا.', 'Upload a clip and run pose analysis to surface injury risks and technique fixes.'),
    '<button class="btn btn-primary btn-sm" data-action="upload-video">' + icon('upload', 14) + L('رفع فيديو', 'Upload video') + '</button>'
  ) +
    '<div class="grid g4" style="margin-bottom:16px">' +
    statCard({ label: L('فيديوهات', 'Videos'), value: state.db.videos.length, icon: 'video', tone: 'cyan', foot: L('في المكتبة', 'In library') }) +
    statCard({ label: L('تحليلات جاهزة', 'Ready analyses'), value: state.db.videos.filter(function (v) { return v.status === 'ready'; }).length, icon: 'check', tone: 'good', foot: L('مكتملة', 'Completed') }) +
    statCard({ label: L('اكتشافات', 'Findings'), value: state.db.videos.reduce(function (s, v) { return s + v.findings.length; }, 0), icon: 'target', tone: 'warn', foot: L('تحتاج متابعة', 'Need follow-up') }) +
    statCard({ label: L('دقة الوضعية', 'Pose confidence'), value: '96%', icon: 'eye', tone: 'violet', foot: L('متوسط الثقة', 'Average confidence') }) +
    '</div>' +
    '<div class="row-between wrap" style="margin-bottom:14px"><div class="scroll-x">' + chips + '</div><span class="small muted">' + L('تتم معالجة الفيديو على جهازك للحفاظ على الخصوصية.', 'Video is processed on your device to protect privacy.') + '</span></div>' +
    '<div class="grid g3">' + cards + '</div>';
}

function videoDetailPage(user, id) {
  var v = byId(state.db.videos, id);
  if (!v) return notFoundPage();
  var a = byId(state.db.athletes, v.athleteId);
  var ready = v.status === 'ready';

  var findings = v.findings.map(function (f) {
    var exNames = f.exercises.map(function (exId) { var ex = byId(state.db.exercises, exId); return ex ? '<span class="chip">' + esc(state.lang === 'ar' ? ex.nameAr : ex.name) + '</span>' : ''; }).join('');
    return '<div class="finding"><div class="f-top"><div><h4>' + esc(state.lang === 'ar' ? f.nameAr : f.name) + '</h4><p>' + esc(state.lang === 'ar' ? f.descAr : f.desc) + '</p></div>' +
      badge(L(f.severity === 'high' ? 'خطر مرتفع' : f.severity === 'medium' ? 'متوسط' : 'منخفض', f.severity.toUpperCase()), f.severity === 'high' ? 'risk' : f.severity === 'medium' ? 'warn' : 'good') + '</div>' +
      '<div class="f-foot"><span>' + esc(state.lang === 'ar' ? f.measurementAr : f.measurement) + '</span><span>·</span><span>' + f.confidence + '% ' + L('ثقة', 'confidence') + '</span></div>' +
      '<div style="margin-top:10px">' + progressHtml(f.progress, '') + '</div>' +
      '<div class="row wrap" style="margin-top:10px;gap:6px">' + exNames + '</div></div>';
  }).join('') || emptyHtml(L('لم يُنشأ تحليل بعد. اضغط «تشغيل التحليل».', 'No analysis yet. Press “Run analysis”.'));

  var metrics = v.metrics.map(function (m) {
    return '<tr><td>' + esc(state.lang === 'ar' ? m.labelAr : m.label) + '</td><td class="num">' + esc(m.value) + '</td><td>' + badge(L(m.status === 'good' ? 'جيد' : m.status === 'watch' ? 'مراقبة' : 'خطر', m.status), m.status === 'good' ? 'good' : m.status === 'watch' ? 'warn' : 'risk') + '</td></tr>';
  }).join('');
  if (!metrics) metrics = '<tr><td colspan="3">' + L('لا قياسات بعد', 'No metrics yet') + '</td></tr>';

  var analyseBtn = ready ? '' : '<button class="btn btn-primary btn-sm" data-action="run-analysis" data-video="' + v.id + '">' + icon('play', 13) + L('تشغيل التحليل', 'Run analysis') + '</button>';

  return '<a class="btn btn-ghost btn-sm" href="#/app/video" style="margin-bottom:10px">' + icon('arrowRight', 14) + t('c.back') + '</a>' +
    pageHead(esc(state.lang === 'ar' ? v.titleAr : v.title), esc(a ? (state.lang === 'ar' ? a.nameAr : a.name) : '') + ' · ' + esc(state.lang === 'ar' ? v.sportAr : v.sport) + ' · ' + fmtDate(v.date), analyseBtn) +
    '<div class="grid g-side" style="margin-bottom:16px">' +
    '<div><div class="stage"><canvas id="pose-canvas" data-preset="' + esc(v.preset) + '"></canvas>' +
    '<div class="stage-top"><span class="badge badge-good">' + L('تتبع الوضعية', 'Pose tracking') + '</span><span class="badge badge-brand">' + v.fps + ' fps</span><span class="badge">' + esc(state.lang === 'ar' ? v.angleAr : v.angle) + '</span></div>' +
    '<div class="stage-bottom"><span class="tiny" style="color:#dbeafe">0:0' + Math.min(9, Math.round(v.duration / 10)) + '</span><div class="timeline"><span id="stage-progress"></span></div><span class="tiny" style="color:#dbeafe">' + v.duration + 's</span><span class="badge">' + v.reps + ' reps</span></div>' +
    '</div>' +
    '<div class="row wrap" style="margin-top:12px;gap:6px">' + statusBadge(v.status) + '<span class="chip">' + L('التمرين', 'Exercise') + ': ' + esc(state.lang === 'ar' ? v.exerciseAr : v.exercise) + '</span><span class="chip">' + L('المحرك', 'Engine') + ': pose_v2</span></div>' +
    '<div class="notice" style="margin-top:14px">' + icon('shield', 16) + '<div>' + L('تتم معالجة الفيديو على جهازك للحفاظ على خصوصية البيانات، ولا يغادر مساحة عملك.', 'Video is processed on your device to keep data private and stays inside your workspace.') + '</div></div>' +
    '</div>' +
    card(L('الاكتشافات', 'Findings'), '<div class="video-findings">' + findings + '</div>') +
    '</div>' +
    '<div class="grid g-side">' +
    card(L('القياسات المستخرجة', 'Extracted metrics'), '<div class="table-wrap"><table class="table" style="min-width:0"><thead><tr><th>' + L('المقياس', 'Metric') + '</th><th>' + L('القيمة', 'Value') + '</th><th>' + t('c.status') + '</th></tr></thead><tbody>' + metrics + '</tbody></table></div>', { plain: true }) +
    card(L('ملخص التحليل', 'Analysis summary'),
      '<p class="small muted" style="line-height:1.75">' + esc(ready
        ? L('أظهر التحليل ' + v.findings.length + ' اكتشافًا رئيسيًا. أولوية التصحيح تتعلق بـ' + (v.findings[0] ? v.findings[0].nameAr : '—') + '. يُنصح بتمارين تصحيحية لمدة 3 أسابيع مع إعادة تحليل بعدها.', 'The analysis flagged ' + v.findings.length + ' key finding(s). The first priority is ' + (v.findings[0] ? v.findings[0].name : '—') + '. Run the corrective exercises for 3 weeks, then re-test.')
        : L('بانتظار تشغيل التحليل. اضغط «تشغيل التحليل» لبدء استخراج الوضعية.', 'Waiting for analysis. Press “Run analysis” to start pose extraction.')) + '</p>' +
      '<div class="divider" style="margin:12px 0"></div>' +
      '<div class="kv"><div><div class="k">' + L('المدة', 'Duration') + '</div><div class="v">' + v.duration + ' s</div></div>' +
      '<div><div class="k">' + L('التكرارات', 'Reps') + '</div><div class="v">' + v.reps + '</div></div>' +
      '<div><div class="k">' + L('الإطارات', 'Frame rate') + '</div><div class="v">' + v.fps + ' fps</div></div>' +
      '<div><div class="k">' + L('الحالة', 'Status') + '</div><div class="v">' + esc((STATUS_LABEL[v.status] || [v.status])[state.lang === 'ar' ? 0 : 1]) + '</div></div></div>') +
    '</div>';
}

function runAnalysis(videoId) {
  var v = byId(state.db.videos, videoId);
  if (!v) return;
  if (state.job) clearInterval(state.job.timer);
  v.status = 'processing';
  v.progress = 4;
  saveDb();
  rerender();

  var steps = 0;
  var timer = setInterval(function () {
    steps++;
    var bar = document.getElementById('stage-progress');
    var pct = Math.min(100, 4 + steps * 7);
    v.progress = pct;
    if (bar) bar.style.width = pct + '%';
    if (steps >= 14) {
      clearInterval(timer);
      state.job = null;
      finishAnalysis(v);
      return;
    }
    if (steps % 4 === 0) {
      if (bar) bar.style.width = pct + '%';
    }
  }, 190);
  state.job = { videoId: videoId, timer: timer };
}

function finishAnalysis(v) {
  v.status = 'ready';
  v.progress = 100;
  v.findings = [
    {
      id: uid('f'), name: 'Asymmetric arm swing', nameAr: 'عدم تماثل تأرجح الذراعين',
      desc: 'Left-right arm swing amplitude differs by more than 15%, reducing rhythm and efficiency.', descAr: 'يختلف مدى تأرجح الذراعين بين اليمين واليسار بأكثر من 15%، ما يقلل الإيقاع والكفاءة.',
      area: 'Shoulders', areaAr: 'الكتفان', severity: 'medium', confidence: 81,
      measurement: 'Asymmetry 19% (threshold 15%)', measurementAr: 'عدم التماثل 19% (الحد 15%)',
      exercises: ['ex_t1', 'ex_c2', 'ex_m2'], progress: 44
    },
    {
      id: uid('f'), name: 'Elbow drop during pull', nameAr: 'انخفاض المرفق أثناء السحب',
      desc: 'Elbow drops below the hand line, reducing catch efficiency and increasing drag.', descAr: 'ينخفض المرفق تحت خط اليد، ما يقلل كفاءة الإمساك بالماء ويزيد المقاومة.',
      area: 'Shoulder & elbow', areaAr: 'الكتف والمرفق', severity: 'high', confidence: 79,
      measurement: 'Elbow angle 112° vs 140° target', measurementAr: 'زاوية المرفق 112° مقابل هدف 140°',
      exercises: ['ex_c2', 'ex_m2', 'ex_s1'], progress: 38
    }
  ];
  v.metrics = [
    { label: 'Stroke symmetry', labelAr: 'تماثل الضربة', value: '84%', status: 'watch' },
    { label: 'Elbow angle at catch', labelAr: 'زاوية المرفق عند الإمساك', value: '112°', status: 'risk' },
    { label: 'Stroke rate', labelAr: 'معدل الضربة', value: '38 /min', status: 'good' },
    { label: 'Body roll', labelAr: 'دوران الجسم', value: '42°', status: 'good' }
  ];
  state.db.notifications.unshift({
    id: uid('n'), type: 'analysis', title: 'Video analysis is ready', titleAr: 'تحليل الفيديو جاهز',
    body: (state.lang === 'ar' ? v.titleAr : v.title) + ': 2 findings detected.', bodyAr: (state.lang === 'ar' ? v.titleAr : v.title) + ': تم اكتشاف نتيجتين.',
    date: new Date().toISOString(), read: false, href: '#/app/video/' + v.id
  });
  saveDb();
  toast(L('اكتمل التحليل — ' + v.findings.length + ' اكتشافات', 'Analysis complete — ' + v.findings.length + ' findings'));
  rerender();
}

function coachAIPage(user) {
  var threads = state.db.chat;
  if (!threads.length) {
    threads.push({ id: uid('th'), title: 'New chat', titleAr: 'محادثة جديدة', createdAt: new Date().toISOString(), messages: [] });
  }
  var thread = threads.filter(function (th) { return th.id === state.chatId; })[0] || threads[0];
  state.chatId = thread.id;
  var athlete = myAthlete(user) || pickAthlete(user);

  var threadList = threads.map(function (th) {
    return '<button class="nav-link ' + (th.id === thread.id ? 'active' : '') + '" data-action="open-chat" data-chat="' + th.id + '" style="width:100%;text-align:start;background:none;border:1px solid ' + (th.id === thread.id ? 'rgb(var(--brand) / .3)' : 'transparent') + '">' + icon('brain', 16) + '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(state.lang === 'ar' ? th.titleAr : th.title) + '</span></button>';
  }).join('');

  var messages = thread.messages.map(messageHtml).join('') + (state.aiThinking ?
    '<div class="msg"><span class="avatar avatar-sm" style="background:linear-gradient(135deg,#3d84ff,#22d3ee)">AI</span><div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div></div>' : '');

  var suggestions = [
    L('ابنِ لي برنامجًا لتطوير السرعة', 'Build me a speed programme'),
    L('حلّل نتائجي الأخيرة', 'Review my latest results'),
    L('كيف أقلل خطر إصابة أوتار الركبة؟', 'How do I reduce hamstring risk?'),
    L('ماذا يعني انحراف الركبة في الفيديو؟', 'What does knee valgus mean in my video?')
  ].map(function (s) { return '<button class="chip" data-action="ai-suggest" data-text="' + esc(s) + '">' + esc(s) + '</button>'; }).join('');

  return pageHead(
    L('المدرب الذكي', 'Coach AI'),
    L('مساعد تدريبي يفهم بياناتك ويبني برامج فورية مبنية على أهدافك.', 'A training assistant that reads your data and builds instant programmes around your goals.'),
    '<button class="btn btn-secondary btn-sm" data-action="new-chat">' + icon('plus', 14) + L('محادثة جديدة', 'New chat') + '</button>'
  ) +
    '<div class="chat-shell"><div class="card card-pad">' +
    '<div class="nav-title" style="padding:0 0 8px">' + L('المحادثات', 'Conversations') + '</div>' + threadList +
    '<div class="divider" style="margin:14px 0"></div>' +
    '<div class="nav-title" style="padding:0 0 8px">' + L('اقتراحات', 'Suggestions') + '</div>' +
    '<div class="col" style="gap:7px">' + suggestions + '</div>' +
    '<div class="notice" style="margin-top:16px">' + icon('shield', 15) + '<div>' + L('تستخدم التوصيات بيانات مساحة عملك فقط، ويمكنك مراجعتها مع مدربك.', 'Recommendations use only your workspace data and can be reviewed with your coach.') + '</div></div>' +
    '</div>' +
    '<div class="card chat-panel">' +
    '<div class="card-head"><div class="row">' + avatarHtml(athlete ? athlete.name : 'AI', 'avatar-sm') + '<div><div style="font-weight:650;font-size:13px">' + L('مساعد الأداء', 'Performance assistant') + '</div><div class="tiny muted">' + L('متاح الآن', 'Available now') + '</div></div></div>' + badge('AI', 'brand') + '</div>' +
    '<div class="chat-log" id="chat-log">' + messages + '</div>' +
    '<form class="chat-input" data-form="ai-send">' +
    '<textarea class="input" id="ai-input" name="text" placeholder="' + esc(L('اكتب رسالتك…', 'Type your message…')) + '" rows="1"></textarea>' +
    '<button class="btn btn-primary" type="submit" style="height:44px" aria-label="send">' + icon('send', 16) + '</button>' +
    '</form></div></div>';
}

function messageHtml(m) {
  if (m.role === 'user') {
    return '<div class="msg user"><span class="avatar avatar-sm" style="background:linear-gradient(135deg,#64748b,#334155)">' + esc(initials(currentUser() ? currentUser().name : 'ME')) + '</span>' +
      '<div><div class="bubble">' + esc(m.content) + '</div><div class="when" style="text-align:end">' + fmtTime(m.date) + '</div></div></div>';
  }
  var plan = m.plan ? '<table class="plan-table"><thead><tr><th>' + L('اليوم', 'Day') + '</th><th>' + L('التركيز', 'Focus') + '</th><th>' + L('التمارين', 'Exercises') + '</th></tr></thead><tbody>' +
    m.plan.days.map(function (d) {
      return '<tr><td>' + esc(d.day) + '</td><td>' + esc(d.focus) + '</td><td>' + d.items.map(function (it) { return esc(it.name + ' — ' + it.sets + '×' + it.reps + (it.rest && it.rest !== '—' ? ' · ' + it.rest : '')); }).join('<br>') + '</td></tr>';
    }).join('') + '</tbody></table>' +
    '<div style="margin-top:10px"><button class="btn btn-outline btn-sm" data-action="apply-plan" data-plan="' + esc(m.plan.title) + '">' + icon('plus', 13) + L('أضف إلى التدريب', 'Add to training') + '</button></div>' : '';
  return '<div class="msg"><span class="avatar avatar-sm" style="background:linear-gradient(135deg,#3d84ff,#22d3ee)">AI</span>' +
    '<div><div class="bubble">' + esc(m.content) + plan + '</div><div class="when">' + fmtTime(m.date) + '</div></div></div>';
}

function aiReply(text, user) {
  var q = text.toLowerCase();
  var athlete = myAthlete(user) || pickAthlete(user);
  var name = athlete ? (state.lang === 'ar' ? athlete.nameAr : athlete.name) : (state.lang === 'ar' ? 'الرياضي' : 'the athlete');

  if (/سرعة|speed|sprint|عدو|تسارع/.test(q)) {
    return {
      content: L('إليك كتلة سرعة من 3 أيام مبنية على مبدأ التحميل التدريجي، مع الحفاظ على جودة التلامس بالأرض. مناسبة لـ' + name + ' ولمدة 4 أسابيع.',
        'Here is a 3-day speed block using progressive loading while protecting ground-contact quality. Suited to ' + name + ' over 4 weeks.'),
      plan: {
        title: 'Speed block — 4 weeks',
        days: [
          { day: L('الاثنين', 'Monday'), focus: L('تسارع', 'Acceleration'), items: [{ name: L('عدو أمام الجدار', 'Wall sprint drill'), sets: 4, reps: '20 m', rest: '90 s' }, { name: L('NORDIC', 'Nordic hamstring curl'), sets: 3, reps: '6', rest: '60 s' }] },
          { day: L('الأربعاء', 'Wednesday'), focus: L('سرعة قصوى', 'Max velocity'), items: [{ name: 'A-skip', sets: 5, reps: '30 m', rest: '120 s' }, { name: L('قفز على الصندوق', 'Box jump'), sets: 3, reps: '5', rest: '90 s' }] },
          { day: L('الجمعة', 'Friday'), focus: L('استشفاء', 'Recovery'), items: [{ name: L('تدليك بالأسطوانة', 'Foam rolling'), sets: 1, reps: '8 min', rest: '—' }, { name: L('إطالة مثنيات الورك', 'Hip flexor stretch'), sets: 2, reps: '45 s', rest: '30 s' }] }
        ]
      }
    };
  }
  if (/قرفصاء|squat|knee|ركبة|valgus|انحراف/.test(q)) {
    return {
      content: L('انحراف الركبة الديناميكي يعني أن الركبتين تنهاران للداخل عند الهبوط أو الصعود. ابدأ بتقليل الحمل 20% لمدة أسبوع مع تنشيط الألوية المتوسطة قبل كل جلسة. راقب القدرة على التحكم في أول 30° من النزول.',
        'Dynamic knee valgus means the knees collapse inward on the way down or up. Start by reducing load 20% for a week and activating the glute medius before every session. Watch control through the first 30° of descent.'),
      plan: {
        title: 'Knee control — 3 weeks',
        days: [
          { day: L('اليوم 1', 'Day 1'), focus: L('تنشيط', 'Activation'), items: [{ name: L('مشي جانبي بالمطاط', 'Banded lateral walk'), sets: 3, reps: '15', rest: '30 s' }, { name: L('سكوات بلغاري', 'Bulgarian split squat'), sets: 3, reps: '8', rest: '90 s' }] },
          { day: L('اليوم 2', 'Day 2'), focus: L('تحكم', 'Control'), items: [{ name: 'Pallof press', sets: 3, reps: '10', rest: '45 s' }, { name: L('القفز العميق مع التثبيت', 'Depth jump to stick'), sets: 3, reps: '4', rest: '120 s' }] }
        ]
      }
    };
  }
  if (/تغذية|nutrition|diet|أكل|fuel/.test(q)) {
    return {
      content: L('للاعب ' + name + ' في أسبوع مباراة: 6–7 غ/كغ كربوهيدرات في يوم المباراة، 1.6–2.2 غ/كغ بروتين موزعة على 4 وجبات، وسوائل 500 مل قبل ساعتين من الجلسة. لا تُجرِ تجارب غذائية جديدة في يوم المنافسة.',
        'For ' + name + ' in a match week: 6–7 g/kg carbohydrate on match day, 1.6–2.2 g/kg protein across 4 meals, and 500 ml fluid two hours before sessions. Do not trial new nutrition on competition day.')
    };
  }
  if (/إصابة|injur|ألم|pain|rehab|تأهيل/.test(q)) {
    return {
      content: L('قاعدة العودة الآمنة: ألم لا يتجاوز 2/10، تماثل قوة 90%+، وحركة كاملة قبل العودة للتحميل الكامل. راجع سجل الإصابات في ملف الرياضي وقسّم التقدم إلى 3 مراحل أسبوعية.',
        'Safe return rule: pain no higher than 2/10, strength symmetry above 90%, and full range before returning to full load. Review the injury history in the athlete profile and split progression into 3 weekly stages.')
    };
  }
  if (/فيديو|video|تحليل|analysis/.test(q)) {
    return {
      content: L('آخر تحليل يكشف ' + state.db.videos.reduce(function (s, v) { return s + v.findings.length; }, 0) + ' اكتشافًا. أعلى ثقة كانت لميل الجذع الأمامي. أوصي بإعادة التصوير من الجانب بعد 3 أسابيع من التمارين التصحيحية ومقارنة زمن التلامس بالأرض.',
        'The latest analyses surface ' + state.db.videos.reduce(function (s, v) { return s + v.findings.length; }, 0) + ' findings. Trunk lean had the strongest signal. Re-film from the side after 3 weeks of corrective work and compare ground-contact time.')
    };
  }
  var score = athlete ? athlete.score : 78;
  var readiness = athlete ? athlete.readiness : 80;
  return {
    content: L('نظرة سريعة على ' + name + ': الأداء العام ' + score + '/100 والجاهزية ' + readiness + '%. أفضل خطوة الآن هي تثبيت جودة النوم والتحميل الأسبوعي، ثم إعادة قياس السرعة والوثب بعد 10 أيام. اسألني عن السرعة، إصابات الركبة، التغذية أو تحليل فيديو محدد.',
      'Quick read on ' + name + ': overall score ' + score + '/100 and readiness ' + readiness + '%. The best next step is stabilising sleep and weekly load, then re-test speed and jump in 10 days. Ask me about speed, knee injuries, nutrition or a specific video analysis.')
  };
}

function trainingPage(user) {
  var tab = state.tab.training || 'programs';
  var tabs = [['programs', L('البرامج', 'Programmes')], ['sessions', L('الجلسات', 'Sessions')], ['library', L('مكتبة التمارين', 'Exercise library')]].map(function (x) {
    return '<button class="tab ' + (tab === x[0] ? 'active' : '') + '" data-action="tab" data-scope="training" data-value="' + x[0] + '">' + esc(x[1]) + '</button>';
  }).join('');

  var content = '';
  if (tab === 'programs') {
    var programs = state.db.programs;
    content = '<div class="grid g2">' + programs.map(function (p) {
      var days = p.days.map(function (d) {
        var items = d.exercises.map(function (it) {
          var ex = byId(state.db.exercises, it.exerciseId);
          return '<tr><td>' + esc(ex ? (state.lang === 'ar' ? ex.nameAr : ex.name) : it.exerciseId) + '</td><td class="num">' + it.sets + ' × ' + esc(it.reps) + '</td><td class="num">' + esc(it.rest) + '</td><td class="num">' + it.intensity + '%</td></tr>';
        }).join('');
        return '<details class="faq-item" style="margin:8px 0 0"><summary>' + L('اليوم', 'Day') + ' ' + d.day + ' — ' + esc(state.lang === 'ar' ? d.focusAr : d.focus) + '<span class="muted small">' + d.exercises.length + ' ' + L('تمارين', 'exercises') + '</span></summary>' +
          '<div class="table-wrap" style="margin-top:10px"><table class="table" style="min-width:0"><thead><tr><th>' + L('التمرين', 'Exercise') + '</th><th>' + L('المجموعات', 'Sets') + '</th><th>' + L('الراحة', 'Rest') + '</th><th>' + L('الشدة', 'Intensity') + '</th></tr></thead><tbody>' + items + '</tbody></table></div></details>';
      }).join('');
      var assigned = p.assignedTo.map(function (id) { var a = byId(state.db.athletes, id); return a ? avatarHtml(a.name, 'avatar-sm') : ''; }).join('');
      return card(esc(state.lang === 'ar' ? p.nameAr : p.name),
        '<div class="row wrap" style="gap:6px;margin-bottom:10px">' + badge(p.weeks + ' ' + L('أسابيع', 'weeks'), 'brand') + '<span class="chip">' + esc(state.lang === 'ar' ? p.levelAr : p.level) + '</span><span class="chip">' + L('أنشأه', 'By') + ' ' + esc((byId(state.db.users, p.createdBy) || {}).name || '') + '</span></div>' +
        '<p class="small muted">' + esc(state.lang === 'ar' ? p.goalAr : p.goal) + '</p>' + days +
        '<div class="row-between" style="margin-top:12px"><div class="row" style="gap:-4px">' + assigned + '</div>' +
        '<button class="btn btn-outline btn-sm" data-action="apply-plan" data-plan="' + esc(p.name) + '">' + icon('plus', 13) + L('تعيين', 'Assign') + '</button></div>',
        { actions: badge(L('جاهز', 'Ready'), 'good') });
    }).join('') + '</div>';
  } else if (tab === 'sessions') {
    var sessions = state.db.sessions.filter(function (s) {
      if (user.role === 'admin') return true;
      if (user.role === 'club') return squadFor(user).some(function (a) { return s.athleteIds.indexOf(a.id) !== -1; });
      if (user.role === 'coach') return s.coachId === user.id;
      var mine = myAthlete(user);
      return mine ? s.athleteIds.indexOf(mine.id) !== -1 : false;
    }).slice().sort(function (a, b) { return b.date.localeCompare(a.date); });

    var rows = sessions.map(function (s) {
      var names = s.athleteIds.map(function (id) { var a = byId(state.db.athletes, id); return a ? (state.lang === 'ar' ? a.nameAr : a.name) : ''; }).join('، ');
      var action = s.status === 'scheduled' ? '<button class="btn btn-secondary btn-sm" data-action="complete-session" data-session="' + s.id + '">' + icon('check', 13) + L('إكمال', 'Complete') + '</button>' : '';
      return '<tr><td><div class="main-t">' + esc(state.lang === 'ar' ? s.titleAr : s.title) + '</div><div class="sub-t">' + esc(names) + '</div></td>' +
        '<td>' + fmtDate(s.date) + '<div class="sub-t">' + esc(s.time) + '</div></td>' +
        '<td>' + s.duration + ' ' + L('د', 'min') + '</td><td>' + badge(L(s.intensity === 'high' ? 'مرتفع' : s.intensity === 'moderate' ? 'متوسط' : 'منخفض', s.intensity), s.intensity === 'high' ? 'risk' : s.intensity === 'moderate' ? 'warn' : 'good') + '</td>' +
        '<td>' + statusBadge(s.status) + '</td><td>' + action + '</td></tr>';
    }).join('') || '<tr><td colspan="6">' + emptyHtml() + '</td></tr>';

    content = card(L('جدول الجلسات', 'Session schedule'),
      '<div class="table-wrap"><table class="table"><thead><tr><th>' + L('الجلسة', 'Session') + '</th><th>' + L('التاريخ', 'Date') + '</th><th>' + L('المدة', 'Duration') + '</th><th>' + L('الشدة', 'Intensity') + '</th><th>' + t('c.status') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>',
      { plain: true, actions: '<button class="btn btn-primary btn-sm" data-action="schedule-session">' + icon('plus', 13) + L('جلسة جديدة', 'New session') + '</button>' });
  } else {
    var categories = Array.from(new Set(state.db.exercises.map(function (ex) { return state.lang === 'ar' ? ex.categoryAr : ex.category; })));
    var chips = '<button class="chip ' + (state.filters.exercises === 'all' ? 'chip-active' : '') + '" data-action="filter-exercises" data-value="all">' + t('c.all') + '</button>' +
      categories.map(function (c) { return '<button class="chip ' + (state.filters.exercises === c ? 'chip-active' : '') + '" data-action="filter-exercises" data-value="' + esc(c) + '">' + esc(c) + '</button>'; }).join('');
    var exercises = state.db.exercises.filter(function (ex) {
      return state.filters.exercises === 'all' || (state.lang === 'ar' ? ex.categoryAr : ex.category) === state.filters.exercises;
    });
    content = '<div class="scroll-x" style="margin-bottom:14px">' + chips + '</div><div class="grid g3">' + exercises.map(function (ex) {
      return '<div class="card card-pad card-hover"><div class="row-between"><span class="badge badge-cyan">' + esc(state.lang === 'ar' ? ex.categoryAr : ex.category) + '</span>' + badge(L(ex.difficulty === 'beginner' ? 'مبتدئ' : ex.difficulty === 'intermediate' ? 'متوسط' : 'متقدم', ex.difficulty), ex.difficulty === 'advanced' ? 'risk' : ex.difficulty === 'intermediate' ? 'warn' : 'good') + '</div>' +
        '<div style="font-weight:650;margin-top:10px">' + esc(state.lang === 'ar' ? ex.nameAr : ex.name) + '</div>' +
        '<p class="small muted" style="margin-top:6px;line-height:1.6">' + esc(state.lang === 'ar' ? ex.descAr : ex.desc) + '</p>' +
        '<div class="row wrap" style="margin-top:10px;gap:6px"><span class="chip">' + esc(state.lang === 'ar' ? ex.musclesAr : ex.muscles) + '</span><span class="chip">' + esc(state.lang === 'ar' ? ex.equipmentAr : ex.equipment) + '</span></div></div>';
    }).join('') + '</div>';
  }

  return pageHead(
    L('التدريب', 'Training'),
    L('برامج مُدورة، جلسات مجدولة ومكتبة تمارين — كل شيء قابل للتعديل.', 'Periodised programmes, scheduled sessions and a full exercise library — fully editable.'),
    '<button class="btn btn-primary btn-sm" data-action="schedule-session">' + icon('calendar', 14) + L('جدولة جلسة', 'Schedule session') + '</button>'
  ) + '<div class="tabs" style="margin-bottom:18px">' + tabs + '</div>' + content;
}

function expertsPage(user) {
  var experts = state.db.experts;
  var cards = experts.map(function (ex) {
    return '<a class="card card-pad card-hover" href="#/app/experts/' + ex.id + '">' +
      '<div class="row" style="gap:12px">' + avatarHtml(ex.name, 'avatar-lg') +
      '<div style="min-width:0"><div class="row" style="gap:6px"><span style="font-weight:700">' + esc(state.lang === 'ar' ? ex.nameAr : ex.name) + '</span>' + (ex.verified ? icon('badge', 15) : '') + '</div>' +
      '<div class="small muted">' + esc(state.lang === 'ar' ? ex.specialtyAr : ex.specialty) + '</div>' +
      '<div class="row" style="gap:4px;margin-top:4px;color:rgb(var(--warn))">' + icon('star', 12) + '<span class="small" style="font-weight:650;color:rgb(var(--ink))">' + ex.rating + '</span><span class="tiny muted">(' + ex.reviews + ')</span></div></div></div>' +
      '<p class="small muted" style="margin-top:12px;line-height:1.6">' + esc(state.lang === 'ar' ? ex.bioAr : ex.bio) + '</p>' +
      '<div class="row-between" style="margin-top:12px"><span class="chip">' + esc(state.lang === 'ar' ? ex.qualificationsAr : ex.qualifications) + '</span><b style="font-size:13px">' + money(ex.price) + '</b></div>' +
      '<div class="btn btn-outline btn-block" style="margin-top:12px">' + L('عرض الملف والحجز', 'View profile & book') + '</div></a>';
  }).join('');

  return pageHead(
    L('سوق الخبراء', 'Expert marketplace'),
    L('احجز استشارة مع خبير معتمد — فيديو، تغذية، تأهيل أو إعداد بدني.', 'Book a consultation with a verified expert — video, nutrition, rehab or S&C.'),
    '<span class="chip chip-active">' + icon('lock', 12) + L('دفع آمن', 'Secure payment') + '</span>'
  ) +
    '<div class="grid g3">' + cards + '</div>' +
    '<div class="notice" style="margin-top:16px">' + icon('shield', 16) + '<div>' + L('جميع المدفوعات مشفّرة، ويمكن استرداد قيمة الجلسة قبل 24 ساعة من موعدها.', 'All payments are encrypted and sessions can be refunded up to 24 hours before the start time.') + '</div></div>';
}

function expertProfilePage(user, id) {
  var ex = byId(state.db.experts, id);
  if (!ex) return notFoundPage();
  var reviews = state.db.reviews.filter(function (r) { return r.expertId === ex.id; });
  var slots = ex.availability.map(function (s) { return '<span class="chip">' + esc(s) + '</span>'; }).join('');

  return '<a class="btn btn-ghost btn-sm" href="#/app/experts" style="margin-bottom:10px">' + icon('arrowRight', 14) + t('c.back') + '</a>' +
    '<div class="card card-pad" style="margin-bottom:16px"><div class="row wrap" style="gap:16px">' + avatarHtml(ex.name, 'avatar-xl') +
    '<div class="grow"><div class="row" style="gap:8px"><h1 class="heading-2">' + esc(state.lang === 'ar' ? ex.nameAr : ex.name) + '</h1>' + (ex.verified ? badge(L('موثّق', 'Verified'), 'brand') : '') + '</div>' +
    '<div class="small muted" style="margin-top:4px">' + esc(state.lang === 'ar' ? ex.specialtyAr : ex.specialty) + ' · ' + ex.experience + ' ' + L('سنوات خبرة', 'years experience') + '</div>' +
    '<p class="small muted" style="margin-top:10px;max-width:70ch;line-height:1.7">' + esc(state.lang === 'ar' ? ex.bioAr : ex.bio) + '</p>' +
    '<div class="row wrap" style="margin-top:10px;gap:6px">' + ex.languages.map(function (l) { return '<span class="chip">' + esc(l) + '</span>'; }).join('') + '<span class="chip">' + esc(state.lang === 'ar' ? ex.qualificationsAr : ex.qualifications) + '</span></div></div>' +
    '<div class="col" style="align-items:stretch;min-width:180px"><div style="font-size:26px;font-weight:800;letter-spacing:-.02em">' + money(ex.price) + '</div><div class="small muted">' + L('لجلسة 45 دقيقة', 'per 45-min session') + '</div>' +
    '<button class="btn btn-primary btn-block" data-action="book-expert" data-expert="' + ex.id + '">' + icon('calendar', 15) + L('احجز جلسة', 'Book a session') + '</button></div></div></div>' +
    '<div class="grid g-side">' + card(L('المواعيد المتاحة', 'Availability'), '<div class="row wrap" style="gap:8px">' + slots + '</div><div class="small muted" style="margin-top:12px">' + L('جميع المواعيد بتوقيت الجزائر (GMT+1).', 'All slots are in Algiers time (GMT+1).') + '</div>') +
    card(L('التقييمات', 'Reviews'), reviews.map(function (r) {
      return '<div class="list-row">' + avatarHtml(r.author, 'avatar-sm') + '<div><div class="main-t">' + esc(state.lang === 'ar' ? r.authorAr : r.author) + '</div><div class="sub-t">' + esc(state.lang === 'ar' ? r.textAr : r.text) + '</div></div>' +
        '<div class="end">' + badge('★ ' + r.rating, 'warn') + '<div class="tiny muted" style="margin-top:4px">' + fmtDate(r.date) + '</div></div></div>';
    }).join('') || emptyHtml()) +
    '</div>';
}

function bookingsPage(user) {
  var mine = state.db.bookings.filter(function (b) {
    if (user.role === 'admin' || user.role === 'club') return true;
    if (user.role === 'expert') return b.expertId === user.expertId;
    return b.clientUserId === user.id || b.clientName === user.name;
  }).slice().sort(function (a, b) { return b.date.localeCompare(a.date); });

  var rows = mine.map(function (b) {
    var ex = byId(state.db.experts, b.expertId);
    var actions = '';
    if (b.status === 'pending') actions += '<button class="btn btn-secondary btn-sm" data-action="confirm-booking" data-booking="' + b.id + '">' + L('تأكيد', 'Confirm') + '</button> ';
    if (b.status === 'confirmed') actions += '<button class="btn btn-secondary btn-sm" data-action="complete-booking" data-booking="' + b.id + '">' + L('إنهاء', 'Complete') + '</button> ';
    if (b.status !== 'cancelled' && b.status !== 'completed') actions += '<button class="btn btn-ghost btn-sm" data-action="cancel-booking" data-booking="' + b.id + '">' + L('إلغاء', 'Cancel') + '</button>';
    return '<tr><td><div class="main-t">' + esc(state.lang === 'ar' ? b.clientNameAr : b.clientName) + '</div><div class="sub-t">' + esc(ex ? (state.lang === 'ar' ? ex.nameAr : ex.name) : '') + '</div></td>' +
      '<td>' + fmtDate(b.date) + '<div class="sub-t">' + esc(b.time) + ' · ' + b.duration + ' ' + L('د', 'min') + '</div></td>' +
      '<td class="num">' + money(b.price) + '<div class="sub-t">' + L('عمولة', 'commission') + ' ' + b.commission + '%</div></td>' +
      '<td>' + statusBadge(b.status) + '</td><td>' + (actions || '<span class="tiny muted">—</span>') + '</td></tr>';
  }).join('') || '<tr><td colspan="5">' + emptyHtml(L('لا حجوزات', 'No bookings')) + '</td></tr>';

  var upcoming = mine.filter(function (b) { return b.status === 'confirmed' || b.status === 'pending'; }).length;
  var revenue = mine.filter(function (b) { return b.status === 'completed'; }).reduce(function (s, b) { return s + b.price; }, 0);

  return pageHead(
    L('الحجوزات', 'Bookings'),
    L('إدارة الاستشارات والمواعيد والمدفوعات من مكان واحد.', 'Manage consultations, slots and payments in one place.'),
    '<button class="btn btn-primary btn-sm" data-action="book-expert" data-expert="e1">' + icon('plus', 14) + L('حجز جديد', 'New booking') + '</button>'
  ) +
    '<div class="grid g4" style="margin-bottom:16px">' +
    statCard({ label: L('القادمة', 'Upcoming'), value: upcoming, icon: 'calendar', tone: 'cyan', foot: L('مؤكدة أو معلقة', 'Confirmed or pending') }) +
    statCard({ label: L('المكتملة', 'Completed'), value: mine.filter(function (b) { return b.status === 'completed'; }).length, icon: 'check', tone: 'good', foot: L('جلسات منتهية', 'Finished sessions') }) +
    statCard({ label: L('الإيرادات', 'Revenue'), value: money(revenue), icon: 'card', tone: 'violet', foot: L('قبل العمولة', 'Before commission') }) +
    statCard({ label: L('نسبة العمولة', 'Commission'), value: state.db.settings.commission + '%', icon: 'shield', tone: 'warn', foot: L('إعداد المنصة', 'Platform setting') }) +
    '</div>' +
    card(L('كل الحجوزات', 'All bookings'), '<div class="table-wrap"><table class="table"><thead><tr><th>' + L('العميل', 'Client') + '</th><th>' + L('الموعد', 'Slot') + '</th><th>' + L('السعر', 'Price') + '</th><th>' + t('c.status') + '</th><th>' + t('c.actions') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>', { plain: true });
}

var REPORT_TYPE_LABEL = {
  individual: ['فردي', 'Individual'], team: ['فريق', 'Team'], club: ['نادي', 'Club'],
  comparison: ['مقارنة', 'Comparison'], scientific: ['علمي', 'Scientific']
};

function reportsPage(user) {
  var chips = [['all', t('c.all')]].concat(Object.keys(REPORT_TYPE_LABEL).map(function (k) { return [k, L(REPORT_TYPE_LABEL[k][0], REPORT_TYPE_LABEL[k][1])]; }));
  var list = state.db.reports.filter(function (r) {
    if (state.filters.reports !== 'all' && r.type !== state.filters.reports) return false;
    if (user.role === 'athlete') {
      var mine = myAthlete(user);
      return r.athleteId === (mine && mine.id) || r.type === 'scientific';
    }
    if (user.role === 'club' || user.role === 'coach') return !r.clubId || r.clubId === user.clubId;
    return true;
  });

  var cards = list.map(function (r) {
    var athlete = byId(state.db.athletes, r.athleteId);
    return '<a class="card card-pad card-hover" href="#/app/reports/' + r.id + '">' +
      '<div class="row-between"><span class="badge badge-brand">' + esc(L(REPORT_TYPE_LABEL[r.type][0], REPORT_TYPE_LABEL[r.type][1])) + '</span>' + statusBadge('ready') + '</div>' +
      '<div style="font-weight:650;margin-top:10px;line-height:1.35">' + esc(state.lang === 'ar' ? r.titleAr : r.title) + '</div>' +
      '<div class="small muted" style="margin-top:4px">' + (athlete ? esc(state.lang === 'ar' ? athlete.nameAr : athlete.name) + ' · ' : '') + esc(state.lang === 'ar' ? r.periodAr : r.period) + ' · ' + fmtDate(r.date) + '</div>' +
      '<p class="small muted" style="margin-top:10px;line-height:1.6">' + esc(state.lang === 'ar' ? r.summaryAr : r.summary) + '</p>' +
      '<div class="row-between" style="margin-top:12px"><div class="row" style="gap:8px">' + ringHtml(r.score, 42) + '<span class="tiny muted">' + L('النتيجة', 'Score') + '</span></div><span class="table-link small">' + t('c.open') + ' →</span></div></a>';
  }).join('') || '<div class="card card-pad" style="grid-column:1/-1">' + emptyHtml(L('لا تقارير', 'No reports')) + '</div>';

  return pageHead(
    L('التقارير', 'Reports'),
    L('تقارير فردية وجماعية وعلمية قابلة للطباعة والتصدير لمشاركة النتائج.', 'Individual, team and scientific reports, ready to print or export and share.'),
    '<span class="chip">' + list.length + ' ' + L('تقرير', 'reports') + '</span>'
  ) +
    '<div class="tabs" style="margin-bottom:16px">' + chips.map(function (c) {
      return '<button class="tab ' + (state.filters.reports === c[0] ? 'active' : '') + '" data-action="filter-reports" data-value="' + c[0] + '">' + esc(c[1]) + '</button>';
    }).join('') + '</div>' +
    '<div class="grid g3">' + cards + '</div>';
}

function reportDetailPage(user, id) {
  var r = byId(state.db.reports, id);
  if (!r) return notFoundPage();
  var athlete = byId(state.db.athletes, r.athleteId);
  var club = byId(state.db.clubs, r.clubId);
  var points = r.points.map(function (p) { return '<li style="display:flex;gap:9px;align-items:flex-start;margin-bottom:9px;font-size:13px;line-height:1.6">' + icon('check', 14) + '<span>' + esc(state.lang === 'ar' ? p.ar : p.en) + '</span></li>'; }).join('');

  return '<div class="no-print"><a class="btn btn-ghost btn-sm" href="#/app/reports" style="margin-bottom:10px">' + icon('arrowRight', 14) + t('c.back') + '</a>' +
    pageHead(esc(state.lang === 'ar' ? r.titleAr : r.title), esc(authorLine(r, athlete, club)), '<button class="btn btn-secondary btn-sm" data-action="export-report" data-report="' + r.id + '">' + icon('download', 14) + t('c.export') + '</button>' +
      '<button class="btn btn-secondary btn-sm" data-action="print">' + icon('print', 14) + t('c.print') + '</button>') + '</div>' +
    '<div class="print-area">' +
    '<div class="card card-pad" style="margin-bottom:16px"><div class="row wrap" style="gap:18px">' +
    '<div>' + ringHtml(r.score, 96, L('النتيجة', 'Score')) + '</div>' +
    '<div class="grow"><div class="row wrap" style="gap:8px">' + badge(L(REPORT_TYPE_LABEL[r.type][0], REPORT_TYPE_LABEL[r.type][1]), 'brand') +
    '<span class="chip">' + esc(state.lang === 'ar' ? r.periodAr : r.period) + '</span><span class="chip">' + fmtDate(r.date) + '</span>' +
    (athlete ? '<span class="chip">' + esc(state.lang === 'ar' ? athlete.nameAr : athlete.name) + '</span>' : '') + '</div>' +
    '<p class="muted" style="margin-top:12px;font-size:13.5px;line-height:1.75">' + esc(state.lang === 'ar' ? r.summaryAr : r.summary) + '</p></div></div></div>' +
    '<div class="grid g-side">' +
    card(L('النتائج الرئيسية', 'Key findings'), '<ul>' + points + '</ul>') +
    card(L('البيانات الوصفية', 'Metadata'), '<div class="kv"><div><div class="k">' + L('النوع', 'Type') + '</div><div class="v">' + esc(L(REPORT_TYPE_LABEL[r.type][0], REPORT_TYPE_LABEL[r.type][1])) + '</div></div>' +
      '<div><div class="k">' + L('الفترة', 'Period') + '</div><div class="v">' + esc(state.lang === 'ar' ? r.periodAr : r.period) + '</div></div>' +
      '<div><div class="k">' + L('المؤلف', 'Author') + '</div><div class="v">' + esc(r.author) + '</div></div>' +
      '<div><div class="k">' + L('التاريخ', 'Date') + '</div><div class="v">' + fmtDate(r.date) + '</div></div>' +
      '<div><div class="k">' + L('الرياضي', 'Athlete') + '</div><div class="v">' + (athlete ? esc(state.lang === 'ar' ? athlete.nameAr : athlete.name) : '—') + '</div></div>' +
      '<div><div class="k">' + L('النادي', 'Club') + '</div><div class="v">' + (club ? esc(state.lang === 'ar' ? club.nameAr : club.name) : '—') + '</div></div></div>' +
      '<div class="notice" style="margin-top:14px">' + icon('file', 14) + '<div>' + L('أُعد هذا التقرير وفق منهجية SPS لتحليل الأداء، ويعتمد على بيانات مساحة عملك.', 'This report follows the SPS performance methodology and uses your workspace data.') + '</div></div>') +
    '</div></div>';
}

function authorLine(r, athlete, club) {
  var who = athlete ? (state.lang === 'ar' ? athlete.nameAr : athlete.name) : (club ? (state.lang === 'ar' ? club.nameAr : club.name) : '');
  return who + ' · ' + r.author + ' · ' + (state.lang === 'ar' ? r.periodAr : r.period);
}
/* =========================================================
   Part 4 — subscription, admin, research, notifications,
            settings, public pages, events and bootstrap
   ========================================================= */

var PLANS = [
  { id: 'free', name: 'Free', price: 0, ar: 'مجاني', en: 'Free', featuresAr: ['3 تحليلات فيديو شهريًا', 'قياسات أساسية', 'تقارير فردية'], featuresEn: ['3 video analyses / month', 'Core measurements', 'Individual reports'] },
  { id: 'pro', name: 'Pro', price: 4900, ar: 'احترافي', en: 'Pro', featuresAr: ['20 تحليل فيديو شهريًا', 'كل مؤشرات الأداء', 'المدرب الذكي', 'تصدير التقارير'], featuresEn: ['20 video analyses / month', 'All performance metrics', 'Coach AI', 'Report exports'] },
  { id: 'club', name: 'Club', price: 18900, ar: 'النادي', en: 'Club', featuresAr: ['حتى 40 رياضيًا', 'عزل بيانات النادي', 'تقارير الفرق', 'إدارة المدربين'], featuresEn: ['Up to 40 athletes', 'Club data isolation', 'Team reports', 'Coach management'] },
  { id: 'payg', name: 'Pay as you go', price: 2500, ar: 'الدفع حسب الاستخدام', en: 'Pay as you go', featuresAr: ['10 أرصدة تحليل', 'بدون التزام شهري', 'تقارير فردية'], featuresEn: ['10 analysis credits', 'No monthly commitment', 'Individual reports'] }
];

function subscriptionPage(user) {
  var sub = state.db.subscription;
  var invoices = state.db.invoices.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });

  var planCards = PLANS.map(function (p) {
    var current = sub.plan === p.id;
    return '<div class="price-card ' + (current ? 'featured' : '') + '">' +
      '<div class="row-between"><span class="badge badge-brand">' + esc(p.name) + '</span>' + (current ? badge(L('خطتك الحالية', 'Current plan'), 'good') : '') + '</div>' +
      '<div class="price">' + (p.price ? money(p.price) : L('مجانًا', 'Free')) + (p.price ? '<small>' + L('/شهر', '/mo') + '</small>' : '') + '</div>' +
      '<ul>' + (state.lang === 'ar' ? p.featuresAr : p.featuresEn).map(function (f) { return '<li>' + icon('check', 13) + '<span>' + esc(f) + '</span></li>'; }).join('') + '</ul>' +
      '<button class="btn ' + (current ? 'btn-secondary' : 'btn-primary') + ' btn-block" data-action="choose-plan" data-plan="' + p.id + '"' + (current ? ' disabled' : '') + '>' + (current ? L('مفعّلة', 'Active') : L('اختيار الخطة', 'Choose plan')) + '</button></div>';
  }).join('');

  var invoiceRows = invoices.map(function (i) {
    return '<tr><td>' + fmtDate(i.date) + '</td><td>' + esc(state.lang === 'ar' ? i.descriptionAr : i.description) + '</td>' +
      '<td class="num">' + money(i.amount) + '</td><td>' + esc(i.method) + '</td><td>' + statusBadge(i.status) + '</td>' +
      '<td>' + (i.status === 'pending' ? '<button class="btn btn-secondary btn-sm" data-action="pay-invoice" data-invoice="' + i.id + '">' + L('دفع', 'Pay') + '</button>' : '<span class="tiny muted">—</span>') + '</td></tr>';
  }).join('');

  return pageHead(
    L('الاشتراك', 'Subscription'),
    L('خطتك وأرصدتك وفواتيرك في مكان واحد.', 'Your plan, credits and invoices in one place.'),
    badge(L('مؤمّن', 'Secured'), 'good')
  ) +
    '<div class="grid g-side" style="margin-bottom:16px">' +
    card(L('خطتك الحالية', 'Current plan'),
      '<div class="row wrap" style="gap:16px"><div>' + ringHtml(Math.round((1 - sub.videosUsed / sub.videosLimit) * 100), 92, L('أرصدة', 'Credits')) + '</div>' +
      '<div class="grow"><div class="heading-3">' + esc((PLANS.filter(function (p) { return p.id === sub.plan; })[0] || {}).name || sub.plan) + ' · ' + statusBadge(sub.status) + '</div>' +
      '<div class="small muted" style="margin-top:6px">' + L('يتجدد في ', 'Renews ') + fmtDate(sub.renews) + '</div>' +
      '<div class="row wrap" style="margin-top:10px;gap:6px"><span class="chip">' + sub.credits + ' ' + t('c.credits') + '</span><span class="chip">' + sub.videosUsed + ' / ' + sub.videosLimit + ' ' + L('تحليل مستخدم', 'analyses used') + '</span></div></div></div>' +
      '<div class="divider" style="margin:14px 0"></div>' +
      progressHtml((sub.videosUsed / sub.videosLimit) * 100, '') +
      '<div class="row-between tiny muted" style="margin-top:6px"><span>' + L('الاستخدام الشهري', 'Monthly usage') + '</span><span>' + Math.round((sub.videosUsed / sub.videosLimit) * 100) + '%</span></div>') +
    card(L('ملخص الفواتير', 'Billing summary'),
      '<div class="kv"><div><div class="k">' + L('إجمالي المدفوع', 'Total paid') + '</div><div class="v">' + money(invoices.filter(function (i) { return i.status === 'paid'; }).reduce(function (s, i) { return s + i.amount; }, 0)) + '</div></div>' +
      '<div><div class="k">' + L('مستحق', 'Outstanding') + '</div><div class="v">' + money(invoices.filter(function (i) { return i.status === 'pending'; }).reduce(function (s, i) { return s + i.amount; }, 0)) + '</div></div>' +
      '<div><div class="k">' + L('الفواتير', 'Invoices') + '</div><div class="v">' + invoices.length + '</div></div>' +
      '<div><div class="k">' + L('العملة', 'Currency') + '</div><div class="v">' + esc(state.db.settings.currency) + '</div></div></div>' +
      '<div class="notice" style="margin-top:14px">' + icon('card', 15) + '<div>' + L('تُصدر الفواتير تلقائيًا بعد كل عملية دفع وتُرسل إلى بريدك الإلكتروني.', 'Invoices are issued automatically after each payment and emailed to you.') + '</div></div>') +
    '</div>' +
    '<div class="grid g4" style="margin-bottom:16px">' + planCards + '</div>' +
    card(L('سجل الفواتير', 'Invoice history'), '<div class="table-wrap"><table class="table"><thead><tr><th>' + t('c.date') + '</th><th>' + L('الوصف', 'Description') + '</th><th>' + L('المبلغ', 'Amount') + '</th><th>' + L('الطريقة', 'Method') + '</th><th>' + t('c.status') + '</th><th></th></tr></thead><tbody>' + invoiceRows + '</tbody></table></div>', { plain: true });
}

function adminPage(user) {
  var users = state.db.users;
  var athleteCount = state.db.athletes.length;
  var openTickets = state.db.tickets.filter(function (t) { return t.status !== 'resolved'; }).length;
  var mrr = users.filter(function (u) { return u.role !== 'researcher'; }).length * 4900;

  var userRows = users.map(function (u) {
    return '<tr><td><div class="row" style="gap:8px">' + avatarHtml(u.name, 'avatar-sm') + '<span>' + esc(u.name) + '<div class="sub-t">' + esc(u.email) + '</div></span></div></td>' +
      '<td>' + badge(t('c.' + u.role), 'brand') + '</td><td>' + esc(u.city || '—') + '</td><td>' + statusBadge(u.status) + '</td>' +
      '<td><button class="btn btn-ghost btn-sm" data-action="toggle-user" data-user="' + u.id + '">' + (u.status === 'active' ? L('إيقاف', 'Suspend') : L('تفعيل', 'Activate')) + '</button></td></tr>';
  }).join('');

  var tickets = state.db.tickets.map(function (tk) {
    return '<div class="list-row"><div><div class="main-t">' + esc(state.lang === 'ar' ? tk.subjectAr : tk.subject) + '</div><div class="sub-t">' + esc(tk.user) + ' · ' + fmtDate(tk.date) + '</div></div>' +
      '<div class="end">' + statusBadge(tk.status) + (tk.status !== 'resolved' ? '<button class="btn btn-ghost btn-sm" style="margin-inline-start:6px" data-action="resolve-ticket" data-ticket="' + tk.id + '">' + L('حل', 'Resolve') + '</button>' : '') + '</div></div>';
  }).join('');

  var logs = state.db.logs.map(function (l) {
    return '<div class="list-row"><span class="badge ' + (l.severity === 'critical' ? 'badge-risk' : l.severity === 'warning' ? 'badge-warn' : 'badge-brand') + '">' + esc(l.severity) + '</span>' +
      '<div><div class="main-t">' + esc(state.lang === 'ar' ? l.actionAr : l.action) + '</div><div class="sub-t">' + esc(l.user) + ' · ' + esc(l.target) + '</div></div>' +
      '<div class="end tiny muted">' + fmtDate(l.date) + '</div></div>';
  }).join('');

  var campaigns = state.db.campaigns.map(function (c) {
    var ctr = round((c.clicks / Math.max(1, c.impressions)) * 100, 2);
    return '<div class="card card-pad">' +
      '<div class="row-between"><div><div style="font-weight:650">' + esc(c.name) + '</div><div class="small muted">' + esc(c.brand) + ' · ' + c.package + '</div></div>' + statusBadge(c.status) + '</div>' +
      '<div class="grid g3" style="gap:8px;margin-top:12px"><div><div class="k tiny muted">' + L('الظهور', 'Impressions') + '</div><div style="font-weight:700">' + c.impressions.toLocaleString('en-US') + '</div></div>' +
      '<div><div class="k tiny muted">' + L('النقرات', 'Clicks') + '</div><div style="font-weight:700">' + c.clicks.toLocaleString('en-US') + '</div></div>' +
      '<div><div class="k tiny muted">CTR</div><div style="font-weight:700">' + ctr + '%</div></div></div>' +
      '<div style="margin-top:10px">' + progressHtml((c.spent / c.budget) * 100, '') + '<div class="row-between tiny muted" style="margin-top:4px"><span>' + money(c.spent) + '</span><span>' + money(c.budget) + '</span></div></div></div>';
  }).join('');

  return pageHead(
    L('إدارة المنصة', 'Administration'),
    L('المستخدمون والحملات والتذاكر وسجل النظام في مكان واحد.', 'Users, campaigns, tickets and audit log in one place.'),
    badge(L('وضع المدير', 'Admin mode'), 'brand')
  ) +
    '<div class="grid g4" style="margin-bottom:16px">' +
    statCard({ label: L('المستخدمون', 'Users'), value: users.length, icon: 'users', tone: 'cyan', foot: L('كل الأدوار', 'All roles') }) +
    statCard({ label: L('الرياضيون', 'Athletes'), value: athleteCount, icon: 'activity', tone: 'good', foot: L('مسجلون', 'Registered') }) +
    statCard({ label: L('الإيراد الشهري', 'MRR'), value: money(mrr), icon: 'card', tone: 'violet', foot: L('تقديري', 'Estimated') }) +
    statCard({ label: L('تذاكر مفتوحة', 'Open tickets'), value: openTickets, icon: 'alert', tone: 'warn', foot: L('تحتاج ردًا', 'Need a reply') }) +
    '</div>' +
    '<div class="grid g-side" style="margin-bottom:16px">' +
    card(L('المستخدمون', 'Users'), '<div class="table-wrap"><table class="table"><thead><tr><th>' + t('c.name') + '</th><th>' + L('الدور', 'Role') + '</th><th>' + L('المدينة', 'City') + '</th><th>' + t('c.status') + '</th><th></th></tr></thead><tbody>' + userRows + '</tbody></table></div>', { plain: true }) +
    card(L('إعدادات المنصة', 'Platform settings'),
      '<form data-form="admin-settings">' +
      '<label class="field"><span class="label">' + L('نسبة العمولة %', 'Commission %') + '</span><input class="input" type="number" name="commission" min="0" max="50" value="' + state.db.settings.commission + '"></label>' +
      '<label class="check" style="margin-bottom:10px"><input type="checkbox" name="adsEnabled"' + (state.db.settings.adsEnabled ? ' checked' : '') + '> ' + L('تفعيل حملات الرعاية', 'Enable sponsor campaigns') + '</label>' +
      '<label class="check" style="margin-bottom:10px"><input type="checkbox" name="maintenance"' + (state.db.settings.maintenance ? ' checked' : '') + '> ' + L('وضع الصيانة', 'Maintenance mode') + '</label>' +
      '<label class="field"><span class="label">' + L('محرك الذكاء', 'AI engine') + '</span><select class="select" name="aiMode"><option value="standard"' + (state.db.settings.aiMode === 'standard' ? ' selected' : '') + '>' + L('محرك قياسي', 'Standard') + '</option><option value="advanced"' + (state.db.settings.aiMode === 'advanced' ? ' selected' : '') + '>' + L('محرك متقدم', 'Advanced') + '</option></select></label>' +
      '<button class="btn btn-primary btn-block" type="submit">' + t('c.save') + '</button></form>') +
    '</div>' +
    '<div class="grid g-side" style="margin-bottom:16px">' +
    card(L('حملات الرعاية', 'Sponsor campaigns'), '<div class="grid" style="gap:10px">' + campaigns + '</div>') +
    card(L('التذاكر', 'Support tickets'), tickets) +
    '</div>' +
    card(L('سجل النظام', 'Audit log'), logs);
}

function researchPage(user) {
  var datasets = state.db.datasets;
  var total = datasets.reduce(function (s, d) { return s + d.records; }, 0);
  var cards = datasets.map(function (d) {
    var action = d.access === 'granted' ? '<span class="btn btn-secondary btn-sm" style="pointer-events:none">' + L('وصول ممنوح', 'Access granted') + '</span>'
      : d.access === 'pending' ? '<span class="btn btn-secondary btn-sm" style="pointer-events:none">' + L('قيد المراجعة', 'Under review') + '</span>'
        : '<button class="btn btn-outline btn-sm" data-action="request-dataset" data-dataset="' + d.id + '">' + icon('lock', 13) + L('طلب وصول', 'Request access') + '</button>';
    return '<div class="card card-pad card-hover">' +
      '<div class="row-between"><span class="badge badge-cyan">' + esc(d.sports.join(' · ')) + '</span>' + statusBadge(d.access === 'request' ? 'open' : d.access) + '</div>' +
      '<div style="font-weight:650;margin-top:10px">' + esc(state.lang === 'ar' ? d.nameAr : d.name) + '</div>' +
      '<p class="small muted" style="margin-top:6px;line-height:1.6">' + esc(state.lang === 'ar' ? d.descriptionAr : d.description) + '</p>' +
      '<div class="row-between" style="margin-top:14px"><div class="col" style="gap:2px"><span class="tiny muted">' + L('السجلات', 'Records') + '</span><b>' + d.records.toLocaleString('en-US') + '</b></div>' +
      '<div class="col" style="gap:2px;text-align:end"><span class="tiny muted">' + L('آخر تحديث', 'Updated') + '</span><b class="small">' + fmtDate(d.updated) + '</b></div></div>' +
      '<div style="margin-top:12px">' + action + '</div></div>';
  }).join('');

  return pageHead(
    L('مركز الأبحاث', 'Research Center'),
    L('مجموعات بيانات مجهولة الهوية ونواتج علمية للتحليل والتصدير.', 'Anonymised datasets and scientific outputs for analysis and export.'),
    badge(L('وصول أكاديمي', 'Academic access'), 'violet')
  ) +
    '<div class="grid g4" style="margin-bottom:16px">' +
    statCard({ label: L('مجموعات البيانات', 'Datasets'), value: datasets.length, icon: 'database', tone: 'cyan', foot: L('متاحة', 'Available') }) +
    statCard({ label: L('السجلات', 'Records'), value: total.toLocaleString('en-US'), icon: 'chart', tone: 'violet', foot: L('مجهولة', 'Anonymised') }) +
    statCard({ label: L('الوصول الممنوح', 'Granted'), value: datasets.filter(function (d) { return d.access === 'granted'; }).length, icon: 'lock', tone: 'good', foot: L('جاهزة للتحميل', 'Ready to download') }) +
    statCard({ label: L('قيد المراجعة', 'Pending'), value: datasets.filter(function (d) { return d.access === 'pending'; }).length, icon: 'clock', tone: 'warn', foot: L('طلبات', 'Requests') }) +
    '</div>' +
    '<div class="grid g2" style="margin-bottom:16px">' + cards + '</div>' +
    card(L('النواتج العلمية', 'Scientific outputs'), state.db.reports.filter(function (r) { return r.type === 'scientific'; }).map(function (r) {
      return '<a class="list-row" href="#/app/reports/' + r.id + '">' + icon('file', 17) + '<div><div class="main-t">' + esc(state.lang === 'ar' ? r.titleAr : r.title) + '</div><div class="sub-t">' + esc(r.author) + ' · ' + fmtDate(r.date) + '</div></div><div class="end">' + badge(r.score, 'brand') + '</div></a>';
    }).join('')) +
    '<div class="notice" style="margin-top:16px">' + icon('shield', 16) + '<div>' + L('جميع البيانات مجهولة الهوية ومتوافقة مع سياسة الخصوصية.', 'All data is anonymised and handled in line with the privacy policy.') + '</div></div>';
}

function notificationsPage() {
  var list = state.db.notifications.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
  var unread = list.filter(function (n) { return !n.read; }).length;
  var rows = list.map(function (n) {
    return '<a class="list-row ' + (n.read ? '' : 'unread-row') + '" href="' + esc(n.href || '#/app') + '" data-action="open-notification" data-id="' + n.id + '" data-href="' + esc(n.href || '#/app') + '">' +
      (n.read ? '<span style="width:7px;height:7px;flex:0 0 auto"></span>' : '<span class="unread-dot"></span>') +
      '<div><div class="main-t">' + esc(state.lang === 'ar' ? n.titleAr : n.title) + '</div><div class="sub-t">' + esc(state.lang === 'ar' ? n.bodyAr : n.body) + '</div></div>' +
      '<div class="end tiny muted">' + fmtDateTime(n.date) + '</div></a>';
  }).join('');

  return pageHead(
    L('الإشعارات', 'Notifications'),
    L('كل التنبيهات المتعلقة بالتحليل والتدريب والحجوزات والفوترة.', 'All alerts for analysis, training, bookings and billing.'),
    '<button class="btn btn-secondary btn-sm" data-action="mark-all-read">' + icon('check', 14) + L('تعليم الكل كمقروء', 'Mark all read') + '</button>'
  ) +
    '<div class="card card-pad"><div class="row-between" style="margin-bottom:6px"><div class="row" style="gap:8px">' + badge(unread + ' ' + L('غير مقروء', 'unread'), unread ? 'warn' : 'good') + '<span class="chip">' + list.length + ' ' + L('إجمالي', 'total') + '</span></div></div>' +
    '<div class="list">' + (rows || emptyHtml()) + '</div></div>';
}

function settingsPage(user) {
  var consent = state.db.consent;
  return pageHead(
    L('الإعدادات', 'Settings'),
    L('ملفك الشخصي وتفضيلاتك وإعدادات الخصوصية.', 'Your profile, preferences and privacy settings.'),
    badge(L('مؤمّن', 'Secured'), 'good')
  ) +
    '<div class="grid g-side">' +
    '<div class="stack">' +
    card(L('الملف الشخصي', 'Profile'),
      '<form data-form="profile"><div class="form-grid">' +
      '<label class="field"><span class="label">' + t('c.name') + '</span><input class="input" name="name" value="' + esc(user.name) + '" required></label>' +
      '<label class="field"><span class="label">' + L('الاسم بالعربية', 'Name (Arabic)') + '</span><input class="input" name="nameAr" value="' + esc(user.nameAr || '') + '"></label>' +
      '<label class="field"><span class="label">' + t('c.email') + '</span><input class="input" type="email" name="email" value="' + esc(user.email) + '" disabled></label>' +
      '<label class="field"><span class="label">' + t('c.phone') + '</span><input class="input" name="phone" value="' + esc(user.phone || '') + '" placeholder="+213…"></label>' +
      '<label class="field"><span class="label">' + t('c.city') + '</span><input class="input" name="city" value="' + esc(user.city || '') + '"></label>' +
      '<label class="field"><span class="label">' + L('المؤسسة', 'Organisation') + '</span><input class="input" name="organization" value="' + esc(user.organization || '') + '"></label>' +
      '</div><button class="btn btn-primary" type="submit">' + icon('check', 14) + t('c.save') + '</button></form>') +
    card(L('الخصوصية والموافقة', 'Privacy & consent'),
      '<form data-form="consent">' +
      '<label class="check" style="margin-bottom:12px"><input type="checkbox" name="injury"' + (consent.injury ? ' checked' : '') + '><span><b>' + L('بيانات الإصابات', 'Injury data') + '</b><br><span class="small">' + L('استخدام سجل الإصابات لتوليد توصيات التأهيل.', 'Use injury history to generate rehab recommendations.') + '</span></span></label>' +
      '<label class="check" style="margin-bottom:12px"><input type="checkbox" name="research"' + (consent.research ? ' checked' : '') + '><span><b>' + L('الأبحاث المجهولة', 'Anonymised research') + '</b><br><span class="small">' + L('المشاركة في مجموعات بيانات مجهولة الهوية.', 'Contribute to anonymised benchmark datasets.') + '</span></span></label>' +
      '<label class="check" style="margin-bottom:12px"><input type="checkbox" name="wearables"' + (consent.wearables ? ' checked' : '') + '><span><b>' + L('الأجهزة القابلة للارتداء', 'Wearable devices') + '</b><br><span class="small">' + L('مزامنة معدل النبض والحمل من الأجهزة المتصلة.', 'Sync heart rate and load from connected devices.') + '</span></span></label>' +
      '<label class="check" style="margin-bottom:12px"><input type="checkbox" name="marketing"' + (consent.marketing ? ' checked' : '') + '><span><b>' + L('التسويق', 'Marketing') + '</b><br><span class="small">' + L('رسائل العروض والمحتوى الترويجي.', 'Offers and promotional content.') + '</span></span></label>' +
      '<button class="btn btn-primary" type="submit">' + t('c.save') + '</button></form>') +
    '</div>' +
    '<div class="stack">' +
    card(L('التفضيلات', 'Preferences'),
      '<form data-form="preferences">' +
      '<label class="field"><span class="label">' + t('c.language') + '</span><select class="select" name="lang"><option value="ar"' + (state.lang === 'ar' ? ' selected' : '') + '>' + L('العربية', 'Arabic') + '</option><option value="en"' + (state.lang === 'en' ? ' selected' : '') + '>' + L('الإنجليزية', 'English') + '</option></select></label>' +
      '<label class="field"><span class="label">' + t('c.theme') + '</span><select class="select" name="theme"><option value="dark"' + (state.theme === 'dark' ? ' selected' : '') + '>' + L('داكن', 'Dark') + '</option><option value="light"' + (state.theme === 'light' ? ' selected' : '') + '>' + L('فاتح', 'Light') + '</option></select></label>' +
      '<button class="btn btn-primary btn-block" type="submit">' + t('c.save') + '</button></form>') +
    card(L('البيانات', 'Data'),
      '<div class="kv"><div><div class="k">' + L('النسخ الاحتياطي', 'Backup') + '</div><div class="v">' + L('تلقائي', 'Automatic') + '</div></div>' +
      '<div><div class="k">' + L('آخر مزامنة', 'Last sync') + '</div><div class="v">' + L('منذ دقيقتين', '2 min ago') + '</div></div>' +
      '<div><div class="k">' + L('الحسابات', 'Accounts') + '</div><div class="v">' + state.db.users.length + '</div></div>' +
      '<div><div class="k">' + L('القياسات', 'Measurements') + '</div><div class="v">' + state.db.measurements.length + '</div></div></div>' +
      '<div class="divider" style="margin:14px 0"></div>' +
      '<div class="row wrap" style="gap:8px"><button class="btn btn-secondary btn-sm" data-action="export-json">' + icon('download', 14) + L('تصدير JSON', 'Export JSON') + '</button>' +
      '<button class="btn btn-danger btn-sm" data-action="restore-defaults">' + icon('refresh', 14) + L('استعادة الإعدادات', 'Restore defaults') + '</button></div>' +
      '<div class="small muted" style="margin-top:10px">' + L('تُستعاد الإعدادات الافتراضية لمساحة العمل، وتبقى بياناتك محفوظة.', 'Workspace settings return to their defaults while your data stays saved.') + '</div>') +
    '<div class="card card-pad"><div class="row" style="gap:10px"><img class="logo-mark" src="https://i.ibb.co/bjBSjfxh/logo.png" alt="SPS logo"><div><div style="font-weight:700">SPS — Smart Performance Sport</div><div class="small muted">' + L('منصة أداء ذكية', 'Performance intelligence') + '</div></div></div>' +
    '<div class="small muted" style="margin-top:12px;line-height:1.7">' + L('إصدار 1.0 · بيانات مشفّرة · دعم على مدار الساعة. تحليل الأداء، التدريب والتقارير في مساحة عمل واحدة.', 'Version 1.0 · Encrypted data · 24/7 support. Performance analysis, training and reports in one workspace.') + '</div></div>' +
    '</div></div>';
}

/* ------------------------- public: landing ------------------------- */

function landNav() {
  return '<header class="land-nav"><div class="container-x land-nav-inner">' +
    '<a class="brand" href="#/"><img class="logo-mark" src="https://i.ibb.co/bjBSjfxh/logo.png" alt="SPS logo"><span><span class="brand-name">SPS</span><br><span class="brand-sub">Smart Performance</span></span></a>' +
    '<nav class="land-links">' +
    '<button class="btn btn-ghost" data-action="scroll-to" data-target="features">' + L('المزايا', 'Features') + '</button>' +
    '<button class="btn btn-ghost" data-action="scroll-to" data-target="how">' + L('كيف يعمل', 'How it works') + '</button>' +
    '<button class="btn btn-ghost" data-action="scroll-to" data-target="experts">' + L('الخبراء', 'Experts') + '</button>' +
    '<button class="btn btn-ghost" data-action="scroll-to" data-target="pricing">' + L('الأسعار', 'Pricing') + '</button>' +
    '<button class="btn btn-ghost" data-action="scroll-to" data-target="faq">' + L('الأسئلة', 'FAQ') + '</button>' +
    '</nav>' +
    '<div class="land-actions">' +
    '<button class="icon-btn" data-action="lang" title="' + esc(t('c.language')) + '">' + icon('globe', 17) + '</button>' +
    '<button class="icon-btn" data-action="theme" title="' + esc(t('c.theme')) + '">' + icon(state.theme === 'light' ? 'moon' : 'sun', 17) + '</button>' +
    '<a class="btn btn-secondary btn-sm" href="#/login">' + t('c.login') + '</a>' +
    '<a class="btn btn-primary btn-sm" href="#/register">' + t('c.register') + '</a>' +
    '</div></div></header>';
}

function landingPage() {
  var features = [
    ['video', L('تحليل فيديو بالوضعية', 'Pose-based video analysis'), L('اكتشاف مخاطر الإصابة وزوايا المفاصل من مقطع بسيط، مع تمارين تصحيحية مقترحة.', 'Surface injury risks and joint angles from a simple clip, with corrective exercises.')],
    ['chart', L('مؤشرات أداء موحدة', 'Unified performance metrics'), L('سرعة، قوة، تحمل، رشاقة ورد فعل — كلها في ملف واحد مع اتجاه زمني واضح.', 'Speed, strength, endurance, agility and reaction — one profile with a clear trend.')],
    ['brain', L('مدرب ذكي', 'Coach AI'), L('برامج تدريبية فورية مبنية على بيانات الرياضي وأهدافه.', 'Instant training blocks built from athlete data and goals.')],
    ['users', L('إدارة الفرق والنوادي', 'Squad & club management'), L('أدوار متعددة، عزل بيانات النادي وتقارير جماعية للمدربين.', 'Multiple roles, club data isolation and team reports for coaches.')],
    ['sparkles', L('سوق خبراء', 'Expert marketplace'), L('حجز استشارات مع خبراء معتمدين في الميكانيكا والتغذية والتأهيل.', 'Book consultations with verified biomechanics, nutrition and rehab experts.')],
    ['shield', L('خصوصية افتراضية', 'Privacy by default'), L('بيانات صحية حساسة مع تحكم في الموافقة وتقارير قابلة للطباعة.', 'Sensitive health data with consent controls and printable reports.')]
  ].map(function (f) {
    return '<div class="feature"><div class="f-icon">' + icon(f[0], 20) + '</div><h3>' + esc(f[1]) + '</h3><p>' + esc(f[2]) + '</p></div>';
  }).join('');

  var steps = [
    [L('ارفع أو أدخل بياناتك', 'Upload or enter your data'), L('فيديو جانبي، قياسات بدنية أو بيانات جهاز — كل شيء في مكان واحد.', 'A side-view clip, physical measurements or wearable data — all in one place.')],
    [L('احصل على تحليل مفهوم', 'Get an explainable read'), L('اكتشافات مرتبة حسب الخطورة مع قياسات ومقارنة بمرجع.', 'Findings ranked by severity, with measurements and reference comparisons.')],
    [L('درّب بخطة واضحة', 'Train with a clear plan'), L('برنامج تصحيحي، جلسات مجدولة وتقرير قابل للمشاركة.', 'A corrective programme, scheduled sessions and a shareable report.')]
  ].map(function (s, i) {
    return '<div class="step"><div class="step-num">0' + (i + 1) + '</div><h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p></div>';
  }).join('');

  var expertCards = state.db.experts.slice(0, 3).map(function (ex) {
    return '<div class="card card-pad"><div class="row" style="gap:10px">' + avatarHtml(ex.name, 'avatar-lg') +
      '<div><div class="row" style="gap:5px"><b>' + esc(state.lang === 'ar' ? ex.nameAr : ex.name) + '</b>' + icon('badge', 14) + '</div>' +
      '<div class="small muted">' + esc(state.lang === 'ar' ? ex.specialtyAr : ex.specialty) + '</div>' +
      '<div class="tiny" style="color:rgb(var(--warn));margin-top:3px">★ ' + ex.rating + ' · ' + ex.reviews + ' ' + L('تقييم', 'reviews') + '</div></div></div>' +
      '<div class="row-between" style="margin-top:12px"><span class="small muted">' + money(ex.price) + '</span><a class="btn btn-outline btn-sm" href="#/login">' + L('احجز', 'Book') + '</a></div></div>';
  }).join('');

  var pricing = PLANS.slice(0, 3).map(function (p, i) {
    return '<div class="price-card ' + (i === 1 ? 'featured' : '') + '">' +
      (i === 1 ? '<span class="badge badge-brand" style="align-self:flex-start">' + L('الأكثر اختيارًا', 'Most popular') + '</span>' : '') +
      '<div><div style="font-weight:700">' + L(p.ar, p.en) + '</div><div class="price">' + (p.price ? money(p.price) : L('مجانًا', 'Free')) + (p.price ? '<small>' + L('/شهر', '/mo') + '</small>' : '') + '</div></div>' +
      '<ul>' + (state.lang === 'ar' ? p.featuresAr : p.featuresEn).map(function (f) { return '<li>' + icon('check', 13) + '<span>' + esc(f) + '</span></li>'; }).join('') + '</ul>' +
      '<a class="btn ' + (i === 1 ? 'btn-primary' : 'btn-secondary') + ' btn-block" href="#/register">' + L('ابدأ الآن', 'Get started') + '</a></div>';
  }).join('');

  var faqs = [
    [L('هل تعمل المنصة على الهاتف؟', 'Does the platform work on mobile?'), L('نعم، الواجهة متجاوبة بالكامل وتعمل على الهاتف واللوحي والحاسوب.', 'Yes, the interface is fully responsive across phone, tablet and desktop.')],
    [L('كيف تُحمى بيانات الرياضيين؟', 'How is athlete data protected?'), L('صلاحيات دقيقة لكل دور، وسجل إصابات مقيّد، وتصدير كامل للبيانات عند الطلب.', 'Granular role permissions, restricted injury history and full data export on request.')],
    [L('هل يمكنني إلغاء الاشتراك؟', 'Can I cancel my subscription?'), L('نعم، في أي وقت من صفحة الاشتراك دون رسوم إضافية.', 'Yes, anytime from the Subscription page with no extra fees.')],
    [L('هل يمكن تصدير التقارير؟', 'Can reports be exported?'), L('نعم، كل تقرير قابل للطباعة أو التصدير كملف HTML مستقل.', 'Yes, every report can be printed or exported as a standalone HTML file.')]
  ].map(function (f) {
    return '<details class="faq-item"><summary>' + esc(f[0]) + icon('chevronDown', 15) + '</summary><p>' + esc(f[1]) + '</p></details>';
  }).join('');

  return landNav() +
    '<main>' +
    '<section class="hero"><div class="container-x hero-grid">' +
    '<div><span class="eyebrow">' + icon('sparkles', 13) + L('ذكاء اصطناعي + علوم رياضة', 'AI + sports science') + '</span>' +
    '<h1 class="heading-1">' + L('اكتشف أداءك.', 'Discover your performance.') + '<br><span class="gradient-text">' + L('تجاوز الحدود.', 'Perform beyond limits.') + '</span></h1>' +
    '<p class="hero-lead">' + L('منصة واحدة للتحليل البصري، قياسات الأداء، برامج التدريب وسوق الخبراء — من أول قياس إلى قرار التدريب.', 'One platform for visual analysis, performance measurement, training programmes and experts — from first measurement to coaching decision.') + '</p>' +
    '<div class="hero-cta"><a class="btn btn-primary" href="#/register">' + icon('sparkles', 16) + L('ابدأ مجانًا', 'Start free') + '</a>' +
    '<a class="btn btn-secondary" href="#/login">' + icon('play', 14) + L('دخول سريع', 'Quick access') + '</a></div>' +
    '<div class="hero-trust"><div><div class="t-val">8</div><div class="t-lab">' + L('رياضيون نشطون', 'Active athletes') + '</div></div>' +
    '<div><div class="t-val">12</div><div class="t-lab">' + L('أسبوع تحليل', 'Weeks of data') + '</div></div>' +
    '<div><div class="t-val">24/7</div><div class="t-lab">' + L('دعم فني', 'Support') + '</div></div></div></div>' +
    '<div class="hero-art"><div class="hero-card">' +
    '<div class="row-between"><div class="row" style="gap:9px"><img class="hero-logo-badge" src="https://i.ibb.co/bjBSjfxh/logo.png" alt="SPS"><div><div style="font-weight:700;font-size:13px">' + L('لوحة أداء أمين', 'Amine’s performance') + '</div><div class="tiny muted">' + L('كرة القدم · جناح أيمن', 'Football · Right winger') + '</div></div></div>' + badge(L('جاهز', 'Ready'), 'good') + '</div>' +
    '<div class="grid g3" style="gap:8px;margin-top:16px">' +
    '<div class="card card-pad" style="padding:10px"><div class="tiny muted">' + L('الأداء', 'Score') + '</div><div style="font-size:20px;font-weight:750">86</div></div>' +
    '<div class="card card-pad" style="padding:10px"><div class="tiny muted">' + L('الجاهزية', 'Readiness') + '</div><div style="font-size:20px;font-weight:750">91%</div></div>' +
    '<div class="card card-pad" style="padding:10px"><div class="tiny muted">' + L('الالتزام', 'Streak') + '</div><div style="font-size:20px;font-weight:750">12d</div></div></div>' +
    '<div style="margin-top:14px">' + lineChart([{ values: [62, 64, 68, 67, 71, 74, 73, 77, 80, 79, 83, 86], color: '#3d84ff', label: L('الأداء', 'Performance') }], { height: 130, dots: false }) + '</div>' +
    '<div class="row-between" style="margin-top:10px"><span class="small muted">' + L('اكتشاف: ميل الجذع 24°', 'Finding: trunk lean 24°') + '</span>' + badge('2 ' + L('اكتشافات', 'findings'), 'warn') + '</div>' +
    '</div><div class="float-card float-a">' + L('تحليل الوضعية', 'Pose analysis') + '<b>30 fps</b></div>' +
    '<div class="float-card float-b">' + L('جاهزية اليوم', 'Readiness today') + '<b style="color:rgb(var(--accent))">91%</b></div>' +
    '</div></div></section>' +
    '<section class="section" id="features"><div class="container-x">' +
    '<div class="section-head"><span class="eyebrow">' + L('المزايا', 'Features') + '</span><h2 class="heading-2">' + L('كل ما يحتاجه فريق الأداء في مكان واحد', 'Everything a performance team needs in one place') + '</h2>' +
    '<p>' + L('بدلاً من خمسة أدوات وجداول بيانات، مساحة واحدة تربط الفيديو بالقياسات بالتدريب.', 'Instead of five tools and spreadsheets, one workspace that links video, metrics and training.') + '</p></div>' +
    '<div class="grid g3">' + features + '</div></div></section>' +
    '<section class="section" id="how" style="padding-top:0"><div class="container-x">' +
    '<div class="section-head"><span class="eyebrow">' + L('كيف يعمل', 'How it works') + '</span><h2 class="heading-2">' + L('من الفيديو إلى خطة التدريب في ثلاث خطوات', 'From video to a training plan in three steps') + '</h2></div>' +
    '<div class="grid g3">' + steps + '</div></div></section>' +
    '<section class="section" id="experts" style="padding-top:0"><div class="container-x">' +
    '<div class="section-head"><span class="eyebrow">' + L('الخبراء', 'Experts') + '</span><h2 class="heading-2">' + L('خبراء معتمدون يراجعون بياناتك', 'Verified experts review your data') + '</h2></div>' +
    '<div class="grid g3">' + expertCards + '</div></div></section>' +
    '<section class="section" id="pricing" style="padding-top:0"><div class="container-x">' +
    '<div class="section-head"><span class="eyebrow">' + L('الأسعار', 'Pricing') + '</span><h2 class="heading-2">' + L('خطط واضحة للرياضي والفريق', 'Clear plans for athletes and teams') + '</h2>' +
    '<p>' + L('جميع الخطط تشمل التحديثات المجانية والدعم الفني.', 'All plans include free updates and technical support.') + '</p></div>' +
    '<div class="grid g3">' + pricing + '</div></div></section>' +
    '<section class="section" id="faq" style="padding-top:0"><div class="container-x" style="max-width:860px">' +
    '<div class="section-head"><span class="eyebrow">FAQ</span><h2 class="heading-2">' + L('أسئلة شائعة', 'Frequently asked') + '</h2></div>' + faqs + '</div></section>' +
    '<section class="section" style="padding-top:0"><div class="container-x"><div class="cta-band">' +
    '<div><h2 class="heading-2">' + L('جرّب المنصة كاملة الآن', 'Try the full platform now') + '</h2>' +
    '<p class="muted" style="margin-top:6px;font-size:13.5px">' + L('ستة أدوار، وكل ما يحتاجه فريق الأداء.', 'Six roles, everything a performance team needs.') + '</p></div>' +
    '<div class="row wrap" style="gap:8px"><a class="btn btn-primary" href="#/login">' + L('تسجيل الدخول', 'Log in') + '</a><a class="btn btn-secondary" href="#/register">' + t('c.register') + '</a></div>' +
    '</div></div></section></main>' +
    '<footer class="land-footer"><div class="container-x"><div class="cols">' +
    '<div><div class="brand" style="margin-bottom:10px"><img class="logo-mark" src="https://i.ibb.co/bjBSjfxh/logo.png" alt="SPS"><span><span class="brand-name">SPS</span><br><span class="brand-sub">Smart Performance Sport</span></span></div>' +
    '<p style="max-width:34ch;line-height:1.7">' + L('منصة تحليل أداء تجمع الفيديو والقياسات والتدريب في مساحة عمل واحدة.', 'A performance platform unifying video, measurement and training in one workspace.') + '</p></div>' +
    '<div><span class="f-title">' + L('المنتج', 'Product') + '</span><ul><li><a href="#/login">' + L('المزايا', 'Features') + '</a></li><li><a href="#/login">' + L('تحليل الفيديو', 'Video analysis') + '</a></li><li><a href="#/login">' + L('المدرب الذكي', 'Coach AI') + '</a></li></ul></div>' +
    '<div><span class="f-title">' + L('الشركة', 'Company') + '</span><ul><li><a href="#/legal/privacy">' + L('الخصوصية', 'Privacy') + '</a></li><li><a href="#/legal/terms">' + L('الشروط', 'Terms') + '</a></li></ul></div>' +
    '<div><span class="f-title">' + L('الدخول', 'Access') + '</span><ul><li><a href="#/login">' + t('c.login') + '</a></li><li><a href="#/register">' + t('c.register') + '</a></li><li><a href="#/forgot">' + L('استعادة كلمة المرور', 'Password reset') + '</a></li></ul></div>' +
    '</div><div class="row-between" style="margin-top:26px;border-top:1px solid rgb(var(--line) / .12);padding-top:16px"><span>© 2026 SPS — ' + L('جميع الحقوق محفوظة', 'All rights reserved') + '</span><span class="tag-secure"><i></i>' + L('بيانات محمية', 'Protected data') + '</span></div></div></footer>';
}

/* ------------------------- public: auth ------------------------- */

function authHeader() {
  return '<div class="row-between" style="margin-bottom:22px"><a class="brand" href="#/"><img class="logo-mark" src="https://i.ibb.co/bjBSjfxh/logo.png" alt="SPS"><span><span class="brand-name">SPS</span><br><span class="brand-sub">Smart Performance</span></span></a>' +
    '<div class="row" style="gap:6px"><button class="icon-btn" data-action="lang" title="' + esc(t('c.language')) + '">' + icon('globe', 16) + '</button>' +
    '<button class="icon-btn" data-action="theme" title="' + esc(t('c.theme')) + '">' + icon(state.theme === 'light' ? 'moon' : 'sun', 16) + '</button></div></div>';
}

function authSide() {
  return '<aside class="auth-side"><a class="brand" href="#/"><img class="logo-mark" src="https://i.ibb.co/bjBSjfxh/logo.png" alt="SPS"><span><span class="brand-name">SPS</span><br><span class="brand-sub">Smart Performance Sport</span></span></a>' +
    '<div><div class="eyebrow" style="margin-bottom:16px">' + L('مساحة الأداء', 'Performance workspace') + '</div>' +
    '<div class="auth-quote">' + L('«البيانات وحدها لا تصنع الأبطال — التفسير الصحيح يفعل.»', '“Data alone does not create champions — the right interpretation does.”') + '</div>' +
    '<p class="muted" style="margin-top:16px;max-width:38ch;font-size:13.5px;line-height:1.7">' + L('منصة واحدة تجمع الذكاء الاصطناعي وعلوم الرياضة والتحليل البصري في مساحة عمل واحدة.', 'One platform unifying AI, sports science and visual analysis in a single workspace.') + '</p></div>' +
    '<div class="row wrap" style="gap:18px"><div><div class="t-val" style="font-size:19px;font-weight:750">8</div><div class="tiny muted">' + L('رياضيون', 'Athletes') + '</div></div>' +
    '<div><div style="font-size:19px;font-weight:750">4</div><div class="tiny muted">' + L('خبراء', 'Experts') + '</div></div>' +
    '<div><div style="font-size:19px;font-weight:750">6</div><div class="tiny muted">' + L('أدوار', 'Roles') + '</div></div>' +
    '<div class="tag-secure"><i></i>' + L('بيانات محمية', 'Data protected') + '</div></div></aside>';
}

function loginPage() {
  var accounts = [
    ['athlete@sps.dz', 'athlete', 'Amine Khelifi'],
    ['coach@sps.dz', 'coach', 'Karim Mansouri'],
    ['club@sps.dz', 'club', 'Nadia Cherif'],
    ['expert@sps.dz', 'expert', 'Dr. Lina Haddad'],
    ['researcher@sps.dz', 'researcher', 'Dr. Samir Bouzid'],
    ['admin@sps.dz', 'admin', 'Yacine Bensalem']
  ].map(function (d) {
    return '<button class="quick-account" data-action="quick-login" data-email="' + d[0] + '">' + avatarHtml(d[2], 'avatar-sm') +
      '<span style="min-width:0"><span class="main-t" style="display:block">' + esc(t('c.' + d[1])) + '</span><span class="sub-t" style="display:block">' + esc(d[0]) + '</span></span></button>';
  }).join('');

  return '<div class="auth-wrap">' + authSide() +
    '<main class="auth-main"><div class="auth-card page-enter">' + authHeader() +
    '<h1 class="heading-2">' + L('مرحبًا بعودتك', 'Welcome back') + '</h1>' +
    '<p class="muted" style="margin-top:6px;font-size:13px">' + L('ادخل إلى مساحة الأداء الخاصة بك.', 'Sign in to your performance workspace.') + '</p>' +
    '<form data-form="login" style="margin-top:22px">' +
    '<label class="field"><span class="label">' + t('c.email') + '</span><input class="input" type="email" name="email" placeholder="you@sps.dz" required autocomplete="email"></label>' +
    '<label class="field"><span class="label">' + t('c.password') + '</span><input class="input" type="password" name="password" placeholder="••••••••" required autocomplete="current-password"></label>' +
    '<div class="row-between" style="margin-bottom:14px"><label class="check"><input type="checkbox" name="remember" checked> ' + L('تذكرني', 'Remember me') + '</label>' +
    '<a class="small" style="color:rgb(var(--brand-soft))" href="#/forgot">' + L('نسيت كلمة المرور؟', 'Forgot password?') + '</a></div>' +
    '<div id="auth-error" class="form-error"></div>' +
    '<button class="btn btn-primary btn-block" type="submit">' + t('c.login') + icon('arrowRight', 15) + '</button></form>' +
    '<div class="divider" style="margin:22px 0"></div>' +
    '<div class="row-between"><span class="label" style="margin:0">' + L('دخول سريع', 'Quick access') + '</span><span class="tiny muted">' + L('كلمة المرور: Sps@2026', 'Password: Sps@2026') + '</span></div>' +
    '<div class="auth-role-grid" style="margin-top:10px">' + accounts + '</div>' +
    '<p class="small muted" style="margin-top:18px;text-align:center">' + L('ليس لديك حساب؟ ', 'No account yet? ') + '<a href="#/register" style="color:rgb(var(--brand-soft));font-weight:650">' + t('c.register') + '</a></p>' +
    '<div class="notice" style="margin-top:16px">' + icon('lock', 14) + '<div>' + L('تسجيل الدخول محمي، وبياناتك تبقى داخل مساحة عملك.', 'Sign-in is protected and your data stays inside your workspace.') + '</div></div>' +
    '</div></main></div>';
}

function registerPage() {
  var roles = ['athlete', 'coach', 'club', 'expert', 'researcher'].map(function (r) {
    return '<option value="' + r + '">' + esc(t('c.' + r)) + '</option>';
  }).join('');
  return '<div class="auth-wrap">' + authSide() +
    '<main class="auth-main"><div class="auth-card page-enter">' + authHeader() +
    '<h1 class="heading-2">' + L('انضم إلى SPS', 'Join SPS') + '</h1>' +
    '<p class="muted" style="margin-top:6px;font-size:13px">' + L('أنشئ حسابك وابدأ رحلة الأداء الذكي.', 'Create your account and start your smart performance journey.') + '</p>' +
    '<form data-form="register" style="margin-top:20px"><div class="form-grid">' +
    '<label class="field span-2"><span class="label">' + L('الاسم الكامل', 'Full name') + '</span><input class="input" name="name" required placeholder="' + esc(L('اسمك الكامل', 'Your full name')) + '"></label>' +
    '<label class="field span-2"><span class="label">' + t('c.email') + '</span><input class="input" type="email" name="email" required placeholder="you@sps.dz"></label>' +
    '<label class="field"><span class="label">' + t('c.password') + '</span><input class="input" type="password" name="password" required minlength="8" placeholder="8+"></label>' +
    '<label class="field"><span class="label">' + L('تأكيد كلمة المرور', 'Confirm password') + '</span><input class="input" type="password" name="confirm" required minlength="8" placeholder="8+"></label>' +
    '<label class="field"><span class="label">' + t('c.role') + '</span><select class="select" name="role">' + roles + '</select></label>' +
    '<label class="field"><span class="label">' + t('c.city') + '</span><input class="input" name="city" placeholder="' + esc(L('الجزائر', 'Algiers')) + '"></label>' +
    '<label class="field span-2"><span class="label">' + L('المؤسسة / النادي', 'Organisation / club') + '</span><select class="select" name="clubId">' + state.db.clubs.map(function (c) { return '<option value="' + c.id + '">' + esc(state.lang === 'ar' ? c.nameAr : c.name) + '</option>'; }).join('') + '</select></label>' +
    '</div><label class="check" style="margin-bottom:12px"><input type="checkbox" name="terms" required> ' + L('أوافق على شروط الاستخدام وسياسة الخصوصية', 'I accept the terms of service and privacy policy') + '</label>' +
    '<div id="auth-error" class="form-error"></div>' +
    '<button class="btn btn-primary btn-block" type="submit">' + t('c.register') + '</button></form>' +
    '<p class="small muted" style="margin-top:16px;text-align:center">' + L('لديك حساب بالفعل؟ ', 'Already have an account? ') + '<a href="#/login" style="color:rgb(var(--brand-soft));font-weight:650">' + t('c.login') + '</a></p>' +
    '</div></main></div>';
}

function forgotPage() {
  return '<div class="auth-wrap">' + authSide() +
    '<main class="auth-main"><div class="auth-card page-enter">' + authHeader() +
    '<h1 class="heading-2">' + L('استعادة كلمة المرور', 'Recover your password') + '</h1>' +
    '<p class="muted" style="margin-top:6px;font-size:13px">' + L('أدخل بريدك ثم رمز التحقق لتعيين كلمة مرور جديدة.', 'Enter your email and your verification code to set a new password.') + '</p>' +
    '<div class="notice" style="margin:16px 0">' + icon('mail', 14) + '<div>' + L('أرسلنا رمزًا مكوّنًا من 6 أرقام إلى بريدك الإلكتروني.', 'We have sent a 6-digit code to your email address.') + '</div></div>' +
    '<form data-form="forgot">' +
    '<label class="field"><span class="label">' + t('c.email') + '</span><input class="input" type="email" name="email" required placeholder="you@sps.dz"></label>' +
    '<label class="field"><span class="label">' + L('رمز التحقق', 'Verification code') + '</span><input class="input" name="code" inputmode="numeric" placeholder="••••••"></label>' +
    '<label class="field"><span class="label">' + L('كلمة المرور الجديدة', 'New password') + '</span><input class="input" type="password" name="password" minlength="8" placeholder="8+"></label>' +
    '<div id="auth-error" class="form-error"></div>' +
    '<button class="btn btn-primary btn-block" type="submit">' + L('إعادة تعيين كلمة المرور', 'Reset password') + '</button></form>' +
    '<p class="small muted" style="margin-top:16px;text-align:center"><a href="#/login" style="color:rgb(var(--brand-soft));font-weight:650">' + L('العودة للدخول', 'Back to sign in') + '</a></p>' +
    '</div></main></div>';
}

function legalPage(doc) {
  var isPrivacy = doc === 'privacy';
  var title = isPrivacy ? L('سياسة الخصوصية', 'Privacy policy') : L('شروط الاستخدام', 'Terms of service');
  var body = isPrivacy
    ? [
      [L('البيانات التي نجمعها', 'Data we collect'), L('بيانات الحساب والقياسات والتحليلات التي تنشئها داخل مساحة العمل، إضافة إلى ملاحظات المدربين.', 'Account details, the measurements and analyses you create in your workspace, and coach notes.')],
      [L('كيف نستخدمها', 'How we use it'), L('لتخصيص التوصيات والتقارير وتحسين تجربة التدريب. لا نبيع بياناتك ولا نشاركها مع جهات إعلانية.', 'To personalise recommendations and reports and improve training. We never sell your data or share it with advertisers.')],
      [L('حقوقك', 'Your rights'), L('يمكنك تصدير بياناتك أو طلب حذفها في أي وقت من صفحة الإعدادات.', 'You can export your data or request deletion at any time from Settings.')]
    ]
    : [
      [L('استخدام المنصة', 'Using the platform'), L('مخصصة للاستخدام الرياضي المهني. أنت مسؤول عن دقة البيانات التي تدخلها.', 'Designed for professional sports use. You are responsible for the accuracy of the data you enter.')],
      [L('الحسابات', 'Accounts'), L('حافظ على سرية بيانات الدخول ولا تشارك حسابك مع الآخرين.', 'Keep your credentials confidential and do not share your account.')],
      [L('الاشتراكات والمدفوعات', 'Subscriptions & payments'), L('تتجدد الخطط تلقائيًا ويمكن إلغاؤها قبل تاريخ التجديد.', 'Plans renew automatically and can be cancelled before the renewal date.')]
    ];
  var cards = body.map(function (b) {
    return '<div class="card card-pad" style="margin-bottom:12px"><h3 class="heading-3">' + esc(b[0]) + '</h3><p class="small muted" style="margin-top:6px;line-height:1.75">' + esc(b[1]) + '</p></div>';
  }).join('');
  return '<div class="container-x" style="max-width:840px;padding-top:26px">' + authHeader() +
    '<a class="btn btn-ghost btn-sm" href="#/">' + icon('arrowRight', 14) + t('c.back') + '</a>' +
    '<h1 class="heading-1" style="font-size:38px;margin:16px 0 8px">' + esc(title) + '</h1>' +
    '<p class="muted small" style="margin-bottom:20px">' + L('آخر تحديث: ديسمبر 2026', 'Last updated: December 2026') + '</p>' + cards +
    '<a class="btn btn-secondary" href="#/">' + L('العودة للرئيسية', 'Back to home') + '</a></div>';
}

function notFoundPage() {
  return '<div class="container-x" style="max-width:620px;padding:70px 20px;text-align:center">' +
    '<div style="font-size:70px;font-weight:800;letter-spacing:-.05em;line-height:1" class="gradient-text">404</div>' +
    '<h1 class="heading-2" style="margin-top:8px">' + L('الصفحة غير موجودة', 'Page not found') + '</h1>' +
    '<p class="muted" style="margin-top:8px;font-size:13.5px">' + L('الصفحة التي تبحث عنها غير موجودة أو تم نقلها.', 'The page you are looking for does not exist or has moved.') + '</p>' +
    '<a class="btn btn-primary" href="#/" style="margin-top:20px">' + L('العودة للرئيسية', 'Back to home') + '</a></div>';
}

/* ------------------------- actions ------------------------- */

function download(filename, content, mime) {
  var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
}

function applyTheme() {
  document.documentElement.classList.toggle('light', state.theme === 'light');
  storeSet(THEME_KEY, state.theme);
}

function applyLang() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  storeSet(LANG_KEY, state.lang);
}

function persistSession() {
  if (state.userId) storeSet(SESSION_KEY, state.userId);
  else storeSet(SESSION_KEY, '');
}

function loginAs(email) {
  var user = state.db.users.filter(function (u) { return u.email.toLowerCase() === String(email).toLowerCase(); })[0];
  if (!user) return false;
  if (user.status === 'suspended') { toast(L('هذا الحساب موقوف.', 'This account is suspended.'), 'error'); return false; }
  state.userId = user.id;
  persistSession();
  state.query = '';
  state.athleteId = null;
  location.hash = '#/app';
  render();
  toast(L('مرحبًا ' + (user.nameAr || user.name), 'Welcome ' + user.name));
  return true;
}

function openBookingModal(expertId) {
  var ex = byId(state.db.experts, expertId) || state.db.experts[0];
  var slots = ex.availability.map(function (s) { return '<option value="' + s + '">' + s + '</option>'; }).join('');
  openModal({
    title: L('حجز جلسة مع ', 'Book a session with ') + (state.lang === 'ar' ? ex.nameAr : ex.name),
    body: '<form data-form="book-expert" id="book-form">' +
      '<input type="hidden" name="expertId" value="' + ex.id + '">' +
      '<div class="row" style="gap:10px;margin-bottom:14px">' + avatarHtml(ex.name, 'avatar-lg') + '<div><div style="font-weight:650">' + esc(state.lang === 'ar' ? ex.specialtyAr : ex.specialty) + '</div><div class="small muted">' + money(ex.price) + ' · ' + L('45 دقيقة', '45 minutes') + '</div></div></div>' +
      '<div class="form-grid">' +
      '<label class="field"><span class="label">' + L('التاريخ', 'Date') + '</span><input class="input" type="date" name="date" value="' + new Date(daysFromNow(2)).toISOString().slice(0, 10) + '" required></label>' +
      '<label class="field"><span class="label">' + L('الوقت', 'Time') + '</span><select class="select" name="time">' + slots + '</select></label>' +
      '</div>' +
      '<label class="field"><span class="label">' + L('ملاحظات', 'Notes') + '</span><textarea class="textarea" name="notes" placeholder="' + esc(L('ما الذي تريد العمل عليه؟', 'What would you like to work on?')) + '"></textarea></label>' +
      '<div class="notice">' + icon('card', 14) + '<div>' + L('يشمل السعر الجلسة والملخص المكتوب بعدها.', 'The price includes the session and a written summary afterwards.') + '</div></div>' +
      '<button type="submit" class="hidden">submit</button></form>',
    foot: '<button class="btn btn-secondary" data-action="modal-close">' + t('c.cancel') + '</button>' +
      '<button class="btn btn-primary" data-action="submit-book-form">' + icon('calendar', 14) + L('تأكيد الحجز', 'Confirm booking') + '</button>'
  });
}

function openMeasurementModal(athleteId) {
  var fields = METRICS.map(function (m) {
    return '<label class="field"><span class="label">' + esc(metricLabel(m)) + '</span><input class="input" type="number" min="0" max="100" step="0.1" name="' + m.key + '" value="75" required></label>';
  }).join('');
  openModal({
    title: L('قياس جديد', 'New measurement'),
    body: '<form data-form="add-measurement" id="measure-form"><input type="hidden" name="athleteId" value="' + athleteId + '">' +
      '<div class="form-grid">' + fields + '</div>' +
      '<div class="form-grid"><label class="field"><span class="label">' + L('مصدر البيانات', 'Source') + '</span><select class="select" name="source"><option value="manual">' + L('إدخال يدوي', 'Manual') + '</option><option value="wearable">' + L('جهاز', 'Wearable') + '</option></select></label>' +
      '<label class="field"><span class="label">' + L('نبض الراحة', 'Resting HR') + '</span><input class="input" type="number" name="restingHr" value="58"></label></div>' +
      '<button type="submit" class="hidden">submit</button></form>',
    foot: '<button class="btn btn-secondary" data-action="modal-close">' + t('c.cancel') + '</button>' +
      '<button class="btn btn-primary" data-action="submit-measurement-form">' + icon('check', 14) + t('c.save') + '</button>'
  });
}

function openUploadModal(user) {
  var athlete = myAthlete(user) || pickAthlete(user);
  var options = state.db.athletes.map(function (a) {
    return '<option value="' + a.id + '"' + (athlete && a.id === athlete.id ? ' selected' : '') + '>' + esc(state.lang === 'ar' ? a.nameAr : a.name) + '</option>';
  }).join('');
  openModal({
    title: L('رفع فيديو للتحليل', 'Upload video for analysis'),
    body: '<form data-form="upload-video" id="upload-form">' +
      '<label class="field"><span class="label">' + L('عنوان المقطع', 'Clip title') + '</span><input class="input" name="title" required placeholder="' + esc(L('تسارع العدو — 10 أمتار', 'Sprint acceleration — 10m')) + '"></label>' +
      '<div class="form-grid"><label class="field"><span class="label">' + L('الرياضي', 'Athlete') + '</span><select class="select" name="athleteId">' + options + '</select></label>' +
      '<label class="field"><span class="label">' + L('التمرين', 'Exercise') + '</span><input class="input" name="exercise" value="Sprint acceleration"></label>' +
      '<label class="field"><span class="label">' + L('زاوية التصوير', 'Camera angle') + '</span><select class="select" name="angle"><option>' + L('تصوير جانبي', 'Side view') + '</option><option>' + L('أمامي', 'Front view') + '</option><option>' + L('من الأعلى', 'Overhead') + '</option></select></label>' +
      '<label class="field"><span class="label">' + L('المدة (ثانية)', 'Duration (s)') + '</span><input class="input" type="number" name="duration" value="12" min="3" max="180"></label></div>' +
      '<div class="notice" style="margin-bottom:14px">' + icon('cloudOff', 14) + '<div>' + L('تتم معالجة الفيديو على جهازك ولن يغادر مساحة عملك.', 'Video is processed on your device and stays inside your workspace.') + '</div></div>' +
      '<button type="submit" class="hidden">submit</button></form>',
    foot: '<button class="btn btn-secondary" data-action="modal-close">' + t('c.cancel') + '</button>' +
      '<button class="btn btn-primary" data-action="submit-upload-form">' + icon('upload', 14) + L('إنشاء الفيديو', 'Create video') + '</button>'
  });
}

function openScheduleModal() {
  var options = state.db.athletes.map(function (a) {
    return '<option value="' + a.id + '">' + esc(state.lang === 'ar' ? a.nameAr : a.name) + '</option>';
  }).join('');
  openModal({
    title: L('جدولة جلسة', 'Schedule a session'),
    body: '<form data-form="schedule-session" id="session-form">' +
      '<label class="field"><span class="label">' + L('عنوان الجلسة', 'Session title') + '</span><input class="input" name="title" required value="' + esc(L('جلسة قوة', 'Strength session')) + '"></label>' +
      '<div class="form-grid"><label class="field"><span class="label">' + L('الرياضي', 'Athlete') + '</span><select class="select" name="athleteId">' + options + '</select></label>' +
      '<label class="field"><span class="label">' + L('التاريخ', 'Date') + '</span><input class="input" type="date" name="date" value="' + new Date(daysFromNow(1)).toISOString().slice(0, 10) + '" required></label>' +
      '<label class="field"><span class="label">' + L('الوقت', 'Time') + '</span><input class="input" type="time" name="time" value="09:30" required></label>' +
      '<label class="field"><span class="label">' + L('المدة (دقيقة)', 'Duration (min)') + '</span><input class="input" type="number" name="duration" value="60" min="15" max="180"></label>' +
      '<label class="field"><span class="label">' + L('الشدة', 'Intensity') + '</span><select class="select" name="intensity"><option value="low">' + L('منخفضة', 'Low') + '</option><option value="moderate" selected>' + L('متوسطة', 'Moderate') + '</option><option value="high">' + L('مرتفعة', 'High') + '</option></select></label>' +
      '<label class="field"><span class="label">' + L('المكان', 'Location') + '</span><input class="input" name="location" value="ASC Performance Lab"></label></div>' +
      '<button type="submit" class="hidden">submit</button></form>',
    foot: '<button class="btn btn-secondary" data-action="modal-close">' + t('c.cancel') + '</button>' +
      '<button class="btn btn-primary" data-action="submit-session-form">' + icon('check', 14) + t('c.save') + '</button>'
  });
}

function submitFormById(id) {
  var form = document.getElementById(id);
  if (!form) return;
  if (typeof form.requestSubmit === 'function') form.requestSubmit();
  else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
}

function handleSubmit(e) {
  var form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  var kind = form.getAttribute('data-form');
  var data = {};
  Array.prototype.forEach.call(form.elements, function (el) {
    if (!el.name) return;
    data[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  });

  if (kind === 'login') {
    var found = state.db.users.filter(function (u) { return u.email.toLowerCase() === data.email.trim().toLowerCase(); })[0];
    var err = document.getElementById('auth-error');
    if (!found || found.password !== data.password) {
      if (err) err.textContent = L('البريد الإلكتروني أو كلمة المرور غير صحيحة.', 'Incorrect email or password.');
      return;
    }
    if (found.status === 'suspended') {
      if (err) err.textContent = L('هذا الحساب موقوف.', 'This account is suspended.');
      return;
    }
    state.userId = found.id;
    persistSession();
    location.hash = '#/app';
    render();
    toast(L('مرحبًا ' + (found.nameAr || found.name), 'Welcome ' + found.name));
    return;
  }

  if (kind === 'register') {
    var err2 = document.getElementById('auth-error');
    if (data.password !== data.confirm) {
      if (err2) err2.textContent = L('كلمتا المرور غير متطابقتين.', 'Passwords do not match.');
      return;
    }
    if (data.password.length < 8) {
      if (err2) err2.textContent = L('كلمة المرور يجب أن تكون 8 أحرف على الأقل.', 'Password must be at least 8 characters.');
      return;
    }
    if (state.db.users.some(function (u) { return u.email.toLowerCase() === data.email.trim().toLowerCase(); })) {
      if (err2) err2.textContent = L('هذا البريد مستخدم بالفعل.', 'This email is already registered.');
      return;
    }
    var newUser = {
      id: uid('u'), name: data.name.trim(), nameAr: data.name.trim(), email: data.email.trim(),
      password: data.password, role: data.role, city: data.city, clubId: data.role === 'athlete' || data.role === 'club' ? data.clubId : undefined,
      organization: data.role === 'club' ? (byId(state.db.clubs, data.clubId) || {}).name : '',
      createdAt: new Date().toISOString(), status: 'active', consent: true
    };
    state.db.users.push(newUser);
    if (data.role === 'athlete') {
      state.db.athletes.push({
        id: uid('a'), userId: newUser.id, name: newUser.name, nameAr: newUser.nameAr, age: 22, height: 175, weight: 70,
        sport: 'Football', sportAr: 'كرة القدم', position: 'Midfielder', positionAr: 'وسط ميدان',
        clubId: data.clubId || 'club_asc', coachId: 'u_coach', experience: 3, level: 'amateur', joined: new Date().toISOString(),
        status: 'active', score: 62, readiness: 74, streak: 0, goals: [{ ar: 'تحسين الأداء العام', en: 'Improve overall performance' }], injuries: []
      });
    }
    state.db.notifications.unshift({
      id: uid('n'), type: 'system', title: 'Welcome to SPS', titleAr: 'مرحبًا بك في SPS',
      body: 'Your workspace is ready. Complete your profile to unlock better insights.', bodyAr: 'مساحة عملك جاهزة. أكمل ملفك للحصول على رؤى أفضل.',
      date: new Date().toISOString(), read: false, href: '#/app/settings'
    });
    state.userId = newUser.id;
    persistSession();
    saveDb();
    location.hash = '#/app';
    render();
    toast(L('تم إنشاء الحساب', 'Account created'));
    return;
  }

  if (kind === 'forgot') {
    var err3 = document.getElementById('auth-error');
    var target = state.db.users.filter(function (u) { return u.email.toLowerCase() === data.email.trim().toLowerCase(); })[0];
    if (!target) { if (err3) err3.textContent = L('لا يوجد حساب بهذا البريد.', 'No account found with this email.'); return; }
    if (!/^\d{6}$/.test(String(data.code || '').trim())) { if (err3) err3.textContent = L('رمز التحقق غير صحيح.', 'Invalid verification code.'); return; }
    if (!data.password || data.password.length < 8) { if (err3) err3.textContent = L('كلمة المرور قصيرة.', 'Password is too short.'); return; }
    target.password = data.password;
    saveDb();
    toast(L('تم تحديث كلمة المرور. يمكنك الدخول الآن.', 'Password updated. You can sign in now.'));
    location.hash = '#/login';
    return;
  }

  if (kind === 'ai-send') {
    var text = String(data.text || '').trim();
    if (!text) return;
    sendChat(text);
    return;
  }

  if (kind === 'add-measurement') {
    var values = {};
    METRICS.forEach(function (m) { values[m.key] = Number(data[m.key] || 0); });
    state.db.measurements.push({
      id: uid('m'), athleteId: data.athleteId, date: new Date().toISOString(),
      speed: values.speed, strength: values.strength, endurance: values.endurance, flexibility: values.flexibility,
      agility: values.agility, balance: values.balance, jump: values.jump, reaction: values.reaction,
      heartRate: 180, restingHr: Number(data.restingHr || 58), load: 62, recovery: 72, fatigue: 40, source: data.source
    });
    saveDb();
    closeModal();
    rerender();
    toast(L('تمت إضافة القياس', 'Measurement added'));
    return;
  }

  if (kind === 'book-expert') {
    var expert = byId(state.db.experts, data.expertId);
    var user = currentUser();
    state.db.bookings.push({
      id: uid('b'), expertId: data.expertId, clientName: user.name, clientNameAr: user.nameAr || user.name,
      clientUserId: user.id, date: new Date(data.date + 'T' + data.time + ':00').toISOString(), time: data.time,
      duration: 45, price: expert ? expert.price : 3500, commission: state.db.settings.commission,
      status: 'pending', notes: data.notes || ''
    });
    state.db.notifications.unshift({
      id: uid('n'), type: 'booking', title: 'Booking requested', titleAr: 'طلب حجز جديد',
      body: (expert ? (state.lang === 'ar' ? expert.nameAr : expert.name) : '') + ' · ' + data.date + ' ' + data.time,
      bodyAr: (expert ? (state.lang === 'ar' ? expert.nameAr : expert.name) : '') + ' · ' + data.date + ' ' + data.time,
      date: new Date().toISOString(), read: false, href: '#/app/bookings'
    });
    saveDb();
    closeModal();
    rerender();
    toast(L('تم إرسال طلب الحجز', 'Booking request sent'));
    return;
  }

  if (kind === 'schedule-session') {
    var user2 = currentUser();
    state.db.sessions.push({
      id: uid('s'), athleteIds: [data.athleteId], coachId: user2.id, title: data.title, titleAr: data.title,
      date: new Date(data.date + 'T' + data.time + ':00').toISOString(), time: data.time, duration: Number(data.duration || 60),
      type: 'Strength', typeAr: 'قوة', intensity: data.intensity, location: data.location || '—', status: 'scheduled'
    });
    saveDb();
    closeModal();
    state.tab.training = 'sessions';
    rerender();
    toast(L('تمت جدولة الجلسة', 'Session scheduled'));
    return;
  }

  if (kind === 'upload-video') {
    var ath = byId(state.db.athletes, data.athleteId) || state.db.athletes[0];
    state.db.videos.unshift({
      id: uid('v'), title: data.title, titleAr: data.title, athleteId: ath.id,
      sport: ath.sport, sportAr: ath.sportAr, exercise: data.exercise, exerciseAr: data.exercise,
      angle: data.angle, angleAr: data.angle, date: new Date().toISOString(), duration: Number(data.duration || 12),
      status: 'pending_model', progress: 0, offset: 0.4, reps: 5, fps: 30, preset: 'sprint',
      findings: [], metrics: []
    });
    saveDb();
    closeModal();
    location.hash = '#/app/video';
    rerender();
    toast(L('تم إنشاء الفيديو — شغّل التحليل', 'Video created — run the analysis'));
    return;
  }

  if (kind === 'profile') {
    var me = currentUser();
    me.name = data.name.trim() || me.name;
    me.nameAr = data.nameAr || me.name;
    me.phone = data.phone;
    me.city = data.city;
    me.organization = data.organization;
    var mine = myAthlete(me);
    if (mine) { mine.name = me.name; mine.nameAr = me.nameAr; }
    saveDb();
    rerender();
    toast(L('تم تحديث الملف', 'Profile updated'));
    return;
  }

  if (kind === 'consent') {
    state.db.consent = { injury: data.injury, research: data.research, wearables: data.wearables, marketing: data.marketing };
    saveDb();
    toast(L('تم حفظ تفضيلات الخصوصية', 'Privacy preferences saved'));
    return;
  }

  if (kind === 'preferences') {
    state.lang = data.lang === 'en' ? 'en' : 'ar';
    state.theme = data.theme === 'light' ? 'light' : 'dark';
    applyLang();
    applyTheme();
    rerender();
    toast(t('c.saved'));
    return;
  }

  if (kind === 'admin-settings') {
    state.db.settings.commission = clamp(Number(data.commission || 18), 0, 50);
    state.db.settings.adsEnabled = data.adsEnabled;
    state.db.settings.maintenance = data.maintenance;
    state.db.settings.aiMode = data.aiMode;
    saveDb();
    rerender();
    toast(L('تم تحديث إعدادات المنصة', 'Platform settings updated'));
    return;
  }
}

function sendChat(text) {
  var user = currentUser();
  var thread = byId(state.db.chat, state.chatId) || state.db.chat[0];
  thread.messages.push({ id: uid('msg'), role: 'user', content: text, date: new Date().toISOString() });
  saveDb();
  state.aiThinking = true;
  rerender();
  var input = document.getElementById('ai-input');
  if (input) input.value = '';
  setTimeout(function () {
    var reply = aiReply(text, user);
    thread.messages.push({
      id: uid('msg'), role: 'assistant', content: reply.content, plan: reply.plan || null,
      date: new Date().toISOString()
    });
    state.aiThinking = false;
    saveDb();
    rerender();
  }, 850);
}

/* ------------------------- events ------------------------- */

document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-action]');
  if (!el) return;
  var action = el.getAttribute('data-action');
  var user = currentUser();

  if (action === 'modal-close') {
    if (el.classList.contains('modal-backdrop') && e.target !== el) return;
    closeModal();
    return;
  }
  if (action === 'theme') {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    applyTheme();
    rerender();
    return;
  }
  if (action === 'lang') {
    state.lang = state.lang === 'ar' ? 'en' : 'ar';
    applyLang();
    rerender();
    return;
  }
  if (action === 'nav-toggle') {
    state.sidebarOpen = !state.sidebarOpen;
    var sidebar = document.getElementById('sidebar');
    var scrim = document.getElementById('scrim');
    if (sidebar) sidebar.classList.toggle('open', !!state.sidebarOpen);
    if (scrim) scrim.classList.toggle('show', !!state.sidebarOpen);
    return;
  }
  if (action === 'scroll-to') {
    var target = document.getElementById(el.getAttribute('data-target'));
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (action === 'logout') {
    state.userId = null;
    persistSession();
    closeModal();
    location.hash = '#/';
    render();
    toast(L('تم تسجيل الخروج', 'Logged out'));
    return;
  }
  if (action === 'quick-login') {
    loginAs(el.getAttribute('data-email'));
    return;
  }
  if (!user) return;

  if (action === 'add-measurement') {
    openMeasurementModal(el.getAttribute('data-athlete'));
    return;
  }
  if (action === 'upload-video') {
    openUploadModal(user);
    return;
  }
  if (action === 'schedule-session') {
    openScheduleModal();
    return;
  }
  if (action === 'submit-book-form') { submitFormById('book-form'); return; }
  if (action === 'submit-measurement-form') { submitFormById('measure-form'); return; }
  if (action === 'submit-upload-form') { submitFormById('upload-form'); return; }
  if (action === 'submit-session-form') { submitFormById('session-form'); return; }

  if (action === 'run-analysis') {
    runAnalysis(el.getAttribute('data-video'));
    return;
  }
  if (action === 'filter-athletes') {
    state.filters.athletes = el.getAttribute('data-value');
    rerender(false);
    return;
  }
  if (action === 'filter-videos') {
    state.filters.videos = el.getAttribute('data-value');
    rerender(false);
    return;
  }
  if (action === 'filter-exercises') {
    state.filters.exercises = el.getAttribute('data-value');
    rerender(false);
    return;
  }
  if (action === 'filter-reports') {
    state.filters.reports = el.getAttribute('data-value');
    rerender(false);
    return;
  }
  if (action === 'tab') {
    state.tab[el.getAttribute('data-scope')] = el.getAttribute('data-value');
    rerender(false);
    return;
  }
  if (action === 'complete-session') {
    var session = byId(state.db.sessions, el.getAttribute('data-session'));
    if (session) {
      session.status = 'completed';
      state.db.notifications.unshift({
        id: uid('n'), type: 'training', title: 'Session completed', titleAr: 'اكتملت الجلسة',
        body: (state.lang === 'ar' ? session.titleAr : session.title) + ' logged.', bodyAr: 'تم تسجيل ' + session.titleAr + '.',
        date: new Date().toISOString(), read: false, href: '#/app/training'
      });
      saveDb();
      rerender();
      toast(L('تم إكمال الجلسة', 'Session completed'));
    }
    return;
  }
  if (action === 'book-expert') {
    openBookingModal(el.getAttribute('data-expert') || 'e1');
    return;
  }
  if (action === 'confirm-booking' || action === 'cancel-booking' || action === 'complete-booking') {
    var booking = byId(state.db.bookings, el.getAttribute('data-booking'));
    if (!booking) return;
    booking.status = action === 'confirm-booking' ? 'confirmed' : action === 'complete-booking' ? 'completed' : 'cancelled';
    saveDb();
    rerender();
    toast(L('تم تحديث الحجز', 'Booking updated'));
    return;
  }
  if (action === 'choose-plan') {
    state.db.subscription.plan = el.getAttribute('data-plan');
    state.db.subscription.status = 'active';
    state.db.subscription.renews = daysFromNow(30);
    var chosen = PLANS.filter(function (p) { return p.id === el.getAttribute('data-plan'); })[0];
    state.db.invoices.unshift({
      id: uid('inv'), date: new Date().toISOString(), description: (chosen ? chosen.name : '') + ' plan',
      descriptionAr: 'خطة ' + (chosen ? chosen.ar : ''), amount: chosen ? chosen.price : 0, status: 'paid', method: 'Card', type: 'subscription'
    });
    saveDb();
    rerender();
    toast(L('تم تحديث الخطة', 'Plan updated'));
    return;
  }
  if (action === 'pay-invoice') {
    var invoice = byId(state.db.invoices, el.getAttribute('data-invoice'));
    if (invoice) { invoice.status = 'paid'; saveDb(); rerender(); toast(L('تم تسجيل الدفع', 'Payment recorded')); }
    return;
  }
  if (action === 'mark-all-read') {
    state.db.notifications.forEach(function (n) { n.read = true; });
    saveDb();
    rerender();
    toast(L('تم تعليم الكل كمقروء', 'All marked as read'));
    return;
  }
  if (action === 'open-notification') {
    var nid = el.getAttribute('data-id');
    var note = byId(state.db.notifications, nid);
    if (note) { note.read = true; saveDb(); }
    var href = el.getAttribute('data-href') || '#/app';
    if (href.indexOf('#/') === 0) {
      if (location.hash === href) rerender(); else location.hash = href;
    }
    return;
  }
  if (action === 'toggle-user') {
    var target = byId(state.db.users, el.getAttribute('data-user'));
    if (target && target.id !== user.id) {
      target.status = target.status === 'active' ? 'suspended' : 'active';
      state.db.logs.unshift({
        id: uid('l'), user: user.name, action: (target.status === 'active' ? 'Activated ' : 'Suspended ') + target.name,
        actionAr: (target.status === 'active' ? 'تفعيل ' : 'إيقاف ') + target.name, target: 'Users',
        date: new Date().toISOString(), severity: 'warning'
      });
      saveDb();
      rerender();
      toast(L('تم تحديث حالة المستخدم', 'User status updated'));
    }
    return;
  }
  if (action === 'resolve-ticket') {
    var ticket = byId(state.db.tickets, el.getAttribute('data-ticket'));
    if (ticket) { ticket.status = 'resolved'; saveDb(); rerender(); toast(L('تم حل التذكرة', 'Ticket resolved')); }
    return;
  }
  if (action === 'request-dataset') {
    var ds = byId(state.db.datasets, el.getAttribute('data-dataset'));
    if (ds) {
      ds.access = 'pending';
      state.db.notifications.unshift({
        id: uid('n'), type: 'system', title: 'Dataset request sent', titleAr: 'تم إرسال طلب البيانات',
        body: (state.lang === 'ar' ? ds.nameAr : ds.name), bodyAr: (state.lang === 'ar' ? ds.nameAr : ds.name),
        date: new Date().toISOString(), read: false, href: '#/app/research'
      });
      saveDb();
      rerender();
      toast(L('تم إرسال طلب الوصول', 'Access request sent'));
    }
    return;
  }
  if (action === 'apply-plan') {
    toast(L('تم تعيين البرنامج للفريق', 'Programme assigned to squad'));
    return;
  }
  if (action === 'new-chat' || action === 'open-chat') {
    if (action === 'new-chat') {
      var th = { id: uid('th'), title: 'New chat', titleAr: 'محادثة جديدة', createdAt: new Date().toISOString(), messages: [] };
      state.db.chat.unshift(th);
      state.chatId = th.id;
    } else {
      state.chatId = el.getAttribute('data-chat');
    }
    saveDb();
    rerender();
    return;
  }
  if (action === 'ai-suggest') {
    sendChat(el.getAttribute('data-text'));
    return;
  }
  if (action === 'export-measurements') {
    var athlete = byId(state.db.athletes, el.getAttribute('data-athlete'));
    var rows = measurementsFor(el.getAttribute('data-athlete')).map(function (m) {
      return [m.date, m.speed, m.strength, m.endurance, m.flexibility, m.agility, m.balance, m.jump, m.source].join(',');
    });
    download('sps-measurements-' + (athlete ? athlete.id : 'export') + '.csv',
      'date,speed,strength,endurance,flexibility,agility,balance,jump,source\n' + rows.join('\n'), 'text/csv;charset=utf-8');
    toast(L('تم تصدير CSV', 'CSV exported'));
    return;
  }
  if (action === 'export-report') {
    var r = byId(state.db.reports, el.getAttribute('data-report'));
    if (!r) return;
    var athlete = byId(state.db.athletes, r.athleteId);
    var html = '<!doctype html><html dir="' + (state.lang === 'ar' ? 'rtl' : 'ltr') + '" lang="' + state.lang + '"><head><meta charset="utf-8"><title>' + esc(r.title) + '</title>' +
      '<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;color:#0b1220;line-height:1.6}h1{font-size:24px}small{color:#64748b}li{margin-bottom:8px}</style></head><body>' +
      '<h1>' + esc(state.lang === 'ar' ? r.titleAr : r.title) + '</h1><small>SPS · ' + esc(r.author) + ' · ' + fmtDate(r.date) + '</small>' +
      '<p>' + esc(state.lang === 'ar' ? r.summaryAr : r.summary) + '</p><h2>' + L('النتائج', 'Findings') + '</h2><ul>' +
      r.points.map(function (p) { return '<li>' + esc(state.lang === 'ar' ? p.ar : p.en) + '</li>'; }).join('') + '</ul>' +
      '<p><b>' + L('النتيجة', 'Score') + ':</b> ' + r.score + '/100</p>' +
      '<p><small>' + (athlete ? esc(state.lang === 'ar' ? athlete.nameAr : athlete.name) : '') + '</small></p></body></html>';
    download('sps-report-' + r.id + '.html', html, 'text/html;charset=utf-8');
    toast(L('تم تصدير التقرير', 'Report exported'));
    return;
  }
  if (action === 'print') { window.print(); return; }
  if (action === 'export-json') {
    download('sps-data.json', JSON.stringify(state.db, null, 2), 'application/json');
    toast(L('تم تصدير البيانات', 'Data exported'));
    return;
  }
  if (action === 'restore-defaults') {
    openModal({
      title: L('استعادة الإعدادات الافتراضية', 'Restore defaults'),
      body: '<p class="small muted" style="line-height:1.7">' + L('ستُستعاد الإعدادات الافتراضية لمساحة العمل مع الاحتفاظ ببياناتك. هل تريد المتابعة؟', 'Workspace settings will be restored to their defaults while your data is kept. Continue?') + '</p>',
      foot: '<button class="btn btn-secondary" data-action="modal-close">' + t('c.cancel') + '</button>' +
        '<button class="btn btn-danger" data-action="confirm-reset">' + icon('refresh', 14) + t('c.reset') + '</button>'
    });
    return;
  }
  if (action === 'confirm-reset') {
    state.db = buildSeed();
    saveDb();
    state.userId = null;
    persistSession();
    state.chatId = state.db.chat[0].id;
    closeModal();
    location.hash = '#/';
    render();
    toast(L('تمت استعادة الإعدادات الافتراضية', 'Defaults restored'));
    return;
  }
});

document.addEventListener('submit', handleSubmit);

document.addEventListener('change', function (e) {
  var picker = e.target.closest('#athlete-picker');
  if (picker) {
    state.athleteId = picker.value;
    rerender();
  }
});

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') closeModal();
  if (e.key === 'Enter' && e.target && e.target.id === 'global-search') {
    var user = currentUser();
    if (!user) return;
    state.query = e.target.value;
    if (['coach', 'club', 'admin'].indexOf(user.role) !== -1) {
      if (routePath().indexOf('/app/athletes') === 0) rerender();
      else location.hash = '#/app/athletes';
    } else if (user.role === 'athlete') {
      location.hash = '#/app';
    }
  }
});

/* ------------------------- after render & boot ------------------------- */

function afterRender() {
  if (state.job && (!location.hash || location.hash.indexOf(state.job.videoId) === -1)) {
    clearInterval(state.job.timer);
    state.job = null;
  }
  if (document.getElementById('pose-canvas')) initStage();
  else stopStage();
  var log = document.getElementById('chat-log');
  if (log) log.scrollTop = log.scrollHeight;
  var input = document.getElementById('ai-input');
  if (input) input.focus({ preventScroll: true });
}

var baseRender = render;
render = function () {
  baseRender();
  afterRender();
};

function init() {
  state.lang = storeGet(LANG_KEY) === 'en' ? 'en' : 'ar';
  state.theme = storeGet(THEME_KEY) === 'light' ? 'light' : 'dark';
  applyLang();
  applyTheme();
  state.db = loadDb();
  state.userId = storeGet(SESSION_KEY) || null;
  if (state.userId && !currentUser()) state.userId = null;
  state.chatId = state.db.chat[0] ? state.db.chat[0].id : null;

  window.addEventListener('hashchange', function () {
    state.sidebarOpen = false;
    state.query = '';
    closeModal();
    render();
    window.scrollTo(0, 0);
  });
  render();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
