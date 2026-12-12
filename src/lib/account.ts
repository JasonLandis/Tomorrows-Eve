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
const NATIVE_REDIRECT_URL = "tomorrowseve://settings";

let signingIn: Promise<void> | null = null;

export function ensureSession(): Promise<void> {
  signingIn ??= (async () => {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (data.session) return;

      // If an error occurred and it is retryable, return to prevent another anonymous account from being created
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

// Signs out the user and immediately creates an anonymous account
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

  // Apple gets the SHA-256 hash and embeds it in the signed ID token; Supabase gets the raw value
  // later, hashes it itself, and checks that the two match.
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);

  // Show the native Sign in with Apple sheet.
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashedNonce,
    });
  } catch (e) {
    // The user dismissed the sheet: use a dedicated error so the UI can ignore it instead of showing a failure.
    if ((e as { code?: string }).code === "ERR_REQUEST_CANCELED") throw new AccountCanceledError();
    throw e;
  }
  // The identity token (a JWT signed by Apple) is what proves the user's identity to Supabase.
  if (!credential.identityToken) throw new AccountError("Apple didn't return an identity token.");

  // Same credentials for both modes: Apple's token plus the raw nonce for Supabase to verify.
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
  // Where the provider sends the user back when they're done. On web that's this site's
  // /settings page; on native it's the app's custom-scheme deep link.
  const redirectTo =
    process.env.EXPO_OS === "web" ? Linking.createURL("settings") : NATIVE_REDIRECT_URL;

  const options = { redirectTo, skipBrowserRedirect: true };
  const { data, error } =
    mode === "link"
      ? await supabase.auth.linkIdentity({ provider, options })
      : await supabase.auth.signInWithOAuth({ provider, options });
  if (error) throw new AccountError(error.message, error.code);
  if (!data.url) throw new AccountError("Couldn't start sign-in.");

  // Open the sign-in page in an in-app browser session (a popup on web). It resolves once the
  // browser navigates to redirectTo, or when the user closes it.
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

  // Anything other than "success" means the user closed or dismissed the browser.
  if (result.type !== "success") throw new AccountCanceledError();

  // The redirect URL carries either an error or a one-time authorization code.
  const params = parseUrlParams(result.url);
  if (params.error || params.error_description) {
    throw new AccountError(
      params.error_description || params.error,
      params.error_code || params.error
    );
  }
  if (!params.code) throw new AccountError("Sign-in didn't complete. Please try again.");

  // Trade the code (plus the stored code verifier) for a session. This is the step that actually signs in
  // or finishes the link; onAuthStateChange in AuthProvider then picks up the new session.
  const exchange = await supabase.auth.exchangeCodeForSession(params.code);
  if (exchange.error) throw new AccountError(exchange.error.message, exchange.error.code);
}

// Collects the key/value pairs from both the query string (?a=1) and the fragment (#b=2) of a URL.
// Supabase may put results in either part, so both are read into one object.
function parseUrlParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  // Everything after the first "?" or "#": the query and/or the fragment.
  for (const part of url.split(/[?#]/).slice(1)) {
    for (const pair of part.split("&")) {
      // A key with no "=" gets an empty value.
      const [key, value = ""] = pair.split("=");
      // Decode percent-escapes and treat "+" as a space, as in form-encoded URLs.
      if (key) params[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, " "));
    }
  }
  return params;
}
