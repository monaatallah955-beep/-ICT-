import { getGradeLabel } from '../api.ts';
import type { AuthUser, PageRoute } from '../types.ts';

interface TopNavProps {
  currentPage: PageRoute;
  user: AuthUser | null;
  translucent?: boolean;
  onNavigate: (page: PageRoute) => void;
  onLogout: () => void;
}

export function TopNav({ currentPage, user, translucent = false, onNavigate, onLogout }: TopNavProps) {
  const learnerGradeNavLabel = user ? `دروس ${getGradeLabel(user.grade_level)}` : 'الدروس';

  const navItems: Array<{ id: PageRoute; label: string }> =
    currentPage === 'home'
      ? user?.role === 'teacher'
        ? [
            { id: 'home', label: 'الرئيسية' },
            { id: 'teacher-dashboard', label: 'لوحة تحكم المعلم' }
          ]
        : user
          ? [
              { id: 'home', label: 'الرئيسية' },
              { id: 'courses', label: learnerGradeNavLabel }
            ]
          : [{ id: 'home', label: 'الرئيسية' }]
      : user?.role === 'teacher'
        ? [
            { id: 'teacher-dashboard', label: 'لوحة تحكم المعلم' },
            { id: 'courses', label: 'معاينة الدروس' },
            { id: 'home', label: 'الصفحة الرئيسية' }
          ]
        : [
            { id: 'home', label: 'الرئيسية' },
            { id: 'courses', label: learnerGradeNavLabel },
            { id: 'contact', label: 'التواصل مع المعلم' }
          ];

  const isNavActive = (id: PageRoute) => {
    if (id === 'courses' && currentPage === 'course-detail') return true;
    return currentPage === id;
  };

  const handleBrandClick = () => {
    if (user?.role === 'teacher') {
      onNavigate('teacher-dashboard');
    } else if (user) {
      onNavigate('courses');
    } else {
      onNavigate('home');
    }
  };

  return (
    <header
      className={`sticky top-0 z-30 border-b ${
        translucent
          ? 'bg-white/60 backdrop-blur-xl border-white/75'
          : 'bg-white/95 backdrop-blur-sm border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={handleBrandClick}
          className="font-display text-xl font-extrabold tracking-tight text-slate-900 hover:text-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
        >
          <span>ICT ببساطة</span>
          <span className="hidden sm:inline text-xs font-semibold text-blue-600">للمرحلة الإعدادية</span>
        </button>

        {/* Zone 2: Concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  active
                    ? 'text-blue-600 border-blue-600 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              تسجيل خروج
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              تسجيل دخول
            </button>
          )}
        </div>
      </div>

      {/* Mobile compact nav row */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium text-slate-600">
        {navItems.map((item) => {
          const active = isNavActive(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'text-blue-600 font-semibold' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
