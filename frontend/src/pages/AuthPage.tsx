import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Car, Loader2 } from "lucide-react";
import { useAuth } from "../auth";

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { user, login, register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  const isReg = mode === "register";
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try { isReg ? await register(f.name, f.email, f.password) : await login(f.email, f.password); nav("/"); }
    catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-navy-950 p-12 text-white lg:flex">
        <div className="flex items-center gap-2 text-lg font-semibold"><Car className="text-hy-accent" /> Hyundai AI Assistant</div>
        <div><h1 className="max-w-md text-4xl font-bold leading-tight">Ask the brochure.<br />Get the specification.</h1>
          <p className="mt-4 max-w-md text-slate-300">Answers drawn directly from your uploaded Hyundai documents, with page references.</p></div>
        <div className="h-1 w-24 rounded bg-hy-accent" />
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-semibold">{isReg ? "Create your account" : "Sign in"}</h2>
          {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
          {isReg && <input className="input" placeholder="Full name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}
          <input className="input" type="email" placeholder="Email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <input className="input" type="password" placeholder="Password" required minLength={isReg ? 8 : 1} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          {isReg && <p className="text-xs text-slate-500">At least 8 characters, with a letter and a number.</p>}
          <button className="btn w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" size={16} />}{isReg ? "Create account" : "Sign in"}</button>
          <p className="text-center text-sm text-slate-500">{isReg ? "Already registered?" : "New here?"}{" "}
            <Link className="font-medium text-hy" to={isReg ? "/login" : "/register"}>{isReg ? "Sign in" : "Create an account"}</Link></p>
        </form>
      </div>
    </div>
  );
}
