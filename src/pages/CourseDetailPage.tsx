import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  Lock,
  PlayCircle,
  RotateCcw,
  XCircle
} from 'lucide-react';
import { formatDuration, getGlassSurfaceClass, getGradeLabel } from '../api.ts';
import { LessonVideoPlayer } from '../components/LessonVideoPlayer.tsx';
import type {
  CardTransparency,
  CourseDetail,
  LessonVideo,
  PageRoute,
  QuizAttemptSummary
} from '../types.ts';

interface CourseDetailPageProps {
  course: CourseDetail | null;
  videos: LessonVideo[];
  cardTransparency?: CardTransparency;
  loading: boolean;
  isAuthenticated: boolean;
  isMarkingComplete: boolean;
  onRecordView: (videoId: number) => void;
  onMarkComplete: (videoId: number) => void;
  onSubmitQuiz: (videoId: number, answers: number[]) => Promise<QuizAttemptSummary>;
  onNavigate: (page: PageRoute) => void;
}

export function CourseDetailPage({
  course,
  videos,
  cardTransparency = 'high',
  loading,
  isAuthenticated,
  isMarkingComplete,
  onRecordView,
  onMarkComplete,
  onSubmitQuiz,
  onNavigate
}: CourseDetailPageProps) {
  const [selectedVideoId, setSelectedVideoId] = useState<number | null>(null);
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  // Post-video quiz state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [isRetakingQuiz, setIsRetakingQuiz] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  const glassCard = getGlassSurfaceClass(cardTransparency, false);

  useEffect(() => {
    if (videos.length > 0 && !videos.some((v) => v.id === selectedVideoId)) {
      setSelectedVideoId(videos[0].id);
    }
  }, [videos, selectedVideoId]);

  const activeVideo = videos.find((v) => v.id === selectedVideoId) || videos[0];

  // Reset local quiz selection when switching videos
  useEffect(() => {
    setSelectedAnswers({});
    setIsRetakingQuiz(false);
    setQuizError(null);
  }, [activeVideo?.id]);

  if (loading || !course) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="h-8 w-48 bg-slate-200 rounded-lg animate-pulse" />
        <div className="h-96 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  const watchedCount = videos.filter((v) => v.watched).length;
  const passedQuizCount = videos.filter((v) => v.last_attempt?.passed).length;

  const quizQuestions = activeVideo?.quiz_questions || [];
  const lastAttempt = activeVideo?.last_attempt || null;
  const canTakeQuiz = Boolean(isAuthenticated && activeVideo?.watched);
  const showingResults = Boolean(lastAttempt && !isRetakingQuiz);

  const handleSelectOption = (questionIndex: number, optionIndex: number) => {
    setQuizError(null);
    setSelectedAnswers((prev) => ({ ...prev, [questionIndex]: optionIndex }));
  };

  const handleQuizSubmit = async () => {
    if (!activeVideo) return;
    setQuizError(null);
    const orderedAnswers = quizQuestions.map((_, idx) => selectedAnswers[idx] ?? -1);
    if (orderedAnswers.some((ans) => ans === -1)) {
      setQuizError('يرجى اختيار إجابة لكل سؤال قبل إرسال الاختبار.');
      return;
    }

    setSubmittingQuiz(true);
    try {
      await onSubmitQuiz(activeVideo.id, orderedAnswers);
      setIsRetakingQuiz(false);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'تعذر تصحيح الاختبار، يرجى المحاولة مجدداً.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Breadcrumb & Header */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => onNavigate('courses')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
          <span>العودة إلى دروس {getGradeLabel(course.grade_level)}</span>
        </button>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-blue-600">
              {getGradeLabel(course.grade_level)} <span aria-hidden="true">·</span> {course.app_name}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              {course.title_ar}
            </h1>
          </div>

          <div className={`text-sm font-semibold text-slate-700 rounded-xl px-4 py-2 tabular-nums flex items-center gap-3 ${glassCard}`}>
            <span>المشاهدة: {watchedCount} / {videos.length}</span>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span className="text-teal-700">الاختبارات المجتازة: {passedQuizCount} / {videos.length}</span>
          </div>
        </div>
      </div>

      {/* Main Split: Active Video Player + Post-Video Quiz + Playlist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          {activeVideo && (
            <>
              <LessonVideoPlayer
                course={course}
                video={activeVideo}
                cardTransparency={cardTransparency}
                isAuthenticated={isAuthenticated}
                isMarkingComplete={isMarkingComplete}
                onRecordView={onRecordView}
                onMarkComplete={onMarkComplete}
                onRequireAuth={() => onNavigate('login')}
              />

              {/* Post-Video Interactive Quiz Card */}
              <section
                aria-label="اختبار ما بعد الفيديو"
                className={`rounded-2xl p-6 space-y-5 border-2 ${
                  canTakeQuiz
                    ? 'border-blue-300/90'
                    : 'border-slate-200/80'
                } ${glassCard}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-700 flex items-center justify-center shrink-0">
                      <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        اختبار الدرس التفاعلي (بعد الاستماع للفيديو)
                      </h2>
                      <p className="text-xs text-slate-600">
                        {quizQuestions.length > 0
                          ? `يتكون الاختبار من ${quizQuestions.length} أسئلة اختيار من متعدد لقياس فهمك للدرس.`
                          : 'لم يضف المعلم أسئلة اختبار لهذا الدرس بعد.'}
                      </p>
                    </div>
                  </div>

                  {lastAttempt && (
                    <span
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono tabular-nums ${
                        lastAttempt.passed
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      درجتك: {lastAttempt.score} / {lastAttempt.total_questions}{' '}
                      {lastAttempt.passed ? '· ناجح' : '· أعد المحاولة'}
                    </span>
                  )}
                </div>

                {quizQuestions.length === 0 ? (
                  <p className="text-sm text-slate-600 py-2">
                    استمع جيداً لمحاور الفيديو، ويمكنك سؤال مساعد ICT الذكي أو مراسلة المعلم لأي استفسار.
                  </p>
                ) : !isAuthenticated ? (
                  <div className="p-5 rounded-xl bg-slate-50/90 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <Lock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-900">
                          سجّل دخولك لفتح اختبار هذا الفيديو
                        </p>
                        <p className="text-xs text-slate-600">
                          بعد الدخول والاستماع للفيديو سيفتح لك الاختبار وتُحسب نتيجتك في مستوى التقدم.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      تسجيل الدخول الآن
                    </button>
                  </div>
                ) : !activeVideo.watched && !lastAttempt ? (
                  <div className="p-5 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <Lock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-900">
                          يفتح الاختبار فور انتهائك من الاستماع إلى الفيديو
                        </p>
                        <p className="text-xs text-slate-600">
                          شغّل الفيديو بالأعلى حتى نهايته، أو اضغط على زر التأكيد بمجرد إتمام الاستماع.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isMarkingComplete}
                      onClick={() => onMarkComplete(activeVideo.id)}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {isMarkingComplete ? 'جارٍ فتح الاختبار...' : 'أتممت الاستماع — افتح الاختبار'}
                    </button>
                  </div>
                ) : showingResults && lastAttempt ? (
                  <div className="space-y-4">
                    <div
                      className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                        lastAttempt.passed
                          ? 'bg-emerald-50/90 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50/90 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {lastAttempt.passed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                        ) : (
                          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
                        )}
                        <div>
                          <p className="text-sm font-bold">
                            {lastAttempt.passed
                              ? `أحسنت! اجتزت اختبار الدرس بنتيجة ${lastAttempt.score} من ${lastAttempt.total_questions}`
                              : `حصلت على ${lastAttempt.score} من ${lastAttempt.total_questions} — راجع الشرح ثم أعد المحاولة`}
                          </p>
                          <p className="text-xs opacity-80">
                            تم حفظ نتيجتك وتحديث مستواك التعليمي تلقائياً.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAnswers({});
                          setIsRetakingQuiz(true);
                          setQuizError(null);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-blue-500 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>إعادة الاختبار</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {lastAttempt.results.map((res, idx) => (
                        <div
                          key={res.question_id}
                          className={`p-4 rounded-xl border space-y-2 ${
                            res.is_correct
                              ? 'bg-white/80 border-emerald-200'
                              : 'bg-white/80 border-red-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-bold text-slate-900">
                              <span className="font-mono text-blue-600 ml-1.5">{idx + 1}.</span>
                              {res.question_ar}
                            </p>
                            {res.is_correct ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                <span>صحيح</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 shrink-0">
                                <XCircle className="w-4 h-4" aria-hidden="true" />
                                <span>خطأ</span>
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {res.options.map((opt, oIdx) => {
                              const isCorrectOpt = oIdx === res.correct_index;
                              const isChosenWrong = oIdx === res.selected_index && !res.is_correct;
                              return (
                                <div
                                  key={oIdx}
                                  className={`px-3 py-2 rounded-lg border ${
                                    isCorrectOpt
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                                      : isChosenWrong
                                        ? 'bg-red-50 border-red-300 text-red-900'
                                        : 'bg-slate-50/70 border-slate-200 text-slate-600'
                                  }`}
                                >
                                  {opt}
                                </div>
                              );
                            })}
                          </div>

                          {res.explanation_ar && (
                            <p className="text-xs text-slate-600 bg-blue-50/60 border border-blue-100 rounded-lg p-2.5 leading-relaxed">
                              <strong className="text-blue-800">التوضيح: </strong>
                              {res.explanation_ar}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {quizError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                        <span>{quizError}</span>
                      </div>
                    )}

                    {quizQuestions.map((q, qIdx) => (
                      <div key={q.id} className="p-4 rounded-xl bg-white/75 border border-slate-200 space-y-3">
                        <p className="text-sm font-bold text-slate-900">
                          <span className="font-mono text-blue-600 ml-1.5">{qIdx + 1}.</span>
                          {q.question_ar}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {q.options.map((opt, optIdx) => {
                            const selected = selectedAnswers[qIdx] === optIdx;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => handleSelectOption(qIdx, optIdx)}
                                className={`text-right px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-2.5 ${
                                  selected
                                    ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold shadow-sm'
                                    : 'border-slate-200 bg-white hover:border-blue-300 text-slate-700'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                    selected ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                                  }`}
                                >
                                  {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                </span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      {isRetakingQuiz && lastAttempt ? (
                        <button
                          type="button"
                          onClick={() => setIsRetakingQuiz(false)}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          عرض النتيجة السابقة
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">
                          اختر الإجابة الصحيحة لكل سؤال ثم اضغط تصحيح الاختبار.
                        </span>
                      )}

                      <button
                        type="button"
                        disabled={submittingQuiz}
                        onClick={handleQuizSubmit}
                        className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                        <span>{submittingQuiz ? 'جارٍ التصحيح...' : 'إرسال وتصحيح الاختبار'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Active Video Summary & Key Points */}
              <div className={`rounded-2xl p-6 space-y-4 ${glassCard}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {activeVideo.title_ar}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 tabular-nums">
                    <Eye className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    <span>{activeVideo.view_count.toLocaleString('en-US')} مشاهدة مسجلة</span>
                  </span>
                </div>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {activeVideo.description_ar}
                </p>
                <div className="pt-3 border-t border-slate-200/60">
                  <p className="text-xs font-semibold text-slate-500 mb-2">
                    أبرز نقاط الدرس
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-slate-700">
                    {activeVideo.key_points.map((pt, idx) => (
                      <li key={idx} className="bg-white/40 border border-white/70 rounded-xl p-3">
                        <span className="font-mono text-xs text-blue-600 ml-1.5">0{idx + 1}.</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Playlist & PDF Guide Column */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Unit Videos List */}
          <div className={`rounded-2xl overflow-hidden ${glassCard}`}>
            <div className="p-4 border-b border-slate-200/60 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" aria-hidden="true" />
                <span>دروس الوحدة ({videos.length})</span>
              </h2>
            </div>

            <div className="divide-y divide-slate-200/50 max-h-[520px] overflow-y-auto">
              {videos.map((v) => {
                const isSelected = activeVideo?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVideoId(v.id)}
                    className={`w-full text-right p-4 transition-colors flex items-start gap-3 cursor-pointer ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-white/40'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {v.last_attempt?.passed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                      ) : v.watched ? (
                        <ClipboardCheck className="w-5 h-5 text-blue-600" aria-hidden="true" />
                      ) : (
                        <PlayCircle
                          className={`w-5 h-5 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <p
                        className={`text-sm font-semibold leading-snug ${
                          isSelected ? 'text-blue-700' : 'text-slate-900'
                        }`}
                      >
                        {v.title_ar}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                        <span>{formatDuration(v.duration_sec)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{v.quiz_questions.length} أسئلة</span>
                        {v.last_attempt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className={v.last_attempt.passed ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                              {v.last_attempt.score}/{v.last_attempt.total_questions}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unit PDF Card */}
          <div className={`rounded-2xl p-6 space-y-4 ${glassCard}`}>
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-slate-900">
                  {course.pdf_title_ar}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {course.pdf_summary_ar}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowPdfPreview((prev) => !prev)}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 hover:border-blue-600 text-slate-800 hover:text-blue-600 text-sm font-semibold transition-colors cursor-pointer"
              >
                {showPdfPreview ? 'إخفاء ملخص PDF' : 'قراءة ملخص الوحدة'}
              </button>

              <a
                href={`/api/courses/${course.slug}/pdf`}
                download={`ict-besata-${course.slug}-guide.pdf`}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>تحميل ملخص PDF</span>
              </a>
            </div>
          </div>
        </aside>
      </div>

      {/* Expandable Rich PDF Syllabus Reader */}
      {showPdfPreview && (
        <section className={`rounded-2xl p-6 sm:p-8 space-y-6 ${glassCard}`}>
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200/60">
            <div>
              <p className="text-xs font-semibold text-blue-600">ملخص الوحدة · PDF</p>
              <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                {course.pdf_title_ar}
              </h2>
            </div>
            <a
              href={`/api/courses/${course.slug}/pdf`}
              download={`ict-besata-${course.slug}-guide.pdf`}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تنزيل نسخة PDF</span>
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {course.pdf_sections.map((sec, idx) => (
              <div key={idx} className="space-y-3 bg-white/40 border border-white/70 rounded-xl p-5">
                <h3 className="font-display text-base font-bold text-slate-900">
                  {sec.heading}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{sec.body}</p>
                <div className="pt-2 border-t border-slate-200">
                  <p className="text-xs font-semibold text-blue-700 mb-1">مثال تطبيقي:</p>
                  <p className="text-xs text-slate-700 leading-relaxed">{sec.prompt}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
