import { ArrowLeft, BookOpen, Eye } from 'lucide-react';
import { getGlassSurfaceClass, getGradeLabel } from '../api.ts';
import { IntroVideoPlayer } from '../components/IntroVideoPlayer.tsx';
import type {
  AuthUser,
  CardTransparency,
  CourseOverview,
  HomeContentSettings,
  PageRoute
} from '../types.ts';

interface HomePageProps {
  user: AuthUser | null;
  content: HomeContentSettings | null;
  introVideoViews: number;
  visitorCount: number;
  courses: CourseOverview[];
  loading: boolean;
  cardTransparency?: CardTransparency;
  onIntroVideoView: () => void;
  onNavigate: (page: PageRoute) => void;
  onSelectCourse: (slug: string) => void;
}

const FALLBACK_CONTENT: HomeContentSettings = {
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
      subtitle: 'منهج تكنولوجيا المعلومات والاتصالات مشروح بطريقة مبسطة ومرتبة لكل صف'
    },
    {
      title: 'الصف الأول الإعدادي — الأنظمة والشبكات والحوسبة السحابية',
      subtitle: 'دروس مرئية مخصصة لأولى إعدادي مع ملخصات PDF منظمة'
    },
    {
      title: 'الصف الثاني الإعدادي — الويب والذكاء الاصطناعي والأمن السيبراني',
      subtitle: 'تعلّم HTML و CSS والخوارزميات وحماية البيانات بخطوات سهلة'
    },
    {
      title: 'اختبار تفاعلي بعد كل فيديو',
      subtitle: 'استمع إلى الشرح، ثم اختبر فهمك فوراً وتصدّر لوحة المتفوقين في صفك'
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

export function HomePage({
  user,
  content,
  introVideoViews,
  visitorCount,
  courses,
  loading,
  cardTransparency = 'high',
  onIntroVideoView,
  onNavigate,
  onSelectCourse
}: HomePageProps) {
  const c = content || FALLBACK_CONTENT;
  const totalLessons = courses.reduce((sum, item) => sum + item.lesson_count, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
      {/* Hero Section: Proposition + Intro Video */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
          <p className="text-sm font-semibold text-blue-600">{c.hero_kicker}</p>
          <h1
            className="font-display font-extrabold text-slate-900 leading-tight tracking-tight"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)' }}
          >
            {c.hero_title}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">{c.hero_subtitle}</p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate(user.role === 'teacher' ? 'teacher-dashboard' : 'courses')}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>
                  {user.role === 'teacher'
                    ? 'الانتقال إلى لوحة تحكم المعلم'
                    : `الانتقال إلى دروس ${getGradeLabel(user.grade_level)}`}
                </span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{c.hero_primary_cta}</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-center">
          <IntroVideoPlayer
            views={introVideoViews}
            label={c.intro_video_label}
            videoUrl={c.intro_video_url}
            imageUrl={c.intro_video_image_url}
            slides={c.intro_slides}
            cardTransparency={cardTransparency}
            onViewRecorded={onIntroVideoView}
          />
        </div>
      </section>

      {/* Full-width 4-Column Platform Metrics Strip */}
      {c.show_metrics && (
        <section className={`grid grid-cols-2 lg:grid-cols-4 gap-4 ${getGlassSurfaceClass(cardTransparency)} rounded-2xl p-6`}>
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">{c.metric_1_label}</p>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {courses.length || 4} وحدات
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">{c.metric_2_label}</p>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {totalLessons || 12} درساً
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">{c.metric_3_label}</p>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {visitorCount.toLocaleString('en-US')}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">{c.metric_4_label}</p>
            <p className="font-display text-2xl font-bold text-blue-600 tabular-nums">
              {introVideoViews.toLocaleString('en-US')}
            </p>
          </div>
        </section>
      )}

      {/* Units Showcase Grid */}
      <section className="space-y-6">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {c.courses_section_title}
          </h2>
          <p className="text-slate-600 mt-1">{c.courses_section_subtitle}</p>
        </div>

        {loading && courses.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className={`h-80 rounded-2xl ${getGlassSurfaceClass(cardTransparency)} animate-pulse`} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {courses.map((course) => (
              <button
                key={course.slug}
                type="button"
                onClick={() => (user ? onSelectCourse(course.slug) : onNavigate('login'))}
                className={`group text-right ${getGlassSurfaceClass(cardTransparency, true)} rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 flex flex-col cursor-pointer`}
              >
                <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                  <img
                    src={course.image_url}
                    alt={course.app_name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-blue-700">{getGradeLabel(course.grade_level)}</span>
                      <span className="flex items-center gap-1 tabular-nums">
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{course.total_views} مشاهدة</span>
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                      {course.title_ar}
                    </h3>
                    <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {course.summary_ar}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span className="tabular-nums">{course.lesson_count} دروس + اختبار</span>
                    </span>
                    <span className="font-semibold text-blue-600">
                      {user ? c.course_card_cta : 'سجّل دخولك للبدء'}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
