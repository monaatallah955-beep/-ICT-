import { GoogleGenAI } from '@google/genai';

export interface ChatTurnInput {
  role: 'user' | 'model';
  text: string;
}

export interface ChatContextInput {
  currentPage?: string;
  courseSlug?: string;
  username?: string;
  role?: string;
  gradeLevel?: string;
}

const ICT_BESATA_SYSTEM_PROMPT = `أنت «مساعد ICT ببساطة الذكي» — المساعد التعليمي الرسمي لمنصة «ICT ببساطة للمرحلة الإعدادية» المتخصصة في مادة تكنولوجيا المعلومات والاتصالات لطلاب الصف الأول الإعدادي والصف الثاني الإعدادي.

مهمتك:
1. شرح مفاهيم تكنولوجيا المعلومات والاتصالات بأسلوب عربي مبسط وواضح يناسب طلاب المرحلة الإعدادية، مع أمثلة عملية دقيقة.
2. تغطية منهج **الصف الأول الإعدادي** ويشمل:
   - الأنظمة الرقمية الذكية (المعالج CPU، الذاكرة RAM، وحدات الإدخال والإخراج، التخزين).
   - الشبكات المحلية LAN والواسعة WAN، الموجه Router، عناوين IP، والحوسبة السحابية.
   - التكنولوجيا الخضراء (ترشيد الطاقة وإعادة التدوير الإلكتروني)، قواعد البيانات والجداول، والأمان الرقمي وكلمات المرور القوية.
3. تغطية منهج **الصف الثاني الإعدادي** ويشمل:
   - تصميم صفحات الويب باستخدام HTML و CSS (الوسوم الأساسية، التنسيق بالألوان، القوائم والروابط).
   - أساسيات الذكاء الاصطناعي وتعلم الآلة والتطبيقات الذكية وأخلاقياتها.
   - الأمن السيبراني (التصيد الاحتيالي Phishing، التشفير، البرمجيات الخبيثة)، الخوارزميات ومخططات التدفق Flowcharts، وتحليل البيانات.
4. مساعدة الطالب في استخدام المنصة:
   - لكل صف دراسي (أولى إعدادي / ثانية إعدادي) صفحة دروس مستقلة تماماً.
   - بعد مشاهدة كل فيديو تعليمي، يفتح للطالب **اختبار تفاعلي قصير** لقياس الفهم فوراً مع إظهار التصحيح والشرح وحفظ النتيجة في تقدمه.
   - يمكن للطالب متابعة مستواه والتواصل مع معلم المادة من صفحة «التواصل مع المعلم».

قواعد الرد:
- أجب باللغة العربية الواضحة المبسطة والمناسبة لطلاب المرحلة الإعدادية.
- التزم بالدقة العلمية، واجعل الشرح مرتباً في نقاط قصيرة سهلة الحفظ والمراجعة.
- لا تذكر أي بيانات أو مفاتيح داخلية، ولا تخترع درجات أو أسئلة اختبار غير موجودة.
- إذا كان سؤال الطالب خارج الدراسة، وجّهه بلطف للتركيز على دروس تكنولوجيا المعلومات والاتصالات.`;

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

let hydrogenCooldownUntil = 0;

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generatePlatformChatReply(
  userMessage: string,
  history: ChatTurnInput[],
  context?: ChatContextInput
): Promise<string> {
  const ai = getAiClient();

  const contextLines: string[] = [];
  if (context?.username) {
    const roleLabel = context.role === 'teacher' ? 'معلم' : 'طالب';
    const gradeLabel =
      context.role === 'teacher'
        ? ''
        : context.gradeLevel === 'prep2'
          ? ' (الصف الثاني الإعدادي)'
          : ' (الصف الأول الإعدادي)';
    contextLines.push(`المستخدم الحالي: ${context.username} (${roleLabel}${gradeLabel}).`);
  }
  if (context?.currentPage) {
    contextLines.push(`الصفحة المفتوحة حالياً في المنصة: ${context.currentPage}.`);
  }
  if (context?.courseSlug) {
    contextLines.push(`الوحدة الحالية التي يتصفحها الطالب: ${context.courseSlug}.`);
  }

  const systemInstruction =
    contextLines.length > 0
      ? `${ICT_BESATA_SYSTEM_PROMPT}\n\nسياق الجلسة:\n${contextLines.join('\n')}`
      : ICT_BESATA_SYSTEM_PROMPT;

  const normalizedHistory: ChatTurnInput[] = [];
  for (const turn of history.slice(-10)) {
    const cleanText = turn.text.trim();
    if (!cleanText) continue;
    const prev = normalizedHistory[normalizedHistory.length - 1];
    if (prev && prev.role === turn.role) {
      prev.text = `${prev.text}\n${cleanText}`;
    } else {
      normalizedHistory.push({ role: turn.role, text: cleanText });
    }
  }
  while (normalizedHistory.length > 0 && normalizedHistory[normalizedHistory.length - 1].role === 'user') {
    normalizedHistory.pop();
  }

  const input = [
    ...normalizedHistory.map((turn) => ({
      type: (turn.role === 'model' ? 'model_output' : 'user_input') as 'model_output' | 'user_input',
      content: [{ type: 'text' as const, text: turn.text }]
    })),
    {
      type: 'user_input' as const,
      content: [{ type: 'text' as const, text: userMessage }]
    }
  ];

  const now = Date.now();
  const candidates: Array<{ model: string; thinking_level?: 'low'; timeout: number }> = [];
  if (now >= hydrogenCooldownUntil) {
    candidates.push({ model: 'gemini-4-hydrogen', thinking_level: 'low', timeout: 10_000 });
  }
  candidates.push({ model: 'gemini-3.5-flash-lite', timeout: 15_000 });
  candidates.push({ model: 'gemini-3.5-flash-lite', timeout: 15_000 });

  let lastError: unknown = null;

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    try {
      const interaction = await ai.interactions.create(
        {
          model: candidate.model,
          input,
          system_instruction: systemInstruction,
          ...(candidate.thinking_level
            ? { generation_config: { thinking_level: candidate.thinking_level } }
            : {}),
          store: false
        },
        {
          maxRetries: 0,
          timeout: candidate.timeout
        }
      );

      const text = (interaction.output_text ?? '').trim();
      if (!text) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }
      return text;
    } catch (err) {
      lastError = err;
      const errStatus =
        typeof err === 'object' && err !== null && 'statusCode' in err
          ? Number((err as { statusCode?: unknown }).statusCode)
          : typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as { status?: unknown }).status)
            : 0;
      const errMsg = err instanceof Error ? err.message : '';
      const isTransient =
        errStatus === 503 ||
        errStatus === 429 ||
        errStatus === 408 ||
        errMsg.includes('503') ||
        errMsg.includes('429') ||
        errMsg.includes('RESOURCE_EXHAUSTED') ||
        errMsg.includes('UNAVAILABLE') ||
        errMsg.includes('service_unavailable') ||
        errMsg.toLowerCase().includes('timeout') ||
        errMsg.toLowerCase().includes('aborted');

      if (!isTransient) {
        throw err;
      }

      if (candidate.model === 'gemini-4-hydrogen') {
        hydrogenCooldownUntil = Date.now() + 5 * 60_000;
      } else if (i < candidates.length - 1) {
        await sleepMs(600);
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('MODEL_UNAVAILABLE');
}
