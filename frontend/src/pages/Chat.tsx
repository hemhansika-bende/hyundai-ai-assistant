
import { FormEvent, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUpRight,
  Bot,
  FileText,
  Gauge,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { api, Msg, Source } from "../api";

const suggestions = [
  {
    title: "Comfort and convenience",
    question: "Does the Hyundai Grand i10 NIOS have a rear AC vent?",
    Icon: Gauge,
  },
  {
    title: "Safety features",
    question: "What safety features are listed in the Grand i10 NIOS brochure?",
    Icon: ShieldCheck,
  },
  {
    title: "Interior features",
    question: "What interior features are available in the Grand i10 NIOS?",
    Icon: Sparkles,
  },
  {
    title: "VIBE Edition",
    question: "What is special about the Grand i10 NIOS VIBE Edition?",
    Icon: MessageSquare,
  },
];

// Convert HTML line breaks into Markdown-compatible line breaks.
// Remove other simple HTML tags so they don't appear as raw text.
function cleanAnswer(content: string) {
  return content
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])\s*>/gi, "\n\n")
    .replace(/<[^>]*>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function Chat() {
  const [params, setParams] = useSearchParams();
  const cid = params.get("c") ? Number(params.get("c")) : null;

  const [convs, setConvs] = useState<{ id: number; title: string }[]>([]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const end = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);

  const loadConvs = () =>
    api<{ id: number; title: string }[]>("/conversations")
      .then(setConvs)
      .catch(() => {});

  useEffect(() => {
    loadConvs();
  }, []);

  useEffect(() => {
    if (cid) {
      api<Msg[]>(`/conversations/${cid}`)
        .then(setMsgs)
        .catch((e) => setErr(e.message));
    } else {
      setMsgs([]);
    }
  }, [cid]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  const startNewChat = () => {
    setParams({});
    setMsgs([]);
    setQ("");
    setErr("");
  };

  const chooseSuggestion = (question: string) => {
    setQ(question);
    composer.current?.focus();
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();

    const question = q.trim();
    if (!question || busy) return;

    setQ("");
    setErr("");
    setBusy(true);

    setMsgs((current) => [
      ...current,
      { role: "user", content: question },
    ]);

    try {
      const r = await api<{
        conversation_id: number;
        answer: string;
        sources: Source[];
      }>("/chat", {
        body: { question, conversation_id: cid },
      });

      setMsgs((current) => [
        ...current,
        {
          role: "assistant",
          content: r.answer,
          sources: r.sources ?? [],
        },
      ]);

      if (!cid) {
        setParams({ c: String(r.conversation_id) }, { replace: true });
        loadConvs();
      }
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const currentTitle =
    convs.find((c) => c.id === cid)?.title || "New conversation";

  return (
    <div className="grid h-[calc(100vh-8rem)] min-h-[560px] gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">

      {/* Conversation sidebar */}
      <aside className="hidden min-h-0 flex-col overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm lg:flex">
        <div className="border-b border-slate-100 p-5">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-navy-900 text-white">
              <Bot size={21} />
            </div>
            <div>
              <p className="text-sm font-bold text-navy-950">Hyundai AI</p>
              <p className="text-xs text-slate-500">Brochure assistant</p>
            </div>
          </div>

          <button
            onClick={startNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-navy-800"
          >
            <Plus size={17} />
            New conversation
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <p className="mb-3 px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Recent conversations
          </p>

          {convs.length === 0 ? (
            <div className="rounded-xl bg-slate-50 px-3 py-5 text-center">
              <MessageSquare size={20} className="mx-auto mb-2 text-slate-400" />
              <p className="text-xs text-slate-500">
                Your conversations will appear here.
              </p>
            </div>
          ) : (
            <ul className="space-y-1">
              {convs.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => {
                      setErr("");
                      setParams({ c: String(c.id) });
                    }}
                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-3 text-left text-sm transition ${
                      c.id === cid
                        ? "bg-sky-50 font-semibold text-navy-900"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <MessageSquare size={15} className="shrink-0 text-slate-400" />
                    <span className="truncate">{c.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3">
            <ShieldCheck size={17} className="text-emerald-600" />
            <div>
              <p className="text-xs font-semibold text-slate-700">
                Source-based answers
              </p>
              <p className="text-[10px] text-slate-500">
                Answers from uploaded brochures
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main chat */}
      <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">

        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-navy-900">
              <Bot size={21} />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-navy-950 sm:text-base">
                Hyundai AI Assistant
              </h1>
              <p className="truncate text-xs text-slate-500">{currentTitle}</p>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="text-[10px] font-semibold tracking-wide text-emerald-700">
              BROCHURE SEARCH
            </span>
          </div>

          <button
            onClick={startNewChat}
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 lg:hidden"
          >
            <Plus size={15} />
            New
          </button>
        </header>

        {/* Message area */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-white px-4 py-6 sm:px-7">

          {msgs.length === 0 ? (
            <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center py-8">
              <div className="mb-7 text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-[22px] bg-gradient-to-br from-navy-900 to-sky-700 text-white shadow-lg shadow-sky-900/15">
                  <Sparkles size={29} />
                </div>

                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-sky-700">
                  Your automotive companion
                </p>

                <h2 className="text-2xl font-bold tracking-tight text-navy-950 sm:text-3xl">
                  What would you like to know?
                </h2>

                <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">
                  Ask about Hyundai vehicles, features and specifications.
                  I'll search your uploaded brochures and show the sources.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {suggestions.map(({ title, question, Icon }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => chooseSuggestion(question)}
                    className="group rounded-2xl border border-slate-200 bg-white p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-navy-900 transition group-hover:bg-navy-900 group-hover:text-white">
                        <Icon size={18} />
                      </div>
                      <ArrowUpRight size={16} className="text-slate-300 transition group-hover:text-sky-600" />
                    </div>
                    <p className="text-sm font-semibold text-navy-950">{title}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">{question}</p>
                  </button>
                ))}
              </div>

              <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
                <FileText size={14} />
                Answers are grounded in your uploaded documents
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-8 py-2">
              {msgs.map((m, i) => (
                <div
                  key={i}
                  className={`flex min-w-0 gap-3 ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {m.role !== "user" && (
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white">
                      <Bot size={17} />
                    </div>
                  )}

                  <div
                    className={`min-w-0 ${
                      m.role === "user"
                        ? "max-w-[85%] sm:max-w-[75%]"
                        : "w-full max-w-[calc(100%-2.75rem)]"
                    }`}
                  >
                    {m.role === "user" && (
                      <div className="whitespace-pre-wrap break-words rounded-2xl rounded-tr-md bg-slate-100 px-4 py-3 text-sm leading-6 text-slate-800">
                        {m.content}
                      </div>
                    )}

                    {m.role !== "user" && (
                      <>
                        <div className="markdown-answer min-w-0 break-words text-[14px] leading-7 text-slate-700">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              h1: ({ children }) => (
                                <h2 className="mb-3 mt-5 text-lg font-bold text-slate-900">{children}</h2>
                              ),
                              h2: ({ children }) => (
                                <h2 className="mb-2 mt-5 text-base font-bold text-slate-900">{children}</h2>
                              ),
                              h3: ({ children }) => (
                                <h3 className="mb-2 mt-4 text-sm font-bold text-slate-900">{children}</h3>
                              ),
                              p: ({ children }) => (
                                <p className="mb-3 break-words">{children}</p>
                              ),
                              ul: ({ children }) => (
                                <ul className="mb-4 list-disc space-y-1 pl-5">{children}</ul>
                              ),
                              ol: ({ children }) => (
                                <ol className="mb-4 list-decimal space-y-1 pl-5">{children}</ol>
                              ),
                              li: ({ children }) => (
                                <li className="pl-1">{children}</li>
                              ),
                              strong: ({ children }) => (
                                <strong className="font-semibold text-slate-900">{children}</strong>
                              ),
                              blockquote: ({ children }) => (
                                <blockquote className="my-3 border-l-2 border-sky-400 pl-4 text-slate-600">{children}</blockquote>
                              ),
                              table: ({ children }) => (
                                <div className="my-4 w-full max-w-full overflow-x-auto rounded-xl border border-slate-200">
                                  <table className="w-full min-w-[420px] border-collapse text-left text-xs">
                                    {children}
                                  </table>
                                </div>
                              ),
                              thead: ({ children }) => (
                                <thead className="bg-slate-50 text-slate-800">{children}</thead>
                              ),
                              th: ({ children }) => (
                                <th className="border-b border-slate-200 px-3 py-2.5 font-semibold">{children}</th>
                              ),
                              td: ({ children }) => (
                                <td className="border-b border-slate-100 px-3 py-2.5 align-top">{children}</td>
                              ),
                              code: ({ children, className }) => (
                                <code className={`${className ?? ""} rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800`}>
                                  {children}
                                </code>
                              ),
                              pre: ({ children }) => (
                                <pre className="my-3 max-w-full overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-slate-100">
                                  {children}
                                </pre>
                              ),
                              hr: () => <hr className="my-4 border-slate-200" />,
                            }}
                          >
                            {cleanAnswer(m.content)}
                          </ReactMarkdown>
                        </div>

                        {!!m.sources?.length && (
                          <details className="mt-4 border-t border-slate-100 pt-3">
                            <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-800">
                              <FileText size={14} className="text-sky-700" />
                              Sources ({m.sources.length})
                              <span className="ml-auto text-[10px]">Show references</span>
                            </summary>

                            <div className="mt-3 flex flex-wrap gap-2">
                              {m.sources.map((s, j) => (
                                <div
                                  key={`${s.filename}-${s.page}-${j}`}
                                  className="flex max-w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                                >
                                  <FileText size={14} className="shrink-0 text-red-500" />
                                  <span
                                    className="max-w-[180px] truncate text-xs text-slate-700"
                                    title={s.filename}
                                  >
                                    {s.filename}
                                  </span>
                                  <span className="shrink-0 text-[10px] font-semibold text-sky-800">
                                    p. {s.page}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </details>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}

              {busy && (
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white">
                    <Bot size={17} />
                  </div>
                  <div className="flex items-center gap-2 py-2 text-sm text-slate-500">
                    <Loader2 size={15} className="animate-spin text-sky-600" />
                    Searching your brochures...
                  </div>
                </div>
              )}

              <div ref={end} />
            </div>
          )}
        </div>

        {err && (
          <div
            role="alert"
            className="mx-4 mb-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-700 sm:mx-7"
          >
            {err}
          </div>
        )}

        {/* Composer */}
        <div className="border-t border-slate-100 bg-white p-4 sm:px-7 sm:py-5">
          <form
            onSubmit={send}
            className="mx-auto flex max-w-2xl items-end gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-sky-300 focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(0,170,210,0.08)]"
          >
            <textarea
              ref={composer}
              rows={1}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Message Hyundai AI..."
              className="max-h-28 min-h-[44px] flex-1 resize-y bg-transparent px-3 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />

            <button
              type="submit"
              disabled={busy || !q.trim()}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={17} />
              )}
            </button>
          </form>

          <p className="mx-auto mt-2 max-w-2xl text-center text-[10px] text-slate-400">
            Enter to send · Shift + Enter for a new line · Based on uploaded brochures
          </p>
        </div>
      </section>
    </div>
  );
}
