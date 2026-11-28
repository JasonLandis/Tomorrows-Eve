import { Stack, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text } from "react-native";

const ENTRIES = [ // TODO: This will need to be pulled from supabase
  { day: "2026-11-27", message: "Finish the auth setup", satisfied: true },
  { day: "2026-11-26", message: "Go for a run", satisfied: false },
  { day: "2026-11-25", message: "Read 30 pages", satisfied: true },
];

export default function EntryDetail() {
  const { day } = useLocalSearchParams<{ day: string }>();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen options={{ title: day }} />
      <Text style={styles.text}>{ENTRIES.find((e) => e.day === day)!.message}</Text>
      <Text style={styles.text}>{ENTRIES.find((e) => e.day === day)!.satisfied ? 'Satisfied' : ''}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  text: { fontSize: 18 },
});
