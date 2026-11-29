import type { SignInWithIdTokenCredentials } from "@supabase/supabase-js";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { supabase } from "./supabase";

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
  const redirectTo = Linking.createURL("settings");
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
