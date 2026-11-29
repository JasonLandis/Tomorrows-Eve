import { useUserId } from "@/lib/auth";
import { getEntry, type Entry } from "@/lib/entries";
import { formatDay } from "@/lib/time";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text } from "react-native";

export default function EntryDetail() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const userId = useUserId();

  const [entry, setEntry] = useState<Entry | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !day) return;
    let cancelled = false;
    getEntry(day)
      .then((data) => {
        if (!cancelled) setEntry(data);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, day]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen options={{ title: day ? formatDay(day) : "" }} />
      {error ? (
        <Text style={styles.error}>Couldn&apos;t load entry: {error}</Text>
      ) : entry === undefined ? (
        <ActivityIndicator />
      ) : entry === null ? (
        <Text style={styles.muted}>No entry for this day</Text>
      ) : (
        <>
          <Text style={styles.message}>{entry.message || "No message"}</Text>
          <Text style={styles.text}>
            {entry.satisfied === null
              ? "Not reflected on"
              : entry.satisfied
                ? "✅ Satisfied"
                : "❌ Not satisfied"}
          </Text>
          {entry.reflection ? <Text style={styles.reflection}>{entry.reflection}</Text> : null}
        </>
      )}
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
  message: { fontSize: 22, fontWeight: "600", textAlign: "center" },
  text: { fontSize: 18 },
  reflection: { fontSize: 16, color: "#555", textAlign: "center" },
  muted: { fontSize: 16, color: "#888" },
  error: { fontSize: 16, color: "#c0392b", textAlign: "center" },
});
