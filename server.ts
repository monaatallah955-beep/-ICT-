import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import {
  db,
  hashPassword,
  verifyPassword,
  VIDEO_UPLOADS_DIR,
  DEFAULT_HOME_CONTENT,
  getHomeContent,
  saveHomeContent,
  DEFAULT_PLATFORM_DESIGN,
  getPlatformDesign,
  savePlatformDesign,
  DEFAULT_LEADERBOARD_SETTINGS,
  getLeaderboardSettings,
  saveLeaderboardSettings,
  computeAutoLearnerLevel,
  type GradeLevel,
  type HomeContentSettings,
  type PlatformDesignSettings,
  type LeaderboardSettings,
  type BackgroundTheme,
  type BackgroundSpeed,
  type CardTransparency
} from './server/db.ts';
import { buildCoursePdfBuffer } from './server/pdf.ts';
import { generatePlatformChatReply, type ChatTurnInput } from './server/gemini.ts';

dotenv.config();

function resolveServerPort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const cliPort = Number(process.argv[portFlagIdx + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0) return cliPort;
  }
  if (process.env.NODE_ENV === 'production' && process.env.PORT) {
    const envPort = Number(process.env.PORT);
    if (Number.isInteger(envPort) && envPort > 0) return envPort;
  }
  return 3000;
}

const PORT = resolveServerPort();
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export type UserRole = 'learner' | 'teacher';

interface SessionPayload {
  userId: number;
  email: string;
  username: string;
  role: UserRole;
  gradeLevel: GradeLevel;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  user?: SessionPayload;
}

function normalizeGrade(raw: unknown): GradeLevel {
  return raw === 'prep2' ? 'prep2' : 'prep1';
}

function signToken(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!decoded.userId || !decoded.exp || Date.now() > decoded.exp) return null;
    return {
      ...decoded,
      gradeLevel: normalizeGrade(decoded.gradeLevel)
    };
  } catch {
    return null;
  }
}

function getBearerUser(req: Request): SessionPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return verifyToken(token);
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const user = getBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'يرجى تسجيل الدخول للمتابعة' });
    return;
  }
  req.user = user;
  next();
}

function requireTeacher(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'teacher') {
    res.status(403).json({ error: 'هذه الصلاحية مخصصة لحساب المعلم فقط.' });
    return;
  }
  next();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

const LOCAL_VIDEO_STREAM_RE = /^\/api\/videos\/stream\/([a-zA-Z0-9_-]+\.(?:mp4|webm|ogg|mov|m4v))$/i;

function sanitizeVideoUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (LOCAL_VIDEO_STREAM_RE.test(trimmed)) {
    return trimmed.slice(0, 200);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    return '';
  }
  return '';
}

function getVideoMimeForExt(ext: string): string {
  switch (ext.toLowerCase()) {
    case '.webm':
      return 'video/webm';
    case '.ogg':
      return 'video/ogg';
    case '.mov':
      return 'video/quicktime';
    case '.mp4':
    case '.m4v':
    default:
      return 'video/mp4';
  }
}

function hasValidVideoSignature(ext: string, buf: Buffer): boolean {
  if (buf.length < 12) return false;
  const lower = ext.toLowerCase();
  if (lower === '.mp4' || lower === '.m4v' || lower === '.mov') {
    const boxType = buf.subarray(4, 8).toString('ascii');
    return boxType === 'ftyp' || boxType === 'moov' || boxType === 'mdat' || boxType === 'wide' || boxType === 'free';
  }
  if (lower === '.webm') {
    return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  }
  if (lower === '.ogg') {
    return buf.subarray(0, 4).toString('ascii') === 'OggS';
  }
  return false;
}

function cleanupOrphanedLocalVideo(videoUrl: string): void {
  const m = videoUrl.match(LOCAL_VIDEO_STREAM_RE);
  if (!m) return;
  const stillReferenced = db
    .prepare('SELECT 1 FROM videos WHERE video_url = ? LIMIT 1')
    .get(videoUrl);
  if (stillReferenced) return;
  const target = path.resolve(VIDEO_UPLOADS_DIR, m[1]);
  if (target.startsWith(VIDEO_UPLOADS_DIR + path.sep) && fs.existsSync(target)) {
    try {
      fs.unlinkSync(target);
    } catch {
      // Ignore cleanup failure
    }
  }
}

function sanitizeImageUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/src/assets/')) {
    return trimmed.slice(0, 300);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    return fallback;
  }
  return fallback;
}

interface QuizRowRaw {
  id: number;
  video_id: number;
  question_ar: string;
  options_json: string;
  correct_index: number;
  explanation_ar: string;
  sort_order: number;
}

function parseQuizOptions(jsonStr: string): string[] {
  try {
    const arr = JSON.parse(jsonStr);
    if (Array.isArray(arr)) {
      return arr.map((item) => String(item));
    }
  } catch {
    // Ignore parse error
  }
  return [];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Public overview: intro stats, visitor count, recent visitors, and unit list
  app.get('/api/overview', (_req, res) => {
    const introRow = db.prepare('SELECT value FROM platform_stats WHERE key = ?').get('intro_video_views') as
      | { value: number }
      | undefined;
    const visitorCount = (db.prepare('SELECT COUNT(*) as cnt FROM visitors').get() as { cnt: number }).cnt;
    const recentVisitors = db
      .prepare('SELECT id, visitor_name, visited_at FROM visitors ORDER BY id DESC LIMIT 6')
      .all();
    const courses = db
      .prepare(`
        SELECT c.id, c.slug, c.app_name, c.title_ar, c.summary_ar, c.instructor_ar, c.grade_level,
               c.image_url, c.accent_hex, c.pdf_title_ar, c.pdf_summary_ar, c.sort_order, c.is_visible,
               COUNT(v.id) as lesson_count,
               COALESCE(SUM(v.view_count), 0) as total_views
        FROM courses c
        LEFT JOIN videos v ON v.course_id = c.id
        WHERE c.is_visible = 1
        GROUP BY c.id
        ORDER BY c.grade_level ASC, c.sort_order ASC, c.id ASC
      `)
      .all();

    res.json({
      introVideoViews: introRow?.value ?? 0,
      visitorCount,
      recentVisitors,
      courses,
      homeContent: getHomeContent(),
      platformDesign: getPlatformDesign()
    });
  });

  // Increment intro video views on the Home page
  app.post('/api/intro-video/view', (_req, res) => {
    db.prepare('UPDATE platform_stats SET value = value + 1 WHERE key = ?').run('intro_video_views');
    const row = db.prepare('SELECT value FROM platform_stats WHERE key = ?').get('intro_video_views') as
      | { value: number }
      | undefined;
    res.json({ introVideoViews: row?.value ?? 0 });
  });

  // Teacher claim status (booleans only, no PII)
  app.get('/api/auth/teacher-status', (_req, res) => {
    const teacherCount = (
      db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'teacher'").get() as { cnt: number }
    ).cnt;
    const configuredPasscode = (process.env.TEACHER_PASSCODE || '').trim();
    res.json({
      teacherClaimed: teacherCount > 0,
      passcodeConfigured: configuredPasscode.length > 0
    });
  });

  // Register or Sign In with Email, Username, Password, Role (learner | teacher), and GradeLevel (prep1 | prep2)
  app.post('/api/auth/register-or-login', (req, res) => {
    const emailRaw = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const usernameRaw = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const passwordRaw = typeof req.body?.password === 'string' ? req.body.password : '';
    const requestedRole: UserRole = req.body?.role === 'teacher' ? 'teacher' : 'learner';
    const hasExplicitGrade = req.body?.gradeLevel === 'prep1' || req.body?.gradeLevel === 'prep2';
    const requestedGrade: GradeLevel = normalizeGrade(req.body?.gradeLevel);
    const teacherPasscode = typeof req.body?.teacherPasscode === 'string' ? req.body.teacherPasscode.trim() : '';
    const mode = req.body?.mode === 'login' ? 'login' : 'register';

    if (!isValidEmail(emailRaw) || emailRaw.length > 120) {
      res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح.' });
      return;
    }
    if (passwordRaw.length < 4 || passwordRaw.length > 100) {
      res.status(400).json({ error: 'يجب أن تكون كلمة المرور 4 أحرف على الأقل.' });
      return;
    }

    const existing = db
      .prepare('SELECT id, email, username, password_hash, role, grade_level FROM users WHERE email = ? AND role = ?')
      .get(emailRaw, requestedRole) as
      | { id: number; email: string; username: string; password_hash: string; role: string; grade_level: string }
      | undefined;

    const now = new Date().toISOString();

    if (existing) {
      if (!verifyPassword(passwordRaw, existing.password_hash)) {
        res.status(401).json({ error: 'كلمة المرور غير صحيحة لهذا الحساب.' });
        return;
      }
      const existingRole: UserRole = existing.role === 'teacher' ? 'teacher' : 'learner';

      let activeUsername = existing.username;
      if (usernameRaw.length >= 2 && usernameRaw.length <= 60 && mode === 'register') {
        db.prepare('UPDATE users SET username = ? WHERE id = ?').run(usernameRaw, existing.id);
        activeUsername = usernameRaw;
      }

      let activeGrade: GradeLevel = normalizeGrade(existing.grade_level);
      if (existingRole === 'learner' && hasExplicitGrade) {
        activeGrade = requestedGrade;
        db.prepare('UPDATE users SET grade_level = ? WHERE id = ?').run(activeGrade, existing.id);
      }

      db.prepare('INSERT INTO visitors (visitor_name, user_id, visited_at) VALUES (?, ?, ?)').run(
        activeUsername,
        existing.id,
        now
      );
      const token = signToken({
        userId: existing.id,
        email: existing.email,
        username: activeUsername,
        role: existingRole,
        gradeLevel: activeGrade
      });
      res.json({
        token,
        user: {
          id: existing.id,
          email: existing.email,
          username: activeUsername,
          role: existingRole,
          grade_level: activeGrade
        }
      });
      return;
    }

    if (usernameRaw.length < 2 || usernameRaw.length > 60) {
      res.status(400).json({ error: 'يرجى إدخال اسم الطالب أو المعلم (حرفان على الأقل).' });
      return;
    }

    if (requestedRole === 'teacher') {
      const configuredPasscode = (process.env.TEACHER_PASSCODE || '').trim();
      const existingTeachers = (
        db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'teacher'").get() as { cnt: number }
      ).cnt;

      if (configuredPasscode.length > 0) {
        if (!teacherPasscode || !safeEqualText(teacherPasscode, configuredPasscode)) {
          res.status(403).json({ error: 'رمز التحقق الخاص بالمعلم غير صحيح.' });
          return;
        }
      } else if (existingTeachers > 0) {
        res.status(403).json({
          error: 'تم إعداد حساب المعلم مسبقاً. يرجى تسجيل الدخول ببريد المعلم وكلمة المرور الخاصة به.'
        });
        return;
      }
    }

    const passHash = hashPassword(passwordRaw);
    const insertRes = db
      .prepare(
        'INSERT INTO users (email, username, password_hash, role, grade_level, created_at, is_seed) VALUES (?, ?, ?, ?, ?, ?, 0)'
      )
      .run(emailRaw, usernameRaw, passHash, requestedRole, requestedGrade, now);
    const newUserId = Number(insertRes.lastInsertRowid);

    db.prepare('INSERT INTO visitors (visitor_name, user_id, visited_at) VALUES (?, ?, ?)').run(
      usernameRaw,
      newUserId,
      now
    );

    const token = signToken({
      userId: newUserId,
      email: emailRaw,
      username: usernameRaw,
      role: requestedRole,
      gradeLevel: requestedGrade
    });
    res.status(201).json({
      token,
      user: {
        id: newUserId,
        email: emailRaw,
        username: usernameRaw,
        role: requestedRole,
        grade_level: requestedGrade
      }
    });
  });

  // Fetch current authenticated user
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const userRow = db
      .prepare('SELECT id, email, username, role, grade_level, created_at FROM users WHERE id = ?')
      .get(req.user!.userId);
    if (!userRow) {
      res.status(404).json({ error: 'الحساب غير موجود' });
      return;
    }
    res.json({ user: userRow });
  });

  // Grade-separated lessons dashboard: Prep 1 & Prep 2 are cleanly isolated for students
  app.get('/api/courses-dashboard', (req, res) => {
    const authUser = getBearerUser(req);
    const queryGrade =
      req.query.grade === 'prep1' || req.query.grade === 'prep2' || req.query.grade === 'all'
        ? req.query.grade
        : null;

    let activeGrade: GradeLevel | 'all' = 'prep1';
    if (authUser?.role === 'learner') {
      const dbUser = db
        .prepare('SELECT grade_level FROM users WHERE id = ?')
        .get(authUser.userId) as { grade_level: string } | undefined;
      activeGrade = normalizeGrade(dbUser?.grade_level || authUser.gradeLevel);
    } else if (queryGrade) {
      activeGrade = queryGrade;
    } else {
      activeGrade = 'prep1';
    }

    const gradeFilterSql = activeGrade === 'all' ? '' : 'AND c.grade_level = ?';
    const gradeParams = activeGrade === 'all' ? [] : [activeGrade];

    const totalVideos = (
      db
        .prepare(`
          SELECT COUNT(v.id) as cnt
          FROM videos v
          JOIN courses c ON c.id = v.course_id
          WHERE c.is_visible = 1 ${gradeFilterSql}
        `)
        .get(...gradeParams) as { cnt: number }
    ).cnt;

    const courses = db
      .prepare(`
        SELECT c.id, c.slug, c.app_name, c.title_ar, c.summary_ar, c.instructor_ar, c.grade_level,
               c.image_url, c.accent_hex, c.pdf_title_ar, c.pdf_summary_ar, c.sort_order, c.is_visible,
               COUNT(v.id) as lesson_count,
               COALESCE(SUM(v.view_count), 0) as total_views
        FROM courses c
        LEFT JOIN videos v ON v.course_id = c.id
        WHERE c.is_visible = 1 ${gradeFilterSql}
        GROUP BY c.id
        ORDER BY c.sort_order ASC, c.id ASC
      `)
      .all(...gradeParams) as Array<{
      id: number;
      slug: string;
      app_name: string;
      title_ar: string;
      summary_ar: string;
      instructor_ar: string;
      grade_level: GradeLevel;
      image_url: string;
      accent_hex: string;
      pdf_title_ar: string;
      pdf_summary_ar: string;
      sort_order: number;
      is_visible: number;
      lesson_count: number;
      total_views: number;
    }>;

    // Per-course watched & quiz pass counts for signed-in user
    const watchedByCourse = new Map<number, number>();
    const passedByCourse = new Map<number, number>();
    if (authUser) {
      const rows = db
        .prepare(`
          SELECT v.course_id as course_id, COUNT(vp.id) as watched_cnt
          FROM video_progress vp
          JOIN videos v ON v.id = vp.video_id
          WHERE vp.user_id = ? AND vp.watched = 1
          GROUP BY v.course_id
        `)
        .all(authUser.userId) as Array<{ course_id: number; watched_cnt: number }>;
      for (const r of rows) {
        watchedByCourse.set(r.course_id, r.watched_cnt);
      }

      const passRows = db
        .prepare(`
          SELECT v.course_id as course_id, COUNT(qa.id) as passed_cnt
          FROM quiz_attempts qa
          JOIN videos v ON v.id = qa.video_id
          WHERE qa.user_id = ? AND qa.passed = 1
          GROUP BY v.course_id
        `)
        .all(authUser.userId) as Array<{ course_id: number; passed_cnt: number }>;
      for (const pr of passRows) {
        passedByCourse.set(pr.course_id, pr.passed_cnt);
      }
    }

    const enrichedCourses = courses.map((c) => {
      const watchedCount = watchedByCourse.get(c.id) ?? 0;
      const quizzesPassed = passedByCourse.get(c.id) ?? 0;
      const progressPct = c.lesson_count > 0 ? Math.round((watchedCount / c.lesson_count) * 100) : 0;
      return {
        ...c,
        watched_count: watchedCount,
        quizzes_passed: quizzesPassed,
        progress_pct: progressPct
      };
    });

    const lbSettings = getLeaderboardSettings();
    const userGradeWhere = activeGrade === 'all' ? '' : 'AND u.grade_level = ?';
    const videoGradeWhere = activeGrade === 'all' ? '' : 'AND c.grade_level = ?';
    const lbParams: Array<string | number> = [
      lbSettings.points_per_video,
      lbSettings.points_per_quiz_correct,
      lbSettings.points_per_quiz_pass,
      ...(activeGrade === 'all' ? [] : [activeGrade, activeGrade, activeGrade]),
      lbSettings.max_entries
    ];

    const leaderboardRows = lbSettings.enabled
      ? (db
          .prepare(`
            SELECT u.id, u.username, u.grade_level, u.bonus_points, u.custom_level, u.progress_override,
                   COALESCE(vp_stats.videos_watched, 0) as videos_watched,
                   COALESCE(q_stats.quizzes_passed, 0) as quizzes_passed,
                   COALESCE(q_stats.quiz_correct_total, 0) as quiz_correct_total,
                   (
                     COALESCE(vp_stats.videos_watched, 0) * ?
                     + COALESCE(q_stats.quiz_correct_total, 0) * ?
                     + COALESCE(q_stats.quizzes_passed, 0) * ?
                     + COALESCE(u.bonus_points, 0)
                   ) as score
            FROM users u
            LEFT JOIN (
              SELECT vp.user_id, COUNT(*) as videos_watched
              FROM video_progress vp
              JOIN videos v ON v.id = vp.video_id
              JOIN courses c ON c.id = v.course_id
              WHERE vp.watched = 1 ${videoGradeWhere}
              GROUP BY vp.user_id
            ) vp_stats ON vp_stats.user_id = u.id
            LEFT JOIN (
              SELECT qa.user_id,
                     COALESCE(SUM(CASE WHEN qa.passed = 1 THEN 1 ELSE 0 END), 0) as quizzes_passed,
                     COALESCE(SUM(qa.score), 0) as quiz_correct_total
              FROM quiz_attempts qa
              JOIN videos v ON v.id = qa.video_id
              JOIN courses c ON c.id = v.course_id
              WHERE 1=1 ${videoGradeWhere}
              GROUP BY qa.user_id
            ) q_stats ON q_stats.user_id = u.id
            WHERE u.role = 'learner' AND COALESCE(u.show_on_leaderboard, 1) = 1 ${userGradeWhere}
            ORDER BY score DESC, quizzes_passed DESC, videos_watched DESC, u.id ASC
            LIMIT ?
          `)
          .all(...lbParams) as Array<{
          id: number;
          username: string;
          grade_level: GradeLevel;
          bonus_points: number;
          custom_level: string;
          progress_override: number | null;
          videos_watched: number;
          quizzes_passed: number;
          quiz_correct_total: number;
          score: number;
        }>)
      : [];

    const isTeacherViewer = authUser?.role === 'teacher';

    // Non-teacher viewers strictly receive Name + Progress Level only on leaderboard
    const leaderboard = leaderboardRows.map((row, idx) => {
      const autoProgressPct =
        totalVideos > 0 ? Math.min(100, Math.round((row.videos_watched / totalVideos) * 100)) : 0;
      const progressPct =
        row.progress_override !== null && row.progress_override !== undefined
          ? Math.max(0, Math.min(100, Number(row.progress_override)))
          : autoProgressPct;
      const levelLabel =
        row.custom_level && row.custom_level.trim()
          ? row.custom_level.trim()
          : computeAutoLearnerLevel(progressPct);

      const baseEntry = {
        rank: idx + 1,
        id: row.id,
        username: row.username,
        progress_pct: progressPct,
        level_label: levelLabel,
        is_current_user: authUser ? row.id === authUser.userId : false
      };

      if (isTeacherViewer) {
        return {
          ...baseEntry,
          grade_level: row.grade_level,
          videos_watched: row.videos_watched,
          quizzes_passed: row.quizzes_passed,
          quiz_correct_total: row.quiz_correct_total,
          bonus_points: row.bonus_points ?? 0,
          score: row.score
        };
      }

      return baseEntry;
    });

    let currentLearnerSummary = null;
    if (authUser) {
      const userMeta = db
        .prepare('SELECT grade_level, bonus_points, custom_level, progress_override FROM users WHERE id = ?')
        .get(authUser.userId) as
        | { grade_level: string; bonus_points: number; custom_level: string; progress_override: number | null }
        | undefined;
      const learnerGrade = normalizeGrade(userMeta?.grade_level || authUser.gradeLevel);
      const userGradeVideos = (
        db
          .prepare(`
            SELECT COUNT(v.id) as cnt
            FROM videos v
            JOIN courses c ON c.id = v.course_id
            WHERE c.is_visible = 1 AND c.grade_level = ?
          `)
          .get(learnerGrade) as { cnt: number }
      ).cnt;

      const userWatched = (
        db
          .prepare(`
            SELECT COUNT(*) as cnt
            FROM video_progress vp
            JOIN videos v ON v.id = vp.video_id
            JOIN courses c ON c.id = v.course_id
            WHERE vp.user_id = ? AND vp.watched = 1 AND c.grade_level = ?
          `)
          .get(authUser.userId, learnerGrade) as { cnt: number }
      ).cnt;

      const quizAgg = db
        .prepare(`
          SELECT COALESCE(SUM(CASE WHEN qa.passed = 1 THEN 1 ELSE 0 END), 0) as quizzes_passed,
                 COALESCE(SUM(qa.score), 0) as quiz_correct_total
          FROM quiz_attempts qa
          JOIN videos v ON v.id = qa.video_id
          JOIN courses c ON c.id = v.course_id
          WHERE qa.user_id = ? AND c.grade_level = ?
        `)
        .get(authUser.userId, learnerGrade) as { quizzes_passed: number; quiz_correct_total: number };

      const bonusPts = userMeta?.bonus_points ?? 0;
      const score =
        userWatched * lbSettings.points_per_video +
        quizAgg.quiz_correct_total * lbSettings.points_per_quiz_correct +
        quizAgg.quizzes_passed * lbSettings.points_per_quiz_pass +
        bonusPts;

      const autoPct = userGradeVideos > 0 ? Math.min(100, Math.round((userWatched / userGradeVideos) * 100)) : 0;
      const progressPct =
        userMeta?.progress_override !== null && userMeta?.progress_override !== undefined
          ? Math.max(0, Math.min(100, Number(userMeta.progress_override)))
          : autoPct;
      const levelLabel =
        userMeta?.custom_level && userMeta.custom_level.trim()
          ? userMeta.custom_level.trim()
          : computeAutoLearnerLevel(progressPct);

      currentLearnerSummary = {
        id: authUser.userId,
        username: authUser.username,
        grade_level: learnerGrade,
        videos_watched: userWatched,
        total_videos: userGradeVideos,
        quizzes_passed: quizAgg.quizzes_passed,
        quiz_correct_total: quizAgg.quiz_correct_total,
        bonus_points: bonusPts,
        progress_pct: progressPct,
        level_label: levelLabel,
        score
      };
    }

    res.json({
      activeGrade,
      totalVideos,
      courses: enrichedCourses,
      leaderboard,
      leaderboardSettings: lbSettings,
      currentLearnerSummary,
      platformDesign: getPlatformDesign()
    });
  });

  // Course detail with videos, view counts, watched state, post-video quizzes, and PDF guide metadata
  app.get('/api/courses/:slug', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const authUser = getBearerUser(req);

    const course = db
      .prepare(`
        SELECT id, slug, app_name, title_ar, summary_ar, instructor_ar, grade_level,
               image_url, accent_hex, pdf_title_ar, pdf_summary_ar, pdf_sections_json
        FROM courses
        WHERE slug = ?
      `)
      .get(slug) as
      | {
          id: number;
          slug: string;
          app_name: string;
          title_ar: string;
          summary_ar: string;
          instructor_ar: string;
          grade_level: GradeLevel;
          image_url: string;
          accent_hex: string;
          pdf_title_ar: string;
          pdf_summary_ar: string;
          pdf_sections_json: string;
        }
      | undefined;

    if (!course) {
      res.status(404).json({ error: 'الوحدة الدراسية غير موجودة' });
      return;
    }

    const videos = db
      .prepare(`
        SELECT id, course_id, slug, title_ar, description_ar, video_url, duration_sec, view_count, sort_order, key_points_json
        FROM videos
        WHERE course_id = ?
        ORDER BY sort_order ASC, id ASC
      `)
      .all(course.id) as Array<{
      id: number;
      course_id: number;
      slug: string;
      title_ar: string;
      description_ar: string;
      video_url: string;
      duration_sec: number;
      view_count: number;
      sort_order: number;
      key_points_json: string;
    }>;

    const watchedSet = new Set<number>();
    const attemptsMap = new Map<
      number,
      {
        answers_json: string;
        score: number;
        total_questions: number;
        passed: number;
        submitted_at: string;
      }
    >();

    if (authUser) {
      const progressRows = db
        .prepare('SELECT video_id FROM video_progress WHERE user_id = ? AND watched = 1')
        .all(authUser.userId) as Array<{ video_id: number }>;
      for (const p of progressRows) {
        watchedSet.add(p.video_id);
      }

      const attemptRows = db
        .prepare(
          'SELECT video_id, answers_json, score, total_questions, passed, submitted_at FROM quiz_attempts WHERE user_id = ?'
        )
        .all(authUser.userId) as Array<{
        video_id: number;
        answers_json: string;
        score: number;
        total_questions: number;
        passed: number;
        submitted_at: string;
      }>;
      for (const a of attemptRows) {
        attemptsMap.set(a.video_id, a);
      }
    }

    const quizStmt = db.prepare(`
      SELECT id, video_id, question_ar, options_json, correct_index, explanation_ar, sort_order
      FROM video_quizzes
      WHERE video_id = ?
      ORDER BY sort_order ASC, id ASC
    `);

    const enrichedVideos = videos.map((v) => {
      const quizRows = quizStmt.all(v.id) as unknown as QuizRowRaw[];
      const attempt = attemptsMap.get(v.id);
      let lastAttempt = null;

      if (attempt && quizRows.length > 0) {
        let answers: number[] = [];
        try {
          const parsed = JSON.parse(attempt.answers_json);
          if (Array.isArray(parsed)) answers = parsed.map((n) => Number(n));
        } catch {
          answers = [];
        }

        const results = quizRows.map((q, idx) => {
          const options = parseQuizOptions(q.options_json);
          const selectedIdx = Number.isInteger(answers[idx]) ? answers[idx] : -1;
          return {
            question_id: q.id,
            question_ar: q.question_ar,
            options,
            selected_index: selectedIdx,
            correct_index: q.correct_index,
            is_correct: selectedIdx === q.correct_index,
            explanation_ar: q.explanation_ar
          };
        });

        lastAttempt = {
          score: attempt.score,
          total_questions: attempt.total_questions,
          passed: Boolean(attempt.passed),
          submitted_at: attempt.submitted_at,
          answers,
          results
        };
      }

      return {
        ...v,
        key_points: JSON.parse(v.key_points_json) as string[],
        watched: watchedSet.has(v.id),
        quiz_questions: quizRows.map((q) => ({
          id: q.id,
          question_ar: q.question_ar,
          options: parseQuizOptions(q.options_json),
          sort_order: q.sort_order
        })),
        last_attempt: lastAttempt
      };
    });

    res.json({
      course: {
        ...course,
        pdf_sections: JSON.parse(course.pdf_sections_json)
      },
      videos: enrichedVideos
    });
  });

  // Record a video view (increments real view_count in DB)
  app.post('/api/videos/:id/view', (req, res) => {
    const videoId = Number(req.params.id);
    if (!Number.isInteger(videoId) || videoId <= 0) {
      res.status(400).json({ error: 'معرف الفيديو غير صالح' });
      return;
    }

    const existing = db.prepare('SELECT id FROM videos WHERE id = ?').get(videoId);
    if (!existing) {
      res.status(404).json({ error: 'الفيديو غير موجود' });
      return;
    }

    db.prepare('UPDATE videos SET view_count = view_count + 1 WHERE id = ?').run(videoId);
    const updated = db.prepare('SELECT id, view_count FROM videos WHERE id = ?').get(videoId) as {
      id: number;
      view_count: number;
    };

    res.json({ videoId: updated.id, view_count: updated.view_count });
  });

  // Mark a lesson video as watched/completed for the authenticated user
  app.post('/api/videos/:id/complete', requireAuth, (req: AuthenticatedRequest, res) => {
    const videoId = Number(req.params.id);
    if (!Number.isInteger(videoId) || videoId <= 0) {
      res.status(400).json({ error: 'معرف الفيديو غير صالح' });
      return;
    }

    const video = db.prepare('SELECT id, duration_sec FROM videos WHERE id = ?').get(videoId) as
      | { id: number; duration_sec: number }
      | undefined;
    if (!video) {
      res.status(404).json({ error: 'الفيديو غير موجود' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO video_progress (user_id, video_id, watched, watched_seconds, updated_at)
      VALUES (?, ?, 1, ?, ?)
      ON CONFLICT(user_id, video_id) DO UPDATE SET
        watched = 1,
        watched_seconds = excluded.watched_seconds,
        updated_at = excluded.updated_at
    `).run(req.user!.userId, videoId, video.duration_sec, now);

    res.json({ success: true, videoId, watched: true });
  });

  // Submit and grade post-video quiz for a lesson video
  app.post('/api/videos/:id/quiz/submit', requireAuth, (req: AuthenticatedRequest, res) => {
    const videoId = Number(req.params.id);
    if (!Number.isInteger(videoId) || videoId <= 0) {
      res.status(400).json({ error: 'معرف الفيديو غير صالح' });
      return;
    }

    const video = db.prepare('SELECT id, duration_sec FROM videos WHERE id = ?').get(videoId) as
      | { id: number; duration_sec: number }
      | undefined;
    if (!video) {
      res.status(404).json({ error: 'الفيديو غير موجود' });
      return;
    }

    const quizRows = db
      .prepare(
        'SELECT id, video_id, question_ar, options_json, correct_index, explanation_ar, sort_order FROM video_quizzes WHERE video_id = ? ORDER BY sort_order ASC, id ASC'
      )
      .all(videoId) as unknown as QuizRowRaw[];

    if (quizRows.length === 0) {
      res.status(400).json({ error: 'لا توجد أسئلة اختبار مضافة لهذا الفيديو حالياً.' });
      return;
    }

    const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    const answers = quizRows.map((_, idx) => {
      const val = Number(rawAnswers[idx]);
      return Number.isInteger(val) && val >= 0 && val <= 3 ? val : -1;
    });

    if (answers.some((a) => a === -1)) {
      res.status(400).json({ error: 'يرجى الإجابة على جميع أسئلة الاختبار قبل الإرسال.' });
      return;
    }

    let score = 0;
    const results = quizRows.map((q, idx) => {
      const options = parseQuizOptions(q.options_json);
      const selectedIdx = answers[idx];
      const isCorrect = selectedIdx === q.correct_index;
      if (isCorrect) score += 1;
      return {
        question_id: q.id,
        question_ar: q.question_ar,
        options,
        selected_index: selectedIdx,
        correct_index: q.correct_index,
        is_correct: isCorrect,
        explanation_ar: q.explanation_ar
      };
    });

    const totalQuestions = quizRows.length;
    const passed = score * 2 >= totalQuestions ? 1 : 0;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO video_progress (user_id, video_id, watched, watched_seconds, updated_at)
      VALUES (?, ?, 1, ?, ?)
      ON CONFLICT(user_id, video_id) DO UPDATE SET
        watched = 1,
        watched_seconds = excluded.watched_seconds,
        updated_at = excluded.updated_at
    `).run(req.user!.userId, videoId, video.duration_sec, now);

    db.prepare(`
      INSERT INTO quiz_attempts (user_id, video_id, answers_json, score, total_questions, passed, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, video_id) DO UPDATE SET
        answers_json = excluded.answers_json,
        score = excluded.score,
        total_questions = excluded.total_questions,
        passed = excluded.passed,
        submitted_at = excluded.submitted_at
    `).run(req.user!.userId, videoId, JSON.stringify(answers), score, totalQuestions, passed, now);

    res.json({
      attempt: {
        score,
        total_questions: totalQuestions,
        passed: Boolean(passed),
        submitted_at: now,
        answers,
        results
      }
    });
  });

  // Serve real downloadable PDF file for each unit
  app.get('/api/courses/:slug/pdf', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const course = db
      .prepare('SELECT slug, app_name, title_ar, summary_ar, grade_level, pdf_title_ar, pdf_sections_json FROM courses WHERE slug = ?')
      .get(slug) as
      | {
          slug: string;
          app_name: string;
          title_ar: string;
          summary_ar: string;
          grade_level: string;
          pdf_title_ar: string;
          pdf_sections_json: string;
        }
      | undefined;

    if (!course) {
      res.status(404).json({ error: 'ملف PDF غير موجود لهذه الوحدة' });
      return;
    }

    let pdfSections: Array<{ heading: string; body: string; prompt: string }> = [];
    try {
      pdfSections = JSON.parse(course.pdf_sections_json);
    } catch {
      pdfSections = [];
    }

    const pdfBuffer = buildCoursePdfBuffer({
      slug: course.slug,
      app_name: course.app_name,
      title_ar: course.title_ar,
      summary_ar: course.summary_ar,
      grade_level: course.grade_level,
      pdf_title_ar: course.pdf_title_ar,
      pdf_sections: pdfSections
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ict-besata-${course.slug}-guide.pdf"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(pdfBuffer);
  });

  // Teacher contact messages (list + create)
  app.get('/api/messages', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT id, course_slug, subject, message, teacher_reply, status, created_at
        FROM teacher_messages
        WHERE user_id = ?
        ORDER BY id DESC
      `)
      .all(req.user!.userId);
    res.json({ messages: rows });
  });

  app.post('/api/messages', requireAuth, (req: AuthenticatedRequest, res) => {
    const courseSlug = typeof req.body?.courseSlug === 'string' ? req.body.courseSlug.trim().toLowerCase() : 'general';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (subject.length < 3 || subject.length > 120) {
      res.status(400).json({ error: 'يرجى كتابة عنوان واضح للرسالة (3 أحرف على الأقل).' });
      return;
    }
    if (message.length < 5 || message.length > 2000) {
      res.status(400).json({ error: 'يرجى كتابة تفاصيل استفسارك للمعلم (5 أحرف على الأقل).' });
      return;
    }

    const now = new Date().toISOString();
    const insertRes = db
      .prepare(`
        INSERT INTO teacher_messages (user_id, course_slug, subject, message, status, created_at)
        VALUES (?, ?, ?, ?, 'sent', ?)
      `)
      .run(req.user!.userId, courseSlug, subject, message, now);

    const created = db
      .prepare('SELECT id, course_slug, subject, message, teacher_reply, status, created_at FROM teacher_messages WHERE id = ?')
      .get(Number(insertRes.lastInsertRowid));

    res.status(201).json({ messageItem: created });
  });

  // =========================================================================
  // TEACHER CONTROL DASHBOARD ROUTES (Protected by requireAuth + requireTeacher)
  // =========================================================================

  app.get('/api/teacher/dashboard', requireAuth, requireTeacher, (_req, res) => {
    const introRow = db.prepare('SELECT value FROM platform_stats WHERE key = ?').get('intro_video_views') as
      | { value: number }
      | undefined;
    const visitorCount = (db.prepare('SELECT COUNT(*) as cnt FROM visitors').get() as { cnt: number }).cnt;

    const coursesRaw = db
      .prepare('SELECT * FROM courses ORDER BY grade_level ASC, sort_order ASC, id ASC')
      .all() as Array<{
      id: number;
      slug: string;
      app_name: string;
      title_ar: string;
      summary_ar: string;
      instructor_ar: string;
      grade_level: GradeLevel;
      image_url: string;
      accent_hex: string;
      pdf_title_ar: string;
      pdf_summary_ar: string;
      pdf_sections_json: string;
      sort_order: number;
      is_visible: number;
    }>;

    const courses = coursesRaw.map((c) => {
      let pdfSections: Array<{ heading: string; body: string; prompt: string }> = [];
      try {
        pdfSections = JSON.parse(c.pdf_sections_json);
      } catch {
        pdfSections = [];
      }
      return {
        ...c,
        grade_level: normalizeGrade(c.grade_level),
        pdf_sections: pdfSections
      };
    });

    const videosRaw = db
      .prepare(`
        SELECT v.id, v.course_id, c.app_name as course_app_name, c.slug as course_slug,
               c.grade_level as course_grade_level,
               v.title_ar, v.description_ar, v.video_url, v.duration_sec, v.view_count, v.sort_order, v.key_points_json
        FROM videos v
        JOIN courses c ON c.id = v.course_id
        ORDER BY c.grade_level ASC, c.sort_order ASC, v.sort_order ASC, v.id ASC
      `)
      .all() as Array<{
      id: number;
      course_id: number;
      course_app_name: string;
      course_slug: string;
      course_grade_level: GradeLevel;
      title_ar: string;
      description_ar: string;
      video_url: string;
      duration_sec: number;
      view_count: number;
      sort_order: number;
      key_points_json: string;
    }>;

    const allQuizzesRaw = db
      .prepare('SELECT id, video_id, question_ar, options_json, correct_index, explanation_ar, sort_order FROM video_quizzes ORDER BY sort_order ASC, id ASC')
      .all() as unknown as QuizRowRaw[];

    const quizzesByVideo = new Map<
      number,
      Array<{
        id: number;
        question_ar: string;
        options: string[];
        correct_index: number;
        explanation_ar: string;
        sort_order: number;
      }>
    >();

    for (const q of allQuizzesRaw) {
      const list = quizzesByVideo.get(q.video_id) || [];
      list.push({
        id: q.id,
        question_ar: q.question_ar,
        options: parseQuizOptions(q.options_json),
        correct_index: q.correct_index,
        explanation_ar: q.explanation_ar,
        sort_order: q.sort_order
      });
      quizzesByVideo.set(q.video_id, list);
    }

    const videos = videosRaw.map((v) => ({
      ...v,
      course_grade_level: normalizeGrade(v.course_grade_level),
      key_points: JSON.parse(v.key_points_json) as string[],
      quiz_questions: quizzesByVideo.get(v.id) || []
    }));

    const lbSettings = getLeaderboardSettings();
    const prep1VideoCount = videos.filter((v) => v.course_grade_level === 'prep1').length;
    const prep2VideoCount = videos.filter((v) => v.course_grade_level === 'prep2').length;

    const learnersRaw = db
      .prepare(`
        SELECT u.id, u.email, u.username, u.grade_level, u.created_at, u.is_seed,
               u.bonus_points, u.custom_level, u.show_on_leaderboard, u.progress_override,
               COALESCE(vp_stats.videos_watched, 0) as videos_watched,
               COALESCE(q_stats.quizzes_passed, 0) as quizzes_passed,
               COALESCE(q_stats.quiz_correct_total, 0) as quiz_correct_total,
               (
                 COALESCE(vp_stats.videos_watched, 0) * ?
                 + COALESCE(q_stats.quiz_correct_total, 0) * ?
                 + COALESCE(q_stats.quizzes_passed, 0) * ?
                 + COALESCE(u.bonus_points, 0)
               ) as score
        FROM users u
        LEFT JOIN (
          SELECT user_id, COUNT(*) as videos_watched
          FROM video_progress
          WHERE watched = 1
          GROUP BY user_id
        ) vp_stats ON vp_stats.user_id = u.id
        LEFT JOIN (
          SELECT user_id,
                 COALESCE(SUM(CASE WHEN passed = 1 THEN 1 ELSE 0 END), 0) as quizzes_passed,
                 COALESCE(SUM(score), 0) as quiz_correct_total
          FROM quiz_attempts
          GROUP BY user_id
        ) q_stats ON q_stats.user_id = u.id
        WHERE u.role = 'learner'
        ORDER BY u.grade_level ASC, score DESC, quizzes_passed DESC, videos_watched DESC, u.id DESC
      `)
      .all(
        lbSettings.points_per_video,
        lbSettings.points_per_quiz_correct,
        lbSettings.points_per_quiz_pass
      ) as Array<{
      id: number;
      email: string;
      username: string;
      grade_level: string;
      created_at: string;
      is_seed: number;
      bonus_points: number;
      custom_level: string;
      show_on_leaderboard: number;
      progress_override: number | null;
      videos_watched: number;
      quizzes_passed: number;
      quiz_correct_total: number;
      score: number;
    }>;

    const learners = learnersRaw.map((l) => {
      const grade = normalizeGrade(l.grade_level);
      const gradeVideoTotal = grade === 'prep2' ? prep2VideoCount : prep1VideoCount;
      const autoPct =
        gradeVideoTotal > 0 ? Math.min(100, Math.round((l.videos_watched / gradeVideoTotal) * 100)) : 0;
      const progressPct =
        l.progress_override !== null && l.progress_override !== undefined
          ? Math.max(0, Math.min(100, Number(l.progress_override)))
          : autoPct;
      const levelLabel =
        l.custom_level && l.custom_level.trim()
          ? l.custom_level.trim()
          : computeAutoLearnerLevel(progressPct);
      return {
        ...l,
        grade_level: grade,
        progress_pct: progressPct,
        level_label: levelLabel
      };
    });

    const visitors = db
      .prepare('SELECT id, visitor_name, visited_at FROM visitors ORDER BY id DESC LIMIT 30')
      .all();

    const messages = db
      .prepare(`
        SELECT m.id, m.user_id, u.username as learner_name, u.email as learner_email,
               m.course_slug, m.subject, m.message, m.teacher_reply, m.status, m.created_at
        FROM teacher_messages m
        JOIN users u ON u.id = m.user_id
        ORDER BY m.id DESC
      `)
      .all();

    const totalQuizAttempts = (
      db.prepare('SELECT COUNT(*) as cnt FROM quiz_attempts').get() as { cnt: number }
    ).cnt;

    res.json({
      stats: {
        introVideoViews: introRow?.value ?? 0,
        visitorCount,
        totalCourses: courses.length,
        totalVideos: videos.length,
        totalVideoViews: videos.reduce((acc, v) => acc + v.view_count, 0),
        totalQuizQuestions: allQuizzesRaw.length,
        totalQuizAttempts,
        totalLearners: learners.length,
        pendingMessages: (messages as Array<{ status: string }>).filter((m) => m.status !== 'replied').length
      },
      courses,
      videos,
      learners,
      visitors,
      messages,
      homeContent: getHomeContent(),
      platformDesign: getPlatformDesign(),
      leaderboardSettings: lbSettings
    });
  });

  // Create new ICT unit/course (with grade_level: prep1 | prep2)
  app.post('/api/teacher/courses', requireAuth, requireTeacher, (req, res) => {
    const slugRaw =
      typeof req.body?.slug === 'string'
        ? req.body.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '')
        : '';
    const appName = typeof req.body?.app_name === 'string' ? req.body.app_name.trim() : '';
    const titleAr = typeof req.body?.title_ar === 'string' ? req.body.title_ar.trim() : '';
    const summaryAr = typeof req.body?.summary_ar === 'string' ? req.body.summary_ar.trim() : '';
    const instructorAr = typeof req.body?.instructor_ar === 'string' ? req.body.instructor_ar.trim() : '';
    const gradeLevel: GradeLevel = normalizeGrade(req.body?.grade_level);
    const pdfTitleAr = typeof req.body?.pdf_title_ar === 'string' ? req.body.pdf_title_ar.trim() : '';
    const pdfSummaryAr = typeof req.body?.pdf_summary_ar === 'string' ? req.body.pdf_summary_ar.trim() : '';
    const accentHex =
      typeof req.body?.accent_hex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(req.body.accent_hex)
        ? req.body.accent_hex
        : '#2563EB';
    const defaultImg =
      gradeLevel === 'prep2'
        ? '/src/assets/images/ict_prep2_web_1797497614101.jpg'
        : '/src/assets/images/ict_prep1_networks_1797497614172.jpg';
    const imageUrl =
      typeof req.body?.image_url === 'string' && req.body.image_url.startsWith('/src/assets/')
        ? req.body.image_url
        : defaultImg;

    if (!slugRaw || appName.length < 2 || titleAr.length < 3 || summaryAr.length < 5) {
      res.status(400).json({ error: 'يرجى إدخال المعرف بالإنجليزية واسم الوحدة وعنوانها والوصف.' });
      return;
    }

    const exists = db.prepare('SELECT id FROM courses WHERE slug = ?').get(slugRaw);
    if (exists) {
      res.status(409).json({ error: 'توجد وحدة دراسية بنفس المعرف مسبقاً.' });
      return;
    }

    const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM courses').get() as { m: number }).m;
    const defaultSections = [
      {
        heading: `1. ملخص ${appName}`,
        body: summaryAr,
        prompt: `راجع دروس ${appName} ثم حل اختبار كل درس بعد المشاهدة.`
      }
    ];

    const resInsert = db
      .prepare(`
        INSERT INTO courses (
          slug, app_name, title_ar, summary_ar, instructor_ar, grade_level,
          image_url, accent_hex, pdf_title_ar, pdf_summary_ar, pdf_sections_json, sort_order
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        slugRaw,
        appName,
        titleAr,
        summaryAr,
        instructorAr || 'أ. معلم ICT ببساطة',
        gradeLevel,
        imageUrl,
        accentHex,
        pdfTitleAr || `ملخص ${appName} (PDF)`,
        pdfSummaryAr || summaryAr,
        JSON.stringify(defaultSections),
        maxOrder + 1
      );

    res.status(201).json({ id: Number(resInsert.lastInsertRowid) });
  });

  // Update course & PDF guide content
  app.put('/api/teacher/courses/:id', requireAuth, requireTeacher, (req, res) => {
    const courseId = Number(req.params.id);
    if (!Number.isInteger(courseId) || courseId <= 0) {
      res.status(400).json({ error: 'معرف الوحدة غير صالح' });
      return;
    }

    const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId) as
      | {
          id: number;
          app_name: string;
          title_ar: string;
          summary_ar: string;
          instructor_ar: string;
          grade_level: string;
          image_url: string;
          accent_hex: string;
          pdf_title_ar: string;
          pdf_summary_ar: string;
          pdf_sections_json: string;
          sort_order: number;
          is_visible: number;
        }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'الوحدة غير موجودة' });
      return;
    }

    const appName =
      typeof req.body?.app_name === 'string' && req.body.app_name.trim() ? req.body.app_name.trim() : existing.app_name;
    const titleAr =
      typeof req.body?.title_ar === 'string' && req.body.title_ar.trim() ? req.body.title_ar.trim() : existing.title_ar;
    const summaryAr =
      typeof req.body?.summary_ar === 'string' && req.body.summary_ar.trim()
        ? req.body.summary_ar.trim()
        : existing.summary_ar;
    const instructorAr =
      typeof req.body?.instructor_ar === 'string' && req.body.instructor_ar.trim()
        ? req.body.instructor_ar.trim()
        : existing.instructor_ar;
    const gradeLevel: GradeLevel =
      req.body?.grade_level === 'prep1' || req.body?.grade_level === 'prep2'
        ? req.body.grade_level
        : normalizeGrade(existing.grade_level);
    const pdfTitleAr =
      typeof req.body?.pdf_title_ar === 'string' && req.body.pdf_title_ar.trim()
        ? req.body.pdf_title_ar.trim()
        : existing.pdf_title_ar;
    const pdfSummaryAr =
      typeof req.body?.pdf_summary_ar === 'string' && req.body.pdf_summary_ar.trim()
        ? req.body.pdf_summary_ar.trim()
        : existing.pdf_summary_ar;
    const imageUrl =
      req.body?.image_url !== undefined ? sanitizeImageUrl(req.body.image_url, existing.image_url) : existing.image_url;
    const accentHex =
      typeof req.body?.accent_hex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(req.body.accent_hex)
        ? req.body.accent_hex
        : existing.accent_hex;
    const sortOrder = Number.isFinite(Number(req.body?.sort_order))
      ? Math.max(1, Math.min(100, Math.round(Number(req.body.sort_order))))
      : existing.sort_order;
    const isVisible =
      typeof req.body?.is_visible === 'boolean'
        ? req.body.is_visible
          ? 1
          : 0
        : req.body?.is_visible === 0 || req.body?.is_visible === 1
          ? Number(req.body.is_visible)
          : existing.is_visible;

    let pdfSectionsJson = existing.pdf_sections_json;
    if (Array.isArray(req.body?.pdf_sections)) {
      const sanitizedSections = req.body.pdf_sections
        .filter((s: unknown) => typeof s === 'object' && s !== null)
        .map((s: { heading?: unknown; body?: unknown; prompt?: unknown }) => ({
          heading: typeof s.heading === 'string' ? s.heading.trim().slice(0, 140) : '',
          body: typeof s.body === 'string' ? s.body.trim().slice(0, 1000) : '',
          prompt: typeof s.prompt === 'string' ? s.prompt.trim().slice(0, 600) : ''
        }))
        .filter((s: { heading: string; body: string }) => s.heading.length > 0 && s.body.length > 0);
      pdfSectionsJson = JSON.stringify(sanitizedSections);
    }

    db.prepare(`
      UPDATE courses
      SET app_name = ?, title_ar = ?, summary_ar = ?, instructor_ar = ?, grade_level = ?,
          image_url = ?, accent_hex = ?, sort_order = ?, is_visible = ?,
          pdf_title_ar = ?, pdf_summary_ar = ?, pdf_sections_json = ?
      WHERE id = ?
    `).run(
      appName,
      titleAr,
      summaryAr,
      instructorAr,
      gradeLevel,
      imageUrl,
      accentHex,
      sortOrder,
      isVisible,
      pdfTitleAr,
      pdfSummaryAr,
      pdfSectionsJson,
      courseId
    );

    res.json({ success: true });
  });

  // Delete course
  app.delete('/api/teacher/courses/:id', requireAuth, requireTeacher, (req, res) => {
    const courseId = Number(req.params.id);
    if (!Number.isInteger(courseId) || courseId <= 0) {
      res.status(400).json({ error: 'معرف الوحدة غير صالح' });
      return;
    }
    db.prepare('DELETE FROM courses WHERE id = ?').run(courseId);
    res.json({ success: true });
  });

  // Upload a video file from teacher's device and return streamable /api/videos/stream/:filename URL
  app.post(
    '/api/teacher/videos/upload',
    requireAuth,
    requireTeacher,
    express.raw({
      type: ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-m4v', 'application/octet-stream'],
      limit: '150mb'
    }),
    (req, res) => {
      const buf = Buffer.isBuffer(req.body) ? req.body : null;
      if (!buf || buf.length === 0) {
        res.status(400).json({ error: 'لم يتم استلام ملف الفيديو أو أن الملف فارغ.' });
        return;
      }

      const rawHeaderName = typeof req.headers['x-file-name'] === 'string' ? req.headers['x-file-name'] : 'lesson.mp4';
      let decodedName = rawHeaderName;
      try {
        decodedName = decodeURIComponent(rawHeaderName);
      } catch {
        // Use raw header fallback
      }

      const ext = path.extname(decodedName).toLowerCase();
      const allowedExts = new Set(['.mp4', '.webm', '.ogg', '.mov', '.m4v']);
      if (!allowedExts.has(ext)) {
        res.status(400).json({ error: 'صيغة الفيديو غير مدعومة. الصيغ المسموحة: MP4 و WebM و MOV و OGG.' });
        return;
      }

      if (!hasValidVideoSignature(ext, buf)) {
        res.status(400).json({ error: 'محتوى الملف لا يطابق صيغة فيديو صالحة.' });
        return;
      }

      const safeFileName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
      const targetPath = path.resolve(VIDEO_UPLOADS_DIR, safeFileName);
      if (!targetPath.startsWith(VIDEO_UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'مسار الحفظ غير صالح.' });
        return;
      }

      fs.writeFileSync(targetPath, buf);
      const streamUrl = `/api/videos/stream/${safeFileName}`;
      res.status(201).json({
        url: streamUrl,
        fileName: safeFileName,
        size: buf.length
      });
    }
  );

  // Stream an uploaded course video with HTTP Range support
  app.get('/api/videos/stream/:filename', (req, res) => {
    const filename = String(req.params.filename || '').trim();
    if (!/^[a-zA-Z0-9_-]+\.(mp4|webm|ogg|mov|m4v)$/i.test(filename)) {
      res.status(404).json({ error: 'ملف الفيديو غير موجود' });
      return;
    }

    const filePath = path.resolve(VIDEO_UPLOADS_DIR, filename);
    if (!filePath.startsWith(VIDEO_UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'ملف الفيديو غير موجود' });
      return;
    }

    const stat = fs.statSync(filePath);
    const totalSize = stat.size;
    const ext = path.extname(filename);
    const mimeType = getVideoMimeForExt(ext);
    const range = req.headers.range;

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');

    if (range) {
      const match = range.match(/^bytes=(\d*)-(\d*)$/);
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || end >= totalSize) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      const chunkSize = end - start + 1;
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(chunkSize));
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.setHeader('Content-Length', String(totalSize));
    fs.createReadStream(filePath).pipe(res);
  });

  // Add video to a course
  app.post('/api/teacher/videos', requireAuth, requireTeacher, (req, res) => {
    const courseId = Number(req.body?.course_id);
    const titleAr = typeof req.body?.title_ar === 'string' ? req.body.title_ar.trim() : '';
    const descriptionAr = typeof req.body?.description_ar === 'string' ? req.body.description_ar.trim() : '';
    const videoUrl = sanitizeVideoUrl(req.body?.video_url);
    const durationSec = Math.max(5, Math.min(36000, Number(req.body?.duration_sec) || 240));
    const keyPoints = Array.isArray(req.body?.key_points)
      ? req.body.key_points
          .filter((p: unknown): p is string => typeof p === 'string' && p.trim().length > 0)
          .map((p: string) => p.trim())
      : ['شرح مبسط لمفاهيم ICT', 'أمثلة عملية واضحة'];

    if (!Number.isInteger(courseId) || courseId <= 0 || titleAr.length < 3) {
      res.status(400).json({ error: 'يرجى تحديد الوحدة وكتابة عنوان واضح للفيديو.' });
      return;
    }

    const courseExists = db.prepare('SELECT id FROM courses WHERE id = ?').get(courseId);
    if (!courseExists) {
      res.status(404).json({ error: 'الوحدة الدراسية غير موجودة' });
      return;
    }

    const maxOrder = (
      db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM videos WHERE course_id = ?').get(courseId) as {
        m: number;
      }
    ).m;
    const videoSlug = `lesson-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const insertRes = db
      .prepare(`
        INSERT INTO videos (course_id, slug, title_ar, description_ar, video_url, duration_sec, view_count, sort_order, key_points_json)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
      `)
      .run(
        courseId,
        videoSlug,
        titleAr,
        descriptionAr || 'شرح مبسط لدرس مادة تكنولوجيا المعلومات والاتصالات.',
        videoUrl,
        durationSec,
        maxOrder + 1,
        JSON.stringify(keyPoints)
      );

    res.status(201).json({ id: Number(insertRes.lastInsertRowid) });
  });

  // Batch add multiple videos at once (supports adding 12+ videos effortlessly)
  app.post('/api/teacher/videos/batch', requireAuth, requireTeacher, (req, res) => {
    const defaultCourseId = Number(req.body?.course_id) || 0;
    const rawItems = Array.isArray(req.body?.videos) ? req.body.videos : [];
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'يرجى إدخال فيديو واحد على الأقل للإضافة.' });
      return;
    }
    if (rawItems.length > 50) {
      res.status(400).json({ error: 'يمكن إضافة حتى 50 فيديو في الدفعة الواحدة (ويمكنك تكرار الإضافة لأي عدد).' });
      return;
    }

    const validCourses = new Set(
      (db.prepare('SELECT id FROM courses').all() as Array<{ id: number }>).map((c) => c.id)
    );

    const prepared: Array<{
      courseId: number;
      titleAr: string;
      descriptionAr: string;
      videoUrl: string;
      durationSec: number;
      keyPointsJson: string;
    }> = [];

    for (const raw of rawItems) {
      if (!raw || typeof raw !== 'object') continue;
      const item = raw as Record<string, unknown>;
      const courseId = Number(item.course_id) || defaultCourseId;
      const titleAr = typeof item.title_ar === 'string' ? item.title_ar.trim().slice(0, 180) : '';
      if (!Number.isInteger(courseId) || !validCourses.has(courseId) || titleAr.length < 3) {
        res.status(400).json({ error: 'تأكد من تحديد الوحدة وكتابة عنوان لا يقل عن 3 أحرف لكل فيديو.' });
        return;
      }
      const descriptionAr =
        typeof item.description_ar === 'string' && item.description_ar.trim()
          ? item.description_ar.trim().slice(0, 500)
          : 'شرح مبسط لدرس مادة تكنولوجيا المعلومات والاتصالات.';
      const videoUrl = sanitizeVideoUrl(item.video_url);
      const durationSec = Math.max(5, Math.min(36000, Number(item.duration_sec) || 240));
      const keyPoints = Array.isArray(item.key_points)
        ? item.key_points
            .filter((p: unknown): p is string => typeof p === 'string' && p.trim().length > 0)
            .map((p: string) => p.trim())
            .slice(0, 8)
        : ['شرح مبسط لمفاهيم ICT', 'أمثلة عملية واضحة'];

      prepared.push({
        courseId,
        titleAr,
        descriptionAr,
        videoUrl,
        durationSec,
        keyPointsJson: JSON.stringify(keyPoints.length > 0 ? keyPoints : ['شرح مبسط لمفاهيم ICT'])
      });
    }

    if (prepared.length === 0) {
      res.status(400).json({ error: 'لا توجد فيديوهات صالحة للإضافة.' });
      return;
    }

    const orderByCourse = new Map<number, number>();
    const insertedIds: number[] = [];

    db.exec('BEGIN');
    try {
      const maxStmt = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM videos WHERE course_id = ?');
      const insertStmt = db.prepare(`
        INSERT INTO videos (course_id, slug, title_ar, description_ar, video_url, duration_sec, view_count, sort_order, key_points_json)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
      `);

      for (let i = 0; i < prepared.length; i++) {
        const item = prepared[i];
        let nextOrder = orderByCourse.get(item.courseId);
        if (nextOrder === undefined) {
          nextOrder = (maxStmt.get(item.courseId) as { m: number }).m;
        }
        nextOrder += 1;
        orderByCourse.set(item.courseId, nextOrder);

        const slug = `lesson-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`;
        const r = insertStmt.run(
          item.courseId,
          slug,
          item.titleAr,
          item.descriptionAr,
          item.videoUrl,
          item.durationSec,
          nextOrder,
          item.keyPointsJson
        );
        insertedIds.push(Number(r.lastInsertRowid));
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.status(201).json({ insertedCount: insertedIds.length, ids: insertedIds });
  });

  // Update a video
  app.put('/api/teacher/videos/:id', requireAuth, requireTeacher, (req, res) => {
    const videoId = Number(req.params.id);
    if (!Number.isInteger(videoId) || videoId <= 0) {
      res.status(400).json({ error: 'معرف الفيديو غير صالح' });
      return;
    }

    const existing = db.prepare('SELECT * FROM videos WHERE id = ?').get(videoId) as
      | {
          id: number;
          title_ar: string;
          description_ar: string;
          video_url: string;
          duration_sec: number;
          view_count: number;
          key_points_json: string;
        }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'الفيديو غير موجود' });
      return;
    }

    const titleAr =
      typeof req.body?.title_ar === 'string' && req.body.title_ar.trim() ? req.body.title_ar.trim() : existing.title_ar;
    const descriptionAr =
      typeof req.body?.description_ar === 'string' && req.body.description_ar.trim()
        ? req.body.description_ar.trim()
        : existing.description_ar;
    const videoUrl = req.body?.video_url !== undefined ? sanitizeVideoUrl(req.body.video_url) : existing.video_url;
    const durationSec = Number.isFinite(Number(req.body?.duration_sec))
      ? Math.max(5, Math.min(36000, Number(req.body.duration_sec)))
      : existing.duration_sec;
    const viewCount = req.body?.reset_views === true ? 0 : existing.view_count;
    const keyPointsJson = Array.isArray(req.body?.key_points)
      ? JSON.stringify(
          req.body.key_points
            .filter((p: unknown): p is string => typeof p === 'string' && p.trim().length > 0)
            .map((p: string) => p.trim())
        )
      : existing.key_points_json;

    db.prepare(`
      UPDATE videos
      SET title_ar = ?, description_ar = ?, video_url = ?, duration_sec = ?, view_count = ?, key_points_json = ?
      WHERE id = ?
    `).run(titleAr, descriptionAr, videoUrl, durationSec, viewCount, keyPointsJson, videoId);

    res.json({ success: true });
  });

  // Replace/save post-video quiz questions for any video (Teacher control)
  app.put('/api/teacher/videos/:id/quiz', requireAuth, requireTeacher, (req, res) => {
    const videoId = Number(req.params.id);
    if (!Number.isInteger(videoId) || videoId <= 0) {
      res.status(400).json({ error: 'معرف الفيديو غير صالح' });
      return;
    }

    const existingVideo = db.prepare('SELECT id FROM videos WHERE id = ?').get(videoId);
    if (!existingVideo) {
      res.status(404).json({ error: 'الفيديو غير موجود' });
      return;
    }

    const rawQuestions = Array.isArray(req.body?.questions) ? req.body.questions : [];
    if (rawQuestions.length > 20) {
      res.status(400).json({ error: 'الحد الأقصى للأسئلة لكل فيديو هو 20 سؤالاً.' });
      return;
    }

    const prepared: Array<{
      question_ar: string;
      options: string[];
      correct_index: number;
      explanation_ar: string;
      sort_order: number;
    }> = [];

    for (let i = 0; i < rawQuestions.length; i++) {
      const q = rawQuestions[i] as Record<string, unknown>;
      if (!q || typeof q !== 'object') continue;
      const questionAr = typeof q.question_ar === 'string' ? q.question_ar.trim().slice(0, 400) : '';
      const rawOptions = Array.isArray(q.options) ? q.options : [];
      const options = rawOptions
        .slice(0, 4)
        .map((opt) => (typeof opt === 'string' ? opt.trim().slice(0, 200) : ''));

      if (questionAr.length < 3 || options.length < 2 || options.some((o) => o.length === 0)) {
        res.status(400).json({ error: `يرجى كتابة نص السؤال والاختيارات كاملة للسؤال رقم ${i + 1}.` });
        return;
      }

      const correctIdxRaw = Number(q.correct_index);
      const correctIdx =
        Number.isInteger(correctIdxRaw) && correctIdxRaw >= 0 && correctIdxRaw < options.length
          ? correctIdxRaw
          : 0;
      const explanationAr =
        typeof q.explanation_ar === 'string' ? q.explanation_ar.trim().slice(0, 400) : '';

      prepared.push({
        question_ar: questionAr,
        options,
        correct_index: correctIdx,
        explanation_ar: explanationAr,
        sort_order: i + 1
      });
    }

    db.exec('BEGIN');
    try {
      db.prepare('DELETE FROM video_quizzes WHERE video_id = ?').run(videoId);
      const insertStmt = db.prepare(`
        INSERT INTO video_quizzes (video_id, question_ar, options_json, correct_index, explanation_ar, sort_order)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      for (const item of prepared) {
        insertStmt.run(
          videoId,
          item.question_ar,
          JSON.stringify(item.options),
          item.correct_index,
          item.explanation_ar,
          item.sort_order
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const saved = db
      .prepare('SELECT id, question_ar, options_json, correct_index, explanation_ar, sort_order FROM video_quizzes WHERE video_id = ? ORDER BY sort_order ASC, id ASC')
      .all(videoId) as unknown as Array<Omit<QuizRowRaw, 'video_id'>>;

    res.json({
      quiz_questions: saved.map((row) => ({
        id: row.id,
        question_ar: row.question_ar,
        options: parseQuizOptions(row.options_json),
        correct_index: row.correct_index,
        explanation_ar: row.explanation_ar,
        sort_order: row.sort_order
      }))
    });
  });

  // Batch delete multiple videos at once
  app.post('/api/teacher/videos/batch-delete', requireAuth, requireTeacher, (req, res) => {
    const rawIds: unknown[] = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const cleanIds: number[] = Array.from(
      new Set<number>(
        rawIds
          .map((x) => Number(x))
          .filter((n): n is number => Number.isInteger(n) && n > 0)
      )
    ).slice(0, 100);

    if (cleanIds.length === 0) {
      res.status(400).json({ error: 'يرجى تحديد فيديو واحد على الأقل للحذف.' });
      return;
    }

    const urlsToCheck: string[] = [];
    let deletedCount = 0;
    db.exec('BEGIN');
    try {
      const urlStmt = db.prepare('SELECT video_url FROM videos WHERE id = ?');
      const delStmt = db.prepare('DELETE FROM videos WHERE id = ?');
      for (const vid of cleanIds) {
        const row = urlStmt.get(vid) as { video_url: string } | undefined;
        if (row?.video_url) urlsToCheck.push(row.video_url);
        const result = delStmt.run(vid);
        deletedCount += Number(result.changes || 0);
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    for (const u of urlsToCheck) {
      cleanupOrphanedLocalVideo(u);
    }

    res.json({ deletedCount });
  });

  // Delete a video
  app.delete('/api/teacher/videos/:id', requireAuth, requireTeacher, (req, res) => {
    const videoId = Number(req.params.id);
    if (!Number.isInteger(videoId) || videoId <= 0) {
      res.status(400).json({ error: 'معرف الفيديو غير صالح' });
      return;
    }
    const existing = db.prepare('SELECT video_url FROM videos WHERE id = ?').get(videoId) as
      | { video_url: string }
      | undefined;
    db.prepare('DELETE FROM videos WHERE id = ?').run(videoId);
    if (existing?.video_url) {
      cleanupOrphanedLocalVideo(existing.video_url);
    }
    res.json({ success: true });
  });

  // Reply to a student message
  app.patch('/api/teacher/messages/:id/reply', requireAuth, requireTeacher, (req, res) => {
    const msgId = Number(req.params.id);
    const reply = typeof req.body?.teacher_reply === 'string' ? req.body.teacher_reply.trim() : '';

    if (!Number.isInteger(msgId) || msgId <= 0) {
      res.status(400).json({ error: 'معرف الرسالة غير صالح' });
      return;
    }
    if (reply.length < 2 || reply.length > 2000) {
      res.status(400).json({ error: 'يرجى كتابة نص الرد للطالب.' });
      return;
    }

    const result = db
      .prepare("UPDATE teacher_messages SET teacher_reply = ?, status = 'replied' WHERE id = ?")
      .run(reply, msgId);

    if (result.changes === 0) {
      res.status(404).json({ error: 'الرسالة غير موجودة' });
      return;
    }
    res.json({ success: true });
  });

  // Delete a student record (never allows deleting teacher accounts)
  app.delete('/api/teacher/learners/:id', requireAuth, requireTeacher, (req, res) => {
    const learnerId = Number(req.params.id);
    if (!Number.isInteger(learnerId) || learnerId <= 0) {
      res.status(400).json({ error: 'معرف الطالب غير صالح' });
      return;
    }
    const target = db.prepare('SELECT role FROM users WHERE id = ?').get(learnerId) as { role: string } | undefined;
    if (!target || target.role !== 'learner') {
      res.status(403).json({ error: 'لا يمكن حذف هذا الحساب' });
      return;
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(learnerId);
    res.json({ success: true });
  });

  // Update intro video views count
  app.patch('/api/teacher/stats/intro-views', requireAuth, requireTeacher, (req, res) => {
    const views = Math.max(0, Number(req.body?.views) || 0);
    db.prepare('UPDATE platform_stats SET value = ? WHERE key = ?').run(views, 'intro_video_views');
    res.json({ introVideoViews: views });
  });

  // Update all Home page content (Teacher full control)
  app.put('/api/teacher/home-content', requireAuth, requireTeacher, (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const current = getHomeContent();

    const cleanText = (val: unknown, fallback: string, maxLen: number): string => {
      if (typeof val !== 'string') return fallback;
      const t = val.trim();
      return t.length > 0 ? t.slice(0, maxLen) : fallback;
    };

    const rawSlides = Array.isArray(body.intro_slides) ? body.intro_slides : current.intro_slides;
    const sanitizedSlides = rawSlides
      .filter((s: unknown) => typeof s === 'object' && s !== null)
      .slice(0, 8)
      .map((s: { title?: unknown; subtitle?: unknown }, idx: number) => ({
        title: cleanText(
          s.title,
          DEFAULT_HOME_CONTENT.intro_slides[idx % DEFAULT_HOME_CONTENT.intro_slides.length].title,
          120
        ),
        subtitle: cleanText(
          s.subtitle,
          DEFAULT_HOME_CONTENT.intro_slides[idx % DEFAULT_HOME_CONTENT.intro_slides.length].subtitle,
          280
        )
      }));

    const nextContent: HomeContentSettings = {
      hero_kicker: cleanText(body.hero_kicker, current.hero_kicker, 140),
      hero_title: cleanText(body.hero_title, current.hero_title, 200),
      hero_subtitle: cleanText(body.hero_subtitle, current.hero_subtitle, 500),
      hero_primary_cta: cleanText(body.hero_primary_cta, current.hero_primary_cta, 60),
      hero_secondary_cta: cleanText(body.hero_secondary_cta, current.hero_secondary_cta, 60),
      intro_video_label: cleanText(body.intro_video_label, current.intro_video_label, 100),
      intro_video_url:
        body.intro_video_url !== undefined ? sanitizeVideoUrl(body.intro_video_url) : current.intro_video_url,
      intro_video_image_url:
        body.intro_video_image_url !== undefined
          ? sanitizeImageUrl(body.intro_video_image_url, DEFAULT_HOME_CONTENT.intro_video_image_url)
          : current.intro_video_image_url,
      intro_slides: sanitizedSlides.length > 0 ? sanitizedSlides : current.intro_slides,
      metric_1_label: cleanText(body.metric_1_label, current.metric_1_label, 80),
      metric_2_label: cleanText(body.metric_2_label, current.metric_2_label, 80),
      metric_3_label: cleanText(body.metric_3_label, current.metric_3_label, 80),
      metric_4_label: cleanText(body.metric_4_label, current.metric_4_label, 80),
      show_metrics: typeof body.show_metrics === 'boolean' ? body.show_metrics : current.show_metrics,
      courses_section_title: cleanText(body.courses_section_title, current.courses_section_title, 160),
      courses_section_subtitle: cleanText(body.courses_section_subtitle, current.courses_section_subtitle, 300),
      courses_section_cta: cleanText(body.courses_section_cta, current.courses_section_cta, 100),
      course_card_cta: cleanText(body.course_card_cta, current.course_card_cta, 60),
      visitors_section_title: cleanText(body.visitors_section_title, current.visitors_section_title, 140),
      visitors_section_subtitle: cleanText(body.visitors_section_subtitle, current.visitors_section_subtitle, 240),
      show_visitors_section:
        typeof body.show_visitors_section === 'boolean' ? body.show_visitors_section : current.show_visitors_section,
      footer_tagline: cleanText(body.footer_tagline, current.footer_tagline, 180)
    };

    saveHomeContent(nextContent);
    res.json({ homeContent: nextContent });
  });

  // Reset Home page content back to platform defaults
  app.post('/api/teacher/home-content/reset', requireAuth, requireTeacher, (_req, res) => {
    const resetCopy: HomeContentSettings = {
      ...DEFAULT_HOME_CONTENT,
      intro_slides: DEFAULT_HOME_CONTENT.intro_slides.map((s) => ({ ...s }))
    };
    saveHomeContent(resetCopy);
    res.json({ homeContent: resetCopy });
  });

  // ICT Besata AI Chatbot endpoint (server-side Gemini API)
  const chatRateBuckets = new Map<string, { count: number; resetAt: number }>();

  app.post('/api/chat', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const bucket = chatRateBuckets.get(clientIp);
    if (!bucket || now > bucket.resetAt) {
      chatRateBuckets.set(clientIp, { count: 1, resetAt: now + 60_000 });
    } else if (bucket.count >= 20) {
      res.status(429).json({ error: 'تم تجاوز الحد المؤقت للرسائل، يرجى الانتظار دقيقة ثم المحاولة مجدداً.' });
      return;
    } else {
      bucket.count += 1;
    }

    const messageRaw = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!messageRaw || messageRaw.length > 1500) {
      res.status(400).json({ error: 'يرجى كتابة رسالة واضحة (حتى 1500 حرف).' });
      return;
    }

    const rawHistory = (Array.isArray(req.body?.history) ? req.body.history : []) as unknown[];
    const safeHistory: ChatTurnInput[] = rawHistory
      .filter(
        (item: unknown): item is { role?: unknown; text?: unknown } =>
          typeof item === 'object' && item !== null
      )
      .slice(-12)
      .map(
        (item: { role?: unknown; text?: unknown }): ChatTurnInput => ({
          role: item.role === 'model' ? 'model' : 'user',
          text: typeof item.text === 'string' ? item.text.trim().slice(0, 1500) : ''
        })
      )
      .filter((item: ChatTurnInput) => item.text.length > 0);

    const authUser = getBearerUser(req);
    const currentPage = typeof req.body?.currentPage === 'string' ? req.body.currentPage.slice(0, 40) : undefined;
    const courseSlug = typeof req.body?.courseSlug === 'string' ? req.body.courseSlug.slice(0, 40) : undefined;

    try {
      const reply = await generatePlatformChatReply(messageRaw, safeHistory, {
        currentPage,
        courseSlug,
        username: authUser?.username,
        role: authUser?.role,
        gradeLevel: authUser?.gradeLevel
      });
      res.json({ reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const statusCode =
        typeof err === 'object' && err !== null && 'statusCode' in err
          ? Number((err as { statusCode?: unknown }).statusCode)
          : typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as { status?: unknown }).status)
            : 0;
      if (msg === 'MISSING_API_KEY') {
        res.status(503).json({
          error: 'خدمة المساعد الذكي غير مفعّلة حالياً: يرجى التأكد من إعداد GEMINI_API_KEY في إعدادات الأسرار.'
        });
        return;
      }
      if (statusCode === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({ error: 'تم الوصول للحد الأقصى للطلبات حالياً، يرجى المحاولة بعد قليل.' });
        return;
      }
      if (
        statusCode === 400 ||
        statusCode === 403 ||
        msg.includes('400') ||
        msg.includes('403') ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED')
      ) {
        res.status(502).json({
          error: 'تعذر التحقق من مفتاح خدمة الذكاء الاصطناعي في إعدادات الأسرار (Settings > Secrets).'
        });
        return;
      }
      if (
        statusCode === 503 ||
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('service_unavailable')
      ) {
        res.status(503).json({
          error: 'المساعد الذكي يشهد ضغطاً مؤقتاً حالياً، يرجى إعادة المحاولة بعد لحظات.'
        });
        return;
      }
      console.error('ICT Besata chat error:', err);
      res.status(502).json({ error: 'حدث خطأ أثناء الاتصال بالمساعد الذكي، يرجى المحاولة مرة أخرى.' });
    }
  });

  // Update platform animated background, card transparency, and bottom technical support (Teacher control)
  app.put('/api/teacher/platform-design', requireAuth, requireTeacher, (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const current = getPlatformDesign();

    const allowedThemes: BackgroundTheme[] = ['ict-network', 'binary-matrix', 'cyber-waves', 'aurora-mesh'];
    const allowedSpeeds: BackgroundSpeed[] = ['slow', 'normal', 'fast'];
    const allowedTransparencies: CardTransparency[] = ['high', 'medium', 'solid'];

    const bgTheme: BackgroundTheme = allowedThemes.includes(body.bg_theme as BackgroundTheme)
      ? (body.bg_theme as BackgroundTheme)
      : current.bg_theme;
    const bgSpeed: BackgroundSpeed = allowedSpeeds.includes(body.bg_speed as BackgroundSpeed)
      ? (body.bg_speed as BackgroundSpeed)
      : current.bg_speed;
    const cardTransparency: CardTransparency = allowedTransparencies.includes(
      body.card_transparency as CardTransparency
    )
      ? (body.card_transparency as CardTransparency)
      : current.card_transparency;

    const cleanHex = (val: unknown, fallback: string) =>
      typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim()) ? val.trim() : fallback;

    const cleanStr = (val: unknown, fallback: string, maxLen: number) => {
      if (typeof val !== 'string') return fallback;
      const t = val.trim();
      return t.slice(0, maxLen);
    };

    const supportEmailRaw =
      typeof body.support_email === 'string' ? body.support_email.trim().toLowerCase() : current.support_email;
    if (supportEmailRaw && !isValidEmail(supportEmailRaw)) {
      res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح للدعم الفني أو تركه فارغاً.' });
      return;
    }

    const supportPhoneRaw =
      typeof body.support_phone === 'string'
        ? body.support_phone.replace(/[^\d+\-\s()]/g, '').trim().slice(0, 40)
        : current.support_phone;

    const nextDesign: PlatformDesignSettings = {
      bg_enabled: typeof body.bg_enabled === 'boolean' ? body.bg_enabled : current.bg_enabled,
      bg_theme: bgTheme,
      bg_speed: bgSpeed,
      bg_primary_color: cleanHex(body.bg_primary_color, current.bg_primary_color),
      bg_secondary_color: cleanHex(body.bg_secondary_color, current.bg_secondary_color),
      card_transparency: cardTransparency,
      support_enabled: typeof body.support_enabled === 'boolean' ? body.support_enabled : current.support_enabled,
      support_title: cleanStr(body.support_title, current.support_title, 120) || DEFAULT_PLATFORM_DESIGN.support_title,
      support_note: cleanStr(body.support_note, current.support_note, 300),
      support_phone: supportPhoneRaw,
      support_email: supportEmailRaw.slice(0, 120)
    };

    savePlatformDesign(nextDesign);
    res.json({ platformDesign: nextDesign });
  });

  // Reset platform design & support settings to defaults
  app.post('/api/teacher/platform-design/reset', requireAuth, requireTeacher, (_req, res) => {
    const resetCopy: PlatformDesignSettings = { ...DEFAULT_PLATFORM_DESIGN };
    savePlatformDesign(resetCopy);
    res.json({ platformDesign: resetCopy });
  });

  // Update leaderboard configuration & point weights (videos + post-video quizzes)
  app.put('/api/teacher/leaderboard-settings', requireAuth, requireTeacher, (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const current = getLeaderboardSettings();

    const clampInt = (val: unknown, fallback: number, min: number, max: number) => {
      const n = Number(val);
      if (!Number.isFinite(n)) return fallback;
      return Math.max(min, Math.min(max, Math.round(n)));
    };

    const nextSettings: LeaderboardSettings = {
      enabled: typeof body.enabled === 'boolean' ? body.enabled : current.enabled,
      title_ar:
        typeof body.title_ar === 'string' && body.title_ar.trim()
          ? body.title_ar.trim().slice(0, 120)
          : current.title_ar,
      subtitle_ar:
        typeof body.subtitle_ar === 'string' && body.subtitle_ar.trim()
          ? body.subtitle_ar.trim().slice(0, 240)
          : current.subtitle_ar,
      max_entries: clampInt(body.max_entries, current.max_entries, 3, 30),
      points_per_video: clampInt(body.points_per_video, current.points_per_video, 0, 100),
      points_per_quiz_correct: clampInt(body.points_per_quiz_correct, current.points_per_quiz_correct, 0, 100),
      points_per_quiz_pass: clampInt(body.points_per_quiz_pass, current.points_per_quiz_pass, 0, 100)
    };

    saveLeaderboardSettings(nextSettings);
    res.json({ leaderboardSettings: nextSettings });
  });

  // Reset leaderboard settings to defaults
  app.post('/api/teacher/leaderboard-settings/reset', requireAuth, requireTeacher, (_req, res) => {
    const resetCopy: LeaderboardSettings = { ...DEFAULT_LEADERBOARD_SETTINGS };
    saveLeaderboardSettings(resetCopy);
    res.json({ leaderboardSettings: resetCopy });
  });

  // Update individual student grade, level, bonus points, progress override, and leaderboard visibility
  app.patch('/api/teacher/learners/:id/level', requireAuth, requireTeacher, (req, res) => {
    const learnerId = Number(req.params.id);
    if (!Number.isInteger(learnerId) || learnerId <= 0) {
      res.status(400).json({ error: 'معرف الطالب غير صالح' });
      return;
    }

    const existing = db
      .prepare(
        'SELECT id, role, username, grade_level, bonus_points, custom_level, show_on_leaderboard, progress_override FROM users WHERE id = ?'
      )
      .get(learnerId) as
      | {
          id: number;
          role: string;
          username: string;
          grade_level: string;
          bonus_points: number;
          custom_level: string;
          show_on_leaderboard: number;
          progress_override: number | null;
        }
      | undefined;

    if (!existing || existing.role !== 'learner') {
      res.status(404).json({ error: 'الطالب غير موجود' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;

    if (body.reset_progress === true) {
      db.prepare('DELETE FROM video_progress WHERE user_id = ?').run(learnerId);
      db.prepare('DELETE FROM quiz_attempts WHERE user_id = ?').run(learnerId);
      db.prepare(
        "UPDATE users SET bonus_points = 0, custom_level = '', progress_override = NULL WHERE id = ?"
      ).run(learnerId);
      res.json({ success: true, reset: true });
      return;
    }

    const nextUsername =
      typeof body.username === 'string' && body.username.trim().length >= 2
        ? body.username.trim().slice(0, 60)
        : existing.username;

    const nextGrade: GradeLevel =
      body.grade_level === 'prep1' || body.grade_level === 'prep2'
        ? body.grade_level
        : normalizeGrade(existing.grade_level);

    const bonusRaw = Number(body.bonus_points);
    const nextBonus = Number.isFinite(bonusRaw)
      ? Math.max(-500, Math.min(5000, Math.round(bonusRaw)))
      : existing.bonus_points;

    const nextCustomLevel =
      typeof body.custom_level === 'string' ? body.custom_level.trim().slice(0, 40) : existing.custom_level;

    const nextVisible =
      typeof body.show_on_leaderboard === 'boolean'
        ? body.show_on_leaderboard
          ? 1
          : 0
        : body.show_on_leaderboard === 0 || body.show_on_leaderboard === 1
          ? Number(body.show_on_leaderboard)
          : existing.show_on_leaderboard;

    let nextProgressOverride: number | null = existing.progress_override;
    if (body.progress_override === null || body.progress_override === '') {
      nextProgressOverride = null;
    } else if (body.progress_override !== undefined) {
      const pctNum = Number(body.progress_override);
      if (Number.isFinite(pctNum)) {
        nextProgressOverride = Math.max(0, Math.min(100, Math.round(pctNum)));
      }
    }

    db.prepare(`
      UPDATE users
      SET username = ?, grade_level = ?, bonus_points = ?, custom_level = ?, show_on_leaderboard = ?, progress_override = ?
      WHERE id = ?
    `).run(nextUsername, nextGrade, nextBonus, nextCustomLevel, nextVisible, nextProgressOverride, learnerId);

    res.json({ success: true });
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'المسار المطلوب غير موجود.' });
  });

  // Vite middleware in development, static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'المسار المطلوب غير موجود.' });
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'حدث خطأ داخلي في الخادم، يرجى المحاولة مرة أخرى.' });
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ICT Besata server running on http://localhost:${PORT}`);
  });
}

startServer();
