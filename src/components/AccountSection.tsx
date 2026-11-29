import {
  AccountCanceledError,
  AccountError,
  connectAccount,
  type AccountMode,
  type AccountProvider,
} from "@/lib/account";
import { signOut, useUser } from "@/lib/auth";
import { confirmAction } from "@/lib/confirm";
import { createThemedStyles, useAppTheme } from "@/theme";
import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

const IS_IOS = process.env.EXPO_OS === "ios";

export function AccountSection() {
  const user = useUser();
  const styles = useStyles();
  const { colors, dark } = useAppTheme();

  const [mode, setMode] = useState<AccountMode>("link");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nativeAppleAvailable, setNativeAppleAvailable] = useState(false);

  useEffect(() => {
    if (!IS_IOS) return;
    AppleAuthentication.isAvailableAsync().then(setNativeAppleAvailable);
  }, []);

  if (!user) {
    return (
      <View style={styles.section}>
        <Text style={styles.label}>Account</Text>
        <ActivityIndicator color={colors.textMuted} />
      </View>
    );
  }

  async function connect(provider: AccountProvider) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await connectAccount(provider, mode);
      setMode("link");
    } catch (e) {
      if (e instanceof AccountCanceledError) return;
      if (e instanceof AccountError && e.code === "identity_already_exists") {
        setError("That account already exists. Use Sign in instead.");
      } else {
        setError((e as Error).message);
      }
    } finally {
      setBusy(false);
    }
  }

  function handleSignOut() {
    confirmAction(
      "Sign out?",
      "Your entries are saved to your account. Sign in again to see them.",
      "Sign out",
      async () => {
        setBusy(true);
        setError(null);
        try {
          await signOut();
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }
    );
  }

  if (!user.is_anonymous) {
    return (
      <View style={styles.section}>
        <View style={styles.text}>
          <Text style={styles.label}>Account</Text>
          <Text style={styles.hint}>Signed in as {user.email ?? "your account"}</Text>
        </View>
        <Pressable
          onPress={handleSignOut}
          disabled={busy}
          accessibilityRole="button"
          style={[styles.button, busy && styles.disabled]}
        >
          <Text style={styles.buttonText}>Sign out</Text>
        </Pressable>
        {error && <Text style={styles.error}>{error}</Text>}
      </View>
    );
  }

  const creating = mode === "link";

  return (
    <View style={styles.section}>
      <View style={styles.text}>
        <Text style={styles.label}>{creating ? "Create an account" : "Sign in"}</Text>
        <Text style={styles.hint}>
          {creating
            ? "Your entries are tied to this device. Create an account to keep them if you switch phones or reinstall the app."
            : "Signing in switches to your existing account. Entries made on this device without an account won't carry over."}
        </Text>
      </View>

      {IS_IOS ? (
        nativeAppleAvailable && (
          <AppleAuthentication.AppleAuthenticationButton
            key={mode}
            buttonType={
              creating
                ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP
                : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
            }
            buttonStyle={
              dark
                ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
            }
            cornerRadius={12}
            onPress={() => connect("apple")}
            style={[styles.appleButton, busy && styles.disabled]}
          />
        )
      ) : (
        <Pressable
          onPress={() => connect("apple")}
          disabled={busy}
          accessibilityRole="button"
          style={[styles.button, styles.appleFallback, busy && styles.disabled]}
        >
          <Text style={[styles.buttonText, styles.appleFallbackText]}>Continue with Apple</Text>
        </Pressable>
      )}

      <Pressable
        onPress={() => connect("google")}
        disabled={busy}
        accessibilityRole="button"
        style={[styles.button, busy && styles.disabled]}
      >
        <Text style={styles.buttonText}>Continue with Google</Text>
      </Pressable>

      {busy && <ActivityIndicator color={colors.textMuted} />}
      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable
        onPress={() => {
          setMode(creating ? "signIn" : "link");
          setError(null);
        }}
        disabled={busy}
        accessibilityRole="button"
        hitSlop={8}
        style={styles.switchMode}
      >
        <Text style={styles.switchModeText}>
          {creating ? "Already have an account? Sign in" : "New here? Create an account"}
        </Text>
      </Pressable>
    </View>
  );
}

const useStyles = createThemedStyles((t) => ({
  section: { gap: t.spacing.md },
  text: { gap: t.spacing.xs },
  label: { fontSize: t.fontSize.headline, color: t.colors.text },
  hint: { fontSize: t.fontSize.footnote, color: t.colors.textMuted },
  button: {
    height: 44,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontSize: t.fontSize.body, fontWeight: "600", color: t.colors.text },
  appleButton: { width: "100%", height: 44 },
  appleFallback: {
    backgroundColor: t.dark ? "#ffffff" : "#000000",
    borderColor: t.dark ? "#ffffff" : "#000000",
  },
  appleFallbackText: { color: t.dark ? "#000000" : "#ffffff" },
  disabled: { opacity: 0.5 },
  error: { fontSize: t.fontSize.footnote, color: t.colors.danger },
  switchMode: { alignSelf: "center", paddingVertical: t.spacing.xs },
  switchModeText: { fontSize: t.fontSize.subhead, color: t.colors.primary },
}));
