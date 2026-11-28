import { useSettings } from "@/lib/settings";
import { formatHour } from "@/lib/time";
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";

const RESET_TITLE = "Reset settings?";
const RESET_MESSAGE = "All settings will go back to their default values.";

function confirmReset(onConfirm: () => void) {
  if (process.env.EXPO_OS === "web") {
    if (window.confirm(`${RESET_TITLE}\n\n${RESET_MESSAGE}`)) onConfirm();
    return;
  }
  Alert.alert(RESET_TITLE, RESET_MESSAGE, [
    { text: "Cancel", style: "cancel" },
    { text: "Reset", style: "destructive", onPress: onConfirm },
  ]);
}

export default function Settings() {
  const {
    allowSameDayEdits,
    setAllowSameDayEdits,
    reflectionStartHour,
    setReflectionStartHour,
    reflectionEndHour,
    setReflectionEndHour,
    resetToDefaults,
  } = useSettings();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.label}>Edit messages on the day</Text>
          <Text style={styles.hint}>
            Allow changing today&apos;s message after the day has started.
          </Text>
        </View>
        <Switch
          value={allowSameDayEdits}
          onValueChange={setAllowSameDayEdits}
          accessibilityLabel="Edit messages on the day"
        />
      </View>

      <View style={styles.section}>
        <View style={styles.rowText}>
          <Text style={styles.label}>Reflection window</Text>
          <Text style={styles.hint}>
            The Start reflection button shows during these hours.
          </Text>
        </View>
        <HourStepper label="Starts" hour={reflectionStartHour} onChange={setReflectionStartHour} />
        <HourStepper label="Ends" hour={reflectionEndHour} onChange={setReflectionEndHour} />
      </View>

      <Pressable
        onPress={() => confirmReset(resetToDefaults)}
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
};

function HourStepper({ label, hour, onChange }: HourStepperProps) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, styles.rowText]}>{label}</Text>
      <Pressable
        onPress={() => onChange((hour + 23) % 24)}
        accessibilityRole="button"
        accessibilityLabel={`${label} one hour earlier`}
        hitSlop={8}
        style={styles.stepButton}
      >
        <Text style={styles.stepButtonText}>-</Text>
      </Pressable>
      <Text style={styles.hourText}>{formatHour(hour)}</Text>
      <Pressable
        onPress={() => onChange((hour + 1) % 24)}
        accessibilityRole="button"
        accessibilityLabel={`${label} one hour later`}
        hitSlop={8}
        style={styles.stepButton}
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
  hourText: { width: 84, fontSize: 17, textAlign: "center" },
  resetButton: { alignSelf: "center", paddingVertical: 8 },
  resetButtonText: { fontSize: 16, color: "#d33" },
});
