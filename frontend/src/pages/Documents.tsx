
import { useCallback, useEffect, useRef, useState } from "react";
import type { DragEvent, KeyboardEvent } from "react";
import {
  UploadCloud,
  FileText,
  Trash2,
  Loader2,
  CheckCircle2,
  Clock3,
  Layers3,
  AlertCircle,
  RefreshCw,
  Sparkles,
  ArrowUpRight,
  Eye,
  Download,
} from "lucide-react";

import {
  api,
  Doc,
  viewDocument,
  downloadDocument,
} from "../api";

const statusConfig: Record<
  Doc["status"],
  { label: string; style: string; Icon: typeof CheckCircle2 }
> = {
  pending: {
    label: "Pending",
    style: "bg-amber-50 text-amber-700 border-amber-100",
    Icon: Clock3,
  },
  processing: {
    label: "Processing",
    style: "bg-sky-50 text-sky-700 border-sky-100",
    Icon: Loader2,
  },
  processed: {
    label: "Processed",
    style: "bg-emerald-50 text-emerald-700 border-emerald-100",
    Icon: CheckCircle2,
  },
  failed: {
    label: "Failed",
    style: "bg-red-50 text-red-700 border-red-100",
    Icon: AlertCircle,
  },
};

export default function Documents() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const result = await api<Doc[]>("/documents");
      setDocs(Array.isArray(result) ? result : []);
      setErr("");
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : "Unable to load your brochure library."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const active = docs.some(
    (document) =>
      document.status === "pending" ||
      document.status === "processing"
  );

  useEffect(() => {
    if (!active) return;

    const timer = window.setInterval(() => {
      void load();
    }, 3000);

    return () => window.clearInterval(timer);
  }, [active, load]);

  const upload = async (files: FileList | File[] | null) => {
    if (!files?.length || busy) return;

    const selected = Array.from(files);

    const invalid = selected.filter(
      (file) => !file.name.toLowerCase().endsWith(".pdf")
    );

    if (invalid.length) {
      setErr("Please select PDF files only.");
      if (input.current) input.current.value = "";
      return;
    }

    const form = new FormData();

    selected.forEach((file) => {
      form.append("files", file);
    });

    setBusy(true);
    setErr("");

    try {
      await api("/documents", { form });
      await load();
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : "Unable to upload the selected brochures."
      );
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const remove = async (id: number) => {
    const document = docs.find((item) => item.id === id);

    if (!document) return;

    const confirmed = window.confirm(
      `Delete "${document.filename}"? This will remove it from your brochure library.`
    );

    if (!confirmed) return;

    setDeletingId(id);
    setErr("");

    try {
      await api(`/documents/${id}`, { method: "DELETE" });
      await load();
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : "Unable to delete this brochure."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleView = async (id: number) => {
    setViewingId(id);
    setErr("");

    try {
      await viewDocument(id);
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : "Unable to open this PDF."
      );
    } finally {
      setViewingId(null);
    }
  };

  const handleDownload = async (id: number) => {
    setDownloadingId(id);
    setErr("");

    try {
      await downloadDocument(id);
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : "Unable to download this PDF."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void upload(event.dataTransfer.files);
  };

  const handleUploadKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();

      if (!busy) {
        input.current?.click();
      }
    }
  };

  const processed = docs.filter(
    (document) => document.status === "processed"
  ).length;

  const pending = docs.filter(
    (document) =>
      document.status === "pending" ||
      document.status === "processing"
  ).length;

  const chunks = docs.reduce(
    (sum, document) => sum + (document.chunk_count || 0),
    0
  );

  const stats = [
    {
      label: "Total brochures",
      value: docs.length,
      Icon: FileText,
      style: "bg-sky-50 text-sky-700",
    },
    {
      label: "Processed",
      value: processed,
      Icon: CheckCircle2,
      style: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "In progress",
      value: pending,
      Icon: Clock3,
      style: "bg-amber-50 text-amber-700",
    },
    {
      label: "Indexed chunks",
      value: chunks,
      Icon: Layers3,
      style: "bg-violet-50 text-violet-700",
    },
  ];

  return (
    <div className="space-y-7 pb-6">
      {/* Page heading */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-sky-800">
            <Sparkles size={13} />
            Knowledge library
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-navy-950">
            Brochure library
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
            Manage your Hyundai vehicle brochures and turn their
            information into searchable knowledge for your AI assistant.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh library
        </button>
      </section>

      {/* Upload area */}
      <section
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragging(false);
        }}
        onDrop={handleDrop}
        onClick={() => {
          if (!busy) input.current?.click();
        }}
        onKeyDown={handleUploadKey}
        role="button"
        tabIndex={0}
        aria-label="Upload Hyundai PDF brochures"
        className={`relative cursor-pointer overflow-hidden rounded-[26px] border-2 border-dashed p-7 text-center transition duration-200 sm:p-10 ${
          dragging
            ? "border-sky-500 bg-sky-50"
            : "border-slate-300 bg-white hover:border-sky-300 hover:bg-sky-50/30"
        } ${busy ? "pointer-events-none opacity-70" : ""}`}
      >
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          onChange={(event) => void upload(event.target.files)}
        />

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 to-sky-700 text-white shadow-lg shadow-sky-900/15">
          {busy ? (
            <Loader2 size={29} className="animate-spin" />
          ) : (
            <UploadCloud size={29} />
          )}
        </div>

        <h2 className="mt-5 text-lg font-bold text-navy-950">
          {busy
            ? "Uploading your brochures..."
            : dragging
              ? "Drop your PDF brochures here"
              : "Upload your Hyundai brochures"}
        </h2>

        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          Drag and drop your PDF files here, or browse your computer
          to select documents.
        </p>

        <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white shadow-sm">
          {busy ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <UploadCloud size={16} />
          )}
          {busy ? "Uploading..." : "Choose PDF files"}
        </span>

        <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.13em] text-slate-400">
          PDF files only · Multiple uploads supported
        </p>
      </section>

      {/* Error message */}
      {err && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />

          <span className="flex-1">{err}</span>

          <button
            type="button"
            onClick={() => setErr("")}
            className="text-xs font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-700">
            Library overview
          </p>

          <h2 className="mt-1 text-lg font-bold text-navy-950">
            Document statistics
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map(({ label, value, Icon, style }) => (
            <div
              key={label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${style}`}
              >
                <Icon size={19} />
              </div>

              <p className="mt-4 text-3xl font-bold tracking-tight text-navy-950">
                {value.toLocaleString()}
              </p>

              <p className="mt-1 text-xs font-medium text-slate-500">
                {label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Document collection */}
      <section className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-navy-950">
              Your documents
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {docs.length}{" "}
              {docs.length === 1 ? "brochure" : "brochures"} in your library
            </p>
          </div>

          {active && (
            <span className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-2 text-[10px] font-semibold text-sky-700">
              <Loader2 size={13} className="animate-spin" />
              Updating processing status
            </span>
          )}
        </div>

        {loading && docs.length === 0 ? (
          <div className="flex items-center justify-center gap-3 px-5 py-16 text-sm text-slate-500">
            <Loader2 size={20} className="animate-spin" />
            Loading your brochures...
          </div>
        ) : docs.length === 0 ? (
          <div className="px-5 py-14 text-center sm:py-16">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <FileText size={25} />
            </div>

            <h3 className="mt-4 text-sm font-bold text-navy-950">
              Your brochure library is empty
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-500">
              Upload an official Hyundai brochure to start indexing its
              vehicle specifications, features and information.
            </p>

            <button
              type="button"
              onClick={() => input.current?.click()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-navy-800"
            >
              <UploadCloud size={15} />
              Upload your first brochure
            </button>
          </div>
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
            {docs.map((document) => {
              const config = statusConfig[document.status];
              const StatusIcon = config.Icon;

              return (
                <article
                  key={document.id}
                  className="group min-w-0 rounded-2xl border border-slate-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                      <FileText size={21} />
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${config.style}`}
                    >
                      <StatusIcon
                        size={12}
                        className={
                          document.status === "processing"
                            ? "animate-spin"
                            : ""
                        }
                      />
                      {config.label}
                    </span>
                  </div>

                  <h3
                    className="mt-4 truncate text-sm font-bold text-navy-950"
                    title={document.filename}
                  >
                    {document.filename}
                  </h3>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Hyundai PDF brochure
                  </p>

                  {document.error && (
                    <p className="mt-3 rounded-lg bg-red-50 p-2 text-xs leading-5 text-red-700">
                      {document.error}
                    </p>
                  )}

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 text-[10px] text-slate-500">
                        <Layers3 size={13} />
                        {document.chunk_count || 0} chunks
                      </span>

                      <span className="text-[10px] text-slate-400">
                        {new Date(
                          document.created_at
                        ).toLocaleDateString()}
                      </span>
                    </div>

                    <button
                      type="button"
                      aria-label={`Delete ${document.filename}`}
                      title="Delete brochure"
                      disabled={deletingId === document.id}
                      onClick={() => void remove(document.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      {deletingId === document.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  </div>

                  {/* PDF actions */}
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void handleView(document.id)}
                      disabled={viewingId === document.id}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {viewingId === document.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Eye size={14} />
                      )}
                      {viewingId === document.id ? "Opening..." : "View PDF"}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDownload(document.id)}
                      disabled={downloadingId === document.id}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {downloadingId === document.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Download size={14} />
                      )}
                      {downloadingId === document.id
                        ? "Downloading..."
                        : "Download"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Helpful information */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-100 bg-sky-50/60 px-4 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-sky-700 shadow-sm">
          <Sparkles size={17} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-navy-950">
            Your brochures power the AI assistant
          </p>

          <p className="mt-1 text-[11px] leading-5 text-slate-500">
            Processed PDF documents are indexed so the assistant can
            search their content and provide relevant page references.
          </p>
        </div>

        <a
          href="/chat"
          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-navy-900"
        >
          Open assistant <ArrowUpRight size={14} />
        </a>
      </div>
    </div>
  );
}
