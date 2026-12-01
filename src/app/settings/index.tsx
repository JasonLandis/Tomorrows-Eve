import { createThemedStyles, useAppTheme } from "@/hooks/useAppTheme";
import {
  AccountCanceledError,
  AccountError,
  connectAccount,
  signOut,
  type AccountMode,
  type AccountProvider,
} from "@/lib/account";
import { confirmAction } from "@/lib/confirm";
import { formatHour } from "@/lib/dates";
import { REMINDERS_SUPPORTED, requestReminderPermission } from "@/lib/reminders";
import { useUser } from "@/providers/AuthProvider";
import {
  MAX_REFLECTION_END_HOUR,
  useSettings,
  type AppearanceSetting,
} from "@/providers/SettingsProvider";
import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";

// Sign in with Apple is offered only on iOS, via the native sheet. Android and web would need
// Apple's web sign-in (a Services ID and a client secret that expires every 6 months), which
// isn't set up, so they offer Google only.
const IS_IOS = process.env.EXPO_OS === "ios";

const APPEARANCE_OPTIONS: { value: AppearanceSetting; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export default function Settings() {
  const {
    appearance,
    setAppearance,
    reflectionStartHour,
    setReflectionStartHour,
    reflectionEndHour,
    setReflectionEndHour,
    resetToDefaults,
  } = useSettings();
  const styles = useStyles();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <AccountSection />

      <View style={styles.section}>
        <Text style={styles.label}>Appearance</Text>
        <View style={styles.segmented} accessibilityRole="radiogroup">
          {APPEARANCE_OPTIONS.map(({ value, label }) => {
            const selected = appearance === value;
            return (
              <Pressable
                key={value}
                onPress={() => setAppearance(value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={[styles.segment, selected && styles.segmentSelected]}
              >
                <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.rowText}>
          <Text style={styles.label}>Reflection period</Text>
          <Text style={styles.hint}>
            The Start reflection button shows during this period. Your day ends when the period
            ends, so until then you&apos;ll still see the previous day&apos;s message.
          </Text>
        </View>
        <View style={styles.stepperPair}>
          <HourStepper
            label="Starts at"
            hour={reflectionStartHour}
            onChange={setReflectionStartHour}
          />
          <HourStepper
            label="Ends at"
            hour={reflectionEndHour}
            onChange={setReflectionEndHour}
            min={0}
            max={MAX_REFLECTION_END_HOUR}
          />
        </View>
      </View>

      {REMINDERS_SUPPORTED && <ReminderSetting />}

      <Pressable
        onPress={() =>
          confirmAction(
            "Reset settings?",
            "All settings will go back to their default values.",
            "Reset",
            resetToDefaults
          )
        }
        accessibilityRole="button"
        hitSlop={8}
        style={styles.resetButton}
      >
        <Text style={styles.resetButtonText}>Reset to defaults</Text>
      </Pressable>
    </ScrollView>
  );
}

function ReminderSetting() {
  const { reminderEnabled, setReminderEnabled, reflectionEndHour } = useSettings();
  const { colors } = useAppTheme();
  const styles = useStyles();
  const [blocked, setBlocked] = useState(false);

  async function toggle(enabled: boolean) {
    setBlocked(false);
    if (!enabled) {
      setReminderEnabled(false);
      return;
    }
    if (await requestReminderPermission()) {
      setReminderEnabled(true);
    } else {
      setBlocked(true);
    }
  }

  return (
    <View style={styles.section}>
      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.label}>Reflection reminder</Text>
          <Text style={styles.hint}>
            Get a notification at {formatHour((reflectionEndHour + 23) % 24)}, one hour before your
            reflection period ends, if you haven&apos;t reflected yet.
          </Text>
        </View>
        <Switch
          value={reminderEnabled}
          onValueChange={toggle}
          trackColor={{ true: colors.primary }}
          accessibilityLabel="Reflection reminder"
        />
      </View>
      {blocked && (
        <Pressable onPress={() => Linking.openSettings()} accessibilityRole="button">
          <Text style={styles.warning}>
            Notifications are turned off for this app. Tap to open Settings and allow them.
          </Text>
        </Pressable>
      )}
    </View>
  );
}

type HourStepperProps = {
  label: string;
  hour: number;
  onChange: (hour: number) => void;
  min?: number;
  max?: number;
};

function HourStepper({ label, hour, onChange, min, max }: HourStepperProps) {
  const hasLimits = min !== undefined && max !== undefined;
  const canGoEarlier = !hasLimits || hour > min;
  const canGoLater = !hasLimits || hour < max;
  const styles = useStyles();

  return (
    <View style={styles.stepper}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <View style={styles.stepperControls}>
        <Pressable
          onPress={() => onChange((hour + 23) % 24)}
          disabled={!canGoEarlier}
          accessibilityRole="button"
          accessibilityLabel={`${label} one hour earlier`}
          hitSlop={8}
          style={[styles.stepButton, !canGoEarlier && styles.disabled]}
        >
          <StepIcon type="minus" />
        </Pressable>
        <Text style={styles.hourText} numberOfLines={1} adjustsFontSizeToFit>
          {formatHour(hour)}
        </Text>
        <Pressable
          onPress={() => onChange((hour + 1) % 24)}
          disabled={!canGoLater}
          accessibilityRole="button"
          accessibilityLabel={`${label} one hour later`}
          hitSlop={8}
          style={[styles.stepButton, !canGoLater && styles.disabled]}
        >
          <StepIcon type="plus" />
        </Pressable>
      </View>
    </View>
  );
}

// Drawn with bars rather than "+"/"-" text, whose font metrics leave them off-center.
function StepIcon({ type }: { type: "plus" | "minus" }) {
  const styles = useStyles();
  return (
    <View style={styles.stepIcon}>
      <View style={styles.stepIconBar} />
      {type === "plus" && <View style={[styles.stepIconBar, styles.stepIconBarVertical]} />}
    </View>
  );
}

const useStyles = createThemedStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.colors.background },
  content: {
    ...t.readableWidth,
    gap: t.spacing.xxl,
    paddingHorizontal: t.spacing.xl,
    paddingTop: t.spacing.xxl,
  },
  section: { gap: t.spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: t.spacing.lg },
  rowText: { flex: 1, gap: t.spacing.xs },
  label: { fontSize: t.fontSize.headline, color: t.colors.text },
  hint: { fontSize: t.fontSize.footnote, color: t.colors.textMuted },
  warning: { fontSize: t.fontSize.footnote, color: t.colors.danger },
  stepButton: {
    width: 36,
    height: 36,
    borderRadius: t.radius.full,
    borderWidth: 1,
    borderColor: t.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  stepIcon: { width: 14, height: 14, alignItems: "center", justifyContent: "center" },
  stepIconBar: {
    position: "absolute",
    width: 14,
    height: 2,
    borderRadius: 1,
    backgroundColor: t.colors.primary,
  },
  stepIconBarVertical: { width: 2, height: 14 },
  disabled: { opacity: 0.3 },
  segmented: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: t.radius.md,
    overflow: "hidden",
  },
  segment: { flex: 1, alignItems: "center", paddingVertical: t.spacing.sm },
  segmentSelected: { backgroundColor: t.colors.primary },
  segmentText: { fontSize: t.fontSize.body, color: t.colors.text },
  segmentTextSelected: { color: t.colors.onPrimary, fontWeight: "600" },
  stepperPair: { flexDirection: "row", gap: t.spacing.lg },
  stepper: { flex: 1, gap: t.spacing.xs },
  stepperLabel: { fontSize: t.fontSize.subhead, color: t.colors.textMuted, textAlign: "center" },
  stepperControls: { flexDirection: "row", alignItems: "center", gap: t.spacing.sm },
  hourText: { flex: 1, fontSize: t.fontSize.headline, textAlign: "center", color: t.colors.text },
  resetButton: { alignSelf: "center", paddingVertical: t.spacing.sm },
  resetButtonText: { fontSize: t.fontSize.body, color: t.colors.danger },
}));

function AccountSection() {
  const user = useUser();
  const styles = useAccountStyles();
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

      {IS_IOS && nativeAppleAvailable && (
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

const useAccountStyles = createThemedStyles((t) => ({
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
  disabled: { opacity: 0.5 },
  error: { fontSize: t.fontSize.footnote, color: t.colors.danger },
  switchMode: { alignSelf: "center", paddingVertical: t.spacing.xs },
  switchModeText: { fontSize: t.fontSize.subhead, color: t.colors.primary },
}));
