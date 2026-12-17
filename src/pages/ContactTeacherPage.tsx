import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, MessageSquare, Send } from 'lucide-react';
import { apiRequest, formatArabicDate, getGlassSurfaceClass, getGradeLabel } from '../api.ts';
import type { AuthUser, CardTransparency, CourseOverview, PageRoute, TeacherMessage } from '../types.ts';

interface ContactTeacherPageProps {
  user: AuthUser | null;
  token: string | null;
  courses?: CourseOverview[];
  messages: TeacherMessage[];
  loading: boolean;
  cardTransparency?: CardTransparency;
  onMessageCreated: (msg: TeacherMessage) => void;
  onNavigate: (page: PageRoute) => void;
}

const FALLBACK_TOPICS = [
  { slug: 'prep1-ict-basics', label: 'أولى إعدادي — الأنظمة الذكية والشبكات' },
  { slug: 'prep1-digital-tools', label: 'أولى إعدادي — التكنولوجيا الخضراء وقواعد البيانات' },
  { slug: 'prep2-web-ai', label: 'ثانية إعدادي — تصميم الويب والذكاء الاصطناعي' },
  { slug: 'prep2-cyber-data', label: 'ثانية إعدادي — الأمن السيبراني والخوارزميات' }
];

export function ContactTeacherPage({
  user,
  token,
  courses = [],
  messages,
  loading,
  cardTransparency = 'high',
  onMessageCreated,
  onNavigate
}: ContactTeacherPageProps) {
  const [courseSlug, setCourseSlug] = useState('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const topicOptions = [
    { slug: 'general', label: 'استفسار عام عن المنصة' },
    ...(courses.length > 0
      ? courses.map((c) => ({
          slug: c.slug,
          label: `${getGradeLabel(c.grade_level)} — ${c.title_ar}`
        }))
      : FALLBACK_TOPICS)
  ];

  if (!user || !token) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className={`${getGlassSurfaceClass(cardTransparency)} rounded-2xl p-8 text-center space-y-4`}>
          <MessageSquare className="w-10 h-10 text-blue-600 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            التواصل مع المعلم
          </h1>
          <p className="text-slate-600 text-sm sm:text-base max-w-md mx-auto">
            سجّل دخولك أولاً لتتمكن من إرسال استفساراتك مباشرة إلى معلم مادة ICT ببساطة ومتابعة ردوده.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            الانتقال لتسجيل الدخول
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (subject.trim().length < 3 || message.trim().length < 5) {
      setErrorMsg('يرجى كتابة موضوع واضح وتفاصيل رسالتك للمعلم.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ messageItem: TeacherMessage }>('/api/messages', {
        method: 'POST',
        token,
        body: {
          courseSlug,
          subject: subject.trim(),
          message: message.trim()
        }
      });
      onMessageCreated(res.messageItem);
      setSubject('');
      setMessage('');
      setSuccessMsg('تم إرسال رسالتك إلى المعلم بنجاح، وحفظها في سجلك.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إرسال الرسالة.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-600">الدعم التعليمي · ICT ببساطة</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            التواصل مع المعلم
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('courses')}
          className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
        >
          العودة إلى الدروس
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className={`lg:col-span-5 ${getGlassSurfaceClass(cardTransparency)} rounded-2xl p-6 space-y-5`}
        >
          <h2 className="font-display text-lg font-bold text-slate-900">أرسل استفسارك للمعلم</h2>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
            >
              <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="msg-topic" className="block text-sm font-semibold text-slate-800">
              الموضوع / الوحدة
            </label>
            <select
              id="msg-topic"
              value={courseSlug}
              onChange={(e) => setCourseSlug(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:border-blue-600 focus:outline-none"
            >
              {topicOptions.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="msg-subject" className="block text-sm font-semibold text-slate-800">
              عنوان الرسالة
            </label>
            <input
              id="msg-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="مثال: استفسار حول درس الشبكات أو وسوم HTML"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="msg-body" className="block text-sm font-semibold text-slate-800">
              تفاصيل الاستفسار
            </label>
            <textarea
              id="msg-body"
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="اكتب سؤالك بالتفصيل وسيقوم المعلم بمساعدتك..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال للمعلم'}</span>
          </button>
        </form>

        <div className={`lg:col-span-7 ${getGlassSurfaceClass(cardTransparency)} rounded-2xl p-6 space-y-4`}>
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              سجل مراسلاتك ({messages.length})
            </h2>
            <span className="text-xs text-slate-500">محفوظة في قاعدة البيانات</span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div key={n} className="h-24 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <MessageSquare className="w-9 h-9 text-slate-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700">لا توجد رسائل مرسلة حتى الآن</p>
              <p className="text-xs text-slate-500">
                أرسل أول سؤال للمعلم في أي من دروس المرحلة الإعدادية وسنحفظه هنا للمتابعة.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {messages.map((item) => (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-blue-600">
                      {topicOptions.find((t) => t.slug === item.course_slug)?.label || item.course_slug}
                    </span>
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          item.status === 'replied' ? 'text-blue-700' : 'text-emerald-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{item.status === 'replied' ? 'تم رد المعلم' : 'تم الإرسال'}</span>
                      </span>
                      <span className="font-mono tabular-nums">{formatArabicDate(item.created_at)}</span>
                    </div>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">{item.subject}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.message}</p>
                  {item.teacher_reply && (
                    <div className="mt-2 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-950">
                      <p className="text-xs font-bold text-blue-700 mb-1">رد المعلم:</p>
                      <p>{item.teacher_reply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
