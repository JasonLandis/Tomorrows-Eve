import { createThemedStyles, useAppTheme } from "@/hooks/useAppTheme";
import { confirmAction } from "@/lib/confirm";
import { formatHour } from "@/lib/dates";
import { hasReminderPermission, requestReminderPermission } from "@/lib/reminders";
import {
  MAX_REFLECTION_END_HOUR,
  useSettings,
  type AppearanceSetting,
} from "@/providers/SettingsProvider";
import { useEffect, useState } from "react";
import {
  AppState,
  Linking,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";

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

      <ReminderSetting />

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

  const [blocked, setBlocked] = useState(false); // True after the user tried to turn reminders on and permission was denied
  const [granted, setGranted] = useState<boolean | null>(null); // The OS permission as of the last check; null until the first check finishes

  // Re-check when the app returns to the foreground, since the user may have changed the permission in the system Settings app
  useEffect(() => {
    let cancelled = false;
    const check = () =>
      hasReminderPermission().then(
        (result) => {
          if (!cancelled) setGranted(result);
        },
        () => {}
      );
    check();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);

  async function toggle(enabled: boolean) {
    setBlocked(false);
    if (!enabled) {
      setReminderEnabled(false);
      return;
    }
    if (await requestReminderPermission()) {
      setGranted(true);
      setReminderEnabled(true);
    } else {
      setGranted(false);
      setBlocked(true);
    }
  }

  const showPermissionWarning = granted === false && (reminderEnabled || blocked);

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
      {showPermissionWarning && (
        <Pressable onPress={() => Linking.openSettings()} accessibilityRole="button">
          <Text style={styles.warning}>
            Notifications are turned off for this app. Tap here to open Settings and allow them.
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
