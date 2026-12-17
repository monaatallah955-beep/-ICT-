import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, Loader2, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { apiRequest } from '../api.ts';
import type { PageRoute } from '../types.ts';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface BaseeraChatbotProps {
  token: string | null;
  currentPage: PageRoute;
  courseSlug: string;
}

const STARTER_PROMPTS = [
  'ما الفرق بين ذاكرة RAM ووحدة المعالجة المركزية CPU؟',
  'اشرح لي الفرق بين الشبكة المحلية LAN والشبكة الواسعة WAN',
  'كيف أكتب صفحة ويب بسيطة باستخدام وسوم HTML و CSS؟',
  'ما هو التصيد الاحتيالي Phishing وكيف أحمي حسابي منه؟'
];

export function BaseeraChatbot({ token, currentPage, courseSlug }: BaseeraChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSending, isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 100);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed
    };

    const historyPayload = messages.slice(-12).map((m) => ({
      role: m.role,
      text: m.text
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setErrorMsg(null);
    setIsSending(true);

    try {
      const res = await apiRequest<{ reply: string }>('/api/chat', {
        method: 'POST',
        token,
        body: {
          message: trimmed,
          history: historyPayload,
          currentPage,
          courseSlug: currentPage === 'course-detail' ? courseSlug : undefined
        }
      });

      const botMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: res.reply
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'تعذر الاتصال بالمساعد الذكي، يرجى المحاولة مرة أخرى.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages([]);
    setErrorMsg(null);
  };

  return (
    <div className="fixed bottom-5 left-5 z-50 flex flex-col items-end gap-3">
      {isOpen && (
        <section
          aria-label="مساعد ICT ببساطة الذكي"
          className="w-[calc(100vw-2.5rem)] sm:w-96 h-[520px] max-h-[78vh] bg-white border border-slate-200 rounded-2xl shadow-xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <header className="px-4 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-white" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold leading-tight truncate">
                  مساعد ICT ببساطة الذكي
                </h2>
                <p className="text-[11px] text-slate-300 truncate">
                  مساعدك التعليمي للصف الأول والثاني الإعدادي
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="بدء محادثة جديدة"
                  title="محادثة جديدة"
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="إغلاق المحادثة"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Conversation Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]">
            {messages.length === 0 ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5">
                  <p className="text-sm font-bold text-slate-900">
                    أهلاً بك في مساعد ICT ببساطة
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    اسألني عن أي درس في مادة تكنولوجيا المعلومات والاتصالات للصف الأول أو الثاني الإعدادي،
                    وسأشرحه لك بأسلوب بسيط وواضح قبل حل اختبار الدرس.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500">أسئلة مقترحة للبدء:</p>
                  <div className="space-y-2">
                    {STARTER_PROMPTS.map((promptText) => (
                      <button
                        key={promptText}
                        type="button"
                        onClick={() => sendMessage(promptText)}
                        disabled={isSending}
                        className="w-full text-right px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
                      >
                        {promptText}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white rounded-br-sm'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))
            )}

            {isSending && (
              <div className="flex justify-end">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-white border border-slate-200 text-slate-600 text-xs flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" aria-hidden="true" />
                  <span>يكتب المساعد الشرح...</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs leading-relaxed"
              >
                {errorMsg}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب سؤالك في ICT هنا..."
              maxLength={1500}
              disabled={isSending}
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-500 disabled:bg-slate-50"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="إرسال الرسالة"
              className="w-10 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'إغلاق مساعد ICT ببساطة' : 'فتح مساعد ICT ببساطة الذكي'}
        className="px-4 py-3 rounded-2xl bg-slate-900 hover:bg-blue-600 text-white font-semibold text-sm shadow-lg flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Bot className="w-5 h-5" aria-hidden="true" />
        <span>{isOpen ? 'إغلاق المساعد' : 'مساعد ICT'}</span>
      </button>
    </div>
  );
}
