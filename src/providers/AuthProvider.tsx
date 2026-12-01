import { ensureSession } from "@/lib/account";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AppState } from "react-native";

const AuthContext = createContext<User | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    ensureSession();

    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") ensureSession();
    });

    return () => {
      subscription.unsubscribe();
      appState.remove();
    };
  }, []);

  return <AuthContext.Provider value={user}>{children}</AuthContext.Provider>;
}

export function useUser(): User | null {
  return useContext(AuthContext);
}

export function useUserId(): string | null {
  return useUser()?.id ?? null;
}
