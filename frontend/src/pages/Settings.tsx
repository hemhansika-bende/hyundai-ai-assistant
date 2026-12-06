import { FormEvent, useState } from "react";
import {
  UserRound,
  Mail,
  LockKeyhole,
  ShieldCheck,
  Save,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Settings2,
  Loader2,
} from "lucide-react";
import { api } from "../api";
import { useAuth, User } from "../auth";

export default function Settings() {
  const { user, setUser } = useAuth();

  const [name, setName] = useState(user?.name ?? "");
  const [pw, setPw] = useState("");
  const [saving, setSaving] = useState(false);

  const [msg, setMsg] = useState<{
    ok: boolean;
    t: string;
  } | null>(null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSaving(true);

    try {
      const updatedUser = await api<User>("/auth/me", {
        method: "PUT",
        body: {
          name: name.trim(),
          new_password: pw || null,
        },
      });

      setUser(updatedUser);
      setName(updatedUser.name);
      setPw("");
      setMsg({
        ok: true,
        t: "Your profile has been updated successfully.",
      });
    } catch (x) {
      setMsg({
        ok: false,
        t: (x as Error).message,
      });
    } finally {
      setSaving(false);
    }
  };

  const initials = (user?.name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="mx-auto max-w-4xl space-y-7 pb-8">

      {/* Heading */}
      <section>
        <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-sky-800">
          <Settings2 size={13} />
          Account management
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-navy-950">
          Settings
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Manage your profile information and account security.
        </p>
      </section>

      {/* Profile overview */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#06142e] via-[#0a2852] to-[#075779] p-6 text-white shadow-lg shadow-navy-900/10 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-5 -top-10 h-44 w-44 rounded-full border border-white/10" />

        <div className="relative flex flex-wrap items-center gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[24px] border border-white/20 bg-white/10 text-2xl font-bold text-white shadow-inner">
            {initials}
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-2 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.17em] text-sky-200">
              <Sparkles size={12} />
              Your account
            </div>

            <h2 className="truncate text-xl font-bold sm:text-2xl">
              {user?.name || "Your profile"}
            </h2>

            <p className="mt-1 truncate text-sm text-slate-300">
              {user?.email}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-2">
            <ShieldCheck size={14} className="text-emerald-300" />
            <span className="text-[10px] font-semibold text-emerald-100">
              Account active
            </span>
          </div>
        </div>
      </section>

      {/* Profile form */}
      <form onSubmit={save} className="space-y-5">

        {/* Personal information */}
        <section className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-800">
              <UserRound size={19} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-navy-950">
                Personal information
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Update the details associated with your profile.
              </p>
            </div>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold text-slate-700">
                Full name
              </span>

              <div className="relative">
                <UserRound
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-semibold text-slate-700">
                Email address
              </span>

              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-500 outline-none"
                  disabled
                  value={user?.email ?? ""}
                  readOnly
                />
              </div>

              <p className="mt-2 text-[10px] text-slate-400">
                Your registered email address cannot be changed here.
              </p>
            </label>
          </div>
        </section>

        {/* Security */}
        <section className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-800">
              <LockKeyhole size={19} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-navy-950">
                Account security
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Update your password to protect your account.
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold text-slate-700">
                New password
              </span>

              <div className="relative">
                <LockKeyhole
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Enter a new password"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                />
              </div>

              <p className="mt-2 text-[10px] text-slate-400">
                Leave this field blank to keep your current password.
              </p>
            </label>

            <div className="mt-5 flex items-start gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-3.5">
              <ShieldCheck
                size={17}
                className="mt-0.5 shrink-0 text-sky-700"
              />
              <p className="text-[11px] leading-5 text-slate-600">
                Keep your login credentials private. Use a strong,
                unique password for your account.
              </p>
            </div>
          </div>
        </section>

        {/* Save feedback */}
        {msg && (
          <div
            role="status"
            className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
              msg.ok
                ? "border-emerald-100 bg-emerald-50 text-emerald-800"
                : "border-red-100 bg-red-50 text-red-700"
            }`}
          >
            {msg.ok ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
            )}
            <span>{msg.t}</span>
          </div>
        )}

        {/* Save button */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <p className="text-[10px] leading-5 text-slate-400">
            Your updated details will be saved to your account.
          </p>

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}
            {saving ? "Saving changes..." : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
