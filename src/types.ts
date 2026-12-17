export type UserRole = 'learner' | 'teacher';

export type GradeLevel = 'prep1' | 'prep2';

export type PageRoute =
  | 'home'
  | 'login'
  | 'hub'
  | 'courses'
  | 'course-detail'
  | 'contact'
  | 'teacher-dashboard';

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  role: UserRole;
  grade_level: GradeLevel;
}

export interface PdfSection {
  heading: string;
  body: string;
  prompt: string;
}

export interface CourseOverview {
  id: number;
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
  sort_order: number;
  is_visible: number;
  lesson_count: number;
  total_views: number;
  watched_count?: number;
  progress_pct?: number;
  quizzes_passed?: number;
}

export interface CourseDetail extends CourseOverview {
  pdf_sections: PdfSection[];
}

export interface QuizQuestionPublic {
  id: number;
  question_ar: string;
  options: string[];
  sort_order: number;
}

export interface QuizQuestionAdmin extends QuizQuestionPublic {
  correct_index: number;
  explanation_ar: string;
}

export interface QuizQuestionResult {
  question_id: number;
  question_ar: string;
  options: string[];
  selected_index: number;
  correct_index: number;
  is_correct: boolean;
  explanation_ar: string;
}

export interface QuizAttemptSummary {
  score: number;
  total_questions: number;
  passed: boolean;
  submitted_at: string;
  answers: number[];
  results: QuizQuestionResult[];
}

export interface LessonVideo {
  id: number;
  course_id: number;
  slug: string;
  title_ar: string;
  description_ar: string;
  duration_sec: number;
  video_url: string;
  key_points: string[];
  view_count: number;
  sort_order: number;
  watched: boolean;
  quiz_questions: QuizQuestionPublic[];
  last_attempt: QuizAttemptSummary | null;
}

export interface LeaderboardEntry {
  rank: number;
  id: number;
  username: string;
  progress_pct: number;
  level_label: string;
  is_current_user: boolean;
}

export interface LearnerSummary {
  id: number;
  username: string;
  grade_level: GradeLevel;
  videos_watched: number;
  total_videos: number;
  quizzes_passed: number;
  quiz_correct_total: number;
  score: number;
  progress_pct: number;
  level_label: string;
}

export interface TeacherMessage {
  id: number;
  user_id: number;
  learner_name: string;
  learner_email: string;
  course_slug: string;
  subject: string;
  message: string;
  teacher_reply: string | null;
  status: string;
  created_at: string;
}

export interface VisitorItem {
  id: number;
  visitor_name: string;
  visited_at: string;
}

export interface TeacherVideoAdmin {
  id: number;
  course_id: number;
  course_slug: string;
  course_app_name: string;
  course_grade_level: GradeLevel;
  title_ar: string;
  description_ar: string;
  duration_sec: number;
  video_url: string;
  key_points: string[];
  view_count: number;
  sort_order: number;
  quiz_questions: QuizQuestionAdmin[];
}

export interface TeacherCourseAdmin {
  id: number;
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
  pdf_sections: PdfSection[];
  sort_order: number;
  is_visible: number;
}

export interface TeacherLearnerAdmin {
  id: number;
  email: string;
  username: string;
  grade_level: GradeLevel;
  created_at: string;
  videos_watched: number;
  quizzes_passed: number;
  quiz_correct_total: number;
  bonus_points: number;
  custom_level: string;
  show_on_leaderboard: number;
  progress_override: number | null;
  progress_pct: number;
  level_label: string;
  score: number;
}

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

export interface TeacherDashboardData {
  stats: {
    totalLearners: number;
    totalCourses: number;
    totalVideos: number;
    totalVideoViews: number;
    totalQuizQuestions: number;
    totalQuizAttempts: number;
    pendingMessages: number;
    introVideoViews: number;
    visitorCount: number;
  };
  courses: TeacherCourseAdmin[];
  videos: TeacherVideoAdmin[];
  messages: TeacherMessage[];
  learners: TeacherLearnerAdmin[];
  visitors: VisitorItem[];
  homeContent: HomeContentSettings;
  platformDesign: PlatformDesignSettings;
  leaderboardSettings: LeaderboardSettings;
}
