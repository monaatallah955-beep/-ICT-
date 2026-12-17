import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
export const VIDEO_UPLOADS_DIR = path.join(DATA_DIR, 'videos');
for (const dir of [DATA_DIR, UPLOADS_DIR, VIDEO_UPLOADS_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const DB_PATH = path.join(DATA_DIR, 'baseera.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export type GradeLevel = 'prep1' | 'prep2';

export interface HomeIntroSlide {
  title: string;
  subtitle: string;
}

export interface HomeContentSettings {
  hero_kicker: string;
  hero_title: string;
  hero_subtitle: string;
  hero_primary_cta: string;
  hero_secondary_cta: string;
  intro_video_label: string;
  intro_video_url: string;
  intro_video_image_url: string;
  intro_slides: HomeIntroSlide[];
  metric_1_label: string;
  metric_2_label: string;
  metric_3_label: string;
  metric_4_label: string;
  show_metrics: boolean;
  courses_section_title: string;
  courses_section_subtitle: string;
  courses_section_cta: string;
  course_card_cta: string;
  visitors_section_title: string;
  visitors_section_subtitle: string;
  show_visitors_section: boolean;
  footer_tagline: string;
}

export type BackgroundTheme = 'ict-network' | 'binary-matrix' | 'cyber-waves' | 'aurora-mesh';
export type BackgroundSpeed = 'slow' | 'normal' | 'fast';
export type CardTransparency = 'high' | 'medium' | 'solid';

export interface PlatformDesignSettings {
  bg_enabled: boolean;
  bg_theme: BackgroundTheme;
  bg_speed: BackgroundSpeed;
  bg_primary_color: string;
  bg_secondary_color: string;
  card_transparency: CardTransparency;
  support_enabled: boolean;
  support_title: string;
  support_note: string;
  support_phone: string;
  support_email: string;
}

export interface LeaderboardSettings {
  enabled: boolean;
  title_ar: string;
  subtitle_ar: string;
  max_entries: number;
  points_per_video: number;
  points_per_quiz_correct: number;
  points_per_quiz_pass: number;
}

export interface SeedQuizQuestion {
  question_ar: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation_ar: string;
}

export const DEFAULT_HOME_CONTENT: HomeContentSettings = {
  hero_kicker: 'منصة ICT ببساطة للمرحلة الإعدادية · الصف الأول والثاني الإعدادي',
  hero_title: 'تكنولوجيا المعلومات والاتصالات للمرحلة الإعدادية ببساطة ووضوح',
  hero_subtitle:
    'صفحة دروس مستقلة للصف الأول الإعدادي وصفحة مستقلة للصف الثاني الإعدادي، مع فيديوهات شرح مبسطة، واختبار تفاعلي فوري بعد كل فيديو لقياس الفهم وتثبيت المعلومة.',
  hero_primary_cta: 'دخول الطالب والمعلم',
  hero_secondary_cta: 'استعراض وحدات المنهج',
  intro_video_label: 'الفيديو التعريفي — ICT ببساطة للمرحلة الإعدادية',
  intro_video_url: '',
  intro_video_image_url: '/src/assets/images/hero_ict_banner_1797497612782.jpg',
  intro_slides: [
    {
      title: 'أهلاً بك في منصة ICT ببساطة للمرحلة الإعدادية',
      subtitle: 'منصة تكنولوجيا المعلومات والاتصالات مشروحة ببساطة لطلاب الصف الأول والثاني الإعدادي'
    },
    {
      title: 'الصف الأول الإعدادي — الأنظمة والشبكات والحوسبة السحابية',
      subtitle: 'دروس مرئية منظمة لأولى إعدادي مع ملخصات PDF جاهزة للتنزيل'
    },
    {
      title: 'الصف الثاني الإعدادي — الويب والذكاء الاصطناعي والأمن السيبراني',
      subtitle: 'تعلّم HTML و CSS والخوارزميات وحماية البيانات بخطوات سهلة وواضحة'
    },
    {
      title: 'اختبار تفاعلي بعد استماع كل فيديو',
      subtitle: 'استمع للشرح كاملاً، ثم حل الاختبار فوراً وتصدّر لوحة المتفوقين في صفك'
    }
  ],
  metric_1_label: 'وحدات المنهج التفاعلية',
  metric_2_label: 'دروس الفيديو + الاختبارات',
  metric_3_label: 'الطلاب المسجلون',
  metric_4_label: 'مشاهدات الفيديو التعريفي',
  show_metrics: true,
  courses_section_title: 'وحدات ICT للمرحلة الإعدادية',
  courses_section_subtitle: 'منهج منفصل ومخصص لطلاب الصف الأول الإعدادي وطلاب الصف الثاني الإعدادي',
  courses_section_cta: 'الدخول لصفحة الدروس',
  course_card_cta: 'افتح الوحدة',
  visitors_section_title: 'الطلاب المسجلون',
  visitors_section_subtitle: '',
  show_visitors_section: false,
  footer_tagline: 'ICT ببساطة للمرحلة الإعدادية — منصة تكنولوجيا المعلومات والاتصالات'
};

export const DEFAULT_PLATFORM_DESIGN: PlatformDesignSettings = {
  bg_enabled: true,
  bg_theme: 'ict-network',
  bg_speed: 'normal',
  bg_primary_color: '#2563EB',
  bg_secondary_color: '#0D9488',
  card_transparency: 'high',
  support_enabled: true,
  support_title: 'الدعم الفني ومساعدة الطلاب',
  support_note: 'للمساعدة في الدخول للصف الدراسي أو تشغيل الفيديوهات والاختبارات، تواصل معنا يومياً.',
  support_phone: '+20 10 0000 0000',
  support_email: 'support@ict-besata.edu'
};

export const DEFAULT_LEADERBOARD_SETTINGS: LeaderboardSettings = {
  enabled: true,
  title_ar: 'لوحة المتصدرين ومستويات الطلاب',
  subtitle_ar: 'ترتيب طلاب صفك حسب الدروس المشاهدة ونتائج اختبارات ما بعد الفيديو',
  max_entries: 10,
  points_per_video: 10,
  points_per_quiz_correct: 5,
  points_per_quiz_pass: 10
};

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHash] = parts;
  const candidate = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(originalHash, 'hex'), Buffer.from(candidate, 'hex'));
}

export function computeAutoLearnerLevel(progressPct: number): string {
  if (progressPct >= 80) return 'خبير ICT';
  if (progressPct >= 55) return 'متقدم';
  if (progressPct >= 30) return 'متوسط';
  return 'مبتدئ';
}

function ensureColumn(tableName: string, columnName: string, definitionSql: string) {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definitionSql};`);
  }
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      username TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('learner', 'teacher')),
      grade_level TEXT NOT NULL DEFAULT 'prep1',
      bonus_points INTEGER NOT NULL DEFAULT 0,
      custom_level TEXT NOT NULL DEFAULT '',
      show_on_leaderboard INTEGER NOT NULL DEFAULT 1,
      progress_override INTEGER DEFAULT NULL,
      is_seed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      app_name TEXT NOT NULL,
      title_ar TEXT NOT NULL,
      summary_ar TEXT NOT NULL,
      instructor_ar TEXT NOT NULL,
      grade_level TEXT NOT NULL DEFAULT 'prep1',
      accent_hex TEXT NOT NULL,
      image_url TEXT NOT NULL,
      pdf_title_ar TEXT NOT NULL,
      pdf_summary_ar TEXT NOT NULL,
      pdf_sections_json TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 1,
      is_visible INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      slug TEXT NOT NULL,
      title_ar TEXT NOT NULL,
      description_ar TEXT NOT NULL,
      duration_sec INTEGER NOT NULL,
      video_url TEXT DEFAULT '',
      key_points_json TEXT NOT NULL,
      view_count INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS video_quizzes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      question_ar TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_index INTEGER NOT NULL DEFAULT 0,
      explanation_ar TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      video_id INTEGER NOT NULL,
      answers_json TEXT NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      total_questions INTEGER NOT NULL DEFAULT 0,
      passed INTEGER NOT NULL DEFAULT 0,
      submitted_at TEXT NOT NULL,
      UNIQUE(user_id, video_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS video_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      video_id INTEGER NOT NULL,
      watched INTEGER NOT NULL DEFAULT 1,
      watched_seconds INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, video_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      course_slug TEXT NOT NULL,
      title TEXT NOT NULL,
      notes TEXT NOT NULL,
      file_name TEXT NOT NULL,
      stored_file TEXT NOT NULL,
      file_size INTEGER NOT NULL DEFAULT 0,
      mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
      review_status TEXT NOT NULL DEFAULT 'pending',
      stars INTEGER NOT NULL DEFAULT 0,
      teacher_feedback TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS teacher_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      course_slug TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      teacher_reply TEXT,
      status TEXT NOT NULL DEFAULT 'sent',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS visitors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visitor_name TEXT NOT NULL,
      user_id INTEGER,
      visited_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS platform_stats (
      key TEXT PRIMARY KEY,
      value INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS site_content (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  ensureColumn('users', 'grade_level', "TEXT NOT NULL DEFAULT 'prep1'");
  ensureColumn('users', 'bonus_points', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('users', 'custom_level', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('users', 'show_on_leaderboard', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn('users', 'progress_override', 'INTEGER DEFAULT NULL');
  ensureColumn('users', 'is_seed', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('courses', 'grade_level', "TEXT NOT NULL DEFAULT 'prep1'");
  ensureColumn('courses', 'sort_order', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn('courses', 'is_visible', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn('videos', 'slug', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('videos', 'video_url', "TEXT DEFAULT ''");
  ensureColumn('video_progress', 'watched_seconds', 'INTEGER NOT NULL DEFAULT 0');

  seedInitialData();
  migrateToIctPrepIfNeeded();
}

export function getHomeContent(): HomeContentSettings {
  const row = db
    .prepare("SELECT value FROM site_content WHERE key = 'home_content'")
    .get() as { value: string } | undefined;
  if (!row) {
    return DEFAULT_HOME_CONTENT;
  }
  try {
    const parsed = JSON.parse(row.value) as Partial<HomeContentSettings>;
    return {
      ...DEFAULT_HOME_CONTENT,
      ...parsed,
      intro_slides:
        Array.isArray(parsed.intro_slides) && parsed.intro_slides.length > 0
          ? parsed.intro_slides
          : DEFAULT_HOME_CONTENT.intro_slides
    };
  } catch {
    return DEFAULT_HOME_CONTENT;
  }
}

export function saveHomeContent(content: HomeContentSettings): void {
  db.prepare(`
    INSERT INTO site_content (key, value)
    VALUES ('home_content', ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(JSON.stringify(content));
}

export function getPlatformDesign(): PlatformDesignSettings {
  const row = db
    .prepare("SELECT value FROM site_content WHERE key = 'platform_design'")
    .get() as { value: string } | undefined;
  if (!row) {
    return DEFAULT_PLATFORM_DESIGN;
  }
  try {
    const parsed = JSON.parse(row.value) as Partial<PlatformDesignSettings>;
    const validThemes: BackgroundTheme[] = ['ict-network', 'binary-matrix', 'cyber-waves', 'aurora-mesh'];
    return {
      ...DEFAULT_PLATFORM_DESIGN,
      ...parsed,
      bg_theme: validThemes.includes(parsed.bg_theme as BackgroundTheme)
        ? (parsed.bg_theme as BackgroundTheme)
        : DEFAULT_PLATFORM_DESIGN.bg_theme
    };
  } catch {
    return DEFAULT_PLATFORM_DESIGN;
  }
}

export function savePlatformDesign(design: PlatformDesignSettings): void {
  db.prepare(`
    INSERT INTO site_content (key, value)
    VALUES ('platform_design', ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(JSON.stringify(design));
}

export function getLeaderboardSettings(): LeaderboardSettings {
  const row = db
    .prepare("SELECT value FROM site_content WHERE key = 'leaderboard_settings'")
    .get() as { value: string } | undefined;
  if (!row) {
    return DEFAULT_LEADERBOARD_SETTINGS;
  }
  try {
    const parsed = JSON.parse(row.value) as Partial<LeaderboardSettings>;
    return {
      ...DEFAULT_LEADERBOARD_SETTINGS,
      ...parsed
    };
  } catch {
    return DEFAULT_LEADERBOARD_SETTINGS;
  }
}

export function saveLeaderboardSettings(settings: LeaderboardSettings): void {
  db.prepare(`
    INSERT INTO site_content (key, value)
    VALUES ('leaderboard_settings', ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(JSON.stringify(settings));
}

export const ICT_COURSES_DATA: Array<{
  slug: string;
  app_name: string;
  title_ar: string;
  summary_ar: string;
  instructor_ar: string;
  grade_level: GradeLevel;
  accent_hex: string;
  image_url: string;
  pdf_title_ar: string;
  pdf_summary_ar: string;
  pdf_sections: Array<{ heading: string; body: string; prompt: string }>;
  videos: Array<{
    slug: string;
    title_ar: string;
    description_ar: string;
    duration_sec: number;
    key_points: string[];
    view_count: number;
    quizzes: SeedQuizQuestion[];
  }>;
}> = [
  {
    slug: 'prep1-ict-basics',
    app_name: 'الصف الأول · المحور 1',
    title_ar: 'الأنظمة الذكية والشبكات والحوسبة السحابية',
    summary_ar:
      'تعلّم مكونات الحاسب الذكي، كيفية اتصال الأجهزة عبر الشبكات المحلية واللاسلكية، وأساسيات التخزين السحابي للصف الأول الإعدادي.',
    instructor_ar: 'أ. معلم ICT ببساطة',
    grade_level: 'prep1',
    accent_hex: '#2563EB',
    image_url: '/src/assets/images/ict_prep1_networks_1797497614172.jpg',
    pdf_title_ar: 'ملخص المحور الأول — أولى إعدادي (PDF)',
    pdf_summary_ar: 'ملخص شامل لمكونات الحاسب والشبكات والحوسبة السحابية مع نقاط المراجعة الأساسية.',
    pdf_sections: [
      {
        heading: '1. الأنظمة الرقمية والعتاد (Hardware)',
        body: 'يقوم المعالج CPU بتنفيذ العمليات الحسابية والمنطقية، بينما تحتفظ ذاكرة RAM بالبيانات المؤقتة أثناء التشغيل.',
        prompt: 'مثال تطبيقي: قارن بين سرعة القراءة في RAM وسرعة القرص الصلب SSD أثناء تشغيل البرامج.'
      },
      {
        heading: '2. شبكات الحاسب والموجه (Router)',
        body: 'تربط الشبكة المحلية LAN الأجهزة داخل المدرسة أو المنزل، بينما يوجّه الـ Router البيانات نحو الإنترنت باستخدام عنوان IP.',
        prompt: 'مثال تطبيقي: حدد الأجهزة المتصلة بشبكة منزلك وكيف تحصل على عنوان IP تلقائياً.'
      },
      {
        heading: '3. الحوسبة السحابية والمشاركة الآمنة',
        body: 'تسمح الخدمات السحابية بحفظ الملفات والوصول إليها من أي جهاز متصل بالإنترنت مع مشاركة العمل الجماعي فورياً.',
        prompt: 'مثال تطبيقي: أنشئ مجلداً سحابياً لمشروع المادة وشاركه بصلاحية القراءة فقط مع زملائك.'
      }
    ],
    videos: [
      {
        slug: 'prep1-smart-systems',
        title_ar: 'الدرس 1: الأنظمة الرقمية الذكية (CPU و RAM)',
        description_ar:
          'شرح مبسط لكيفية عمل وحدة المعالجة المركزية CPU والذاكرة العشوائية RAM ووحدات الإدخال والإخراج داخل الحاسب.',
        duration_sec: 280,
        key_points: [
          'دور وحدة المعالجة المركزية CPU كعقل للحاسب',
          'الفرق بين ذاكرة RAM المؤقتة والتخزين الدائم SSD',
          'دورة معالجة البيانات: إدخال ← معالجة ← إخراج'
        ],
        view_count: 245,
        quizzes: [
          {
            question_ar: 'ما المكوّن المسؤول عن تنفيذ العمليات الحسابية والمنطقية داخل الحاسب؟',
            options: ['وحدة المعالجة المركزية CPU', 'الشاشة Monitor', 'الطابعة Printer', 'لوحة المفاتيح'],
            correct_index: 0,
            explanation_ar: 'وحدة المعالجة المركزية (CPU) هي العقل المدبر الذي ينفذ جميع العمليات الحسابية والمنطقية.'
          },
          {
            question_ar: 'ماذا يحدث للبيانات الموجودة في ذاكرة RAM عند إغلاق جهاز الكمبيوتر؟',
            options: [
              'تبقى محفوظة للأبد',
              'تُفقد وتُمسح لأنها ذاكرة مؤقتة',
              'تنتقل تلقائياً إلى الطابعة',
              'تتحول إلى ملف PDF'
            ],
            correct_index: 1,
            explanation_ar: 'ذاكرة الوصول العشوائي RAM هي ذاكرة متطايرة تفقد محتواها بمجرد انقطاع التيار الكهربائي.'
          },
          {
            question_ar: 'أيٌّ مما يلي يُعد من وحدات الإدخال الأساسية؟',
            options: ['السماعات', 'الطابعة', 'لوحة المفاتيح والفأرة', 'شاشة العرض'],
            correct_index: 2,
            explanation_ar: 'لوحة المفاتيح والفأرة تستخدمان لإدخال البيانات والأوامر إلى الحاسب.'
          }
        ]
      },
      {
        slug: 'prep1-networks-routers',
        title_ar: 'الدرس 2: الشبكات المحلية واللاسلكية وعنوان IP',
        description_ar:
          'تعرّف على الفرق بين الشبكة المحلية LAN والشبكة الواسعة WAN، ووظيفة جهاز التوجيه Router وعنوان IP.',
        duration_sec: 310,
        key_points: [
          'مقارنة بين الشبكة المحلية LAN والشبكة الواسعة WAN',
          'وظيفة جهاز Router والمبدّل Switch في نقل البيانات',
          'مفهوم عنوان IP كعنوان رقمي مميز لكل جهاز'
        ],
        view_count: 198,
        quizzes: [
          {
            question_ar: 'ما اسم الشبكة التي تربط أجهزة معمل المدرسة معاً في مكان واحد محدود؟',
            options: ['الشبكة الواسعة WAN', 'الشبكة المحلية LAN', 'القمر الصناعي', 'الذاكرة السحابية'],
            correct_index: 1,
            explanation_ar: 'الشبكة المحلية LAN تغطي مساحة جغرافية محدودة مثل المعمل أو المدرسة أو المنزل.'
          },
          {
            question_ar: 'ما الجهاز الذي يربط شبكتك المحلية بشبكة الإنترنت العالمية؟',
            options: ['الماسح الضوئي Scanner', 'جهاز التوجيه Router', 'القرص الصلب', 'الميكروفون'],
            correct_index: 1,
            explanation_ar: 'يقوم جهاز التوجيه (Router) بتوجيه حزم البيانات وربط الشبكة المحلية بالإنترنت.'
          },
          {
            question_ar: 'ما أهمية عنوان IP لكل جهاز متصل بالشبكة؟',
            options: [
              'تحديد هوية الجهاز وموقعه لاستقبال البيانات الصحيحة',
              'زيادة سطوع الشاشة',
              'تنظيف لوحة المفاتيح',
              'تغيير لون نظام التشغيل'
            ],
            correct_index: 0,
            explanation_ar: 'يعمل عنوان IP كعنوان تعريفي فريد يضمن وصول البيانات للجهاز المطلوب بدقة.'
          }
        ]
      },
      {
        slug: 'prep1-cloud-computing',
        title_ar: 'الدرس 3: الحوسبة السحابية وتخزين الملفات أونلاين',
        description_ar:
          'كيف تعمل الخدمات السحابية لحفظ ملفاتك الدراسية والعمل الجماعي عليها بأمان من أي جهاز.',
        duration_sec: 265,
        key_points: [
          'مفهوم الحوسبة السحابية وفوائدها للطلاب',
          'أمثلة على التخزين السحابي والمشاركة الجماعية',
          'ضبط صلاحيات المشاركة (عرض فقط / تعديل)'
        ],
        view_count: 174,
        quizzes: [
          {
            question_ar: 'ما الميزة الأساسية لاستخدام التخزين السحابي في المذاكرة والمشاريع؟',
            options: [
              'الوصول إلى الملفات من أي مكان وأي جهاز متصل بالإنترنت',
              'يعمل بدون إنترنت فقط ولا يقبل المشاركة',
              'يحذف الملفات تلقائياً كل ساعة',
              'يتطلب حمل أسطوانات CD دائماً'
            ],
            correct_index: 0,
            explanation_ar: 'التخزين السحابي يتيح لك فتح ملفاتك ومشاركتها وتحديثها من أي جهاز متصل بالإنترنت.'
          },
          {
            question_ar: 'عند مشاركة ملخص PDF مع زميلك لقراءته فقط دون تغييره، ما الصلاحية المناسبة؟',
            options: ['صلاحية المشاهدة / القراءة فقط (View)', 'صلاحية الحذف الكامل', 'إعطاء كلمة مرور حسابك', 'صلاحية المالك'],
            correct_index: 0,
            explanation_ar: 'تحديد صلاحية العرض فقط يحمي ملفك الأصلي من التعديل أو الحذف غير المقصود.'
          },
          {
            question_ar: 'أيٌّ مما يلي يُعد مثالاً على تطبيقات الحوسبة السحابية؟',
            options: ['Google Drive و OneDrive', 'فأرة لاسلكية', 'كابل الكهرباء', 'طابعة ليزر'],
            correct_index: 0,
            explanation_ar: 'خدمات Google Drive و Microsoft OneDrive من أشهر منصات التخزين والتعاون السحابي.'
          }
        ]
      }
    ]
  },
  {
    slug: 'prep1-digital-tools',
    app_name: 'الصف الأول · المحور 2',
    title_ar: 'التكنولوجيا الخضراء، قواعد البيانات، والأمان الرقمي',
    summary_ar:
      'تعلّم مفاهيم التكنولوجيا الخضراء للحفاظ على البيئة، وتنظيم الجداول وقواعد البيانات، وحماية حساباتك الرقمية للصف الأول الإعدادي.',
    instructor_ar: 'أ. معلم ICT ببساطة',
    grade_level: 'prep1',
    accent_hex: '#0D9488',
    image_url: '/src/assets/images/ict_prep1_software_1797497613615.jpg',
    pdf_title_ar: 'ملخص المحور الثاني — أولى إعدادي (PDF)',
    pdf_summary_ar: 'دليل سريع للتكنولوجيا الخضراء، بنية قواعد البيانات، وقواعد الأمان الرقمي.',
    pdf_sections: [
      {
        heading: '1. التكنولوجيا الخضراء (Green ICT)',
        body: 'تعني تصميم واستخدام الأجهزة الرقمية بأسلوب يقلل استهلاك الكهرباء ويحد من النفايات الإلكترونية.',
        prompt: 'مثال تطبيقي: فعّل وضع توفير الطاقة وأغلق الشاشة عند عدم استخدام الجهاز لأكثر من 10 دقائق.'
      },
      {
        heading: '2. أساسيات قواعد البيانات والجداول',
        body: 'تتكون قاعدة البيانات من جداول منظمة في صفوف (سجلات Records) وأعمدة (حقول Fields) تمنع التكرار وتسهّل البحث.',
        prompt: 'مثال تطبيقي: صمم جدولاً لطلاب فصلك يضم حقول: الرقم التعريفي، الاسم، والدرجة.'
      },
      {
        heading: '3. كلمات المرور القوية والأمان الرقمي',
        body: 'احمِ حساباتك بكلمة مرور طويلة تتنوع فيها الأحرف والأرقام والرموز، مع تفعيل المصادقة الثنائية 2FA.',
        prompt: 'مثال تطبيقي: استبدل كلمات المرور القصيرة المتشابهة بعبارات مرور فريدة لكل منصة.'
      }
    ],
    videos: [
      {
        slug: 'prep1-green-ict',
        title_ar: 'الدرس 1: التكنولوجيا الخضراء وحماية البيئة الرقمية',
        description_ar:
          'كيف تساعدنا الحوسبة الخضراء في ترشيد الكهرباء والتعامل الآمن مع النفايات الإلكترونية.',
        duration_sec: 250,
        key_points: [
          'مفهوم التكنولوجيا الخضراء وأهميتها البيئية',
          'طرق تقليل استهلاك الطاقة في الحاسب والهاتف',
          'إعادة التدوير الآمن للأجهزة القديمة'
        ],
        view_count: 162,
        quizzes: [
          {
            question_ar: 'ما الهدف الرئيسي من التكنولوجيا الخضراء (Green ICT)؟',
            options: [
              'زيادة النفايات الإلكترونية',
              'تقليل استهلاك الطاقة وحماية البيئة من التلوث الإلكتروني',
              'تلوين شاشات الحاسب باللون الأخضر',
              'إيقاف استخدام الإنترنت نهائياً'
            ],
            correct_index: 1,
            explanation_ar: 'تهدف التكنولوجيا الخضراء لترشيد الطاقة وتقليل الأثر البيئي للأجهزة الرقمية.'
          },
          {
            question_ar: 'ما التصرف الصحيح عند تلف بطارية أو هاتف قديم؟',
            options: [
              'إلقاؤه في القمامة العادية',
              'تسليمه لنقاط إعادة تدوير النفايات الإلكترونية المتخصصة',
              'حرقه في الهواء الطلق',
              'وضعه داخل الماء'
            ],
            correct_index: 1,
            explanation_ar: 'تحتوي البطاريات والإلكترونيات على مواد قد تضر التربة، لذا يجب إعادة تدويرها في نقاط مخصصة.'
          },
          {
            question_ar: 'أيٌّ مما يلي يساعد على توفير الطاقة أثناء استخدام الكمبيوتر المحمول؟',
            options: [
              'تفعيل وضع توفير الطاقة وتقليل إضاءة الشاشة الزائدة',
              'ترك الجهاز يعمل طوال الليل بأقصى سطوع',
              'فتح 30 برنامجاً غير مستخدم',
              'تعطيل وضع السكون Sleep'
            ],
            correct_index: 0,
            explanation_ar: 'وضع توفير الطاقة والسطوع المتوازن يطيلان عمر البطارية ويقللان استهلاك الكهرباء.'
          }
        ]
      },
      {
        slug: 'prep1-databases-intro',
        title_ar: 'الدرس 2: تنظيم البيانات والجداول وقواعد البيانات',
        description_ar:
          'تعرّف على مكونات الجدول في قواعد البيانات (الحقول والصفوف والمفتاح الأساسي) بطريقة سهلة.',
        duration_sec: 295,
        key_points: [
          'الفرق بين السجل (Row) والحقل (Column)',
          'أهمية المفتاح الأساسي Primary Key لمنع التكرار',
          'الاستعلام والبحث السريع داخل الجداول'
        ],
        view_count: 149,
        quizzes: [
          {
            question_ar: 'في جدول قاعدة بيانات الطلاب، ماذا يمثل العمود الواحد مثل عمود «اسم الطالب»؟',
            options: ['حقلاً (Field)', 'سجلاً كاملاً (Record)', 'مجلداً مضغوطاً', 'نظام تشغيل'],
            correct_index: 0,
            explanation_ar: 'كل عمود في جدول قاعدة البيانات يُسمى حقلاً (Field) ويخزن نوعاً محدداً من البيانات.'
          },
          {
            question_ar: 'ما وظيفة المفتاح الأساسي (Primary Key) مثل رقم الجلوس أو الرقم القومي في الجدول؟',
            options: [
              'تمييز كل سجل بشكل فريد ومنع تكراره',
              'تغيير خلفية الجدول',
              'حذف جميع الصفوف',
              'تكبير حجم الخط'
            ],
            correct_index: 0,
            explanation_ar: 'المفتاح الأساسي يضمن وجود قيمة فريدة لا تتكرر لكل صف في الجدول.'
          },
          {
            question_ar: 'ماذا يمثل الصف الواحد الكامل لطالب معين داخل جدول قاعدة البيانات؟',
            options: ['سجلاً (Record)', 'أيقونة', 'شاشة توقف', 'متصفح إنترنت'],
            correct_index: 0,
            explanation_ar: 'الصف الأفقي في الجدول يجمع كافة بيانات عنصر واحد ويُعرف بالسجل (Record).'
          }
        ]
      },
      {
        slug: 'prep1-digital-safety',
        title_ar: 'الدرس 3: الأمان الرقمي وحماية الحسابات الشخصية',
        description_ar:
          'تعلّم كيفية إنشاء كلمة مرور قوية وتجنب الروابط المشبوهة وحماية خصوصيتك على الإنترنت.',
        duration_sec: 270,
        key_points: [
          'شروط كلمة المرور القوية والآمنة',
          'المصادقة الثنائية 2FA لزيادة الحماية',
          'عدم مشاركة البيانات الشخصية مع غرباء'
        ],
        view_count: 215,
        quizzes: [
          {
            question_ar: 'أيٌّ من كلمات المرور التالية يُعد الأقوى والأكثر أماناً؟',
            options: ['123456', 'ahmed2010', 'Tr#94kL!p82m', 'password'],
            correct_index: 2,
            explanation_ar: 'كلمة المرور القوية تحتوي على أحرف كبيرة وصغيرة وأرقام ورموز خاصة بطول لا يقل عن 8 خانات.'
          },
          {
            question_ar: 'ما المقصود بالمصادقة الثنائية (2FA)؟',
            options: [
              'خطوة تحقق إضافية بجانب كلمة المرور مثل رمز يصل لهاتفك',
              'مشاركة كلمة المرور مع صديقين',
              'فتح متصفحين في نفس الوقت',
              'إزالة كلمة المرور نهائياً'
            ],
            correct_index: 0,
            explanation_ar: 'المصادقة الثنائية تضيف طبقة حماية ثانية تمنع الدخول حتى لو عرف شخص ما كلمة مرورك.'
          },
          {
            question_ar: 'وصلتك رسالة من مجهول تطلب رقم هاتفك وكلمة مرورك للفوز بجائزة، ما التصرف الصحيح؟',
            options: [
              'عدم الرد أو الضغط على الرابط وحذف الرسالة أو حظر المرسل',
              'إرسال كلمة المرور فوراً',
              'نشر الرسالة لجميع أصدقائك ليضغطوا عليها',
              'إدخال بيانات والديك بدلاً منك'
            ],
            correct_index: 0,
            explanation_ar: 'هذه محاولة احتيال إلكتروني لسرقة بياناتك؛ لا تشارك معلوماتك الخاصة مع جهات مجهولة أبداً.'
          }
        ]
      }
    ]
  },
  {
    slug: 'prep2-web-ai',
    app_name: 'الصف الثاني · المحور 1',
    title_ar: 'تصميم مواقع الويب (HTML & CSS) والذكاء الاصطناعي',
    summary_ar:
      'تعلّم بناء صفحات الويب بلغة HTML وتنسيقها باحترافية باستخدام CSS، مع مدخل مبسط لتطبيقات الذكاء الاصطناعي للصف الثاني الإعدادي.',
    instructor_ar: 'أ. معلم ICT ببساطة',
    grade_level: 'prep2',
    accent_hex: '#4F46E5',
    image_url: '/src/assets/images/ict_prep2_web_1797497614101.jpg',
    pdf_title_ar: 'ملخص الويب والذكاء الاصطناعي — ثانية إعدادي (PDF)',
    pdf_summary_ar: 'مرجع مختصر لأهم وسوم HTML وخصائص CSS ومفاهيم الذكاء الاصطناعي التفاعلي.',
    pdf_sections: [
      {
        heading: '1. هيكل صفحة الويب بلغة HTML',
        body: 'لغة HTML تحدد هيكل الصفحة باستخدام الوسوم مثل <h1> للعناوين، <p> للفقرات، و <img> لإدراج الصور.',
        prompt: 'مثال تطبيقي: أنشئ صفحة HTML ترحيبية تحتوي على عنوان رئيسي وفقرة وصورة ورابط.'
      },
      {
        heading: '2. تنسيق الصفحات باستخدام CSS',
        body: 'تتحكم لغة CSS في الألوان والخطوط والهوامش وتجاوب الصفحة مع شاشات الهاتف والحاسب.',
        prompt: 'مثال تطبيقي: استخدم color و background-color و font-family لتنسيق بطاقة تعريفية.'
      },
      {
        heading: '3. مدخل إلى الذكاء الاصطناعي (AI)',
        body: 'تعتمد أنظمة الذكاء الاصطناعي على تحليل كميات كبيرة من البيانات لاكتشاف الأنماط ومساعدة الإنسان في البحث والتعلم.',
        prompt: 'مثال تطبيقي: استعرض 3 تطبيقات يومية للذكاء الاصطناعي مع مراعاة التحقق من دقة المعلومات.'
      }
    ],
    videos: [
      {
        slug: 'prep2-html-basics',
        title_ar: 'الدرس 1: بناء صفحة ويب متكاملة بلغة HTML',
        description_ar:
          'شرح عملي لوسوم HTML الأساسية: العناوين، الفقرات، الروابط، وإضافة الصور داخل صفحة المتصفح.',
        duration_sec: 320,
        key_points: [
          'بنية الصفحة القياسية: <html> و <head> و <body>',
          'وسوم النصوص والعناوين <h1..h6> و <p>',
          'إضافة الروابط <a> والصور <img> مع النص البديل alt'
        ],
        view_count: 276,
        quizzes: [
          {
            question_ar: 'أي وسم HTML يُستخدم لإنشاء أكبر عنوان رئيسي في صفحة الويب؟',
            options: ['<h1>', '<p>', '<br>', '<img>'],
            correct_index: 0,
            explanation_ar: 'الوسم <h1> يمثل العنوان الرئيسي الأكبر والأعلى أهمية داخل الصفحة.'
          },
          {
            question_ar: 'ما الخاصية المستخدمة داخل الوسم <img> لتحديد مسار أو رابط الصورة؟',
            options: ['href', 'src', 'color', 'align'],
            correct_index: 1,
            explanation_ar: 'الخاصية src (Source) تحدد مصدر الصورة ومسارها لعرضها في المتصفح.'
          },
          {
            question_ar: 'أين يُكتب المحتوى المرئي الذي يظهر للمستخدم داخل صفحة الويب؟',
            options: ['داخل الوسم <head>', 'داخل الوسم <body>', 'داخل الوسم <title>', 'خارج <html>'],
            correct_index: 1,
            explanation_ar: 'جميع النصوص والصور والعناصر المرئية توضع داخل وسم الجسم <body>.'
          }
        ]
      },
      {
        slug: 'prep2-css-styling',
        title_ar: 'الدرس 2: تنسيق الألوان والخطوط بلغة CSS',
        description_ar:
          'تعلّم كيف تجعل صفحة الويب جذابة ومرتبة باستخدام خصائص الألوان والخلفيات والحدود في CSS.',
        duration_sec: 300,
        key_points: [
          'ربط CSS بصفحة HTML وتحديد المحددات Selectors',
          'تغيير لون النص color والخلفية background-color',
          'تنسيق الهوامش padding و margin وحواف البطاقات'
        ],
        view_count: 210,
        quizzes: [
          {
            question_ar: 'ما الخاصية المستخدمة في CSS لتغيير لون الخط؟',
            options: ['background-color', 'color', 'font-size', 'border'],
            correct_index: 1,
            explanation_ar: 'الخاصية color تتحكم في لون النص، بينما background-color تتحكم في لون الخلفية.'
          },
          {
            question_ar: 'ما وظيفة الخاصية font-size في لغة CSS؟',
            options: ['تحديد حجم الخط', 'تغيير نوع الصورة', 'إنشاء رابط تشعبي', 'حذف الفقرة'],
            correct_index: 0,
            explanation_ar: 'الخاصية font-size تحدد حجم عرض حروف النص بوحدات مثل px أو rem.'
          },
          {
            question_ar: 'أي لغة مسؤولة عن تجميل وتنسيق مظهر صفحات الويب وألوانها؟',
            options: ['CSS', 'SQL', 'BIOS', 'ZIP'],
            correct_index: 0,
            explanation_ar: 'لغة CSS (Cascading Style Sheets) هي المسؤولة عن التصميم والتنسيق البصري للويب.'
          }
        ]
      },
      {
        slug: 'prep2-ai-intro',
        title_ar: 'الدرس 3: أساسيات الذكاء الاصطناعي وتطبيقاته الذكية',
        description_ar:
          'كيف تتعلم الآلات من البيانات، وما استخدامات الذكاء الاصطناعي في التعليم والترجمة مع الالتزام بالأخلاقيات.',
        duration_sec: 285,
        key_points: [
          'الفرق بين البرمجة التقليدية وتعلم الآلة',
          'أمثلة واقعية: التعرف على الصور والمساعدات الذكية',
          'أخلاقيات الذكاء الاصطناعي ومراجعة صحة المعلومات'
        ],
        view_count: 234,
        quizzes: [
          {
            question_ar: 'على ماذا تعتمد أنظمة الذكاء الاصطناعي لتعلّم اكتشاف الأنماط واتخاذ التوقعات؟',
            options: [
              'تحليل البيانات والتدريب على أمثلة كثيرة',
              'العمل بدون كهرباء أو بيانات',
              'نسخ الشاشة فقط',
              'تشغيل سماعة الصوت'
            ],
            correct_index: 0,
            explanation_ar: 'تعتمد خوارزميات تعلم الآلة على التدريب باستخدام بيانات متنوعة لاكتساب القدرة على التحليل.'
          },
          {
            question_ar: 'ما السلوك الصحيح عند استخدام أداة ذكاء اصطناعي للمساعدة في البحث العلمي؟',
            options: [
              'نسخ كل كلمة دون قراءة',
              'مراجعة المعلومات والتحقق من صحتها من مصادر موثوقة',
              'مشاركة كلمات المرور معها',
              'تجاهل كتاب المدرسة تماماً'
            ],
            correct_index: 1,
            explanation_ar: 'قد تخطئ نماذج الذكاء الاصطناعي أحياناً، لذا يجب دائماً التحقق من دقة المعلومات.'
          },
          {
            question_ar: 'أيٌّ مما يلي يُعد مثالاً على تطبيقات الذكاء الاصطناعي؟',
            options: [
              'التعرف على الصوت والترجمة الفورية الذكية',
              'مفك البراغي اليدوي',
              'كابل الشحن',
              'السبورة الخشبية'
            ],
            correct_index: 0,
            explanation_ar: 'التعرف على الكلام والترجمة الآلية الذكية من أبرز التطبيقات العملية للذكاء الاصطناعي.'
          }
        ]
      }
    ]
  },
  {
    slug: 'prep2-cyber-data',
    app_name: 'الصف الثاني · المحور 2',
    title_ar: 'الأمن السيبراني، الخوارزميات، وتحليل البيانات',
    summary_ar:
      'اكتشف أسرار الأمن السيبراني ومكافحة التصيد، وتعلّم التفكير الخوارزمي ومخططات التدفق وتحليل البيانات لطلاب الصف الثاني الإعدادي.',
    instructor_ar: 'أ. معلم ICT ببساطة',
    grade_level: 'prep2',
    accent_hex: '#0284C7',
    image_url: '/src/assets/images/ict_prep2_cyber_1797497614400.jpg',
    pdf_title_ar: 'ملخص الأمن السيبراني والخوارزميات — ثانية إعدادي (PDF)',
    pdf_summary_ar: 'دليل مراجعة لأنواع التهديدات السيبرانية، رموز مخططات التدفق، ومهارات الجداول البيانية.',
    pdf_sections: [
      {
        heading: '1. الأمن السيبراني والتشفير',
        body: 'يحمي الأمن السيبراني الشبكات والأجهزة من الاختراق؛ بينما يحوّل التشفير البيانات إلى رموز غير مفهومة لغير المصرح لهم.',
        prompt: 'مثال تطبيقي: تأكد دائماً من وجود HTTPS وقفل الأمان في شريط عنوان المتصفح.'
      },
      {
        heading: '2. الخوارزميات ومخططات التدفق (Flowcharts)',
        body: 'الخوارزمية هي مجموعة خطوات منطقية متسلسلة لحل مشكلة، وتُرسم بصرياً باستخدام أشكال قياسية (بداية، إدخال، قرار، نهاية).',
        prompt: 'مثال تطبيقي: ارسم مخطط تدفق للتحقق من نجاح طالب (إذا كانت الدرجة >= 50 يطبع ناجح).'
      },
      {
        heading: '3. تحليل البيانات والرسوم البيانية',
        body: 'تحول الجداول الإلكترونية الأرقام إلى رسوم بيانية واضحة تساعد على المقارنة واستخلاص النتائج بسرعة.',
        prompt: 'مثال تطبيقي: أنشئ رسماً بيانياً بالأعمدة لمقارنة درجات مادة ICT خلال ثلاثة أشهر.'
      }
    ],
    videos: [
      {
        slug: 'prep2-cybersecurity-threats',
        title_ar: 'الدرس 1: الأمن السيبراني وكشف التصيد الاحتيالي (Phishing)',
        description_ar:
          'تعرّف على أساليب التصيد الإلكتروني والبرمجيات الخبيثة وكيفية التحقق من أمان المواقع عبر HTTPS.',
        duration_sec: 315,
        key_points: [
          'علامات رسائل التصيد الاحتيالي Phishing',
          'أهمية التشفير وبروتوكول HTTPS الآمن',
          'تحديث النظام ومكافحة البرمجيات الخبيثة'
        ],
        view_count: 192,
        quizzes: [
          {
            question_ar: 'ما المقصود بهجوم التصيد الاحتيالي (Phishing)؟',
            options: [
              'خداع المستخدم برسائل مزيفة لسرقة بياناته وكلمات مروره',
              'تسريع سرعة الإنترنت في المنزل',
              'تحديث نظام التشغيل رسمياً',
              'تنظيم الملفات داخل مجلدات'
            ],
            correct_index: 0,
            explanation_ar: 'التصيد الاحتيالي يعتمد على رسائل أو مواقع مقلدة لخداع المستخدم وكشف بياناته السرية.'
          },
          {
            question_ar: 'على ماذا يدل وجود الرمز HTTPS مع علامة القفل في عنوان الموقع الإلكتروني؟',
            options: [
              'أن الاتصال بين جهازك والموقع مشفّر وآمن',
              'أن الموقع لا يحتوي على صور',
              'أن الجهاز يحتاج للشحن',
              'أن الموقع مغلق للصيانة'
            ],
            correct_index: 0,
            explanation_ar: 'البروتوكول HTTPS يعني تشفير البيانات المتبادلة لحمايتها أثناء النقل عبر الشبكة.'
          },
          {
            question_ar: 'ما وظيفة برامج مكافحة الفيروسات (Antivirus)؟',
            options: [
              'اكتشاف البرمجيات الخبيثة وإزالتها لحماية الجهاز',
              'تصميم عروض تقديمية',
              'طباعة المستندات',
              'تغيير خلفية سطح المكتب'
            ],
            correct_index: 0,
            explanation_ar: 'تفحص برامج الحماية الملفات والروابط وتمنع البرمجيات الضارة من إلحاق الأذى بالنظام.'
          }
        ]
      },
      {
        slug: 'prep2-algorithms-flowcharts',
        title_ar: 'الدرس 2: الخوارزميات ومخططات التدفق (Flowcharts)',
        description_ar:
          'كيف تفكر كمبرمج وتكتب خطوات حل أي مشكلة بدقة وترسمها في مخطط تدفق واضح.',
        duration_sec: 290,
        key_points: [
          'تعريف الخوارزمية وخصائصها المنطقية',
          'الأشكال الهندسية في خرائط التدفق (بيضاوي، مستطيل، معين)',
          'استخدام شكل القرار (المعين) في التفرع الشرطي'
        ],
        view_count: 184,
        quizzes: [
          {
            question_ar: 'ما الشكل الهندسي المستخدم في خريطة التدفق للتعبير عن «اتخاذ قرار أو سؤال شرطي» (نعم / لا)؟',
            options: ['المعين (Diamond)', 'الدائرة الصغيرة', 'السهم فقط', 'النجمة'],
            correct_index: 0,
            explanation_ar: 'يُستخدم شكل المعين (Decision) عندما يتفرع المسار إلى نعم أو لا بناءً على شرط.'
          },
          {
            question_ar: 'ما الشكل الذي يوضع في بداية ونهاية خريطة التدفق (Start / End)؟',
            options: ['الشكل البيضاوي (Terminal)', 'المعين', 'المثلث', 'المربع المتقطع'],
            correct_index: 0,
            explanation_ar: 'يمثل الشكل البيضاوي نقطتي البداية (Start) والنهاية (End) في كل خريطة تدفق.'
          },
          {
            question_ar: 'ما المقصود بالخوارزمية (Algorithm)؟',
            options: [
              'مجموعة خطوات مرتبة ومنطقية ومحددة لحل مشكلة معينة',
              'جهاز لتقوية إشارة الواي فاي',
              'شاشة تعمل باللمس',
              'كابل شبكة طويل'
            ],
            correct_index: 0,
            explanation_ar: 'الخوارزمية هي تسلسل واضح ومنظم من الخطوات يوصلنا للحل الصحيح خطوة بخطوة.'
          }
        ]
      },
      {
        slug: 'prep2-data-analytics',
        title_ar: 'الدرس 3: معالجة البيانات والرسوم البيانية الذكية',
        description_ar:
          'تعلّم فرز البيانات وتصفيتها واستخدام الدوال البسيطة والرسوم البيانية لفهم الأرقام بسهولة.',
        duration_sec: 260,
        key_points: [
          'تنظيم البيانات وتنظيف القيم المكررة أو الناقصة',
          'استخدام الدوال الأساسية مثل SUM و AVERAGE',
          'اختيار الرسم البياني المناسب (أعمدة أو دائري)'
        ],
        view_count: 158,
        quizzes: [
          {
            question_ar: 'أي دالة في برامج الجداول الحسابية تُستخدم لحساب مجموع مجموعة من الأرقام؟',
            options: ['SUM', 'STOP', 'TEXT', 'COLOR'],
            correct_index: 0,
            explanation_ar: 'الدالة SUM تقوم بجمع القيم الرقمية داخل نطاق الخلايا المحدد بسرعة ودقة.'
          },
          {
            question_ar: 'ما فائدة تحويل أرقام الجدول إلى رسم بياني (Chart)؟',
            options: [
              'تسهيل مقارنة البيانات وفهم الاتجاهات بصرياً بسرعة',
              'إخفاء البيانات عن القارئ',
              'إبطاء جهاز الكمبيوتر',
              'مسح المعادلات الحسابية'
            ],
            correct_index: 0,
            explanation_ar: 'الرسوم البيانية تلخص الأرقام بصرياً فتجعل المقارنة واكتشاف الفروق أسهل بكثير.'
          },
          {
            question_ar: 'عند حساب المتوسط الحسابي لدرجات الطالب في الجداول الإلكترونية، أي دالة نختار؟',
            options: ['AVERAGE', 'MIN', 'DELETE', 'PRINT'],
            correct_index: 0,
            explanation_ar: 'الدالة AVERAGE تحسب المتوسط الحسابي لمجموعة القيم المحددة تلقائياً.'
          }
        ]
      }
    ]
  }
];

function insertIctCoursesAndQuizzes() {
  const insertCourse = db.prepare(`
    INSERT INTO courses (
      slug, app_name, title_ar, summary_ar, instructor_ar, grade_level,
      accent_hex, image_url, pdf_title_ar, pdf_summary_ar, pdf_sections_json,
      sort_order, is_visible
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const insertVideo = db.prepare(`
    INSERT INTO videos (
      course_id, slug, title_ar, description_ar, duration_sec,
      video_url, key_points_json, view_count, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertQuiz = db.prepare(`
    INSERT INTO video_quizzes (
      video_id, question_ar, options_json, correct_index, explanation_ar, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);

  ICT_COURSES_DATA.forEach((course, cIndex) => {
    const cRes = insertCourse.run(
      course.slug,
      course.app_name,
      course.title_ar,
      course.summary_ar,
      course.instructor_ar,
      course.grade_level,
      course.accent_hex,
      course.image_url,
      course.pdf_title_ar,
      course.pdf_summary_ar,
      JSON.stringify(course.pdf_sections),
      cIndex + 1
    );
    const courseId = Number(cRes.lastInsertRowid);

    course.videos.forEach((vid, vIndex) => {
      const vRes = insertVideo.run(
        courseId,
        vid.slug,
        vid.title_ar,
        vid.description_ar,
        vid.duration_sec,
        '',
        JSON.stringify(vid.key_points),
        vid.view_count,
        vIndex + 1
      );
      const videoId = Number(vRes.lastInsertRowid);

      vid.quizzes.forEach((q, qIndex) => {
        insertQuiz.run(
          videoId,
          q.question_ar,
          JSON.stringify(q.options),
          q.correct_index,
          q.explanation_ar,
          qIndex + 1
        );
      });
    });
  });
}

function seedDemoStudents() {
  const nowIso = new Date().toISOString();
  const sampleLearners: Array<{
    email: string;
    username: string;
    grade_level: GradeLevel;
    watchedCount: number;
    quizPassedCount: number;
  }> = [
    {
      email: 'youssef.prep1@ict.edu',
      username: 'يوسف أحمد',
      grade_level: 'prep1',
      watchedCount: 5,
      quizPassedCount: 4
    },
    {
      email: 'mariam.prep1@ict.edu',
      username: 'مريم خالد',
      grade_level: 'prep1',
      watchedCount: 4,
      quizPassedCount: 3
    },
    {
      email: 'omar.prep1@ict.edu',
      username: 'عمر طارق',
      grade_level: 'prep1',
      watchedCount: 2,
      quizPassedCount: 2
    },
    {
      email: 'salma.prep2@ict.edu',
      username: 'سلمى محمود',
      grade_level: 'prep2',
      watchedCount: 5,
      quizPassedCount: 5
    },
    {
      email: 'ziad.prep2@ict.edu',
      username: 'زياد حسن',
      grade_level: 'prep2',
      watchedCount: 4,
      quizPassedCount: 3
    },
    {
      email: 'jana.prep2@ict.edu',
      username: 'جنى مصطفى',
      grade_level: 'prep2',
      watchedCount: 3,
      quizPassedCount: 2
    }
  ];

  const insertUser = db.prepare(`
    INSERT INTO users (email, username, password_hash, role, grade_level, is_seed, created_at)
    VALUES (?, ?, ?, 'learner', ?, 1, ?)
  `);
  const insertProgress = db.prepare(`
    INSERT OR IGNORE INTO video_progress (user_id, video_id, watched, updated_at)
    VALUES (?, ?, 1, ?)
  `);
  const insertAttempt = db.prepare(`
    INSERT OR IGNORE INTO quiz_attempts (user_id, video_id, answers_json, score, total_questions, passed, submitted_at)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);
  const insertVisitor = db.prepare(`
    INSERT INTO visitors (visitor_name, user_id, visited_at)
    VALUES (?, ?, ?)
  `);

  for (const sl of sampleLearners) {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(sl.email) as { id: number } | undefined;
    if (existing) continue;

    const uRes = insertUser.run(
      sl.email,
      sl.username,
      hashPassword('IctStudent@2026'),
      sl.grade_level,
      nowIso
    );
    const uid = Number(uRes.lastInsertRowid);

    const gradeVideos = db
      .prepare(`
        SELECT v.id
        FROM videos v
        JOIN courses c ON c.id = v.course_id
        WHERE c.grade_level = ?
        ORDER BY c.sort_order ASC, v.sort_order ASC
      `)
      .all(sl.grade_level) as Array<{ id: number }>;

    gradeVideos.slice(0, sl.watchedCount).forEach((gv, idx) => {
      insertProgress.run(uid, gv.id, nowIso);
      if (idx < sl.quizPassedCount) {
        const qRows = db
          .prepare('SELECT correct_index FROM video_quizzes WHERE video_id = ? ORDER BY sort_order ASC')
          .all(gv.id) as Array<{ correct_index: number }>;
        if (qRows.length > 0) {
          insertAttempt.run(
            uid,
            gv.id,
            JSON.stringify(qRows.map((r) => r.correct_index)),
            qRows.length,
            qRows.length,
            nowIso
          );
        }
      }
    });

    insertVisitor.run(sl.username, uid, nowIso);
  }
}

function seedInitialData() {
  db.prepare(`
    INSERT OR IGNORE INTO platform_stats (key, value)
    VALUES ('intro_video_views', 184)
  `).run();

  db.prepare(`
    INSERT OR IGNORE INTO site_content (key, value)
    VALUES ('home_content', ?)
  `).run(JSON.stringify(DEFAULT_HOME_CONTENT));

  db.prepare(`
    INSERT OR IGNORE INTO site_content (key, value)
    VALUES ('platform_design', ?)
  `).run(JSON.stringify(DEFAULT_PLATFORM_DESIGN));

  db.prepare(`
    INSERT OR IGNORE INTO site_content (key, value)
    VALUES ('leaderboard_settings', ?)
  `).run(JSON.stringify(DEFAULT_LEADERBOARD_SETTINGS));

  const courseCountRow = db.prepare('SELECT COUNT(*) as cnt FROM courses').get() as { cnt: number };
  if (courseCountRow.cnt === 0) {
    insertIctCoursesAndQuizzes();
    seedDemoStudents();
    db.prepare(`
      INSERT OR REPLACE INTO site_content (key, value)
      VALUES ('ict_simple_prep_v1', '"migrated"')
    `).run();
    db.prepare(`
      INSERT OR REPLACE INTO site_content (key, value)
      VALUES ('ict_simple_prep_v2', '"migrated"')
    `).run();
  }
}

function migrateToIctPrepIfNeeded() {
  const flagV1 = db
    .prepare("SELECT value FROM site_content WHERE key = 'ict_simple_prep_v1'")
    .get() as { value: string } | undefined;

  if (!flagV1) {
    // Migrate existing Baseera database cleanly to ICT ببساطة للمرحلة الإعدادية
    // while preserving real teacher/student accounts and uploaded local videos.
    const oldBaseeraSlugs = ['claude', 'gemini', 'chatgpt', 'elevenlabs'];
    const placeholders = oldBaseeraSlugs.map(() => '?').join(', ');

    // Remove old Baseera demo seed learners only
    const oldSeedEmails = ['sara@baseera.edu', 'khaled@baseera.edu', 'noura@baseera.edu', 'faisal@baseera.edu'];
    const emailPlaceholders = oldSeedEmails.map(() => '?').join(', ');
    db.prepare(`DELETE FROM users WHERE email IN (${emailPlaceholders})`).run(...oldSeedEmails);
    db.prepare(`DELETE FROM visitors WHERE visitor_name IN ('سارة المنصور', 'خالد العتيبي', 'نورة الشهري', 'فيصل الدوسري')`).run();

    // Delete old Baseera seed courses only if they don't contain teacher-uploaded local video files
    for (const slug of oldBaseeraSlugs) {
      const courseRow = db.prepare('SELECT id FROM courses WHERE slug = ?').get(slug) as { id: number } | undefined;
      if (!courseRow) continue;
      const hasUploadedFiles = db
        .prepare("SELECT COUNT(*) as cnt FROM videos WHERE course_id = ? AND video_url LIKE '/api/videos/stream/%'")
        .get(courseRow.id) as { cnt: number };
      if (hasUploadedFiles.cnt === 0) {
        db.prepare('DELETE FROM courses WHERE id = ?').run(courseRow.id);
      } else {
        db.prepare("UPDATE courses SET grade_level = 'prep1' WHERE id = ?").run(courseRow.id);
      }
    }

    const prepCoursesCount = db
      .prepare("SELECT COUNT(*) as cnt FROM courses WHERE slug IN ('prep1-ict-basics', 'prep1-digital-tools', 'prep2-web-ai', 'prep2-cyber-data')")
      .get() as { cnt: number };

    if (prepCoursesCount.cnt === 0) {
      db.prepare(`DELETE FROM courses WHERE slug IN (${placeholders}) AND id NOT IN (SELECT DISTINCT course_id FROM videos WHERE video_url LIKE '/api/videos/stream/%')`).run(
        ...oldBaseeraSlugs
      );
      insertIctCoursesAndQuizzes();
    }

    seedDemoStudents();

    db.prepare(`
      INSERT OR REPLACE INTO site_content (key, value)
      VALUES ('ict_simple_prep_v1', '"migrated"')
    `).run();
  }

  const flagV2 = db
    .prepare("SELECT value FROM site_content WHERE key = 'ict_simple_prep_v2'")
    .get() as { value: string } | undefined;

  if (!flagV2) {
    const currentHome = getHomeContent();
    const hasLegacyBranding =
      currentHome.hero_kicker.includes('Baseera') ||
      currentHome.hero_title.includes('الذكاء الاصطناعي') ||
      currentHome.intro_video_image_url.includes('hero_baseera_intro') ||
      currentHome.intro_slides.some((s) => s.title.includes('Baseera') || s.title.includes('بصيرة'));

    if (hasLegacyBranding) {
      saveHomeContent(DEFAULT_HOME_CONTENT);
    } else {
      saveHomeContent({
        ...currentHome,
        show_visitors_section: false
      });
    }

    const currentDesign = getPlatformDesign();
    if (
      currentDesign.support_email === 'support@baseera.edu' ||
      (currentDesign.bg_theme as string) === 'neural-ai'
    ) {
      savePlatformDesign(DEFAULT_PLATFORM_DESIGN);
    }

    const currentLb = getLeaderboardSettings();
    if (currentLb.subtitle_ar.includes('الأنشطة') || currentLb.points_per_quiz_correct === undefined) {
      saveLeaderboardSettings(DEFAULT_LEADERBOARD_SETTINGS);
    }

    db.prepare(`
      INSERT OR REPLACE INTO site_content (key, value)
      VALUES ('ict_simple_prep_v2', '"migrated"')
    `).run();
  }
}

initDatabase();
