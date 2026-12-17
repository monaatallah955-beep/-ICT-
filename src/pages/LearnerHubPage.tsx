import { ArrowLeft, BookOpen, Home, MessageSquare } from 'lucide-react';
import { getGlassSurfaceClass, getGradeLabel } from '../api.ts';
import type { AuthUser, CardTransparency, LearnerSummary, PageRoute } from '../types.ts';

interface LearnerHubPageProps {
  user: AuthUser;
  summary: LearnerSummary | null;
  cardTransparency?: CardTransparency;
  onNavigate: (page: PageRoute) => void;
}

export function LearnerHubPage({
  user,
  summary,
  cardTransparency = 'high',
  onNavigate
}: LearnerHubPageProps) {
  const gradeLabel = getGradeLabel(user.grade_level);

  const destinations: Array<{
    page: PageRoute;
    title: string;
    description: string;
    cta: string;
    icon: typeof Home;
    accentClass: string;
  }> = [
    {
      page: 'courses',
      title: `دروس ${gradeLabel}`,
      description: 'افتح دروس الفيديو الخاصة بصفك، واجتز الاختبار التفاعلي بعد كل درس لرفع مستواك.',
      cta: 'فتح الدروس',
      icon: BookOpen,
      accentClass: 'text-blue-600 bg-blue-50'
    },
    {
      page: 'contact',
      title: 'التواصل مع المعلم',
      description: 'أرسل استفساراتك وأسئلتك حول الدروس مباشرة إلى معلم المادة وتابع الردود.',
      cta: 'مراسلة المعلم',
      icon: MessageSquare,
      accentClass: 'text-amber-700 bg-amber-50'
    },
    {
      page: 'home',
      title: 'الصفحة الرئيسية',
      description: 'شاهد الفيديو التعريفي بمنصة ICT ببساطة ونظرة عامة على وحدات المنهج.',
      cta: 'الرئيسية',
      icon: Home,
      accentClass: 'text-slate-700 bg-slate-100'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      {/* Welcome Banner */}
      <section className={`${getGlassSurfaceClass(cardTransparency)} rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6`}>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-blue-600">
            بوابة الطالب · {gradeLabel}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            مرحباً بك يا {user.username}
          </h1>
          <p className="text-slate-600 text-sm sm:text-base">
            تابع دروس {gradeLabel} واختبر فهمك بعد كل فيديو في منصة ICT ببساطة.
          </p>
        </div>

        {summary && (
          <div className="flex items-center gap-6 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0">
            <div>
              <p className="text-xs text-slate-500">نسبة الإنجاز</p>
              <p className="font-display text-2xl font-bold text-blue-600 tabular-nums">
                {summary.progress_pct}%
              </p>
            </div>
            <div className="h-10 w-px bg-slate-200" aria-hidden="true" />
            <div>
              <p className="text-xs text-slate-500">الدروس المشاهدة</p>
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                {summary.videos_watched} / {summary.total_videos}
              </p>
            </div>
            <div className="h-10 w-px bg-slate-200" aria-hidden="true" />
            <div>
              <p className="text-xs text-slate-500">الاختبارات المجتازة</p>
              <p className="font-display text-2xl font-bold text-emerald-600 tabular-nums">
                {summary.quizzes_passed}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Destination Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {destinations.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.page}
              type="button"
              onClick={() => onNavigate(item.page)}
              className={`group text-right ${getGlassSurfaceClass(cardTransparency, true)} rounded-2xl p-6 sm:p-8 transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-6 cursor-pointer`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${item.accentClass}`}>
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {item.title}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              </div>

              <div className="flex items-center justify-end text-sm font-semibold text-blue-600 gap-1.5">
                <span>{item.cta}</span>
                <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
}
