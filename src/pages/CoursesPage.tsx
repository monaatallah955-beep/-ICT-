import { ArrowLeft, Award, BookOpen, ClipboardCheck, Eye, FileText, Trophy } from 'lucide-react';
import { getGlassSurfaceClass, getGradeLabel } from '../api.ts';
import type {
  AuthUser,
  CardTransparency,
  CourseOverview,
  GradeLevel,
  LeaderboardEntry,
  LeaderboardSettings,
  LearnerSummary,
  PageRoute
} from '../types.ts';

interface CoursesPageProps {
  user: AuthUser | null;
  activeGrade: GradeLevel;
  courses: CourseOverview[];
  leaderboard: LeaderboardEntry[];
  leaderboardSettings?: LeaderboardSettings | null;
  learnerSummary: LearnerSummary | null;
  cardTransparency?: CardTransparency;
  loading: boolean;
  onChangePreviewGrade: (grade: GradeLevel) => void;
  onSelectCourse: (slug: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export function CoursesPage({
  user,
  activeGrade,
  courses,
  leaderboard,
  leaderboardSettings,
  learnerSummary,
  cardTransparency = 'high',
  loading,
  onChangePreviewGrade,
  onSelectCourse,
  onNavigate
}: CoursesPageProps) {
  const isStudent = user?.role === 'learner';
  const displayGrade: GradeLevel = isStudent && user ? user.grade_level : activeGrade;
  const gradeTitle = getGradeLabel(displayGrade);

  const visibleCourses = courses.filter((c) => c.grade_level === displayGrade);
  const topLeader = leaderboard[0] || null;
  const leaderboardEnabled = leaderboardSettings?.enabled ?? true;
  const leaderboardTitle =
    leaderboardSettings?.title_ar || `لوحة المتصدرين · ${gradeTitle}`;
  const leaderboardSubtitle =
    leaderboardSettings?.subtitle_ar || 'ترتيب طلاب الصف حسب الدروس المشاهدة ونتائج اختبارات ما بعد الفيديو';
  const glassCard = getGlassSurfaceClass(cardTransparency, false);
  const glassCardInteractive = getGlassSurfaceClass(cardTransparency, true);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-12">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-600">
            ICT ببساطة للمرحلة الإعدادية · {gradeTitle}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            دروس {gradeTitle} ومستوى التقدم
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Teacher / Guest can toggle between separated Prep 1 & Prep 2 pages; Students stay in their own grade */}
          {!isStudent && (
            <div className="inline-flex p-1 rounded-xl bg-white/70 backdrop-blur-md border border-white/80 gap-1">
              <button
                type="button"
                onClick={() => onChangePreviewGrade('prep1')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  displayGrade === 'prep1'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                الصف الأول الإعدادي
              </button>
              <button
                type="button"
                onClick={() => onChangePreviewGrade('prep2')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  displayGrade === 'prep2'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                الصف الثاني الإعدادي
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate(user?.role === 'teacher' ? 'teacher-dashboard' : 'home')}
            className="px-4 py-2 rounded-lg bg-white/60 backdrop-blur-md border border-white/75 hover:bg-white/80 text-slate-800 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {user?.role === 'teacher' ? 'العودة للوحة تحكم المعلم' : 'العودة للرئيسية'}
          </button>
        </div>
      </div>

      {/* Top Section: Student Progress + Leaderboard (Name and Progress Level Only) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 5 cols: Personal Progress Level (Name & Progress Level Only) */}
        <div className={`lg:col-span-5 rounded-2xl p-6 flex flex-col justify-between space-y-6 ${glassCard}`}>
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                مستوى تقدمك في {gradeTitle}
              </h2>
              <Award className="w-5 h-5 text-blue-600" aria-hidden="true" />
            </div>

            {user && learnerSummary ? (
              <div className="space-y-5 pt-2">
                <div className="flex items-center justify-between gap-4 border-b border-slate-200/70 pb-4">
                  <span className="text-xs font-semibold text-slate-500">الاسم</span>
                  <span className="font-display text-base font-bold text-slate-900">
                    {learnerSummary.username}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-700">
                      مستوى التقدم: <strong className="text-blue-700">{learnerSummary.level_label}</strong>
                    </span>
                    <span className="font-mono font-bold text-blue-600 tabular-nums">
                      {learnerSummary.progress_pct}%
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-300"
                      style={{ width: `${learnerSummary.progress_pct}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  سجّل دخولك كطالب واختر صفك لمتابعة مستوى تقدمك واجتياز اختبارات الدروس.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  تسجيل دخول الطالب
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 7 cols: Grade-Specific Leaderboard (Name & Progress Level Only) */}
        {leaderboardEnabled ? (
          <div className={`lg:col-span-7 rounded-2xl p-6 flex flex-col justify-between space-y-4 ${glassCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {leaderboardTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {leaderboardSubtitle}
                </p>
              </div>

              {topLeader && (
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-50/75 backdrop-blur-sm border border-amber-200/80 rounded-lg px-3 py-1.5">
                  <Trophy className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  <span>{topLeader.username}</span>
                </div>
              )}
            </div>

            {loading && leaderboard.length === 0 ? (
              <div className="space-y-2 py-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-10 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                لا يوجد طلاب معروضون في لوحة متصدري {gradeTitle} حالياً.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 px-3 font-semibold">الاسم</th>
                      <th className="py-2.5 px-3 font-semibold text-left">مستوى التقدم</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60">
                    {leaderboard.map((entry) => (
                      <tr
                        key={entry.id}
                        className={
                          entry.is_current_user
                            ? 'bg-blue-50/60 font-semibold'
                            : 'hover:bg-white/40 transition-colors'
                        }
                      >
                        <td className="py-3.5 px-3 text-slate-900">
                          <span>{entry.username}</span>
                          {entry.is_current_user && (
                            <span className="text-xs text-blue-600 mr-2">(أنت)</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center justify-end gap-3">
                            <span className="text-xs font-semibold text-blue-700 whitespace-nowrap">
                              {entry.level_label}
                            </span>
                            <div className="w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden hidden sm:block">
                              <div
                                className="h-full bg-blue-600 rounded-full"
                                style={{ width: `${entry.progress_pct}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs font-bold tabular-nums text-slate-700 w-9 text-left">
                              {entry.progress_pct}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className={`lg:col-span-7 rounded-2xl p-6 flex flex-col justify-center items-center text-center space-y-2 ${glassCard}`}>
            <Trophy className="w-8 h-8 text-slate-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-slate-900">{leaderboardTitle}</h2>
            <p className="text-sm text-slate-600">
              تم إخفاء لوحة المتصدرين مؤقتاً من قِبل المعلم. يمكنك متابعة مستوى تقدمك الشخصي في اللوحة الجانبية.
            </p>
          </div>
        )}
      </section>

      {/* Grade Units Grid */}
      <section className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            وحدات ودروس {gradeTitle}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            تحتوي كل وحدة على فيديوهات شرح مبسطة، اختبار تفاعلي بعد كل فيديو، وملخص PDF جاهز للتنزيل.
          </p>
        </div>

        {visibleCourses.length === 0 ? (
          <div className={`rounded-2xl p-10 text-center text-sm text-slate-600 ${glassCard}`}>
            لا توجد وحدات منشورة لـ {gradeTitle} حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleCourses.map((course) => (
              <button
                key={course.slug}
                type="button"
                onClick={() => onSelectCourse(course.slug)}
                className={`group text-right rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 grid grid-cols-1 sm:grid-cols-12 items-stretch cursor-pointer ${glassCardInteractive}`}
              >
                <div className="sm:col-span-5 bg-slate-100/70 overflow-hidden min-h-[190px]">
                  <img
                    src={course.image_url}
                    alt={course.app_name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>

                <div className="sm:col-span-7 p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-bold text-blue-700 text-sm">{course.app_name}</span>
                      <span className="flex items-center gap-1 font-mono tabular-nums whitespace-nowrap">
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{course.total_views} مشاهدة</span>
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                      {course.title_ar}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {course.summary_ar}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="tabular-nums">{course.lesson_count} دروس</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <ClipboardCheck className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
                        <span>اختبار بعد كل فيديو</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PDF</span>
                      </span>
                      <span className="text-blue-600 font-semibold flex items-center gap-1 whitespace-nowrap">
                        <span>ابدأ الدروس</span>
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </div>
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
