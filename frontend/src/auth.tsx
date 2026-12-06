import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, tokenStore } from "./api";

export interface User { id: number; name: string; email: string }
interface Ctx { user: User | null; loading: boolean; login: (e: string, p: string) => Promise<void>;
  register: (n: string, e: string, p: string) => Promise<void>; logout: () => void; setUser: (u: User) => void }
const AuthCtx = createContext<Ctx>(null!);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(!!tokenStore.get());
  useEffect(() => {
    if (!tokenStore.get()) return;
    api<User>("/auth/me").then(setUser).catch(() => tokenStore.clear()).finally(() => setLoading(false));
  }, []);
  const finish = (r: { token: string; user: User }) => { tokenStore.set(r.token); setUser(r.user); };
  return (
    <AuthCtx.Provider value={{ user, loading, setUser,
      login: async (email, password) => finish(await api("/auth/login", { body: { email, password } })),
      register: async (name, email, password) => finish(await api("/auth/register", { body: { name, email, password } })),
      logout: () => { tokenStore.clear(); setUser(null); } }}>
      {children}
    </AuthCtx.Provider>
  );
}
