import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  CarFront,
  CheckCircle2,
  Clock3,
  FileText,
  GitCompare,
  Layers3,
  MessageSquare,
  Sparkles,
  UploadCloud,
  AlertCircle,
} from "lucide-react";
import { api, Doc } from "../api";
import { useAuth } from "../auth";

interface Stats {
  total: number;
  processed: number;
  pending: number;
  failed: number;
  chunks: number;
  recent_documents: Doc[];
  recent_conversations: {
    id: number;
    title: string;
    created_at: string;
  }[];
}

export default function Dashboard() {
  const { user } = useAuth();
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<Stats>("/dashboard")
      .then(setS)
      .catch((e) => setErr(e.message));
  }, []);

  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";

  const tiles = s
    ? [
        {
          label: "Brochures uploaded",
          value: s.total,
          Icon: FileText,
          note: "Total documents",
          iconStyle: "bg-sky-50 text-sky-700",
        },
        {
          label: "Successfully processed",
          value: s.processed,
          Icon: CheckCircle2,
          note: "Ready to search",
          iconStyle: "bg-emerald-50 text-emerald-700",
        },
        {
          label: "Pending documents",
          value: s.pending,
          Icon: Clock3,
          note: "Awaiting processing",
          iconStyle: "bg-amber-50 text-amber-700",
        },
        {
          label: "Indexed chunks",
          value: s.chunks,
          Icon: Layers3,
          note: "Searchable passages",
          iconStyle: "bg-violet-50 text-violet-700",
        },
      ]
    : [];

  if (err) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
        <div className="flex items-center gap-2 font-semibold">
          <AlertCircle size={17} />
          Dashboard couldn't load
        </div>
        <p className="mt-2">{err}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-red-700 shadow-sm"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!s) {
    return (
      <div className="space-y-5">
        <div className="h-48 animate-pulse rounded-[26px] bg-slate-200" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl bg-slate-100"
            />
          ))}
        </div>
      </div>
    );
  }

  const statusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case "processed":
        return "bg-emerald-50 text-emerald-700";
      case "processing":
      case "pending":
        return "bg-amber-50 text-amber-700";
      case "failed":
        return "bg-red-50 text-red-700";
      default:
        return "bg-slate-100 text-slate-600";
    }
  };

  return (
    <div className="space-y-7 pb-6">

      {/* Welcome banner */}
      <section className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br from-[#06142e] via-[#0a2852] to-[#075779] px-6 py-8 text-white shadow-lg shadow-navy-900/10 sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-3 -top-16 h-56 w-56 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-32 right-32 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1fr_280px]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
              <Sparkles size={13} className="text-cyan-300" />
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-sky-100">
                Hyundai AI workspace
              </span>
            </div>

            <h1 className="max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Welcome back, {firstName}.
              <span className="mt-1 block text-sky-200">
                Your automotive intelligence hub.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300">
              Explore your Hyundai brochure library, find vehicle
              specifications and get answers backed by your uploaded documents.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/chat"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-navy-900 shadow-md transition hover:-translate-y-0.5 hover:bg-sky-50"
              >
                <MessageSquare size={16} />
                Ask AI assistant
                <ArrowUpRight size={15} />
              </Link>

              <Link
                to="/documents"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <UploadCloud size={16} />
                Upload brochure
              </Link>
            </div>
          </div>

          <div className="relative hidden lg:flex lg:justify-center">
            <div className="flex h-52 w-52 items-center justify-center rounded-full border border-white/15 bg-white/[0.06]">
              <div className="flex h-40 w-40 items-center justify-center rounded-full border border-white/15 bg-white/[0.07]">
                <div className="flex h-28 w-28 items-center justify-center rounded-[30px] bg-gradient-to-br from-cyan-300 to-sky-600 text-navy-950 shadow-2xl shadow-cyan-950/30">
                  <CarFront size={64} strokeWidth={1.4} />
                </div>
              </div>
            </div>
            <div className="absolute bottom-2 right-0 rounded-xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-[10px] font-semibold text-sky-50">
                  Your library is ready
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-sky-700">
              Library overview
            </p>
            <h2 className="mt-1 text-lg font-bold text-navy-950">
              Your workspace at a glance
            </h2>
          </div>
          <Link
            to="/documents"
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-navy-900"
          >
            View documents <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {tiles.map(({ label, value, Icon, note, iconStyle }) => (
            <div
              key={label}
              className="group rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-sky-200 hover:shadow-md sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconStyle}`}
                >
                  <Icon size={19} />
                </div>
                <ArrowUpRight
                  size={16}
                  className="text-slate-300 transition group-hover:text-sky-600"
                />
              </div>
              <p className="mt-5 text-3xl font-bold tracking-tight text-navy-950">
                {value.toLocaleString()}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-700">
                {label}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">{note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Quick actions */}
      <section>
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-sky-700">
            Explore your workspace
          </p>
          <h2 className="mt-1 text-lg font-bold text-navy-950">
            What would you like to do?
          </h2>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <Link
            to="/chat"
            className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-800">
              <Bot size={23} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-navy-950">AI assistant</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Ask questions about uploaded brochures.
              </p>
            </div>
            <ArrowRight
              size={17}
              className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-sky-700"
            />
          </Link>

          <Link
            to="/documents"
            className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <UploadCloud size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-navy-950">Brochure library</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Upload and manage vehicle PDFs.
              </p>
            </div>
            <ArrowRight
              size={17}
              className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-sky-700"
            />
          </Link>

          <Link
            to="/compare"
            className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
              <GitCompare size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-navy-950">
                Compare vehicles
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Explore differences between models.
              </p>
            </div>
            <ArrowRight
              size={17}
              className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-sky-700"
            />
          </Link>
        </div>
      </section>

      {/* Recent activity */}
      <section className="grid gap-5 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <FileText size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-navy-950">
                  Recent uploads
                </h2>
                <p className="text-[10px] text-slate-400">
                  Your latest brochure documents
                </p>
              </div>
            </div>
            <Link
              to="/documents"
              aria-label="View all documents"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-sky-700"
            >
              <ArrowUpRight size={17} />
            </Link>
          </div>

          <div className="p-4 sm:p-5">
            {s.recent_documents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
                  <UploadCloud size={21} />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  Your library is waiting
                </p>
                <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-slate-500">
                  Upload your first Hyundai brochure to start searching vehicle information.
                </p>
                <Link
                  to="/documents"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-navy-800"
                >
                  Upload a PDF <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {s.recent_documents.map((d) => (
                  <li
                    key={d.id}
                    className="flex min-w-0 items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                      <FileText size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">
                        {d.filename}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        Hyundai brochure
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${statusStyle(
                        d.status
                      )}`}
                    >
                      {d.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <MessageSquare size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-navy-950">
                  Recent conversations
                </h2>
                <p className="text-[10px] text-slate-400">
                  Continue where you left off
                </p>
              </div>
            </div>
            <Link
              to="/chat"
              aria-label="Open AI assistant"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-sky-700"
            >
              <ArrowUpRight size={17} />
            </Link>
          </div>

          <div className="p-4 sm:p-5">
            {s.recent_conversations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
                  <MessageSquare size={21} />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No conversations yet
                </p>
                <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-slate-500">
                  Start chatting with your brochure assistant to see your conversations here.
                </p>
                <Link
                  to="/chat"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-navy-800"
                >
                  Start a conversation <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {s.recent_conversations.map((c) => (
                  <li key={c.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      to={`/chat?c=${c.id}`}
                      className="group flex items-center gap-3"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                        <MessageSquare size={17} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800 transition group-hover:text-sky-700">
                          {c.title}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          Conversation
                        </p>
                      </div>
                      <ArrowRight
                        size={15}
                        className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-sky-700"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Footer note */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
        <p className="text-[10px] text-slate-400">
          Hyundai AI Assistant · Your brochure-powered workspace
        </p>
        <Link
          to="/compare"
          className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-700 hover:text-navy-900"
        >
          Explore vehicle comparisons <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  );
}
