import { useSettings } from "@/lib/settings";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";

export default function Settings() {
  const { allowSameDayEdits, setAllowSameDayEdits } = useSettings();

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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 16 },
  rowText: { flex: 1, gap: 4 },
  label: { fontSize: 17 },
  hint: { fontSize: 13, color: "#888" },
});
