import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Home,
  Layers,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  Users,
  Video
} from 'lucide-react';
import { apiRequest, formatArabicDate, formatDuration, getGradeLabel } from '../api.ts';
import type {
  AuthUser,
  BackgroundSpeed,
  BackgroundTheme,
  CardTransparency,
  GradeLevel,
  HomeContentSettings,
  LeaderboardSettings,
  PageRoute,
  PdfSection,
  PlatformDesignSettings,
  QuizQuestionAdmin,
  TeacherCourseAdmin,
  TeacherDashboardData,
  TeacherVideoAdmin
} from '../types.ts';

interface TeacherDashboardPageProps {
  user: AuthUser;
  token: string;
  data: TeacherDashboardData | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigate: (page: PageRoute) => void;
  onSelectCourse: (slug: string) => void;
}

type TeacherTab = 'videos' | 'messages' | 'courses' | 'appearance' | 'home' | 'learners';

const ICT_IMAGE_PRESETS = [
  { label: 'غلاف ICT ببساطة', url: '/src/assets/images/hero_ict_banner_1797497612782.jpg' },
  { label: 'أولى إعدادي · الشبكات', url: '/src/assets/images/ict_prep1_networks_1797497614172.jpg' },
  { label: 'أولى إعدادي · البرمجيات والأمان', url: '/src/assets/images/ict_prep1_software_1797497613615.jpg' },
  { label: 'ثانية إعدادي · الويب والذكاء', url: '/src/assets/images/ict_prep2_web_1797497614101.jpg' },
  { label: 'ثانية إعدادي · الأمن والبيانات', url: '/src/assets/images/ict_prep2_cyber_1797497614400.jpg' }
];

function createEmptyQuizQuestion(sortOrder: number): QuizQuestionAdmin {
  return {
    id: 0,
    question_ar: '',
    options: ['', '', '', ''],
    correct_index: 0,
    explanation_ar: '',
    sort_order: sortOrder
  };
}

export function TeacherDashboardPage({
  user,
  token,
  data,
  loading,
  onRefresh,
  onNavigate,
  onSelectCourse
}: TeacherDashboardPageProps) {
  const [activeTab, setActiveTab] = useState<TeacherTab>('videos');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Course editing / creation state
  const [courseGradeFilter, setCourseGradeFilter] = useState<'all' | GradeLevel>('all');
  const [editingCourse, setEditingCourse] = useState<TeacherCourseAdmin | null>(null);
  const [showNewCourseForm, setShowNewCourseForm] = useState(false);
  const [newCourseSlug, setNewCourseSlug] = useState('');
  const [newCourseApp, setNewCourseApp] = useState('');
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseSummary, setNewCourseSummary] = useState('');
  const [newCourseInstructor, setNewCourseInstructor] = useState(user.username);
  const [newCourseGrade, setNewCourseGrade] = useState<GradeLevel>('prep1');
  const [newCoursePdfTitle, setNewCoursePdfTitle] = useState('');

  // Video editing / creation / quiz manager state
  const [editingVideo, setEditingVideo] = useState<TeacherVideoAdmin | null>(null);
  const [editingQuizVideo, setEditingQuizVideo] = useState<TeacherVideoAdmin | null>(null);
  const [quizDrafts, setQuizDrafts] = useState<QuizQuestionAdmin[]>([]);
  const [savingQuiz, setSavingQuiz] = useState(false);
  const [videoGradeFilter, setVideoGradeFilter] = useState<'all' | GradeLevel>('all');
  const [videoCourseFilter, setVideoCourseFilter] = useState<string>('all');
  const [videoSearchQuery, setVideoSearchQuery] = useState<string>('');
  const [videoAddMode, setVideoAddMode] = useState<'single' | 'batch'>('single');
  const [newVideoCourseId, setNewVideoCourseId] = useState<number>(0);
  const [newVideoTitle, setNewVideoTitle] = useState('');
  const [newVideoDesc, setNewVideoDesc] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newVideoDuration, setNewVideoDuration] = useState(240);
  const [newVideoPoints, setNewVideoPoints] = useState('');
  const [batchDefaultCourseId, setBatchDefaultCourseId] = useState<number>(0);
  const [batchRows, setBatchRows] = useState<
    Array<{
      course_id: number;
      title_ar: string;
      duration_sec: number;
      video_url: string;
      description_ar: string;
    }>
  >([
    { course_id: 0, title_ar: '', duration_sec: 240, video_url: '', description_ar: '' },
    { course_id: 0, title_ar: '', duration_sec: 240, video_url: '', description_ar: '' },
    { course_id: 0, title_ar: '', duration_sec: 240, video_url: '', description_ar: '' }
  ]);
  const [savingBatchVideos, setSavingBatchVideos] = useState(false);
  const [selectedVideoIds, setSelectedVideoIds] = useState<number[]>([]);
  const [deletingBatchVideos, setDeletingBatchVideos] = useState(false);
  const [singleUploadPct, setSingleUploadPct] = useState<number | null>(null);
  const [editUploadPct, setEditUploadPct] = useState<number | null>(null);
  const [batchRowUploadPct, setBatchRowUploadPct] = useState<Record<number, number>>({});
  const [multiUploadingBatch, setMultiUploadingBatch] = useState(false);

  // Message reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  // Intro views editor
  const [introViewsInput, setIntroViewsInput] = useState<string>('');

  // Home page CMS draft state
  const [homeDraft, setHomeDraft] = useState<HomeContentSettings | null>(data?.homeContent ?? null);
  const [savingHome, setSavingHome] = useState(false);

  // Platform design (animated background, transparency & support) draft state
  const [designDraft, setDesignDraft] = useState<PlatformDesignSettings | null>(
    data?.platformDesign ?? null
  );
  const [savingDesign, setSavingDesign] = useState(false);
  const [courseBoxDrafts, setCourseBoxDrafts] = useState<Record<number, TeacherCourseAdmin>>({});
  const [savingCourseBoxId, setSavingCourseBoxId] = useState<number | null>(null);

  // Leaderboard & learner level management state
  const [learnerGradeFilter, setLearnerGradeFilter] = useState<'all' | GradeLevel>('all');
  const [leaderboardDraft, setLeaderboardDraft] = useState<LeaderboardSettings | null>(
    data?.leaderboardSettings ?? null
  );
  const [savingLeaderboard, setSavingLeaderboard] = useState(false);
  const [learnerDrafts, setLearnerDrafts] = useState<
    Record<
      number,
      {
        grade_level: GradeLevel;
        custom_level: string;
        bonus_points: string;
        progress_override: string;
        show_on_leaderboard: boolean;
      }
    >
  >({});
  const [savingLearnerId, setSavingLearnerId] = useState<number | null>(null);

  useEffect(() => {
    if (data?.homeContent) {
      setHomeDraft(data.homeContent);
    }
  }, [data?.homeContent]);

  useEffect(() => {
    if (data?.platformDesign) {
      setDesignDraft(data.platformDesign);
    }
  }, [data?.platformDesign]);

  useEffect(() => {
    if (data?.courses) {
      const next: Record<number, TeacherCourseAdmin> = {};
      for (const c of data.courses) {
        next[c.id] = c;
      }
      setCourseBoxDrafts(next);
    }
  }, [data?.courses]);

  useEffect(() => {
    if (data?.leaderboardSettings) {
      setLeaderboardDraft(data.leaderboardSettings);
    }
  }, [data?.leaderboardSettings]);

  useEffect(() => {
    if (data?.learners) {
      const next: Record<
        number,
        {
          grade_level: GradeLevel;
          custom_level: string;
          bonus_points: string;
          progress_override: string;
          show_on_leaderboard: boolean;
        }
      > = {};
      for (const l of data.learners) {
        next[l.id] = {
          grade_level: l.grade_level === 'prep2' ? 'prep2' : 'prep1',
          custom_level: l.custom_level || '',
          bonus_points: String(l.bonus_points ?? 0),
          progress_override:
            l.progress_override !== null && l.progress_override !== undefined
              ? String(l.progress_override)
              : '',
          show_on_leaderboard: l.show_on_leaderboard !== 0
        };
      }
      setLearnerDrafts(next);
    }
  }, [data?.learners]);

  const notifySuccess = (msg: string) => {
    setErrorMsg(null);
    setStatusMsg(msg);
    onRefresh();
  };

  const notifyError = (err: unknown) => {
    setStatusMsg(null);
    setErrorMsg(err instanceof Error ? err.message : 'حدث خطأ أثناء تنفيذ العملية.');
  };

  if (loading && !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="h-24 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        <div className="h-96 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <p className="text-slate-600">تعذر تحميل بيانات لوحة تحكم المعلم.</p>
        <button
          type="button"
          onClick={onRefresh}
          className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const handleCreateCourse = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/teacher/courses', {
        method: 'POST',
        token,
        body: {
          slug: newCourseSlug.trim(),
          app_name: newCourseApp.trim(),
          title_ar: newCourseTitle.trim(),
          summary_ar: newCourseSummary.trim(),
          instructor_ar: newCourseInstructor.trim(),
          grade_level: newCourseGrade,
          pdf_title_ar: newCoursePdfTitle.trim()
        }
      });
      setShowNewCourseForm(false);
      setNewCourseSlug('');
      setNewCourseApp('');
      setNewCourseTitle('');
      setNewCourseSummary('');
      setNewCoursePdfTitle('');
      notifySuccess(`تمت إضافة وحدة «${getGradeLabel(newCourseGrade)}» الجديدة بنجاح.`);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleSaveCourseEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    try {
      await apiRequest(`/api/teacher/courses/${editingCourse.id}`, {
        method: 'PUT',
        token,
        body: {
          app_name: editingCourse.app_name,
          title_ar: editingCourse.title_ar,
          summary_ar: editingCourse.summary_ar,
          instructor_ar: editingCourse.instructor_ar,
          grade_level: editingCourse.grade_level,
          image_url: editingCourse.image_url,
          accent_hex: editingCourse.accent_hex,
          sort_order: editingCourse.sort_order,
          is_visible: editingCourse.is_visible,
          pdf_title_ar: editingCourse.pdf_title_ar,
          pdf_summary_ar: editingCourse.pdf_summary_ar,
          pdf_sections: editingCourse.pdf_sections
        }
      });
      setEditingCourse(null);
      notifySuccess('تم حفظ تعديلات الوحدة الدراسية ودليل PDF بنجاح.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleSaveCourseBox = async (courseId: number) => {
    const box = courseBoxDrafts[courseId];
    if (!box) return;
    setSavingCourseBoxId(courseId);
    try {
      await apiRequest(`/api/teacher/courses/${courseId}`, {
        method: 'PUT',
        token,
        body: {
          app_name: box.app_name,
          title_ar: box.title_ar,
          summary_ar: box.summary_ar,
          instructor_ar: box.instructor_ar,
          grade_level: box.grade_level,
          image_url: box.image_url,
          accent_hex: box.accent_hex,
          sort_order: Number(box.sort_order) || 1,
          is_visible: box.is_visible,
          pdf_title_ar: box.pdf_title_ar,
          pdf_summary_ar: box.pdf_summary_ar,
          pdf_sections: box.pdf_sections
        }
      });
      notifySuccess(`تم حفظ إعدادات وحدة «${box.app_name}» بنجاح.`);
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingCourseBoxId(null);
    }
  };

  const handleDeleteCourse = async (courseId: number) => {
    try {
      await apiRequest(`/api/teacher/courses/${courseId}`, { method: 'DELETE', token });
      notifySuccess('تم حذف الوحدة الدراسية.');
    } catch (err) {
      notifyError(err);
    }
  };

  const detectLocalVideoDuration = (file: File): Promise<number | null> =>
    new Promise((resolve) => {
      try {
        const videoEl = document.createElement('video');
        const objUrl = URL.createObjectURL(file);
        videoEl.preload = 'metadata';
        videoEl.onloadedmetadata = () => {
          const dur = Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? Math.round(videoEl.duration) : null;
          URL.revokeObjectURL(objUrl);
          resolve(dur);
        };
        videoEl.onerror = () => {
          URL.revokeObjectURL(objUrl);
          resolve(null);
        };
        videoEl.src = objUrl;
      } catch {
        resolve(null);
      }
    });

  const uploadTeacherVideoFile = (
    file: File,
    onProgress?: (pct: number) => void
  ): Promise<{ url: string; fileName: string; durationSec: number | null }> =>
    new Promise((resolve, reject) => {
      const maxBytes = 150 * 1024 * 1024;
      if (file.size > maxBytes) {
        reject(new Error('حجم ملف الفيديو يتجاوز الحد المسموح (150 ميجابايت).'));
        return;
      }
      detectLocalVideoDuration(file).then((durationSec) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/teacher/videos/upload', true);
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
        xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));

        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable && onProgress) {
            onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
          }
        };

        xhr.onload = () => {
          try {
            const parsed = JSON.parse(xhr.responseText || '{}') as {
              url?: string;
              fileName?: string;
              error?: string;
            };
            if (xhr.status >= 200 && xhr.status < 300 && parsed.url) {
              if (onProgress) onProgress(100);
              resolve({ url: parsed.url, fileName: parsed.fileName || file.name, durationSec });
            } else {
              reject(new Error(parsed.error || 'تعذر رفع ملف الفيديو إلى الخادم.'));
            }
          } catch {
            reject(new Error('استجابة غير صالحة أثناء رفع الفيديو.'));
          }
        };

        xhr.onerror = () => reject(new Error('تعذر الاتصال بالخادم أثناء رفع الفيديو.'));
        xhr.send(file);
      });
    });

  const stripExtension = (filename: string): string =>
    filename.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();

  const handleUploadSingleVideoFile = async (file: File | undefined) => {
    if (!file) return;
    setSingleUploadPct(0);
    setErrorMsg(null);
    try {
      const uploaded = await uploadTeacherVideoFile(file, (pct) => setSingleUploadPct(pct));
      setNewVideoUrl(uploaded.url);
      if (uploaded.durationSec && uploaded.durationSec >= 5) {
        setNewVideoDuration(Math.min(36000, uploaded.durationSec));
      }
      if (!newVideoTitle.trim()) {
        const suggested = stripExtension(file.name);
        if (suggested.length >= 3) setNewVideoTitle(suggested);
      }
      notifySuccess('تم رفع ملف الفيديو من جهازك بنجاح! اضغط الآن على «إضافة الفيديو للوحدة» لحفظه.');
    } catch (err) {
      notifyError(err);
    } finally {
      setSingleUploadPct(null);
    }
  };

  const handleUploadEditVideoFile = async (file: File | undefined) => {
    if (!file || !editingVideo) return;
    setEditUploadPct(0);
    setErrorMsg(null);
    try {
      const uploaded = await uploadTeacherVideoFile(file, (pct) => setEditUploadPct(pct));
      setEditingVideo((prev) =>
        prev
          ? {
              ...prev,
              video_url: uploaded.url,
              duration_sec:
                uploaded.durationSec && uploaded.durationSec >= 5
                  ? Math.min(36000, uploaded.durationSec)
                  : prev.duration_sec
            }
          : prev
      );
      notifySuccess('تم رفع الفيديو الجديد بنجاح. اضغط «حفظ تعديل الفيديو» لاعتماده.');
    } catch (err) {
      notifyError(err);
    } finally {
      setEditUploadPct(null);
    }
  };

  const handleUploadBatchRowFile = async (idx: number, file: File | undefined) => {
    if (!file) return;
    setBatchRowUploadPct((prev) => ({ ...prev, [idx]: 0 }));
    setErrorMsg(null);
    try {
      const uploaded = await uploadTeacherVideoFile(file, (pct) =>
        setBatchRowUploadPct((prev) => ({ ...prev, [idx]: pct }))
      );
      setBatchRows((prev) =>
        prev.map((item, i) => {
          if (i !== idx) return item;
          const suggestedTitle = item.title_ar.trim() ? item.title_ar : stripExtension(file.name);
          return {
            ...item,
            video_url: uploaded.url,
            title_ar: suggestedTitle,
            duration_sec:
              uploaded.durationSec && uploaded.durationSec >= 5
                ? Math.min(36000, uploaded.durationSec)
                : item.duration_sec
          };
        })
      );
      notifySuccess(`تم رفع ملف الفيديو للصف رقم ${idx + 1} بنجاح.`);
    } catch (err) {
      notifyError(err);
    } finally {
      setBatchRowUploadPct((prev) => {
        const next = { ...prev };
        delete next[idx];
        return next;
      });
    }
  };

  const handleMultiFileBatchUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, 50);
    const defaultId = batchDefaultCourseId || data.courses[0]?.id || 0;
    setMultiUploadingBatch(true);
    setErrorMsg(null);

    try {
      const newPopulatedRows: Array<{
        course_id: number;
        title_ar: string;
        duration_sec: number;
        video_url: string;
        description_ar: string;
      }> = [];

      for (const file of files) {
        const uploaded = await uploadTeacherVideoFile(file);
        newPopulatedRows.push({
          course_id: defaultId,
          title_ar: stripExtension(file.name) || 'درس فيديو جديد',
          duration_sec:
            uploaded.durationSec && uploaded.durationSec >= 5
              ? Math.min(36000, uploaded.durationSec)
              : 240,
          video_url: uploaded.url,
          description_ar: ''
        });
      }

      setBatchRows((prev) => {
        const nonEmptyExisting = prev.filter(
          (r) => r.title_ar.trim().length > 0 || r.video_url.trim().length > 0
        );
        return [...nonEmptyExisting, ...newPopulatedRows].slice(0, 50);
      });
      notifySuccess(
        `تم رفع ${newPopulatedRows.length} فيديو من جهازك وتجهيزها في الجدول. اضغط «حفظ وإضافة» لنشرها.`
      );
    } catch (err) {
      notifyError(err);
    } finally {
      setMultiUploadingBatch(false);
    }
  };

  const handleCreateVideo = async (e: FormEvent) => {
    e.preventDefault();
    const targetCourseId = newVideoCourseId || data.courses[0]?.id;
    if (!targetCourseId) return;
    const points = newVideoPoints
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await apiRequest('/api/teacher/videos', {
        method: 'POST',
        token,
        body: {
          course_id: targetCourseId,
          title_ar: newVideoTitle.trim(),
          description_ar: newVideoDesc.trim(),
          video_url: newVideoUrl.trim(),
          duration_sec: Number(newVideoDuration) || 240,
          key_points: points.length > 0 ? points : ['شرح مبسط لمفاهيم ICT', 'أمثلة عملية واضحة']
        }
      });
      setNewVideoTitle('');
      setNewVideoDesc('');
      setNewVideoUrl('');
      setNewVideoPoints('');
      notifySuccess('تمت إضافة الفيديو التعليمي إلى الوحدة بنجاح. يمكنك الآن إضافة أسئلة اختباره.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleSaveVideoEdit = async (e: FormEvent, resetViews = false) => {
    e.preventDefault();
    if (!editingVideo) return;
    try {
      await apiRequest(`/api/teacher/videos/${editingVideo.id}`, {
        method: 'PUT',
        token,
        body: {
          title_ar: editingVideo.title_ar,
          description_ar: editingVideo.description_ar,
          video_url: editingVideo.video_url,
          duration_sec: editingVideo.duration_sec,
          key_points: editingVideo.key_points,
          reset_views: resetViews
        }
      });
      setEditingVideo(null);
      notifySuccess(resetViews ? 'تم تصفير عداد مشاهدات الفيديو.' : 'تم تحديث بيانات الفيديو بنجاح.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleOpenQuizEditor = (video: TeacherVideoAdmin) => {
    setEditingVideo(null);
    setEditingQuizVideo(video);
    if (video.quiz_questions && video.quiz_questions.length > 0) {
      setQuizDrafts(
        video.quiz_questions.map((q) => ({
          ...q,
          options: [
            q.options[0] || '',
            q.options[1] || '',
            q.options[2] || '',
            q.options[3] || ''
          ]
        }))
      );
    } else {
      setQuizDrafts([createEmptyQuizQuestion(1)]);
    }
  };

  const handleSaveQuizQuestions = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingQuizVideo) return;
    setSavingQuiz(true);
    try {
      const cleanQuestions = quizDrafts.map((q, idx) => ({
        question_ar: q.question_ar.trim(),
        options: q.options.map((opt) => opt.trim()).filter((opt) => opt.length > 0),
        correct_index: q.correct_index,
        explanation_ar: q.explanation_ar.trim(),
        sort_order: idx + 1
      }));

      await apiRequest(`/api/teacher/videos/${editingQuizVideo.id}/quiz`, {
        method: 'PUT',
        token,
        body: { questions: cleanQuestions }
      });

      setEditingQuizVideo(null);
      notifySuccess(`تم حفظ اختبار فيديو «${editingQuizVideo.title_ar}» (${cleanQuestions.length} سؤال) بنجاح.`);
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleDeleteVideo = async (videoId: number) => {
    try {
      await apiRequest(`/api/teacher/videos/${videoId}`, { method: 'DELETE', token });
      setSelectedVideoIds((prev) => prev.filter((id) => id !== videoId));
      if (editingQuizVideo?.id === videoId) setEditingQuizVideo(null);
      notifySuccess('تم حذف الفيديو بنجاح.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleAddBatchRows = (count: number) => {
    const defaultId = batchDefaultCourseId || data.courses[0]?.id || 0;
    setBatchRows((prev) => {
      const remaining = Math.max(0, 50 - prev.length);
      const toAdd = Math.min(count, remaining);
      if (toAdd === 0) return prev;
      const extras = Array.from({ length: toAdd }, () => ({
        course_id: defaultId,
        title_ar: '',
        duration_sec: 240,
        video_url: '',
        description_ar: ''
      }));
      return [...prev, ...extras];
    });
  };

  const handleCreateBatchVideos = async (e: FormEvent) => {
    e.preventDefault();
    const defaultCourseId = batchDefaultCourseId || data.courses[0]?.id || 0;
    const validRows = batchRows
      .map((r) => ({
        course_id: r.course_id || defaultCourseId,
        title_ar: r.title_ar.trim(),
        duration_sec: Number(r.duration_sec) || 240,
        video_url: r.video_url.trim(),
        description_ar: r.description_ar.trim()
      }))
      .filter((r) => r.title_ar.length >= 3 && r.course_id > 0);

    if (validRows.length === 0) {
      notifyError(new Error('يرجى كتابة عنوان واضح (3 أحرف على الأقل) لفيديو واحد على الأقل.'));
      return;
    }

    setSavingBatchVideos(true);
    try {
      const res = await apiRequest<{ insertedCount: number }>('/api/teacher/videos/batch', {
        method: 'POST',
        token,
        body: {
          course_id: defaultCourseId,
          videos: validRows
        }
      });
      setBatchRows([
        { course_id: defaultCourseId, title_ar: '', duration_sec: 240, video_url: '', description_ar: '' },
        { course_id: defaultCourseId, title_ar: '', duration_sec: 240, video_url: '', description_ar: '' },
        { course_id: defaultCourseId, title_ar: '', duration_sec: 240, video_url: '', description_ar: '' }
      ]);
      notifySuccess(`تمت إضافة ${res.insertedCount} فيديو جديد بنجاح إلى المنصة.`);
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingBatchVideos(false);
    }
  };

  const handleBatchDeleteVideos = async () => {
    if (selectedVideoIds.length === 0) return;
    setDeletingBatchVideos(true);
    try {
      const res = await apiRequest<{ deletedCount: number }>('/api/teacher/videos/batch-delete', {
        method: 'POST',
        token,
        body: { ids: selectedVideoIds }
      });
      setSelectedVideoIds([]);
      notifySuccess(`تم حذف ${res.deletedCount} فيديو بنجاح.`);
    } catch (err) {
      notifyError(err);
    } finally {
      setDeletingBatchVideos(false);
    }
  };

  const handleSendReply = async (msgId: number) => {
    const replyText = (replyDrafts[msgId] || '').trim();
    if (!replyText) return;
    try {
      await apiRequest(`/api/teacher/messages/${msgId}/reply`, {
        method: 'PATCH',
        token,
        body: { teacher_reply: replyText }
      });
      setReplyDrafts((prev) => ({ ...prev, [msgId]: '' }));
      notifySuccess('تم إرسال رد المعلم وحفظه للطالب.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDeleteLearner = async (learnerId: number) => {
    try {
      await apiRequest(`/api/teacher/learners/${learnerId}`, { method: 'DELETE', token });
      notifySuccess('تم إزالة سجل الطالب من المنصة.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleUpdateIntroViews = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/teacher/stats/intro-views', {
        method: 'PATCH',
        token,
        body: { views: Number(introViewsInput) || 0 }
      });
      setIntroViewsInput('');
      notifySuccess('تم تحديث عداد مشاهدات الفيديو التعريفي.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleSaveHomeContent = async (e: FormEvent) => {
    e.preventDefault();
    if (!homeDraft) return;
    setSavingHome(true);
    try {
      const res = await apiRequest<{ homeContent: HomeContentSettings }>('/api/teacher/home-content', {
        method: 'PUT',
        token,
        body: homeDraft
      });
      setHomeDraft(res.homeContent);
      notifySuccess('تم حفظ جميع تعديلات محتوى الصفحة الرئيسية بنجاح.');
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingHome(false);
    }
  };

  const handleResetHomeContent = async () => {
    setSavingHome(true);
    try {
      const res = await apiRequest<{ homeContent: HomeContentSettings }>('/api/teacher/home-content/reset', {
        method: 'POST',
        token
      });
      setHomeDraft(res.homeContent);
      notifySuccess('تمت استعادة المحتوى الافتراضي للصفحة الرئيسية.');
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingHome(false);
    }
  };

  const handleSavePlatformDesign = async (e: FormEvent) => {
    e.preventDefault();
    if (!designDraft) return;
    setSavingDesign(true);
    try {
      const res = await apiRequest<{ platformDesign: PlatformDesignSettings }>(
        '/api/teacher/platform-design',
        {
          method: 'PUT',
          token,
          body: designDraft
        }
      );
      setDesignDraft(res.platformDesign);
      notifySuccess('تم حفظ إعدادات الخلفية المتحركة والشفافية والدعم الفني بنجاح.');
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingDesign(false);
    }
  };

  const handleResetPlatformDesign = async () => {
    setSavingDesign(true);
    try {
      const res = await apiRequest<{ platformDesign: PlatformDesignSettings }>(
        '/api/teacher/platform-design/reset',
        {
          method: 'POST',
          token
        }
      );
      setDesignDraft(res.platformDesign);
      notifySuccess('تمت استعادة الإعدادات الافتراضية للخلفية والشفافية والدعم الفني.');
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingDesign(false);
    }
  };

  const handleSaveLeaderboardSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!leaderboardDraft) return;
    setSavingLeaderboard(true);
    try {
      const res = await apiRequest<{ leaderboardSettings: LeaderboardSettings }>(
        '/api/teacher/leaderboard-settings',
        {
          method: 'PUT',
          token,
          body: leaderboardDraft
        }
      );
      setLeaderboardDraft(res.leaderboardSettings);
      notifySuccess('تم حفظ إعدادات لوحة المتصدرين ومعادلة نقاط الدروس والاختبارات بنجاح.');
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingLeaderboard(false);
    }
  };

  const handleResetLeaderboardSettings = async () => {
    setSavingLeaderboard(true);
    try {
      const res = await apiRequest<{ leaderboardSettings: LeaderboardSettings }>(
        '/api/teacher/leaderboard-settings/reset',
        {
          method: 'POST',
          token
        }
      );
      setLeaderboardDraft(res.leaderboardSettings);
      notifySuccess('تمت استعادة الإعدادات الافتراضية للوحة المتصدرين.');
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingLeaderboard(false);
    }
  };

  const handleSaveLearnerLevel = async (learnerId: number) => {
    const draft = learnerDrafts[learnerId];
    if (!draft) return;
    setSavingLearnerId(learnerId);
    try {
      const rawPct = draft.progress_override.trim();
      const parsedPct =
        rawPct === '' ? null : Math.max(0, Math.min(100, Math.round(Number(rawPct) || 0)));
      const parsedBonus = Math.max(-500, Math.min(5000, Math.round(Number(draft.bonus_points) || 0)));

      await apiRequest(`/api/teacher/learners/${learnerId}/level`, {
        method: 'PATCH',
        token,
        body: {
          grade_level: draft.grade_level,
          custom_level: draft.custom_level,
          bonus_points: parsedBonus,
          progress_override: parsedPct,
          show_on_leaderboard: draft.show_on_leaderboard
        }
      });
      notifySuccess('تم حفظ الصف الدراسي ومستوى الطالب ونقاطه وظهوره في لوحة المتصدرين.');
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingLearnerId(null);
    }
  };

  const handleResetLearnerProgress = async (learnerId: number) => {
    setSavingLearnerId(learnerId);
    try {
      await apiRequest(`/api/teacher/learners/${learnerId}/level`, {
        method: 'PATCH',
        token,
        body: { reset_progress: true }
      });
      notifySuccess('تم تصفير تقدم الطالب ونتائج اختباراته والعودة للمستوى التلقائي.');
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingLearnerId(null);
    }
  };

  const normalizedVideoQuery = videoSearchQuery.trim().toLowerCase();
  const filteredVideos = data.videos.filter((v) => {
    const matchesGrade = videoGradeFilter === 'all' || v.course_grade_level === videoGradeFilter;
    const matchesCourse = videoCourseFilter === 'all' || v.course_slug === videoCourseFilter;
    const matchesQuery =
      !normalizedVideoQuery ||
      v.title_ar.toLowerCase().includes(normalizedVideoQuery) ||
      v.description_ar.toLowerCase().includes(normalizedVideoQuery) ||
      v.course_app_name.toLowerCase().includes(normalizedVideoQuery);
    return matchesGrade && matchesCourse && matchesQuery;
  });

  const filteredCourses = data.courses.filter(
    (c) => courseGradeFilter === 'all' || c.grade_level === courseGradeFilter
  );

  const filteredLearners = data.learners.filter(
    (l) => learnerGradeFilter === 'all' || l.grade_level === learnerGradeFilter
  );

  const tabs: Array<{ id: TeacherTab; label: string; count?: number }> = [
    { id: 'appearance', label: 'الوحدات والخلفية والدعم' },
    { id: 'home', label: 'الصفحة الرئيسية' },
    { id: 'videos', label: 'الفيديوهات والاختبارات', count: data.videos.length },
    { id: 'messages', label: 'رسائل الطلاب', count: data.messages.length },
    { id: 'courses', label: 'الوحدات وملفات PDF', count: data.courses.length },
    { id: 'learners', label: 'المتصدرون ومستويات الطلاب', count: data.learners.length }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-blue-600">لوحة تحكم المعلم · ICT ببساطة للمرحلة الإعدادية</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            مرحباً أ. {user.username} — إدارة منصة ICT ببساطة
          </h1>
          <p className="text-sm text-slate-600">
            تحكم كامل في وحدات الصف الأول والثاني الإعدادي، الفيديوهات، اختبارات ما بعد كل فيديو، الخلفية التقنية، ونتائج الطلاب.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="px-4 py-2.5 rounded-xl border border-slate-300 hover:border-blue-500 text-slate-800 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            معاينة دروس الصفين
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            معاينة الرئيسية
          </button>
        </div>
      </div>

      {/* Interactive KPI Cards linking directly to tabs */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('videos')}
          className="text-right bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 space-y-1 transition-colors cursor-pointer"
        >
          <p className="text-xs text-slate-500">الفيديوهات التعليمية</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">{data.stats.totalVideos}</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('videos')}
          className="text-right bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 space-y-1 transition-colors cursor-pointer"
        >
          <p className="text-xs text-slate-500">أسئلة الاختبارات</p>
          <p className="font-display text-2xl font-bold text-teal-600 tabular-nums">
            {data.stats.totalQuizQuestions}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('messages')}
          className="text-right bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 space-y-1 transition-colors cursor-pointer"
        >
          <p className="text-xs text-slate-500">رسائل بانتظار الرد</p>
          <p className="font-display text-2xl font-bold text-amber-600 tabular-nums">{data.stats.pendingMessages}</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('courses')}
          className="text-right bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 space-y-1 transition-colors cursor-pointer"
        >
          <p className="text-xs text-slate-500">الوحدات الدراسية</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">{data.stats.totalCourses}</p>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
          <p className="text-xs text-slate-500">مشاهدات الدروس</p>
          <p className="font-display text-2xl font-bold text-blue-600 tabular-nums">
            {data.stats.totalVideoViews.toLocaleString('en-US')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('learners')}
          className="text-right bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 space-y-1 transition-colors cursor-pointer"
        >
          <p className="text-xs text-slate-500">الطلاب والمتصدرون</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {data.stats.totalLearners.toLocaleString('en-US')}
          </p>
        </button>
      </section>

      {/* Alerts */}
      {statusMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>{statusMsg}</span>
          </div>
          <button type="button" onClick={() => setStatusMsg(null)} className="text-xs font-semibold cursor-pointer">
            إغلاق
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-xs font-semibold cursor-pointer">
            إغلاق
          </button>
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-200/70 rounded-xl w-fit">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                active
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="font-mono text-xs text-slate-500 tabular-nums">({tab.count})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: VIDEOS & POST-VIDEO QUIZZES MANAGEMENT */}
      {activeTab === 'videos' && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <Video className="w-5 h-5 text-blue-600" aria-hidden="true" />
                <span>إدارة الفيديوهات واختبارات ما بعد الاستماع</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                العدد الحالي:{' '}
                <strong className="font-mono tabular-nums text-slate-800">{data.videos.length}</strong> فيديو و{' '}
                <strong className="font-mono tabular-nums text-teal-700">{data.stats.totalQuizQuestions}</strong>{' '}
                سؤال اختبار · يمكنك إضافة أكثر من 12 فيديو دفعة واحدة وتحديد اختبار تفاعلي لكل درس.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="search"
                value={videoSearchQuery}
                onChange={(e) => setVideoSearchQuery(e.target.value)}
                placeholder="بحث بعنوان الفيديو..."
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm w-44 sm:w-52"
              />
              <select
                value={videoGradeFilter}
                onChange={(e) => setVideoGradeFilter(e.target.value as 'all' | GradeLevel)}
                aria-label="تصفية حسب الصف"
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium"
              >
                <option value="all">جميع الصفوف</option>
                <option value="prep1">الصف الأول الإعدادي</option>
                <option value="prep2">الصف الثاني الإعدادي</option>
              </select>
              <select
                value={videoCourseFilter}
                onChange={(e) => setVideoCourseFilter(e.target.value)}
                aria-label="تصفية حسب الوحدة"
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium"
              >
                <option value="all">جميع الوحدات ({data.videos.length})</option>
                {data.courses.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.app_name} ({getGradeLabel(c.grade_level)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Add Videos Card (Single or Batch 12+ Mode) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <h3 className="font-display text-base font-bold text-slate-900">
                {videoAddMode === 'single'
                  ? 'إضافة فيديو تعليمي جديد'
                  : `إضافة عدة فيديوهات دفعة واحدة (${batchRows.length} صفوف)`}
              </h3>

              <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setVideoAddMode('single')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    videoAddMode === 'single'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  إضافة فيديو واحد
                </button>
                <button
                  type="button"
                  onClick={() => setVideoAddMode('batch')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    videoAddMode === 'batch'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  إضافة عدة فيديوهات دفعة واحدة (12+)
                </button>
              </div>
            </div>

            {videoAddMode === 'single' ? (
              <form onSubmit={handleCreateVideo} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">الوحدة الدراسية والصف</label>
                    <select
                      value={newVideoCourseId || data.courses[0]?.id || 0}
                      onChange={(e) => setNewVideoCourseId(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    >
                      {data.courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.app_name} — {getGradeLabel(c.grade_level)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">عنوان الفيديو</label>
                    <input
                      type="text"
                      required
                      value={newVideoTitle}
                      onChange={(e) => setNewVideoTitle(e.target.value)}
                      placeholder="مثال: الدرس 4 — تطبيقات الشبكات الحديثة"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">المدة بالثواني</label>
                    <input
                      type="number"
                      min={5}
                      max={36000}
                      value={newVideoDuration}
                      onChange={(e) => setNewVideoDuration(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">وصف الفيديو</label>
                    <input
                      type="text"
                      value={newVideoDesc}
                      onChange={(e) => setNewVideoDesc(e.target.value)}
                      placeholder="وصف مختصر لمحتوى الدرس والمفاهيم الأساسية"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      ملف الفيديو أو الرابط (رفع مباشر أو YouTube / MP4)
                    </label>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          value={newVideoUrl}
                          onChange={(e) => setNewVideoUrl(e.target.value)}
                          placeholder="https://... أو ارفع ملفاً من الزر المقابل"
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-right"
                        />
                        <label className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{singleUploadPct !== null ? `${singleUploadPct}%` : 'رفع من الجهاز'}</span>
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogg,.mov,.m4v"
                            disabled={singleUploadPct !== null}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              void handleUploadSingleVideoFile(f);
                            }}
                            className="sr-only"
                          />
                        </label>
                      </div>
                      {singleUploadPct !== null && (
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 transition-all duration-150"
                            style={{ width: `${singleUploadPct}%` }}
                          />
                        </div>
                      )}
                      {newVideoUrl.startsWith('/api/videos/stream/') && singleUploadPct === null && (
                        <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>تم رفع الفيديو بنجاح وجاهز للإضافة للوحدة</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="md:col-span-3 space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      محاور الدرس (اكتب كل محور في سطر مستقل)
                    </label>
                    <textarea
                      rows={2}
                      value={newVideoPoints}
                      onChange={(e) => setNewVideoPoints(e.target.value)}
                      placeholder={'تعريف المفهوم الأساسي\nخطوات التطبيق العملي\nمراجعة النقاط المهمة للاختبار'}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>إضافة الفيديو للوحدة</span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCreateBatchVideos} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="text-xs font-semibold text-slate-700">الوحدة الافتراضية للصفوف الجديدة:</label>
                    <select
                      value={batchDefaultCourseId || data.courses[0]?.id || 0}
                      onChange={(e) => {
                        const cid = Number(e.target.value);
                        setBatchDefaultCourseId(cid);
                        setBatchRows((prev) =>
                          prev.map((r) => ({ ...r, course_id: r.course_id === 0 ? cid : r.course_id }))
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                    >
                      {data.courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.app_name} — {getGradeLabel(c.grade_level)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 cursor-pointer whitespace-nowrap flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {multiUploadingBatch ? 'جارٍ رفع الملفات...' : 'رفع عدة ملفات فيديو من الجهاز'}
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogg,.mov,.m4v"
                        disabled={multiUploadingBatch}
                        onChange={(e) => {
                          const fl = e.target.files;
                          void handleMultiFileBatchUpload(fl);
                        }}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleAddBatchRows(1)}
                      disabled={batchRows.length >= 50}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      + صف واحد
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddBatchRows(5)}
                      disabled={batchRows.length >= 50}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      + 5 صفوف
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddBatchRows(15)}
                      disabled={batchRows.length >= 50}
                      className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-700 cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      + 15 صفاً دفعة واحدة
                    </button>
                  </div>
                </div>

                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {batchRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
                    >
                      <div className="md:col-span-2 flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500 w-6 text-center tabular-nums shrink-0">
                          {idx + 1}
                        </span>
                        <select
                          value={row.course_id || batchDefaultCourseId || data.courses[0]?.id || 0}
                          onChange={(e) => {
                            const cid = Number(e.target.value);
                            setBatchRows((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, course_id: cid } : item))
                            );
                          }}
                          aria-label={`وحدة الفيديو ${idx + 1}`}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                        >
                          {data.courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.app_name} ({c.grade_level === 'prep2' ? 'ثانية' : 'أولى'})
                            </option>
                          ))}
                        </select>
                      </div>

                      <input
                        type="text"
                        value={row.title_ar}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBatchRows((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, title_ar: val } : item))
                          );
                        }}
                        placeholder={`عنوان الفيديو ${idx + 1}`}
                        className="md:col-span-3 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />

                      <input
                        type="text"
                        value={row.description_ar}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBatchRows((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, description_ar: val } : item))
                          );
                        }}
                        placeholder="وصف مختصر (اختياري)"
                        className="md:col-span-3 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />

                      <div className="md:col-span-2 flex items-center gap-1.5">
                        <input
                          type="text"
                          dir="ltr"
                          value={row.video_url}
                          onChange={(e) => {
                            const val = e.target.value;
                            setBatchRows((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, video_url: val } : item))
                            );
                          }}
                          placeholder="رابط أو ارفع ملف"
                          className="w-full min-w-0 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs text-right"
                        />
                        <label
                          title="رفع فيديو من الجهاز"
                          className="px-2.5 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {batchRowUploadPct[idx] !== undefined ? `${batchRowUploadPct[idx]}%` : 'رفع'}
                          </span>
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogg,.mov,.m4v"
                            disabled={batchRowUploadPct[idx] !== undefined}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              void handleUploadBatchRowFile(idx, f);
                            }}
                            className="sr-only"
                          />
                        </label>
                      </div>

                      <div className="md:col-span-2 flex items-center gap-2">
                        <input
                          type="number"
                          min={5}
                          max={36000}
                          value={row.duration_sec}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setBatchRows((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, duration_sec: val } : item))
                            );
                          }}
                          aria-label={`مدة الفيديو ${idx + 1} بالثواني`}
                          className="w-20 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono tabular-nums"
                        />
                        {batchRows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setBatchRows((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label={`إزالة الصف ${idx + 1}`}
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <p className="text-xs text-slate-500">
                    يمكنك إضافة حتى 50 فيديو في الدفعة الواحدة وتكرار العملية لإضافة أي عدد تريده من الفيديوهات.
                  </p>
                  <button
                    type="submit"
                    disabled={savingBatchVideos}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {savingBatchVideos
                        ? 'جارٍ إضافة الفيديوهات...'
                        : `حفظ وإضافة (${batchRows.filter((r) => r.title_ar.trim().length >= 3).length}) فيديو`}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Post-Video Quiz Editor Panel */}
          {editingQuizVideo && (
            <form
              onSubmit={handleSaveQuizQuestions}
              className="bg-white border-2 border-teal-400 rounded-2xl p-6 space-y-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-bold text-teal-700 flex items-center gap-1.5">
                    <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                    <span>إدارة اختبار ما بعد الاستماع للفيديو</span>
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                    {editingQuizVideo.title_ar} ({editingQuizVideo.course_app_name} ·{' '}
                    {getGradeLabel(editingQuizVideo.course_grade_level)})
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {quizDrafts.length < 20 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuizDrafts((prev) => [...prev, createEmptyQuizQuestion(prev.length + 1)])
                      }
                      className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>إضافة سؤال جديد</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditingQuizVideo(null)}
                    className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    إغلاق
                  </button>
                </div>
              </div>

              {quizDrafts.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
                  <p className="text-sm text-slate-600">
                    لا توجد أسئلة لهذا الدرس حالياً. اضغط «إضافة سؤال جديد» لإضافة اختبار بعد الاستماع.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {quizDrafts.map((q, qIdx) => (
                    <div
                      key={qIdx}
                      className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-700">السؤال رقم {qIdx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuizDrafts((prev) => prev.filter((_, idx) => idx !== qIdx))
                          }
                          className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>حذف السؤال</span>
                        </button>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-slate-700">نص السؤال</label>
                        <input
                          type="text"
                          required
                          value={q.question_ar}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQuizDrafts((prev) =>
                              prev.map((item, idx) =>
                                idx === qIdx ? { ...item, question_ar: val } : item
                              )
                            );
                          }}
                          placeholder="اكتب سؤال الاختبار بعد سماع الطالب للفيديو..."
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[0, 1, 2, 3].map((optIdx) => (
                          <div
                            key={optIdx}
                            className={`flex items-center gap-2 p-2 rounded-xl border bg-white ${
                              q.correct_index === optIdx
                                ? 'border-emerald-400 ring-1 ring-emerald-200'
                                : 'border-slate-200'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`correct-q-${qIdx}`}
                              checked={q.correct_index === optIdx}
                              onChange={() => {
                                setQuizDrafts((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qIdx ? { ...item, correct_index: optIdx } : item
                                  )
                                );
                              }}
                              aria-label={`الإجابة الصحيحة للسؤال ${qIdx + 1} هي الاختيار ${optIdx + 1}`}
                              className="w-4 h-4 accent-emerald-600 cursor-pointer shrink-0"
                            />
                            <input
                              type="text"
                              required={optIdx < 2}
                              value={q.options[optIdx] || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setQuizDrafts((prev) =>
                                  prev.map((item, idx) => {
                                    if (idx !== qIdx) return item;
                                    const nextOpts = [...item.options];
                                    nextOpts[optIdx] = val;
                                    return { ...item, options: nextOpts };
                                  })
                                );
                              }}
                              placeholder={`الاختيار ${optIdx + 1}${optIdx < 2 ? ' (مطلوب)' : ' (اختياري)'}`}
                              className="w-full px-2 py-1 text-xs outline-none bg-transparent"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          توضيح الإجابة الصحيحة للطالب (يظهر بعد تسليم الاختبار)
                        </label>
                        <input
                          type="text"
                          value={q.explanation_ar}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQuizDrafts((prev) =>
                              prev.map((item, idx) =>
                                idx === qIdx ? { ...item, explanation_ar: val } : item
                              )
                            );
                          }}
                          placeholder="مثال: لأن بروتوكول HTTPS يشفر البيانات أثناء الاتصال..."
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <p className="text-xs text-slate-500">
                  اختر الدائرة بجانب الإجابة الصحيحة لكل سؤال. سيتم تحديث الاختبار فوراً لجميع الطلاب.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingQuizVideo(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={savingQuiz}
                    className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" aria-hidden="true" />
                    <span>{savingQuiz ? 'جارٍ الحفظ...' : `حفظ اختبار الدرس (${quizDrafts.length})`}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Edit Video Panel */}
          {editingVideo && (
            <form
              onSubmit={(e) => handleSaveVideoEdit(e, false)}
              className="bg-white border border-blue-300 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-slate-900">
                  تعديل الفيديو: {editingVideo.title_ar}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingVideo(null)}
                  className="text-xs font-semibold text-slate-500 cursor-pointer"
                >
                  إغلاق
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">عنوان الفيديو</label>
                  <input
                    type="text"
                    required
                    value={editingVideo.title_ar}
                    onChange={(e) => setEditingVideo({ ...editingVideo, title_ar: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">المدة (ثانية)</label>
                  <input
                    type="number"
                    min={5}
                    max={36000}
                    value={editingVideo.duration_sec}
                    onChange={(e) =>
                      setEditingVideo({ ...editingVideo, duration_sec: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="md:col-span-3 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    ملف الفيديو أو الرابط (رفع من الجهاز أو YouTube / MP4)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={editingVideo.video_url || ''}
                      onChange={(e) => setEditingVideo({ ...editingVideo, video_url: e.target.value })}
                      placeholder="https://example.com/lesson.mp4"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-right"
                    />
                    <label className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{editUploadPct !== null ? `${editUploadPct}%` : 'رفع فيديو جديد'}</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogg,.mov,.m4v"
                        disabled={editUploadPct !== null}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          void handleUploadEditVideoFile(f);
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
                <div className="md:col-span-3 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">الوصف</label>
                  <textarea
                    rows={2}
                    value={editingVideo.description_ar}
                    onChange={(e) =>
                      setEditingVideo({ ...editingVideo, description_ar: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={(e) => handleSaveVideoEdit(e, true)}
                  className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تصفير عداد المشاهدات</span>
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>حفظ تعديل الفيديو</span>
                </button>
              </div>
            </form>
          )}

          {/* Videos List Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            {selectedVideoIds.length > 0 && (
              <div className="px-4 py-3 bg-red-50 border-b border-red-200 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-red-900">
                  تم تحديد {selectedVideoIds.length} فيديو
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedVideoIds([])}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    إلغاء التحديد
                  </button>
                  <button
                    type="button"
                    disabled={deletingBatchVideos}
                    onClick={handleBatchDeleteVideos}
                    className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{deletingBatchVideos ? 'جارٍ الحذف...' : 'حذف الفيديوهات المحددة'}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-3 px-4 w-10">
                      <input
                        type="checkbox"
                        aria-label="تحديد جميع الفيديوهات المعروضة"
                        checked={
                          filteredVideos.length > 0 &&
                          filteredVideos.every((v) => selectedVideoIds.includes(v.id))
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedVideoIds(
                              Array.from(new Set([...selectedVideoIds, ...filteredVideos.map((v) => v.id)]))
                            );
                          } else {
                            const visibleSet = new Set(filteredVideos.map((v) => v.id));
                            setSelectedVideoIds((prev) => prev.filter((id) => !visibleSet.has(id)));
                          }
                        }}
                        className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3 font-semibold text-center">الدرس</th>
                    <th className="py-3 px-4 font-semibold">الصف والوحدة</th>
                    <th className="py-3 px-4 font-semibold">عنوان الفيديو</th>
                    <th className="py-3 px-4 font-semibold text-center">المدة</th>
                    <th className="py-3 px-4 font-semibold text-center">الاختبار</th>
                    <th className="py-3 px-4 font-semibold text-center">المشاهدات</th>
                    <th className="py-3 px-4 font-semibold text-left">إدارة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredVideos.map((v) => {
                    const isChecked = selectedVideoIds.includes(v.id);
                    return (
                      <tr key={v.id} className={isChecked ? 'bg-blue-50/40' : 'hover:bg-slate-50/70'}>
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            aria-label={`تحديد ${v.title_ar}`}
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedVideoIds((prev) => [...prev, v.id]);
                              } else {
                                setSelectedVideoIds((prev) => prev.filter((id) => id !== v.id));
                              }
                            }}
                            className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3 text-center font-mono text-xs text-slate-500 tabular-nums">
                          #{v.sort_order}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="font-semibold text-blue-600">{v.course_app_name}</p>
                          <p className="text-[11px] font-semibold text-slate-500">
                            {getGradeLabel(v.course_grade_level)}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{v.title_ar}</p>
                          <p className="text-xs text-slate-500 line-clamp-1">{v.description_ar}</p>
                        </td>
                        <td className="py-3 px-4 text-center font-mono tabular-nums text-slate-600">
                          {formatDuration(v.duration_sec)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`text-xs font-bold tabular-nums ${
                              v.quiz_questions.length > 0 ? 'text-teal-700' : 'text-amber-600'
                            }`}
                          >
                            {v.quiz_questions.length} سؤال
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-mono tabular-nums font-semibold text-slate-900">
                          {v.view_count}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenQuizEditor(v)}
                              className="px-3 py-1.5 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 text-xs font-semibold text-teal-800 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>الاختبار</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingQuizVideo(null);
                                setEditingVideo(v);
                              }}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-400 text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>تعديل</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteVideo(v.id)}
                              className="px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-700 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>حذف</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: STUDENT MESSAGES & REPLIES */}
      {activeTab === 'messages' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-blue-600" aria-hidden="true" />
                <span>رسائل الطلاب المرسلة للمعلم</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                تظهر هنا جميع الرسائل والاستفسارات التي يرسلها طلاب الصف الأول والثاني ويمكنك الرد عليها فوراً.
              </p>
            </div>
          </div>

          {data.messages.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-2">
              <MessageSquare className="w-9 h-9 text-slate-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700">لا توجد رسائل من الطلاب بعد</p>
              <p className="text-xs text-slate-500">
                عندما يرسل أي طالب سؤالاً من صفحة «التواصل مع المعلم» سيظهر هنا مباشرة.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.messages.map((msg) => (
                <div
                  key={msg.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">{msg.learner_name}</span>
                      <span className="font-mono text-slate-400">({msg.learner_email})</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-blue-600">{msg.course_slug}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatArabicDate(msg.created_at)}</span>
                    </div>
                    <span
                      className={`font-semibold ${
                        msg.status === 'replied' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {msg.status === 'replied' ? 'تم الرد' : 'بانتظار رد المعلم'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-display text-base font-bold text-slate-900">{msg.subject}</h3>
                    <p className="text-sm text-slate-700 leading-relaxed">{msg.message}</p>
                  </div>

                  {msg.teacher_reply && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                      <p className="text-xs font-bold text-emerald-800 mb-1">ردك المحفوظ:</p>
                      <p>{msg.teacher_reply}</p>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <input
                      type="text"
                      value={replyDrafts[msg.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                      }
                      placeholder={msg.teacher_reply ? 'تحديث الرد على الطالب...' : 'اكتب رد المعلم هنا...'}
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendReply(msg.id)}
                      className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shrink-0"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>إرسال الرد</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: COURSES / UNITS & PDF MANAGEMENT */}
      {activeTab === 'courses' && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" aria-hidden="true" />
              <span>إدارة الوحدات الدراسية وملفات PDF</span>
            </h2>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={courseGradeFilter}
                onChange={(e) => setCourseGradeFilter(e.target.value as 'all' | GradeLevel)}
                aria-label="تصفية الوحدات حسب الصف"
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium"
              >
                <option value="all">جميع الصفوف ({data.courses.length})</option>
                <option value="prep1">الصف الأول الإعدادي</option>
                <option value="prep2">الصف الثاني الإعدادي</option>
              </select>

              <button
                type="button"
                onClick={() => setShowNewCourseForm((v) => !v)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{showNewCourseForm ? 'إلغاء الإضافة' : 'إضافة وحدة جديدة'}</span>
              </button>
            </div>
          </div>

          {showNewCourseForm && (
            <form
              onSubmit={handleCreateCourse}
              className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">الصف الدراسي</label>
                <select
                  value={newCourseGrade}
                  onChange={(e) => setNewCourseGrade(e.target.value as GradeLevel)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                >
                  <option value="prep1">الصف الأول الإعدادي</option>
                  <option value="prep2">الصف الثاني الإعدادي</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">المعرف بالإنجليزية (Slug)</label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={newCourseSlug}
                  onChange={(e) => setNewCourseSlug(e.target.value)}
                  placeholder="prep1-algorithms"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">اسم الوحدة المختصر</label>
                <input
                  type="text"
                  required
                  value={newCourseApp}
                  onChange={(e) => setNewCourseApp(e.target.value)}
                  placeholder="الخوارزميات والبرمجة"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">اسم المعلم</label>
                <input
                  type="text"
                  value={newCourseInstructor}
                  onChange={(e) => setNewCourseInstructor(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">عنوان الوحدة الكامل</label>
                <input
                  type="text"
                  required
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                  placeholder="مبادئ الخوارزميات والتفكير المنطقي"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">عنوان دليل PDF</label>
                <input
                  type="text"
                  value={newCoursePdfTitle}
                  onChange={(e) => setNewCoursePdfTitle(e.target.value)}
                  placeholder="ملخص وحدة الخوارزميات PDF"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">ملخص الوحدة</label>
                <textarea
                  rows={2}
                  required
                  value={newCourseSummary}
                  onChange={(e) => setNewCourseSummary(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                >
                  حفظ الوحدة الجديدة
                </button>
              </div>
            </form>
          )}

          {editingCourse && (
            <form
              onSubmit={handleSaveCourseEdit}
              className="bg-white border border-blue-300 rounded-2xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  تعديل وحدة: {editingCourse.app_name}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingCourse(null)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  إغلاق
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">الصف الدراسي</label>
                  <select
                    value={editingCourse.grade_level}
                    onChange={(e) =>
                      setEditingCourse({ ...editingCourse, grade_level: e.target.value as GradeLevel })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                  >
                    <option value="prep1">الصف الأول الإعدادي</option>
                    <option value="prep2">الصف الثاني الإعدادي</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">اسم الوحدة المختصر</label>
                  <input
                    type="text"
                    required
                    value={editingCourse.app_name}
                    onChange={(e) => setEditingCourse({ ...editingCourse, app_name: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">المعلم</label>
                  <input
                    type="text"
                    required
                    value={editingCourse.instructor_ar}
                    onChange={(e) => setEditingCourse({ ...editingCourse, instructor_ar: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">ترتيب مربع الوحدة</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={editingCourse.sort_order}
                    onChange={(e) =>
                      setEditingCourse({ ...editingCourse, sort_order: Number(e.target.value) || 1 })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">عنوان الوحدة الكامل</label>
                  <input
                    type="text"
                    required
                    value={editingCourse.title_ar}
                    onChange={(e) => setEditingCourse({ ...editingCourse, title_ar: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">الوصف التعريفي</label>
                  <textarea
                    rows={2}
                    required
                    value={editingCourse.summary_ar}
                    onChange={(e) => setEditingCourse({ ...editingCourse, summary_ar: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">عنوان ملف PDF</label>
                  <input
                    type="text"
                    required
                    value={editingCourse.pdf_title_ar}
                    onChange={(e) => setEditingCourse({ ...editingCourse, pdf_title_ar: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">وصف ملف PDF</label>
                  <input
                    type="text"
                    required
                    value={editingCourse.pdf_summary_ar}
                    onChange={(e) => setEditingCourse({ ...editingCourse, pdf_summary_ar: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">لون تمييز المربع</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={editingCourse.accent_hex || '#2563EB'}
                      onChange={(e) => setEditingCourse({ ...editingCourse, accent_hex: e.target.value })}
                      className="h-9 w-12 rounded-lg border border-slate-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={editingCourse.accent_hex || '#2563EB'}
                      onChange={(e) => setEditingCourse({ ...editingCourse, accent_hex: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">رابط صورة مربع الوحدة</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editingCourse.image_url}
                    onChange={(e) => setEditingCourse({ ...editingCourse, image_url: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-right"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingCourse.is_visible)}
                      onChange={(e) =>
                        setEditingCourse({ ...editingCourse, is_visible: e.target.checked ? 1 : 0 })
                      }
                      className="w-4 h-4 accent-blue-600 rounded"
                    />
                    <span>إظهار مربع الوحدة في صفحة الدروس والصفحة الرئيسية</span>
                  </label>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-700">أقسام محتوى ملخص PDF داخل المنصة</p>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingCourse({
                        ...editingCourse,
                        pdf_sections: [
                          ...editingCourse.pdf_sections,
                          { heading: 'قسم جديد', body: 'شرح مبسط للمفهوم', prompt: 'نشاط مراجعة سريع' }
                        ]
                      })
                    }
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    + إضافة قسم PDF
                  </button>
                </div>

                {editingCourse.pdf_sections.map((sec: PdfSection, idx: number) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={sec.heading}
                        onChange={(e) => {
                          const next = [...editingCourse.pdf_sections];
                          next[idx] = { ...sec, heading: e.target.value };
                          setEditingCourse({ ...editingCourse, pdf_sections: next });
                        }}
                        placeholder="عنوان القسم"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = editingCourse.pdf_sections.filter((_, i) => i !== idx);
                          setEditingCourse({ ...editingCourse, pdf_sections: next });
                        }}
                        className="text-xs text-red-600 hover:text-red-700 cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={sec.body}
                      onChange={(e) => {
                        const next = [...editingCourse.pdf_sections];
                        next[idx] = { ...sec, body: e.target.value };
                        setEditingCourse({ ...editingCourse, pdf_sections: next });
                      }}
                      placeholder="المحتوى"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={sec.prompt}
                      onChange={(e) => {
                        const next = [...editingCourse.pdf_sections];
                        next[idx] = { ...sec, prompt: e.target.value };
                        setEditingCourse({ ...editingCourse, pdf_sections: next });
                      }}
                      placeholder="نموذج التطبيق العملي"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingCourse(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>حفظ التغييرات</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredCourses.map((course) => (
              <div
                key={course.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{course.app_name}</span>
                      <span className="font-semibold text-blue-700">
                        · {getGradeLabel(course.grade_level)}
                      </span>
                    </div>
                    <span className="font-mono">{course.slug}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{course.title_ar}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{course.summary_ar}</p>
                  <p className="text-xs text-blue-700 flex items-center gap-1.5 pt-1">
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{course.pdf_title_ar}</span>
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course.slug)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    معاينة دروس الوحدة
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingCourse(course)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-400 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>تعديل الوحدة و PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(course.id)}
                      className="px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: APPEARANCE, ICT BACKGROUND, TRANSPARENCY, SUPPORT & UNIT BOXES */}
      {activeTab === 'appearance' && designDraft && (
        <section className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600" aria-hidden="true" />
                <span>التحكم في مربعات الوحدات، الخلفية المتحركة، والدعم الفني</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                خصّص الخلفية التقنية المعبرة عن منهج ICT، مستوى شفافية المربعات، الدعم الفني، وتحكم في وحدات الصفين الأول والثاني.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleResetPlatformDesign}
                disabled={savingDesign}
                className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>استعادة الإعدادات الافتراضية</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                معاينة صفحة الدروس
              </button>
            </div>
          </div>

          <form onSubmit={handleSavePlatformDesign} className="space-y-6">
            {/* 1. Animated Background & Glass Transparency */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600" aria-hidden="true" />
                  <span>1. الخلفية المتحركة للمنصة وشفافية المربعات</span>
                </h3>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={designDraft.bg_enabled}
                    onChange={(e) => setDesignDraft({ ...designDraft, bg_enabled: e.target.checked })}
                    className="w-4 h-4 accent-blue-600 rounded"
                  />
                  <span>تفعيل الخلفية المتحركة</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">نمط الخلفية المتحركة</label>
                  <select
                    value={designDraft.bg_theme}
                    onChange={(e) =>
                      setDesignDraft({ ...designDraft, bg_theme: e.target.value as BackgroundTheme })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="ict-network">شبكة تكنولوجيا المعلومات (ICT · CPU · HTML · Cloud · Cyber)</option>
                    <option value="binary-matrix">مصفوفة البيانات والبرمجة (0101 · &lt;/&gt; · LAN · IP)</option>
                    <option value="cyber-waves">موجات الشبكات والأمن السيبراني</option>
                    <option value="aurora-mesh">أطياف رقمية هادئة</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">سرعة الحركة</label>
                  <select
                    value={designDraft.bg_speed}
                    onChange={(e) =>
                      setDesignDraft({ ...designDraft, bg_speed: e.target.value as BackgroundSpeed })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="slow">هادئة</option>
                    <option value="normal">متوازنة</option>
                    <option value="fast">سريعة</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">شفافية مربعات المنصة</label>
                  <select
                    value={designDraft.card_transparency}
                    onChange={(e) =>
                      setDesignDraft({
                        ...designDraft,
                        card_transparency: e.target.value as CardTransparency
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="high">شفافية مرتفعة (زجاجي شفاف)</option>
                    <option value="medium">شفافية متوسطة</option>
                    <option value="solid">صلب (أبيض واضح)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">اللون الأساسي للخلفية</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={designDraft.bg_primary_color}
                      onChange={(e) =>
                        setDesignDraft({ ...designDraft, bg_primary_color: e.target.value })
                      }
                      className="h-9 w-12 rounded-lg border border-slate-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={designDraft.bg_primary_color}
                      onChange={(e) =>
                        setDesignDraft({ ...designDraft, bg_primary_color: e.target.value })
                      }
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">اللون الثانوي للخلفية</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={designDraft.bg_secondary_color}
                      onChange={(e) =>
                        setDesignDraft({ ...designDraft, bg_secondary_color: e.target.value })
                      }
                      className="h-9 w-12 rounded-lg border border-slate-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={designDraft.bg_secondary_color}
                      onChange={(e) =>
                        setDesignDraft({ ...designDraft, bg_secondary_color: e.target.value })
                      }
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Bottom Technical Support Controls */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                  <Headphones className="w-4 h-4 text-teal-600" aria-hidden="true" />
                  <span>2. الدعم الفني في أسفل المنصة (رقم التواصل والبريد الإلكتروني)</span>
                </h3>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={designDraft.support_enabled}
                    onChange={(e) =>
                      setDesignDraft({ ...designDraft, support_enabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-blue-600 rounded"
                  />
                  <span>إظهار قسم الدعم الفني أسفل المنصة</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">عنوان الدعم الفني</label>
                  <input
                    type="text"
                    required
                    value={designDraft.support_title}
                    onChange={(e) => setDesignDraft({ ...designDraft, support_title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">رقم التواصل / الهاتف</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={designDraft.support_phone}
                    onChange={(e) => setDesignDraft({ ...designDraft, support_phone: e.target.value })}
                    placeholder="+20 10 0000 0000"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono text-right"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">البريد الإلكتروني للدعم الفني</label>
                  <input
                    type="email"
                    dir="ltr"
                    value={designDraft.support_email}
                    onChange={(e) => setDesignDraft({ ...designDraft, support_email: e.target.value })}
                    placeholder="support@ict-besata.edu"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono text-right"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">رسالة / ساعات الدعم الفني</label>
                  <input
                    type="text"
                    value={designDraft.support_note}
                    onChange={(e) => setDesignDraft({ ...designDraft, support_note: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingDesign}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>{savingDesign ? 'جارٍ الحفظ...' : 'حفظ إعدادات الخلفية والدعم الفني'}</span>
                </button>
              </div>
            </div>
          </form>

          {/* 3. Control All Unit Boxes */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  3. التحكم في جميع مربعات الوحدات الدراسية ({data.courses.length})
                </h3>
                <p className="text-xs text-slate-500">
                  حدد الصف (الأول أو الثاني الإعدادي)، إظهار أو إخفاء المربع، ترتيبه، لونه، وصورته مباشرة.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowNewCourseForm(true);
                  setActiveTab('courses');
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إضافة مربع وحدة جديد</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {data.courses.map((course) => {
                const draft = courseBoxDrafts[course.id] ?? course;
                const updateBox = (patch: Partial<TeacherCourseAdmin>) => {
                  setCourseBoxDrafts((prev) => ({
                    ...prev,
                    [course.id]: { ...draft, ...patch }
                  }));
                };

                return (
                  <div
                    key={course.id}
                    className={`bg-white border rounded-2xl p-5 space-y-4 ${
                      draft.is_visible ? 'border-slate-200' : 'border-amber-300 bg-amber-50/30'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-slate-200"
                          style={{ backgroundColor: draft.accent_hex || '#2563EB' }}
                        />
                        <span className="font-display text-base font-bold text-slate-900">
                          {draft.app_name}
                        </span>
                        <span className="text-xs font-semibold text-blue-700">
                          ({getGradeLabel(draft.grade_level)})
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => updateBox({ is_visible: draft.is_visible ? 0 : 1 })}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 border cursor-pointer ${
                          draft.is_visible
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        {draft.is_visible ? (
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{draft.is_visible ? 'ظاهر في المنصة' : 'مخفي عن الطلاب'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-slate-700">اسم الوحدة المختصر</label>
                        <input
                          type="text"
                          value={draft.app_name}
                          onChange={(e) => updateBox({ app_name: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-slate-700">الصف الدراسي</label>
                        <select
                          value={draft.grade_level}
                          onChange={(e) => updateBox({ grade_level: e.target.value as GradeLevel })}
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                        >
                          <option value="prep1">الصف الأول الإعدادي</option>
                          <option value="prep2">الصف الثاني الإعدادي</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="block text-xs font-semibold text-slate-700">عنوان الوحدة</label>
                        <input
                          type="text"
                          value={draft.title_ar}
                          onChange={(e) => updateBox({ title_ar: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-700">ترتيب المربع</label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={draft.sort_order}
                            onChange={(e) => updateBox({ sort_order: Number(e.target.value) || 1 })}
                            className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-700">لون التمييز</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={draft.accent_hex || '#2563EB'}
                              onChange={(e) => updateBox({ accent_hex: e.target.value })}
                              className="h-8 w-10 rounded-lg border border-slate-300 cursor-pointer"
                            />
                            <input
                              type="text"
                              dir="ltr"
                              value={draft.accent_hex || '#2563EB'}
                              onChange={(e) => updateBox({ accent_hex: e.target.value })}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
                            />
                          </div>
                        </div>
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="block text-xs font-semibold text-slate-700">وصف مربع الوحدة</label>
                        <textarea
                          rows={2}
                          value={draft.summary_ar}
                          onChange={(e) => updateBox({ summary_ar: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-700">صورة مربع الوحدة</label>
                        <input
                          type="text"
                          dir="ltr"
                          value={draft.image_url}
                          onChange={(e) => updateBox({ image_url: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs text-right"
                        />
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {ICT_IMAGE_PRESETS.map((preset) => (
                            <button
                              key={preset.url}
                              type="button"
                              onClick={() => updateBox({ image_url: preset.url })}
                              className={`px-2 py-0.5 rounded-md border cursor-pointer ${
                                draft.image_url === preset.url
                                  ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourse(draft);
                            setActiveTab('courses');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-400 text-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          تعديل دليل PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(course.id)}
                          className="px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold cursor-pointer"
                        >
                          حذف
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={savingCourseBoxId === course.id}
                        onClick={() => handleSaveCourseBox(course.id)}
                        className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{savingCourseBoxId === course.id ? 'جارٍ الحفظ...' : 'حفظ مربع الوحدة'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: HOME PAGE FULL CONTENT EDITOR */}
      {activeTab === 'home' && homeDraft && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <Home className="w-5 h-5 text-blue-600" aria-hidden="true" />
                <span>تعديل جميع محتويات الصفحة الرئيسية</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                عدّل العناوين، زر الدخول، الفيديو التعريفي وشرائحه، شريط الإحصائيات، قسم الوحدات، والتذييل.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleResetHomeContent}
                disabled={savingHome}
                className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>استعادة الافتراضي</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                معاينة الصفحة الرئيسية
              </button>
            </div>
          </div>

          <form onSubmit={handleSaveHomeContent} className="space-y-6">
            {/* 1. Hero & Primary CTA */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
                1. القسم الترحيبي (Hero) وزر الدخول
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">الشعار النصي العلوي</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.hero_kicker}
                    onChange={(e) => setHomeDraft({ ...homeDraft, hero_kicker: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">العنوان الرئيسي الكبير</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.hero_title}
                    onChange={(e) => setHomeDraft({ ...homeDraft, hero_title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">النص التوضيحي التعريفي</label>
                  <textarea
                    rows={2}
                    required
                    value={homeDraft.hero_subtitle}
                    onChange={(e) => setHomeDraft({ ...homeDraft, hero_subtitle: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">نص زر الدخول الأساسي</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.hero_primary_cta}
                    onChange={(e) => setHomeDraft({ ...homeDraft, hero_primary_cta: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* 2. Intro Video & Slides */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
                2. الفيديو التعريفي بالمنصة وشرائحه التفاعلية
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">عنوان الفيديو التعريفي</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.intro_video_label}
                    onChange={(e) => setHomeDraft({ ...homeDraft, intro_video_label: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    رابط فيديو MP4 مباشر (اختياري — اتركه فارغاً لعرض الشرائح التفاعلية)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={homeDraft.intro_video_url}
                    onChange={(e) => setHomeDraft({ ...homeDraft, intro_video_url: e.target.value })}
                    placeholder="https://example.com/ict-intro.mp4"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-right"
                  />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">صورة غلاف الفيديو التعريفي</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={homeDraft.intro_video_image_url}
                    onChange={(e) => setHomeDraft({ ...homeDraft, intro_video_image_url: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-right"
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500">صور المنصة الجاهزة:</span>
                    {ICT_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setHomeDraft({ ...homeDraft, intro_video_image_url: preset.url })}
                        className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                          homeDraft.intro_video_image_url === preset.url
                            ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-700">
                    شرائح الفيديو التفاعلي ({homeDraft.intro_slides.length})
                  </p>
                  {homeDraft.intro_slides.length < 8 && (
                    <button
                      type="button"
                      onClick={() =>
                        setHomeDraft({
                          ...homeDraft,
                          intro_slides: [
                            ...homeDraft.intro_slides,
                            { title: 'شريحة تعريفية جديدة', subtitle: 'أضف نص الشرح المناسب لطلاب الإعدادي' }
                          ]
                        })
                      }
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      + إضافة شريحة
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {homeDraft.intro_slides.map((slide, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-500">الشريحة {idx + 1}</span>
                        {homeDraft.intro_slides.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setHomeDraft({
                                ...homeDraft,
                                intro_slides: homeDraft.intro_slides.filter((_, i) => i !== idx)
                              })
                            }
                            className="text-xs text-red-600 hover:text-red-700 cursor-pointer"
                          >
                            حذف
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        required
                        value={slide.title}
                        onChange={(e) => {
                          const next = [...homeDraft.intro_slides];
                          next[idx] = { ...slide, title: e.target.value };
                          setHomeDraft({ ...homeDraft, intro_slides: next });
                        }}
                        placeholder="عنوان الشريحة"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                      />
                      <textarea
                        rows={2}
                        required
                        value={slide.subtitle}
                        onChange={(e) => {
                          const next = [...homeDraft.intro_slides];
                          next[idx] = { ...slide, subtitle: e.target.value };
                          setHomeDraft({ ...homeDraft, intro_slides: next });
                        }}
                        placeholder="النص التوضيحي للشريحة"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. Metrics Strip */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <h3 className="font-display text-base font-bold text-slate-900">
                  3. شريط الإحصائيات والمقاييس الأربعة
                </h3>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={homeDraft.show_metrics}
                    onChange={(e) => setHomeDraft({ ...homeDraft, show_metrics: e.target.checked })}
                    className="w-4 h-4 accent-blue-600 rounded"
                  />
                  <span>إظهار شريط الإحصائيات في الصفحة الرئيسية</span>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">تسمية المقياس 1</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.metric_1_label}
                    onChange={(e) => setHomeDraft({ ...homeDraft, metric_1_label: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">تسمية المقياس 2</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.metric_2_label}
                    onChange={(e) => setHomeDraft({ ...homeDraft, metric_2_label: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">تسمية المقياس 3</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.metric_3_label}
                    onChange={(e) => setHomeDraft({ ...homeDraft, metric_3_label: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">تسمية المقياس 4</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.metric_4_label}
                    onChange={(e) => setHomeDraft({ ...homeDraft, metric_4_label: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* 4. Units Grid Header, Visitors Block, Footer */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
                4. عناوين قسم الوحدات الدراسية، سجل الزوار، وتذييل المنصة
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">عنوان قسم الوحدات</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.courses_section_title}
                    onChange={(e) => setHomeDraft({ ...homeDraft, courses_section_title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">نص زر بطاقة الوحدة</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.course_card_cta}
                    onChange={(e) => setHomeDraft({ ...homeDraft, course_card_cta: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">وصف قسم الوحدات</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.courses_section_subtitle}
                    onChange={(e) => setHomeDraft({ ...homeDraft, courses_section_subtitle: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">النص التعريفي في تذييل الموقع (Footer)</label>
                  <input
                    type="text"
                    required
                    value={homeDraft.footer_tagline}
                    onChange={(e) => setHomeDraft({ ...homeDraft, footer_tagline: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="submit"
                disabled={savingHome}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{savingHome ? 'جارٍ الحفظ...' : 'حفظ جميع تعديلات الصفحة الرئيسية'}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* TAB 6: LEADERBOARD, STUDENT GRADES & LEVELS, VISITORS & INTRO STATS */}
      {activeTab === 'learners' && (
        <section className="space-y-6">
          {/* 1. Leaderboard Configuration & Scoring Weights */}
          {leaderboardDraft && (
            <form
              onSubmit={handleSaveLeaderboardSettings}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-600" aria-hidden="true" />
                    <span>إعدادات لوحة المتصدرين ومعادلة نقاط الدروس والاختبارات</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    تحكم في إظهار لوحة المتصدرين (منفصلة لكل صف)، ووزن النقاط لكل فيديو وإجابة صحيحة واجتياز اختبار.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetLeaderboardSettings}
                    disabled={savingLeaderboard}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>استعادة الافتراضي</span>
                  </button>
                  <button
                    type="submit"
                    disabled={savingLeaderboard}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingLeaderboard ? 'جارٍ الحفظ...' : 'حفظ إعدادات المتصدرين'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
                <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={leaderboardDraft.enabled}
                    onChange={(e) =>
                      setLeaderboardDraft({ ...leaderboardDraft, enabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-blue-600 rounded"
                  />
                  <span>إظهار لوحة المتصدرين في صفحة الدروس للطلاب</span>
                </label>
                <span className="text-xs font-semibold text-slate-600">
                  الحالة الحالية: {leaderboardDraft.enabled ? 'مفعّلة' : 'مخفية'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">عنوان لوحة المتصدرين</label>
                  <input
                    type="text"
                    required
                    value={leaderboardDraft.title_ar}
                    onChange={(e) =>
                      setLeaderboardDraft({ ...leaderboardDraft, title_ar: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">النص التوضيحي أسفل العنوان</label>
                  <input
                    type="text"
                    required
                    value={leaderboardDraft.subtitle_ar}
                    onChange={(e) =>
                      setLeaderboardDraft({ ...leaderboardDraft, subtitle_ar: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">أقصى عدد باللوحة</label>
                  <input
                    type="number"
                    min={3}
                    max={30}
                    value={leaderboardDraft.max_entries}
                    onChange={(e) =>
                      setLeaderboardDraft({
                        ...leaderboardDraft,
                        max_entries: Number(e.target.value) || 3
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">نقاط لكل فيديو</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={leaderboardDraft.points_per_video}
                    onChange={(e) =>
                      setLeaderboardDraft({
                        ...leaderboardDraft,
                        points_per_video: Math.max(0, Number(e.target.value) || 0)
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">نقاط لكل إجابة صحيحة</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={leaderboardDraft.points_per_quiz_correct}
                    onChange={(e) =>
                      setLeaderboardDraft({
                        ...leaderboardDraft,
                        points_per_quiz_correct: Math.max(0, Number(e.target.value) || 0)
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">مكافأة اجتياز الاختبار</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={leaderboardDraft.points_per_quiz_pass}
                    onChange={(e) =>
                      setLeaderboardDraft({
                        ...leaderboardDraft,
                        points_per_quiz_pass: Math.max(0, Number(e.target.value) || 0)
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
            </form>
          )}

          {/* 2. Individual Student Grades, Levels & Quiz Stats */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    التحكم في صفوف ومستويات الطلاب ({filteredLearners.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    عدّل الصف الدراسي لكل طالب (أولى/ثانية إعدادي)، مستواه، نسبة تقدمه، ونقاطه، وتابع نتائج اختباراته.
                  </p>
                </div>
              </div>

              <select
                value={learnerGradeFilter}
                onChange={(e) => setLearnerGradeFilter(e.target.value as 'all' | GradeLevel)}
                aria-label="تصفية الطلاب حسب الصف"
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              >
                <option value="all">جميع الطلاب ({data.learners.length})</option>
                <option value="prep1">
                  الصف الأول الإعدادي ({data.learners.filter((l) => l.grade_level === 'prep1').length})
                </option>
                <option value="prep2">
                  الصف الثاني الإعدادي ({data.learners.filter((l) => l.grade_level === 'prep2').length})
                </option>
              </select>
            </div>

            <div className="divide-y divide-slate-200">
              {filteredLearners.map((l, idx) => {
                const draft = learnerDrafts[l.id] || {
                  grade_level: l.grade_level === 'prep2' ? 'prep2' : 'prep1',
                  custom_level: l.custom_level || '',
                  bonus_points: String(l.bonus_points ?? 0),
                  progress_override:
                    l.progress_override !== null && l.progress_override !== undefined
                      ? String(l.progress_override)
                      : '',
                  show_on_leaderboard: l.show_on_leaderboard !== 0
                };
                const isSaving = savingLearnerId === l.id;

                return (
                  <div key={l.id} className="p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-800 font-mono text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-slate-900 truncate">{l.username}</p>
                            <span className="text-[11px] font-semibold text-blue-700">
                              · {getGradeLabel(l.grade_level)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 font-mono truncate">{l.email}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600">
                        <span>
                          المستوى: <strong className="text-slate-900">{l.level_label}</strong>
                        </span>
                        <span className="tabular-nums">
                          التقدم: <strong className="font-mono text-slate-900">{l.progress_pct}%</strong>
                        </span>
                        <span className="tabular-nums">
                          الدروس: <strong className="font-mono text-slate-900">{l.videos_watched}</strong>
                        </span>
                        <span className="tabular-nums">
                          اختبارات مجتازة:{' '}
                          <strong className="font-mono text-teal-700">{l.quizzes_passed}</strong>
                        </span>
                        <span className="tabular-nums">
                          إجابات صحيحة:{' '}
                          <strong className="font-mono text-emerald-700">{l.quiz_correct_total}</strong>
                        </span>
                        <span className="tabular-nums">
                          النقاط: <strong className="font-mono text-blue-600 text-sm">{l.score}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-slate-600">الصف الدراسي</label>
                        <select
                          value={draft.grade_level}
                          onChange={(e) =>
                            setLearnerDrafts((prev) => ({
                              ...prev,
                              [l.id]: { ...draft, grade_level: e.target.value as GradeLevel }
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                        >
                          <option value="prep1">الصف الأول الإعدادي</option>
                          <option value="prep2">الصف الثاني الإعدادي</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-slate-600">
                          المستوى التعليمي
                        </label>
                        <select
                          value={draft.custom_level}
                          onChange={(e) =>
                            setLearnerDrafts((prev) => ({
                              ...prev,
                              [l.id]: { ...draft, custom_level: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                        >
                          <option value="">تلقائي حسب التقدم</option>
                          <option value="مبتدئ">مبتدئ</option>
                          <option value="متوسط">متوسط</option>
                          <option value="متقدم">متقدم</option>
                          <option value="متميز">متميز</option>
                          <option value="خبير ICT">خبير ICT</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-slate-600">
                          نسبة التقدم % (اختياري)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={draft.progress_override}
                          onChange={(e) =>
                            setLearnerDrafts((prev) => ({
                              ...prev,
                              [l.id]: { ...draft, progress_override: e.target.value }
                            }))
                          }
                          placeholder="تلقائي"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono tabular-nums"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-slate-600">
                          نقاط إضافية / خصم
                        </label>
                        <input
                          type="number"
                          min={-500}
                          max={5000}
                          value={draft.bonus_points}
                          onChange={(e) =>
                            setLearnerDrafts((prev) => ({
                              ...prev,
                              [l.id]: { ...draft, bonus_points: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono tabular-nums"
                        />
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setLearnerDrafts((prev) => ({
                              ...prev,
                              [l.id]: {
                                ...draft,
                                show_on_leaderboard: !draft.show_on_leaderboard
                              }
                            }))
                          }
                          className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                            draft.show_on_leaderboard
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : 'border-slate-300 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {draft.show_on_leaderboard ? (
                            <>
                              <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>ظاهر بالمتصدرين</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>مخفي عن المتصدرين</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleSaveLearnerLevel(l.id)}
                          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>حفظ</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleResetLearnerProgress(l.id)}
                          className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          تصفير
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleDeleteLearner(l.id)}
                          className="px-3 py-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-600 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Intro Video Views */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Eye className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  مشاهدات الفيديو التعريفي بالصفحة الرئيسية
                </h3>
                <p className="text-xs text-slate-500">
                  العدد الحالي المسجل في قاعدة البيانات:{' '}
                  <span className="font-mono font-bold tabular-nums">{data.stats.introVideoViews}</span>
                </p>
              </div>
            </div>

            <form onSubmit={handleUpdateIntroViews} className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                value={introViewsInput}
                onChange={(e) => setIntroViewsInput(e.target.value)}
                placeholder="تعيين قيمة جديدة"
                className="w-36 px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                تحديث العداد
              </button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}
