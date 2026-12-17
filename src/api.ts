import type { CardTransparency, GradeLevel } from './types.ts';

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const res = await fetch(path, {
    method: options.method || 'GET',
    headers,
    body:
      options.body instanceof FormData
        ? options.body
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined
  });

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { error: text };
  }

  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `خطأ في الخادم (${res.status})`;
    throw new Error(errMsg);
  }

  return data as T;
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatArabicDate(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  } catch {
    return iso;
  }
}

export const GRADE_LABELS: Record<GradeLevel, string> = {
  prep1: 'الصف الأول الإعدادي',
  prep2: 'الصف الثاني الإعدادي'
};

export function getGradeLabel(grade?: GradeLevel | string | null): string {
  if (grade === 'prep2') return GRADE_LABELS.prep2;
  return GRADE_LABELS.prep1;
}

export function getGlassSurfaceClass(
  transparency: CardTransparency = 'high',
  interactive = false
): string {
  if (transparency === 'solid') {
    return interactive
      ? 'bg-white border border-slate-200 hover:border-blue-400'
      : 'bg-white border border-slate-200';
  }
  if (transparency === 'medium') {
    return interactive
      ? 'bg-white/75 backdrop-blur-md border border-white/85 shadow-sm hover:bg-white/90 hover:border-blue-300'
      : 'bg-white/75 backdrop-blur-md border border-white/85 shadow-sm';
  }
  return interactive
    ? 'bg-white/50 backdrop-blur-xl border border-white/75 shadow-sm hover:bg-white/75 hover:border-blue-300'
    : 'bg-white/50 backdrop-blur-xl border border-white/75 shadow-sm';
}
