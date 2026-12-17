import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpenCheck,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User
} from 'lucide-react';
import { apiRequest, getGlassSurfaceClass } from '../api.ts';
import type { AuthUser, CardTransparency, GradeLevel, PageRoute, UserRole } from '../types.ts';

interface LoginPageProps {
  cardTransparency?: CardTransparency;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onNavigate: (page: PageRoute) => void;
}

export function LoginPage({ cardTransparency = 'high', onAuthSuccess, onNavigate }: LoginPageProps) {
  const [role, setRole] = useState<UserRole>('learner');
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('prep1');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [teacherPasscode, setTeacherPasscode] = useState('');
  const [teacherStatus, setTeacherStatus] = useState<{
    teacherClaimed: boolean;
    passcodeConfigured: boolean;
  }>({ teacherClaimed: false, passcodeConfigured: false });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ teacherClaimed: boolean; passcodeConfigured: boolean }>('/api/auth/teacher-status')
      .then((data) => setTeacherStatus(data))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !username.trim() || !password) {
      setErrorMsg('يرجى تعبئة البريد الإلكتروني والاسم وكلمة المرور للمتابعة.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest<{ token: string; user: AuthUser }>(
        '/api/auth/register-or-login',
        {
          method: 'POST',
          body: {
            email: email.trim(),
            username: username.trim(),
            password,
            role,
            gradeLevel: role === 'learner' ? gradeLevel : 'prep1',
            teacherPasscode: teacherPasscode.trim(),
            mode: 'register'
          }
        }
      );
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className={`max-w-lg mx-auto ${getGlassSurfaceClass(cardTransparency)} rounded-2xl p-6 sm:p-8 space-y-6`}>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>العودة للصفحة الرئيسية</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            الدخول إلى منصة ICT ببساطة
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            تكنولوجيا المعلومات والاتصالات للمرحلة الإعدادية — اختر صفتك (طالب أو معلم) للمتابعة.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role Selector: طالب أو معلم */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800">
              الدخول كـ
            </label>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="الدخول كـ">
              <button
                type="button"
                role="radio"
                aria-checked={role === 'learner'}
                onClick={() => {
                  setRole('learner');
                  setErrorMsg(null);
                }}
                className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer flex items-center gap-3 ${
                  role === 'learner'
                    ? 'border-blue-600 bg-blue-50/80 text-blue-900'
                    : 'border-slate-200/80 bg-white/70 hover:border-slate-300 text-slate-700'
                }`}
              >
                <GraduationCap
                  className={`w-5 h-5 shrink-0 ${role === 'learner' ? 'text-blue-600' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold">طالب</p>
                  <p className="text-xs text-slate-500">الدروس والاختبارات</p>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={role === 'teacher'}
                onClick={() => {
                  setRole('teacher');
                  setErrorMsg(null);
                }}
                className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer flex items-center gap-3 ${
                  role === 'teacher'
                    ? 'border-blue-600 bg-blue-50/80 text-blue-900'
                    : 'border-slate-200/80 bg-white/70 hover:border-slate-300 text-slate-700'
                }`}
              >
                <ShieldCheck
                  className={`w-5 h-5 shrink-0 ${role === 'teacher' ? 'text-blue-600' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold">معلم</p>
                  <p className="text-xs text-slate-500">إدارة الدروس والاختبارات</p>
                </div>
              </button>
            </div>
          </div>

          {/* Student Grade Selector: الصف الأول / الصف الثاني */}
          {role === 'learner' && (
            <div className="space-y-2 p-4 rounded-xl bg-blue-50/60 border border-blue-200/80">
              <label className="block text-sm font-bold text-slate-900">
                اختر الصف الدراسي
              </label>
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="اختر الصف الدراسي">
                <button
                  type="button"
                  role="radio"
                  aria-checked={gradeLevel === 'prep1'}
                  onClick={() => setGradeLevel('prep1')}
                  className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex items-center gap-2.5 ${
                    gradeLevel === 'prep1'
                      ? 'border-blue-600 bg-white text-blue-800 shadow-sm'
                      : 'border-slate-200 bg-white/60 hover:bg-white text-slate-700'
                  }`}
                >
                  <BookOpenCheck
                    className={`w-4 h-4 shrink-0 ${gradeLevel === 'prep1' ? 'text-blue-600' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-bold">الصف الأول</p>
                    <p className="text-[11px] text-slate-500">أولى إعدادي ICT</p>
                  </div>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={gradeLevel === 'prep2'}
                  onClick={() => setGradeLevel('prep2')}
                  className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex items-center gap-2.5 ${
                    gradeLevel === 'prep2'
                      ? 'border-blue-600 bg-white text-blue-800 shadow-sm'
                      : 'border-slate-200 bg-white/60 hover:bg-white text-slate-700'
                  }`}
                >
                  <BookOpenCheck
                    className={`w-4 h-4 shrink-0 ${gradeLevel === 'prep2' ? 'text-blue-600' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-bold">الصف الثاني</p>
                    <p className="text-[11px] text-slate-500">ثانية إعدادي ICT</p>
                  </div>
                </button>
              </div>
              <p className="text-xs text-slate-600">
                سيتم توجيهك مباشرة إلى صفحة دروس {gradeLevel === 'prep1' ? 'الصف الأول الإعدادي' : 'الصف الثاني الإعدادي'} المخصصة لك.
              </p>
            </div>
          )}

          {role === 'teacher' && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
              {teacherStatus.passcodeConfigured
                ? 'أدخل بيانات المعلم مع رمز التحقق للوصول إلى لوحة إدارة منصة ICT ببساطة.'
                : !teacherStatus.teacherClaimed
                  ? 'لم يتم تعيين حساب المعلم الرئيسي بعد؛ سيتم ربط أول تسجيل بدور "معلم" كحساب إدارة المنصة.'
                  : 'أدخل البريد الإلكتروني وكلمة المرور الخاصين بحساب المعلم للدخول إلى لوحة التحكم.'}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-sm font-semibold text-slate-800">
              البريد الإلكتروني
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="login-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm text-right focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-username" className="block text-sm font-semibold text-slate-800">
              {role === 'teacher' ? 'اسم المعلم' : 'اسم الطالب'}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="login-username"
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={role === 'teacher' ? 'مثال: أ. أحمد محمود' : 'مثال: يوسف أحمد'}
                className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-sm font-semibold text-slate-800">
              كلمة المرور
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="login-password"
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {role === 'teacher' && teacherStatus.passcodeConfigured && (
            <div className="space-y-1.5">
              <label htmlFor="teacher-passcode" className="block text-sm font-semibold text-slate-800">
                رمز التحقق للمعلم
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="teacher-passcode"
                  type="password"
                  value={teacherPasscode}
                  onChange={(e) => setTeacherPasscode(e.target.value)}
                  placeholder="أدخل رمز المعلم إذا كنت تسجل لأول مرة"
                  className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'جارٍ التسجيل والدخول...'
              : role === 'teacher'
                ? 'دخول لوحة تحكم المعلم'
                : `دخول دروس ${gradeLevel === 'prep1' ? 'الصف الأول' : 'الصف الثاني'}`}
          </button>
        </form>
      </div>
    </div>
  );
}
