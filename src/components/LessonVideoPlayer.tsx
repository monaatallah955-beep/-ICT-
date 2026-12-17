import { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Pause, Play, RotateCcw } from 'lucide-react';
import { formatDuration, getGlassSurfaceClass } from '../api.ts';
import type { CardTransparency, CourseDetail, LessonVideo } from '../types.ts';

interface LessonVideoPlayerProps {
  course: CourseDetail;
  video: LessonVideo;
  isAuthenticated: boolean;
  isMarkingComplete: boolean;
  cardTransparency?: CardTransparency;
  onRecordView: (videoId: number) => void;
  onMarkComplete: (videoId: number) => void;
  onRequireAuth: () => void;
}

export function LessonVideoPlayer({
  course,
  video,
  isAuthenticated,
  isMarkingComplete,
  cardTransparency = 'high',
  onRecordView,
  onMarkComplete,
  onRequireAuth
}: LessonVideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [countedVideoId, setCountedVideoId] = useState<number | null>(null);
  const [imgErr, setImgErr] = useState(false);

  // Reset playback state when switching to a different video
  useEffect(() => {
    setIsPlaying(false);
    setElapsed(0);
    setImgErr(false);
  }, [video.id]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (next >= video.duration_sec) {
          setIsPlaying(false);
          if (isAuthenticated && !video.watched) {
            onMarkComplete(video.id);
          }
          return video.duration_sec;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isPlaying, video.duration_sec, video.id, video.watched, isAuthenticated, onMarkComplete]);

  const handleTogglePlay = () => {
    if (elapsed >= video.duration_sec) {
      setElapsed(0);
    }
    if (!isPlaying && countedVideoId !== video.id) {
      setCountedVideoId(video.id);
      onRecordView(video.id);
    }
    setIsPlaying((p) => !p);
  };

  const handleRestart = () => {
    setElapsed(0);
    setIsPlaying(true);
    if (countedVideoId !== video.id) {
      setCountedVideoId(video.id);
      onRecordView(video.id);
    }
  };

  const progressRatio = video.duration_sec > 0 ? elapsed / video.duration_sec : 0;
  const activePointIdx =
    video.key_points.length > 0
      ? Math.min(video.key_points.length - 1, Math.floor(progressRatio * video.key_points.length))
      : 0;

  const isDirectVideoFile = Boolean(
    video.video_url &&
      (/^\/api\/videos\/stream\/[a-zA-Z0-9_-]+\.(mp4|webm|ogg|mov|m4v)$/i.test(video.video_url) ||
        /^https?:\/\/.+\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(video.video_url))
  );

  const getEmbedUrl = (rawUrl?: string): string | null => {
    if (!rawUrl) return null;
    try {
      const parsed = new URL(rawUrl);
      const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
      if (host === 'youtube.com' || host === 'm.youtube.com') {
        const v = parsed.searchParams.get('v');
        if (v && /^[A-Za-z0-9_-]{6,20}$/.test(v)) {
          return `https://www.youtube.com/embed/${v}`;
        }
        const embedMatch = parsed.pathname.match(/^\/(?:embed|shorts)\/([A-Za-z0-9_-]{6,20})/);
        if (embedMatch) {
          return `https://www.youtube.com/embed/${embedMatch[1]}`;
        }
      }
      if (host === 'youtu.be') {
        const id = parsed.pathname.replace(/^\//, '').split('/')[0];
        if (id && /^[A-Za-z0-9_-]{6,20}$/.test(id)) {
          return `https://www.youtube.com/embed/${id}`;
        }
      }
      if (host === 'vimeo.com') {
        const id = parsed.pathname.replace(/^\//, '').split('/')[0];
        if (id && /^\d{4,15}$/.test(id)) {
          return `https://player.vimeo.com/video/${id}`;
        }
      }
    } catch {
      return null;
    }
    return null;
  };

  const embedUrl = !isDirectVideoFile ? getEmbedUrl(video.video_url) : null;

  return (
    <div className={`${getGlassSurfaceClass(cardTransparency)} rounded-2xl overflow-hidden`}>
      {/* Video Viewport */}
      {isDirectVideoFile && video.video_url ? (
        <div className="relative aspect-video bg-slate-950">
          <video
            src={video.video_url}
            controls
            playsInline
            preload="metadata"
            onPlay={() => {
              if (countedVideoId !== video.id) {
                setCountedVideoId(video.id);
                onRecordView(video.id);
              }
            }}
            onEnded={() => {
              if (isAuthenticated && !video.watched) {
                onMarkComplete(video.id);
              }
            }}
            className="w-full h-full object-contain"
          />
        </div>
      ) : embedUrl ? (
        <div className="relative aspect-video bg-slate-950">
          <iframe
            src={embedUrl}
            title={video.title_ar}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
      ) : (
        <div
          className="relative aspect-video bg-slate-900 overflow-hidden cursor-pointer select-none"
          onClick={handleTogglePlay}
        >
          {!imgErr ? (
            <img
              src={course.image_url}
              alt={video.title_ar}
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className={`w-full h-full object-cover transition-transform duration-700 ${
                isPlaying ? 'scale-105' : 'scale-100'
              }`}
            />
          ) : (
            <div className="w-full h-full bg-slate-800" />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/25" />

          <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-200">
              <span className="font-semibold">
                {course.app_name} <span aria-hidden="true">·</span> الدرس {video.sort_order}
              </span>
              <span className="flex items-center gap-1.5 font-mono tabular-nums">
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{video.view_count.toLocaleString('en-US')} مشاهدة</span>
              </span>
            </div>

            <div className="max-w-2xl">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white mb-2">
                {video.title_ar}
              </h2>
              {video.key_points[activePointIdx] && (
                <p className="text-sm sm:text-base text-slate-200">
                  المحور الحالي: {video.key_points[activePointIdx]}
                </p>
              )}
            </div>
          </div>

          {!isPlaying && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/20">
              <button
                type="button"
                aria-label="تشغيل الدرس"
                onClick={(e) => {
                  e.stopPropagation();
                  handleTogglePlay();
                }}
                className="w-16 h-16 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105 cursor-pointer"
              >
                <Play className="w-7 h-7 fill-current translate-x-0.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Controls Bar */}
      <div
        className={`p-4 border-t flex flex-wrap items-center justify-between gap-4 ${
          cardTransparency === 'solid'
            ? 'bg-white border-slate-200'
            : cardTransparency === 'medium'
              ? 'bg-white/65 backdrop-blur-md border-white/75'
              : 'bg-white/40 backdrop-blur-xl border-white/70'
        }`}
      >
        {!isDirectVideoFile && !embedUrl ? (
          <div className="flex items-center gap-3 flex-1 min-w-[240px]">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" aria-hidden="true" /> : <Play className="w-4 h-4" aria-hidden="true" />}
              <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل الدرس'}</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              aria-label="إعادة تشغيل الدرس"
              className="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>

            <input
              type="range"
              min={0}
              max={video.duration_sec}
              value={elapsed}
              aria-label="شريط تقدم الدرس"
              onChange={(e) => setElapsed(Number(e.target.value))}
              className="flex-1 accent-blue-600 cursor-pointer h-1.5"
            />

            <span className="font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap shrink-0">
              {formatDuration(elapsed)} / {formatDuration(video.duration_sec)}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
            <span>بعد الاستماع إلى الفيديو، أتمّ الدرس لبدء الاختبار التفاعلي.</span>
          </div>
        )}

        <div className="shrink-0">
          {video.watched ? (
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>تم الاستماع — الاختبار متاح بالأسفل</span>
            </span>
          ) : isAuthenticated ? (
            <button
              type="button"
              disabled={isMarkingComplete}
              onClick={() => onMarkComplete(video.id)}
              className="px-4 py-2 rounded-lg border border-blue-300 bg-blue-50/80 hover:bg-blue-100 text-blue-800 text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{isMarkingComplete ? 'جارٍ الحفظ...' : 'أتممت الاستماع — افتح الاختبار'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequireAuth}
              className="px-4 py-2 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              سجّل دخولك لفتح الاختبار وحفظ التقدم
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
