import { MAX_DAY_END_HOUR, useSettings } from "@/lib/settings";
import { formatHour } from "@/lib/time";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

function confirmReset(title: string, message: string, onConfirm: () => void) {
  if (process.env.EXPO_OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: "Reset", style: "destructive", onPress: onConfirm },
  ]);
}

export default function Settings() {
  const {
    reflectionStartHour,
    setReflectionStartHour,
    dayEndHour,
    setDayEndHour,
    resetToDefaults,
  } = useSettings();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={styles.section}>
        <View style={styles.rowText}>
          <Text style={styles.label}>Reflection</Text>
          <Text style={styles.hint}>
            The Start reflection button shows from this time until your day ends
            ({formatHour(dayEndHour)}).
          </Text>
        </View>
        <HourStepper 
          label="Shows at" 
          hour={reflectionStartHour} 
          onChange={setReflectionStartHour}
        />
      </View>

      <View style={styles.section}>
        <View style={styles.rowText}>
          <Text style={styles.label}>End of day</Text>
          <Text style={styles.hint}>
            Until this time, you&apos;ll still see the previous day&apos;s message.
          </Text>
        </View>
        <HourStepper
          label="Day ends at"
          hour={dayEndHour}
          onChange={setDayEndHour}
          min={0}
          max={MAX_DAY_END_HOUR}
        />
      </View>

      <Pressable
        onPress={() => confirmReset("Reset settings?", "All settings will go back to their default values.", resetToDefaults)}
        accessibilityRole="button"
        hitSlop={8}
        style={styles.resetButton}
      >
        <Text style={styles.resetButtonText}>Reset to defaults</Text>
      </Pressable>
    </ScrollView>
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

  return (
    <View style={styles.row}>
      <Text style={[styles.label, styles.rowText]}>{label}</Text>
      <Pressable
        onPress={() => onChange((hour + 23) % 24)}
        disabled={!canGoEarlier}
        accessibilityRole="button"
        accessibilityLabel={`${label} one hour earlier`}
        hitSlop={8}
        style={[styles.stepButton, !canGoEarlier && styles.disabled]}
      >
        <Text style={styles.stepButtonText}>-</Text>
      </Pressable>
      <Text style={styles.hourText}>{formatHour(hour)}</Text>
      <Pressable
        onPress={() => onChange((hour + 1) % 24)}
        disabled={!canGoLater}
        accessibilityRole="button"
        accessibilityLabel={`${label} one hour later`}
        hitSlop={8}
        style={[styles.stepButton, !canGoLater && styles.disabled]}
      >
        <Text style={styles.stepButtonText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    gap: 32,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  section: { gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 16 },
  rowText: { flex: 1, gap: 4 },
  label: { fontSize: 17 },
  hint: { fontSize: 13, color: "#888" },
  stepButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#ccc",
    alignItems: "center",
    justifyContent: "center",
  },
  stepButtonText: { fontSize: 20, color: "#2f6fde" },
  disabled: { opacity: 0.3 },
  hourText: { width: 84, fontSize: 17, textAlign: "center" },
  resetButton: { alignSelf: "center", paddingVertical: 8 },
  resetButtonText: { fontSize: 16, color: "#d33" },
});
