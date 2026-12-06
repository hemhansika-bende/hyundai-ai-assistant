import { FormEvent, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpRight,
  CarFront,
  CheckCircle2,
  CircleDollarSign,
  FileText,
  Fuel,
  Gauge,
  GitCompare,
  Loader2,
  Ruler,
  Search,
  ShieldCheck,
  Sparkles,
  Armchair,
  AlertCircle,
} from "lucide-react";
import { api } from "../api";

interface SourceRef {
  filename: string;
  page: number | string;
}

interface ComparisonRow {
  attribute: string;
  a: string;
  b: string;
  sources_a?: SourceRef[];
  sources_b?: SourceRef[];
}

interface Result {
  rows: ComparisonRow[];
  summary: string;
}

const categoryIcons = [
  Gauge,
  Fuel,
  ShieldCheck,
  Ruler,
  Armchair,
  CarFront,
  CircleDollarSign,
];

function isMissing(value: string) {
  return value.toLowerCase().includes("not stated");
}

function SourceList({ sources }: { sources?: SourceRef[] }) {
  if (!sources?.length) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
      {sources.map((source, index) => (
        <span
          key={`${source.filename}-${source.page}-${index}`}
          title={source.filename}
          className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-sky-100 bg-sky-50 px-2 py-1.5 text-[10px] font-medium text-sky-800"
        >
          <FileText size={11} className="shrink-0" />
          <span className="max-w-[150px] truncate">{source.filename}</span>
          <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-bold">
            p. {source.page}
          </span>
        </span>
      ))}
    </div>
  );
}

function ValueCell({
  value,
  sources,
}: {
  value: string;
  sources?: SourceRef[];
}) {
  const missing = isMissing(value);

  return (
    <div className="min-w-0 rounded-xl bg-slate-50/80 p-3 sm:p-4">
      <div className="flex items-start gap-2">
        {missing ? (
          <AlertCircle
            size={15}
            className="mt-0.5 shrink-0 text-amber-500"
          />
        ) : (
          <CheckCircle2
            size={15}
            className="mt-0.5 shrink-0 text-emerald-600"
          />
        )}

        <p
          className={`max-h-36 flex-1 overflow-y-auto whitespace-pre-wrap break-words text-xs leading-6 ${
            missing ? "text-slate-400 italic" : "text-slate-700"
          }`}
        >
          {value}
        </p>
      </div>

      <SourceList sources={sources} />
    </div>
  );
}

export default function Compare() {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const run = async (e: FormEvent) => {
    e.preventDefault();

    const vehicleA = a.trim();
    const vehicleB = b.trim();

    if (!vehicleA || !vehicleB) {
      setErr("Enter both vehicle names to compare.");
      return;
    }

    if (vehicleA.toLowerCase() === vehicleB.toLowerCase()) {
      setErr("Please enter two different vehicle names.");
      return;
    }

    setBusy(true);
    setErr("");
    setRes(null);

    try {
      const result = await api<Result>("/compare", {
        body: {
          vehicle_a: vehicleA,
          vehicle_b: vehicleB,
        },
      });

      setRes(result);
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-7 pb-6">

      {/* Page heading */}
      <section>
        <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-800">
          <Sparkles size={13} />
          Vehicle intelligence
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-navy-950">
          Compare vehicles
        </h1>

        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
          Compare vehicle information using your uploaded Hyundai brochures.
          Every available detail includes its document and page reference.
        </p>
      </section>

      {/* Comparison selection */}
      <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
              <GitCompare size={20} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-navy-950">
                Choose your vehicles
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter the model names you want to compare.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={run} className="p-5 sm:p-7">
          <div className="grid items-center gap-4 md:grid-cols-[1fr_44px_1fr]">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition focus-within:border-sky-300 focus-within:bg-white">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-100 text-sky-800">
                  <CarFront size={18} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">
                  Vehicle A
                </span>
              </div>

              <input
                className="w-full bg-transparent text-base font-semibold text-navy-950 outline-none placeholder:font-normal placeholder:text-slate-400"
                placeholder="e.g. Grand i10 NIOS"
                value={a}
                onChange={(e) => setA(e.target.value)}
                required
                maxLength={100}
              />
            </div>

            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm">
              <ArrowLeftRight size={18} />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition focus-within:border-sky-300 focus-within:bg-white">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-violet-800">
                  <CarFront size={18} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">
                  Vehicle B
                </span>
              </div>

              <input
                className="w-full bg-transparent text-base font-semibold text-navy-950 outline-none placeholder:font-normal placeholder:text-slate-400"
                placeholder="e.g. Creta"
                value={b}
                onChange={(e) => setB(e.target.value)}
                required
                maxLength={100}
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[10px] leading-5 text-slate-400">
              Make sure the corresponding brochures are uploaded and processed.
            </p>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Search size={17} />
              )}
              {busy ? "Comparing brochures..." : "Compare vehicles"}
              {!busy && <ArrowUpRight size={15} />}
            </button>
          </div>
        </form>
      </section>

      {/* Error */}
      {err && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* Loading */}
      {busy && (
        <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-8 text-center">
          <Loader2
            size={27}
            className="mx-auto animate-spin text-sky-700"
          />
          <p className="mt-3 text-sm font-semibold text-navy-950">
            Searching your brochure library
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Retrieving matching vehicle information and source pages.
          </p>
        </div>
      )}

      {/* Comparison results */}
      {res && !busy && (
        <section className="space-y-4">

          {/* Result heading */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-700">
                Comparison results
              </p>
              <h2 className="mt-1 text-xl font-bold text-navy-950">
                Your vehicle breakdown
              </h2>
            </div>

            <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-semibold text-slate-500">
              {res.rows.length} specification categories
            </span>
          </div>

          {/* Vehicle headings */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 to-white p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
                <CarFront size={21} />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-wider text-sky-700">
                  Vehicle A
                </p>
                <h3 className="truncate text-sm font-bold text-navy-950">
                  {a}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800">
                <CarFront size={21} />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-wider text-violet-700">
                  Vehicle B
                </p>
                <h3 className="truncate text-sm font-bold text-navy-950">
                  {b}
                </h3>
              </div>
            </div>
          </div>

          {/* Specification table */}
          <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
            <div className="hidden grid-cols-[190px_minmax(0,1fr)_minmax(0,1fr)] gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4 md:grid">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Specification
              </p>
              <p className="text-xs font-bold text-sky-800">{a}</p>
              <p className="text-xs font-bold text-violet-800">{b}</p>
            </div>

            <div className="divide-y divide-slate-100">
              {res.rows.map((row, index) => {
                const Icon = categoryIcons[index % categoryIcons.length];

                return (
                  <div
                    key={`${row.attribute}-${index}`}
                    className="grid gap-3 p-4 sm:p-5 md:grid-cols-[190px_minmax(0,1fr)_minmax(0,1fr)]"
                  >
                    <div className="flex items-center gap-3 md:items-start md:pt-2">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                        <Icon size={17} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-navy-950">
                          {row.attribute}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          Brochure specification
                        </p>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-sky-700 md:hidden">
                        {a}
                      </p>
                      <ValueCell
                        value={row.a}
                        sources={row.sources_a}
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-violet-700 md:hidden">
                        {b}
                      </p>
                      <ValueCell
                        value={row.b}
                        sources={row.sources_b}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Summary */}
          <div className="rounded-2xl border border-sky-100 bg-gradient-to-r from-sky-50/80 to-white p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sky-700 shadow-sm">
                <Sparkles size={19} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-navy-950">
                  Comparison overview
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-600">
                  {res.summary}
                </p>
              </div>
            </div>
          </div>

          {/* Source note */}
          <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <FileText
              size={15}
              className="mt-0.5 shrink-0 text-sky-700"
            />
            <p className="text-[10px] leading-5 text-slate-500">
              Each available specification is accompanied by its source
              brochure and page number. Information not found in the
              uploaded documents is marked as not stated. No missing
              specifications have been assumed.
            </p>
          </div>
        </section>
      )}

      {/* Empty state */}
      {!res && !busy && (
        <div className="rounded-[24px] border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <GitCompare size={25} />
          </div>
          <h3 className="mt-4 text-sm font-bold text-navy-950">
            Ready to compare?
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-500">
            Enter two Hyundai vehicle names above. Your comparison will
            use matching information from the brochures in your library.
          </p>
        </div>
      )}
    </div>
  );
}
