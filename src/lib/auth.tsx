import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { supabase } from "./supabase";

const AuthContext = createContext<string | null>(null);

let signingIn: Promise<void> | null = null;

function ensureSession(): Promise<void> {
  signingIn ??= (async () => {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (data.session) return;
      if (error && isAuthRetryableFetchError(error)) {
        console.warn("Couldn't restore session:", error.message);
        return;
      }
      const signIn = await supabase.auth.signInAnonymously();
      if (signIn.error) console.warn("Anonymous sign-in failed:", signIn.error.message);
    } finally {
      signingIn = null;
    }
  })();
  return signingIn;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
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

  return <AuthContext.Provider value={userId}>{children}</AuthContext.Provider>;
}

export function useUserId(): string | null {
  return useContext(AuthContext);
}
