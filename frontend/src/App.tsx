
import { Navigate, Route, Routes, NavLink, Outlet } from "react-router-dom";
import { useState } from "react";

import {
  IconLayoutDashboard,
  IconFiles,
  IconMessageCircle,
  IconGitCompare,
  IconSettings,
  IconLogout,
  IconMenu2,
  IconX,
  IconCar,
  IconChevronRight,
  IconSparkles,
  IconShieldCheck,
} from "@tabler/icons-react";

import { useAuth } from "./auth";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import Documents from "./pages/Documents";
import Chat from "./pages/Chat";
import Compare from "./pages/Compare";
import Settings from "./pages/Settings";

const nav = [
  { to: "/", label: "Dashboard", icon: IconLayoutDashboard, end: true },
  { to: "/documents", label: "Documents", icon: IconFiles },
  { to: "/chat", label: "AI Assistant", icon: IconMessageCircle },
  { to: "/compare", label: "Compare vehicles", icon: IconGitCompare },
  { to: "/settings", label: "Settings", icon: IconSettings },
];

function Shell() {
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const initials = (user?.name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f7f9fc]">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-white shadow-lg">
            <IconCar size={27} stroke={1.8} />
          </div>

          <p className="mt-4 text-sm font-medium text-slate-500">
            Loading your workspace...
          </p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-[#f7f9fc] lg:flex">

      {/* Mobile sidebar backdrop */}
      {open && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-navy-950/50 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col bg-navy-950 p-5 text-white shadow-2xl transition-transform duration-300 lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:translate-x-0 lg:shadow-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="mb-9 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 to-sky-500 text-navy-950 shadow-lg shadow-cyan-950/20">
              <IconCar size={25} stroke={1.8} />
            </div>

            <div>
              <p className="text-sm font-bold tracking-wide text-white">
                Hyundai AI
              </p>

              <p className="mt-0.5 text-[10px] font-medium tracking-wider text-slate-400">
                INTELLIGENCE WORKSPACE
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <IconX size={19} stroke={1.8} />
          </button>
        </div>

        {/* Navigation */}
        <div className="mb-3 px-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            Workspace
          </p>
        </div>

        <nav className="flex flex-1 flex-col gap-1.5">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm transition duration-200 ${
                  isActive
                    ? "bg-white/[0.12] font-semibold text-white shadow-sm"
                    : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-cyan-400" />
                  )}

                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                      isActive
                        ? "bg-cyan-400/15 text-cyan-300"
                        : "text-slate-400 group-hover:text-cyan-300"
                    }`}
                  >
                    <Icon
                      size={19}
                      stroke={1.8}
                    />
                  </div>

                  <span className="flex-1">{label}</span>

                  {isActive && (
                    <IconChevronRight
                      size={16}
                      stroke={1.8}
                      className="text-cyan-300"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Product information */}
        <div className="mb-5 rounded-2xl border border-white/10 bg-white/[0.05] p-4">
          <div className="flex items-center gap-2">
            <IconSparkles size={16} stroke={1.8} className="text-cyan-300" />

            <p className="text-xs font-semibold text-white">
              Brochure intelligence
            </p>
          </div>

          <p className="mt-2 text-[10px] leading-5 text-slate-400">
            Explore vehicle information through your indexed Hyundai brochures.
          </p>

          <div className="mt-3 flex items-center gap-1.5 text-[10px] font-medium text-emerald-300">
            <IconShieldCheck size={13} stroke={1.8} />
            Source-based information
          </div>
        </div>

        {/* User profile */}
        <div className="border-t border-white/10 pt-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-300 to-cyan-500 text-sm font-bold text-navy-950">
              {initials}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">
                {user.name}
              </p>

              <p className="mt-1 truncate text-[10px] text-slate-400">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="mt-4 flex w-full items-center gap-3 rounded-xl border border-white/10 px-3 py-2.5 text-xs font-medium text-slate-400 transition hover:border-red-400/20 hover:bg-red-400/10 hover:text-red-300"
          >
            <IconLogout size={17} stroke={1.8} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">

        {/* Application header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-navy-900 transition hover:bg-slate-50 lg:hidden"
            >
              <IconMenu2 size={20} stroke={1.8} />
            </button>

            <div>
              <p className="text-xs font-bold text-navy-950 sm:text-sm">
                Hyundai AI Assistant
              </p>

              <p className="hidden text-[10px] text-slate-400 sm:block">
                Your automotive intelligence workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

              <span className="text-[10px] font-semibold text-emerald-700">
                WORKSPACE ACTIVE
              </span>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-xs font-bold text-white">
              {initials}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className="mx-4 border-t border-slate-200 py-4 sm:mx-6 lg:mx-8">
          <p className="text-center text-[10px] text-slate-400">
            Hyundai AI Assistant · Brochure-powered automotive intelligence
          </p>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />

      <Route element={<Shell />}>
        <Route index element={<Dashboard />} />
        <Route path="documents" element={<Documents />} />
        <Route path="chat" element={<Chat />} />
        <Route path="compare" element={<Compare />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
