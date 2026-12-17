import { useEffect, useRef, useState } from 'react';
import { Eye, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { formatDuration, getGlassSurfaceClass } from '../api.ts';
import type { CardTransparency, HomeIntroSlide } from '../types.ts';

interface IntroVideoPlayerProps {
  views: number;
  label?: string;
  videoUrl?: string;
  imageUrl?: string;
  slides?: HomeIntroSlide[];
  cardTransparency?: CardTransparency;
  onViewRecorded: () => void;
}

const DEFAULT_SLIDES: HomeIntroSlide[] = [
  {
    title: 'أهلاً بك في منصة ICT ببساطة للمرحلة الإعدادية',
    subtitle: 'منهج تكنولوجيا المعلومات والاتصالات مشروح بطريقة مبسطة لطلاب الصف الأول والثاني الإعدادي'
  },
  {
    title: 'الصف الأول الإعدادي — الأنظمة والشبكات والحوسبة السحابية',
    subtitle: 'دروس مرئية مخصصة لأولى إعدادي مع ملخصات PDF منظمة'
  },
  {
    title: 'الصف الثاني الإعدادي — الويب والذكاء الاصطناعي والأمن السيبراني',
    subtitle: 'تعلّم HTML و CSS والخوارزميات وحماية البيانات بخطوات سهلة وواضحة'
  },
  {
    title: 'اختبار تفاعلي بعد استماع كل فيديو',
    subtitle: 'استمع إلى الشرح، ثم اختبر فهمك فوراً وتصدّر لوحة المتفوقين في صفك'
  }
];

const DEFAULT_IMAGE = '/src/assets/images/hero_ict_banner_1797497612782.jpg';

export function IntroVideoPlayer({
  views,
  label = 'الفيديو التعريفي — ICT ببساطة للمرحلة الإعدادية',
  videoUrl = '',
  imageUrl = DEFAULT_IMAGE,
  slides,
  cardTransparency = 'high',
  onViewRecorded
}: IntroVideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [hasCountedView, setHasCountedView] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const safeImageUrl =
    !imageUrl || imageUrl.includes('hero_baseera_intro') ? DEFAULT_IMAGE : imageUrl;
  const safeLabel =
    !label || label.includes('Baseera') || label.includes('بصيرة')
      ? 'الفيديو التعريفي — ICT ببساطة للمرحلة الإعدادية'
      : label;

  const effectiveSlides = slides && slides.length > 0 ? slides : DEFAULT_SLIDES;
  const slideDuration = 9;
  const totalSeconds = effectiveSlides.length * slideDuration;
  const slideIndex = Math.min(
    effectiveSlides.length - 1,
    Math.max(0, Math.floor(currentTime / slideDuration))
  );
  const activeSlide = effectiveSlides[slideIndex];

  const hasDirectVideo = Boolean(
    videoUrl &&
      (/^\/api\/videos\/stream\/[a-zA-Z0-9_-]+\.(mp4|webm|ogg|mov|m4v)$/i.test(videoUrl) ||
        (/^https?:\/\//i.test(videoUrl) && /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(videoUrl)))
  );

  useEffect(() => {
    setImageFailed(false);
  }, [safeImageUrl]);

  useEffect(() => {
    if (!isPlaying || hasDirectVideo) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 0.25 >= totalSeconds) {
          setIsPlaying(false);
          return totalSeconds;
        }
        return prev + 0.25;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [isPlaying, hasDirectVideo, totalSeconds]);

  const recordOnce = () => {
    if (!hasCountedView) {
      setHasCountedView(true);
      onViewRecorded();
    }
  };

  const playSoftCue = () => {
    if (isMuted) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.26);
    } catch {
      // Ignore audio errors when autoplay/audio blocked
    }
  };

  const handleTogglePlay = () => {
    if (currentTime >= totalSeconds) {
      setCurrentTime(0);
    }
    if (!isPlaying) {
      playSoftCue();
      recordOnce();
    }
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = () => {
    setCurrentTime(0);
    setIsPlaying(true);
    playSoftCue();
    recordOnce();
  };

  const progressPercent = totalSeconds > 0 ? Math.min(100, (currentTime / totalSeconds) * 100) : 0;

  if (hasDirectVideo) {
    return (
      <div className={`${getGlassSurfaceClass(cardTransparency)} rounded-2xl overflow-hidden shadow-sm`}>
        <div className="aspect-video bg-slate-950">
          <video
            src={videoUrl}
            poster={safeImageUrl}
            controls
            playsInline
            onPlay={recordOnce}
            className="w-full h-full object-cover"
          />
        </div>
        <div
          className={`px-4 py-3 border-t flex items-center justify-between text-xs text-slate-600 ${
            cardTransparency === 'solid'
              ? 'bg-white border-slate-200'
              : cardTransparency === 'medium'
                ? 'bg-white/65 backdrop-blur-md border-white/75'
                : 'bg-white/40 backdrop-blur-xl border-white/70'
          }`}
        >
          <span className="font-semibold text-slate-900">{safeLabel}</span>
          <span className="flex items-center gap-1.5 font-mono tabular-nums">
            <Eye className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
            <span>{views.toLocaleString('en-US')} مشاهدة</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`${getGlassSurfaceClass(cardTransparency)} rounded-2xl overflow-hidden shadow-sm`}>
      <div
        className="relative aspect-video bg-slate-900 overflow-hidden cursor-pointer select-none"
        onClick={handleTogglePlay}
      >
        {!imageFailed ? (
          <img
            src={safeImageUrl}
            alt={safeLabel}
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className={`w-full h-full object-cover transition-transform duration-700 ${
              isPlaying ? 'scale-105' : 'scale-100'
            }`}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/30" />

        <div className="absolute inset-0 p-5 sm:p-8 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-200">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display font-bold text-white bg-blue-600/85 px-2.5 py-1 rounded-md shrink-0">
                ICT ببساطة
              </span>
              <span className="font-medium truncate">{safeLabel}</span>
            </div>
            <span className="flex items-center gap-1.5 font-mono tabular-nums shrink-0">
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{views.toLocaleString('en-US')} مشاهدة</span>
            </span>
          </div>

          <div className="space-y-3 max-w-xl">
            <div className="flex items-center gap-2">
              {effectiveSlides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`الانتقال إلى المشهد ${idx + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentTime(idx * slideDuration);
                  }}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === slideIndex ? 'w-7 bg-blue-400' : 'w-2 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
              <span className="text-[11px] font-mono text-slate-300 tabular-nums mr-1">
                {slideIndex + 1} / {effectiveSlides.length}
              </span>
            </div>

            <div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug mb-1.5">
                {activeSlide.title}
              </h3>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                {activeSlide.subtitle}
              </p>
            </div>
          </div>
        </div>

        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/15">
            <button
              type="button"
              aria-label="تشغيل الفيديو التعريفي"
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

      <div
        className={`px-4 py-3 border-t flex items-center gap-4 ${
          cardTransparency === 'solid'
            ? 'bg-white border-slate-200'
            : cardTransparency === 'medium'
              ? 'bg-white/65 backdrop-blur-md border-white/75'
              : 'bg-white/40 backdrop-blur-xl border-white/70'
        }`}
      >
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          className="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          {isPlaying ? <Pause className="w-4 h-4" aria-hidden="true" /> : <Play className="w-4 h-4" aria-hidden="true" />}
        </button>

        <button
          type="button"
          onClick={handleRestart}
          aria-label="إعادة التشغيل"
          className="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="flex-1 flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={totalSeconds}
            step={0.5}
            value={currentTime}
            aria-label="شريط تقدم الفيديو"
            onChange={(e) => setCurrentTime(Number(e.target.value))}
            className="w-full accent-blue-600 cursor-pointer h-1.5"
          />
          <span className="font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap shrink-0">
            {formatDuration(currentTime)} / {formatDuration(totalSeconds)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsMuted((m) => !m)}
          aria-label={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
          className="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
        </button>
      </div>

      <div className="h-1 w-full bg-slate-100">
        <div
          className="h-full bg-blue-600 transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
}
