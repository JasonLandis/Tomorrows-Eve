import {
  isAuthRetryableFetchError,
  type SignInWithIdTokenCredentials,
} from "@supabase/supabase-js";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { supabase } from "./supabase";

// Must match `scheme` in app.json and be allowed by `tomorrowseve://**` in Supabase's Redirect URLs.
// Not Linking.createURL: in development builds that inserts the dev server's address,
// producing a URL Supabase can't parse, so it falls back to the Site URL.
const NATIVE_REDIRECT_URL = "tomorrowseve://settings";

let signingIn: Promise<void> | null = null;

export function ensureSession(): Promise<void> {
  signingIn ??= (async () => {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (data.session) return;

      // If an error occured and it is retryable, return to prevent another anonymous account from being created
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

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;
  await ensureSession();
}

export type AccountProvider = "apple" | "google";

export type AccountMode = "link" | "signIn";

export class AccountCanceledError extends Error {}

export class AccountError extends Error {
  constructor(
    message: string,
    readonly code?: string
  ) {
    super(message);
  }
}

export async function connectAccount(provider: AccountProvider, mode: AccountMode): Promise<void> {
  if (provider === "apple" && process.env.EXPO_OS === "ios") {
    await connectWithNativeApple(mode);
  } else {
    await connectInBrowser(provider, mode);
  }
}

async function connectWithNativeApple(mode: AccountMode) {
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);

  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashedNonce,
    });
  } catch (e) {
    if ((e as { code?: string }).code === "ERR_REQUEST_CANCELED") throw new AccountCanceledError();
    throw e;
  }
  if (!credential.identityToken) throw new AccountError("Apple didn't return an identity token.");

  const credentials: SignInWithIdTokenCredentials = {
    provider: "apple",
    token: credential.identityToken,
    nonce: rawNonce,
  };
  const { error } =
    mode === "link"
      ? await supabase.auth.linkIdentity(credentials)
      : await supabase.auth.signInWithIdToken(credentials);
  if (error) throw new AccountError(error.message, error.code);
}

async function connectInBrowser(provider: AccountProvider, mode: AccountMode) {
  const redirectTo =
    process.env.EXPO_OS === "web" ? Linking.createURL("settings") : NATIVE_REDIRECT_URL;
  const options = { redirectTo, skipBrowserRedirect: true };
  const { data, error } =
    mode === "link"
      ? await supabase.auth.linkIdentity({ provider, options })
      : await supabase.auth.signInWithOAuth({ provider, options });
  if (error) throw new AccountError(error.message, error.code);
  if (!data.url) throw new AccountError("Couldn't start sign-in.");

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== "success") throw new AccountCanceledError();

  const params = parseUrlParams(result.url);
  if (params.error || params.error_description) {
    throw new AccountError(
      params.error_description || params.error,
      params.error_code || params.error
    );
  }
  if (!params.code) throw new AccountError("Sign-in didn't complete. Please try again.");

  const exchange = await supabase.auth.exchangeCodeForSession(params.code);
  if (exchange.error) throw new AccountError(exchange.error.message, exchange.error.code);
}

function parseUrlParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  for (const part of url.split(/[?#]/).slice(1)) {
    for (const pair of part.split("&")) {
      const [key, value = ""] = pair.split("=");
      if (key) params[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, " "));
    }
  }
  return params;
}
