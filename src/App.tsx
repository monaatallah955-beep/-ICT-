import { useCallback, useEffect, useState } from 'react';
import { Headphones, Mail, MessageSquare, Phone } from 'lucide-react';
import { apiRequest, getGlassSurfaceClass, getGradeLabel } from './api.ts';
import { TopNav } from './components/TopNav.tsx';
import { AnimatedCoursesBackground } from './components/AnimatedCoursesBackground.tsx';
import { BaseeraChatbot } from './components/BaseeraChatbot.tsx';
import { ContactTeacherPage } from './pages/ContactTeacherPage.tsx';
import { CourseDetailPage } from './pages/CourseDetailPage.tsx';
import { CoursesPage } from './pages/CoursesPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LearnerHubPage } from './pages/LearnerHubPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { TeacherDashboardPage } from './pages/TeacherDashboardPage.tsx';
import type {
  AuthUser,
  CourseDetail,
  CourseOverview,
  GradeLevel,
  HomeContentSettings,
  LeaderboardEntry,
  LeaderboardSettings,
  LearnerSummary,
  LessonVideo,
  PageRoute,
  PlatformDesignSettings,
  QuizAttemptSummary,
  TeacherDashboardData,
  TeacherMessage
} from './types.ts';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [selectedCourseSlug, setSelectedCourseSlug] = useState<string>('prep1-ict-basics');
  const [previewGrade, setPreviewGrade] = useState<GradeLevel>('prep1');

  // Auth held strictly in React memory
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  // Overview / Home / Platform Design state
  const [homeContent, setHomeContent] = useState<HomeContentSettings | null>(null);
  const [platformDesign, setPlatformDesign] = useState<PlatformDesignSettings | null>(null);
  const [introVideoViews, setIntroVideoViews] = useState<number>(0);
  const [visitorCount, setVisitorCount] = useState<number>(0);
  const [overviewLoading, setOverviewLoading] = useState<boolean>(true);

  // Courses dashboard & leaderboard state
  const [courses, setCourses] = useState<CourseOverview[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardSettings, setLeaderboardSettings] = useState<LeaderboardSettings | null>(null);
  const [learnerSummary, setLearnerSummary] = useState<LearnerSummary | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState<boolean>(false);

  // Course detail state
  const [courseDetail, setCourseDetail] = useState<CourseDetail | null>(null);
  const [courseVideos, setCourseVideos] = useState<LessonVideo[]>([]);
  const [courseDetailLoading, setCourseDetailLoading] = useState<boolean>(false);
  const [isMarkingComplete, setIsMarkingComplete] = useState<boolean>(false);

  // Teacher messages
  const [messages, setMessages] = useState<TeacherMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState<boolean>(false);

  // Teacher control dashboard
  const [teacherData, setTeacherData] = useState<TeacherDashboardData | null>(null);
  const [teacherLoading, setTeacherLoading] = useState<boolean>(false);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const data = await apiRequest<{
        introVideoViews: number;
        visitorCount: number;
        courses: CourseOverview[];
        homeContent?: HomeContentSettings;
        platformDesign?: PlatformDesignSettings;
      }>('/api/overview');
      setIntroVideoViews(data.introVideoViews);
      setVisitorCount(data.visitorCount);
      if (data.homeContent) {
        setHomeContent(data.homeContent);
      }
      if (data.platformDesign) {
        setPlatformDesign(data.platformDesign);
      }
      setCourses(data.courses);
    } catch {
      // Handled gracefully with empty fallback
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const loadCoursesDashboard = useCallback(
    async (activeToken: string | null, gradeParam?: GradeLevel) => {
      setDashboardLoading(true);
      try {
        const qs = gradeParam ? `?grade=${gradeParam}` : '';
        const data = await apiRequest<{
          courses: CourseOverview[];
          leaderboard: LeaderboardEntry[];
          leaderboardSettings?: LeaderboardSettings;
          currentLearnerSummary: LearnerSummary | null;
          platformDesign?: PlatformDesignSettings;
        }>(`/api/courses-dashboard${qs}`, { token: activeToken });
        setCourses(data.courses);
        setLeaderboard(data.leaderboard);
        if (data.leaderboardSettings) {
          setLeaderboardSettings(data.leaderboardSettings);
        }
        setLearnerSummary(data.currentLearnerSummary);
        if (data.platformDesign) {
          setPlatformDesign(data.platformDesign);
        }
      } catch {
        // Ignore transient error
      } finally {
        setDashboardLoading(false);
      }
    },
    []
  );

  const loadCourseDetail = useCallback(async (slug: string, activeToken: string | null) => {
    setCourseDetailLoading(true);
    try {
      const data = await apiRequest<{
        course: CourseDetail;
        videos: LessonVideo[];
      }>(`/api/courses/${slug}`, { token: activeToken });
      setCourseDetail(data.course);
      setCourseVideos(data.videos);
    } catch {
      setCourseDetail(null);
      setCourseVideos([]);
    } finally {
      setCourseDetailLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async (activeToken: string | null) => {
    if (!activeToken) {
      setMessages([]);
      return;
    }
    setMessagesLoading(true);
    try {
      const data = await apiRequest<{ messages: TeacherMessage[] }>('/api/messages', {
        token: activeToken
      });
      setMessages(data.messages);
    } catch {
      setMessages([]);
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  const loadTeacherDashboard = useCallback(async (activeToken: string | null) => {
    if (!activeToken) {
      setTeacherData(null);
      return;
    }
    setTeacherLoading(true);
    try {
      const data = await apiRequest<TeacherDashboardData>('/api/teacher/dashboard', {
        token: activeToken
      });
      setTeacherData(data);
    } catch {
      setTeacherData(null);
    } finally {
      setTeacherLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
    loadCoursesDashboard(null, 'prep1');
  }, [loadOverview, loadCoursesDashboard]);

  const effectiveGradeForCourses: GradeLevel =
    user?.role === 'learner' ? user.grade_level : previewGrade;

  const navigateTo = (page: PageRoute) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (page === 'home') {
      loadOverview();
    } else if (page === 'courses' || page === 'hub') {
      loadCoursesDashboard(token, effectiveGradeForCourses);
    } else if (page === 'contact') {
      loadMessages(token);
    } else if (page === 'teacher-dashboard' && user?.role === 'teacher') {
      loadTeacherDashboard(token);
    }
  };

  const handleChangePreviewGrade = (grade: GradeLevel) => {
    setPreviewGrade(grade);
    loadCoursesDashboard(token, grade);
  };

  const handleSelectCourse = (slug: string) => {
    setSelectedCourseSlug(slug);
    setCurrentPage('course-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    loadCourseDetail(slug, token);
  };

  const handleAuthSuccess = (newToken: string, newUser: AuthUser) => {
    setToken(newToken);
    setUser(newUser);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    loadOverview();

    if (newUser.role === 'teacher') {
      loadCoursesDashboard(newToken, previewGrade);
      setCurrentPage('teacher-dashboard');
      loadTeacherDashboard(newToken);
    } else {
      // Redirect student directly to their dedicated grade lessons page
      setPreviewGrade(newUser.grade_level);
      loadCoursesDashboard(newToken, newUser.grade_level);
      loadMessages(newToken);
      setCurrentPage('courses');
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setLearnerSummary(null);
    setMessages([]);
    setTeacherData(null);
    setCurrentPage('home');
    loadOverview();
    loadCoursesDashboard(null, previewGrade);
    if (currentPage === 'course-detail') {
      loadCourseDetail(selectedCourseSlug, null);
    }
  };

  const handleIntroVideoView = async () => {
    try {
      const res = await apiRequest<{ introVideoViews: number }>('/api/intro-video/view', {
        method: 'POST'
      });
      setIntroVideoViews(res.introVideoViews);
    } catch {
      // Ignore error
    }
  };

  const handleRecordLessonView = async (videoId: number) => {
    try {
      const res = await apiRequest<{ videoId: number; view_count: number }>(
        `/api/videos/${videoId}/view`,
        { method: 'POST' }
      );
      setCourseVideos((prev) =>
        prev.map((v) => (v.id === videoId ? { ...v, view_count: res.view_count } : v))
      );
      loadCoursesDashboard(token, effectiveGradeForCourses);
    } catch {
      // Ignore error
    }
  };

  const handleMarkLessonComplete = async (videoId: number) => {
    if (!token) return;
    setIsMarkingComplete(true);
    try {
      await apiRequest(`/api/videos/${videoId}/complete`, {
        method: 'POST',
        token
      });
      setCourseVideos((prev) =>
        prev.map((v) => (v.id === videoId ? { ...v, watched: true } : v))
      );
      loadCoursesDashboard(token, effectiveGradeForCourses);
    } catch {
      // Ignore error
    } finally {
      setIsMarkingComplete(false);
    }
  };

  const handleSubmitQuiz = async (
    videoId: number,
    answers: number[]
  ): Promise<QuizAttemptSummary> => {
    if (!token) {
      throw new Error('يرجى تسجيل الدخول لإرسال الاختبار.');
    }
    const res = await apiRequest<{ attempt: QuizAttemptSummary }>(`/api/videos/${videoId}/quiz/submit`, {
      method: 'POST',
      token,
      body: { answers }
    });
    setCourseVideos((prev) =>
      prev.map((v) =>
        v.id === videoId ? { ...v, watched: true, last_attempt: res.attempt } : v
      )
    );
    loadCoursesDashboard(token, effectiveGradeForCourses);
    return res.attempt;
  };

  const handleMessageCreated = (msg: TeacherMessage) => {
    setMessages((prev) => [msg, ...prev]);
  };

  const isAnimatedBgPage = currentPage !== 'teacher-dashboard';
  const showAnimatedBg = isAnimatedBgPage && (platformDesign?.bg_enabled ?? true);
  const cardTransparency = platformDesign?.card_transparency ?? 'high';
  const supportEnabled = platformDesign?.support_enabled ?? true;
  const supportTitle = platformDesign?.support_title || 'الدعم الفني ومساعدة الطلاب';
  const supportNote =
    platformDesign?.support_note ||
    'للمساعدة في الدخول للصف الدراسي أو تشغيل الفيديوهات والاختبارات، تواصل معنا يومياً.';
  const supportPhone = platformDesign?.support_phone || '+20 10 0000 0000';
  const supportEmail = platformDesign?.support_email || 'support@ict-besata.edu';

  return (
    <div
      className={`relative min-h-screen flex flex-col text-[#0F172A] ${
        showAnimatedBg ? 'bg-transparent' : 'bg-[#F8FAFC]'
      }`}
    >
      <AnimatedCoursesBackground
        enabled={showAnimatedBg}
        theme={platformDesign?.bg_theme ?? 'ict-network'}
        speed={platformDesign?.bg_speed ?? 'normal'}
        primaryColor={platformDesign?.bg_primary_color ?? '#2563EB'}
        secondaryColor={platformDesign?.bg_secondary_color ?? '#0D9488'}
      />

      <TopNav
        currentPage={currentPage}
        user={user}
        translucent={showAnimatedBg}
        onNavigate={navigateTo}
        onLogout={handleLogout}
      />

      <main className="flex-1 relative z-10">
        {currentPage === 'home' && (
          <HomePage
            user={user}
            content={homeContent}
            introVideoViews={introVideoViews}
            visitorCount={visitorCount}
            courses={courses}
            loading={overviewLoading}
            cardTransparency={cardTransparency}
            onIntroVideoView={handleIntroVideoView}
            onNavigate={navigateTo}
            onSelectCourse={handleSelectCourse}
          />
        )}

        {currentPage === 'login' && (
          <LoginPage
            cardTransparency={cardTransparency}
            onAuthSuccess={handleAuthSuccess}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'hub' && user && (
          <LearnerHubPage
            user={user}
            summary={learnerSummary}
            cardTransparency={cardTransparency}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'hub' && !user && (
          <LoginPage
            cardTransparency={cardTransparency}
            onAuthSuccess={handleAuthSuccess}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'courses' && (
          <CoursesPage
            user={user}
            activeGrade={effectiveGradeForCourses}
            courses={courses}
            leaderboard={leaderboard}
            leaderboardSettings={leaderboardSettings}
            learnerSummary={learnerSummary}
            loading={dashboardLoading}
            cardTransparency={cardTransparency}
            onChangePreviewGrade={handleChangePreviewGrade}
            onSelectCourse={handleSelectCourse}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'course-detail' && (
          <CourseDetailPage
            course={courseDetail}
            videos={courseVideos}
            loading={courseDetailLoading}
            isAuthenticated={Boolean(user && token)}
            isMarkingComplete={isMarkingComplete}
            cardTransparency={cardTransparency}
            onRecordView={handleRecordLessonView}
            onMarkComplete={handleMarkLessonComplete}
            onSubmitQuiz={handleSubmitQuiz}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'contact' && (
          <ContactTeacherPage
            user={user}
            token={token}
            courses={courses}
            messages={messages}
            loading={messagesLoading}
            cardTransparency={cardTransparency}
            onMessageCreated={handleMessageCreated}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'teacher-dashboard' && user?.role === 'teacher' && token && (
          <TeacherDashboardPage
            user={user}
            token={token}
            data={teacherData}
            loading={teacherLoading}
            onRefresh={() => {
              loadTeacherDashboard(token);
              loadOverview();
              loadCoursesDashboard(token, previewGrade);
            }}
            onNavigate={navigateTo}
            onSelectCourse={handleSelectCourse}
          />
        )}

        {currentPage === 'teacher-dashboard' && (!user || user.role !== 'teacher') && (
          <LoginPage
            cardTransparency={cardTransparency}
            onAuthSuccess={handleAuthSuccess}
            onNavigate={navigateTo}
          />
        )}
      </main>

      <footer
        className={`relative z-10 mt-12 border-t ${
          showAnimatedBg
            ? 'bg-white/45 backdrop-blur-xl border-white/75'
            : 'bg-white border-slate-200'
        }`}
      >
        {(supportEnabled || currentPage !== 'home') && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-6 border-b border-slate-200/70">
            <div
              className={`grid grid-cols-1 gap-4 ${
                supportEnabled && currentPage !== 'home' ? 'lg:grid-cols-12' : 'lg:grid-cols-1'
              }`}
            >
              {/* Box 1: Independent Technical Support Box */}
              {supportEnabled && (
                <div
                  className={`${
                    currentPage !== 'home' ? 'lg:col-span-7' : 'lg:col-span-1'
                  } rounded-2xl p-6 flex flex-col justify-between gap-4 ${
                    showAnimatedBg
                      ? getGlassSurfaceClass(cardTransparency)
                      : 'bg-slate-50 border border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-teal-600/10 text-teal-700 flex items-center justify-center shrink-0">
                      <Headphones className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <h2 className="font-display text-base font-bold text-slate-900">{supportTitle}</h2>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{supportNote}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {supportPhone && (
                      <a
                        href={`tel:${supportPhone.replace(/\s+/g, '')}`}
                        dir="ltr"
                        className="px-4 py-2.5 rounded-xl bg-white/80 hover:bg-white border border-slate-200 hover:border-blue-400 text-slate-800 text-xs sm:text-sm font-mono font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                      >
                        <Phone className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                        <span>{supportPhone}</span>
                      </a>
                    )}

                    {supportEmail && (
                      <a
                        href={`mailto:${supportEmail}`}
                        dir="ltr"
                        className="px-4 py-2.5 rounded-xl bg-white/80 hover:bg-white border border-slate-200 hover:border-blue-400 text-slate-800 text-xs sm:text-sm font-mono font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                      >
                        <Mail className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
                        <span>{supportEmail}</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Box 2: Independent Teacher Contact Box (shown outside Home Page) */}
              {currentPage !== 'home' && (
                <div
                  className={`${
                    supportEnabled ? 'lg:col-span-5' : 'lg:col-span-1'
                  } rounded-2xl p-6 flex flex-col justify-between gap-4 ${
                    showAnimatedBg
                      ? getGlassSurfaceClass(cardTransparency)
                      : 'bg-slate-50 border border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center shrink-0">
                      <MessageSquare className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <h2 className="font-display text-base font-bold text-slate-900">التواصل مع المعلم</h2>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        للاستفسارات التعليمية والأسئلة حول الدروس والاختبارات، راسل معلم المادة مباشرة.
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-start pt-1">
                    <button
                      type="button"
                      onClick={() => navigateTo('contact')}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>التواصل مع المعلم</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
          <p className="font-medium text-slate-800">
            {homeContent?.footer_tagline || 'ICT ببساطة للمرحلة الإعدادية — منصة تكنولوجيا المعلومات والاتصالات'}
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="hover:text-slate-900 cursor-pointer"
            >
              الرئيسية
            </button>
            {currentPage === 'home' ? (
              !user ? (
                <button
                  type="button"
                  onClick={() => navigateTo('login')}
                  className="hover:text-slate-900 cursor-pointer"
                >
                  تسجيل دخول
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigateTo(user.role === 'teacher' ? 'teacher-dashboard' : 'courses')}
                  className="hover:text-slate-900 cursor-pointer"
                >
                  {user.role === 'teacher' ? 'لوحة تحكم المعلم' : `دروس ${getGradeLabel(user.grade_level)}`}
                </button>
              )
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigateTo('courses')}
                  className="hover:text-slate-900 cursor-pointer"
                >
                  {user?.role === 'learner' ? `دروس ${getGradeLabel(user.grade_level)}` : 'الدروس'}
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('contact')}
                  className="hover:text-slate-900 cursor-pointer"
                >
                  التواصل مع المعلم
                </button>
              </>
            )}
          </div>
        </div>
      </footer>

      <BaseeraChatbot
        token={token}
        currentPage={currentPage}
        courseSlug={selectedCourseSlug}
      />
    </div>
  );
}
