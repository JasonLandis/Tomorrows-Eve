import { useUserId } from "@/lib/auth";
import { listEntries, type Entry } from "@/lib/entries";
import { useSettings } from "@/lib/settings";
import { getAppDay, useNow } from "@/lib/time";
import { Link, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";

export default function History() {
  const userId = useUserId();
  const { dayEndHour } = useSettings();
  const today = getAppDay(useNow(), dayEndHour);

  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      let cancelled = false;
      listEntries(today)
        .then((data) => {
          if (cancelled) return;
          setEntries(data);
          setError(null);
        })
        .catch((e: Error) => {
          if (!cancelled) setError(e.message);
        });
      return () => {
        cancelled = true;
      };
    }, [userId, today])
  );

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Couldn&apos;t load history: {error}</Text>
      </View>
    );
  }

  if (!entries) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <FlatList
      data={entries}
      keyExtractor={(item) => item.day}
      contentContainerStyle={styles.list}
      contentInsetAdjustmentBehavior="automatic"
      ListEmptyComponent={<Text style={styles.empty}>No entries yet</Text>}
      renderItem={({ item }) => (
        <Link href={{ pathname: "/history/[day]", params: { day: item.day } }} asChild>
          <Pressable style={styles.row}>
            <Text style={styles.day}>{item.day}</Text>
            <Text>
              {item.satisfied === null ? "⏳" : item.satisfied ? "✅" : "❌"}{" "}
              {item.message || "No message"}
            </Text>
          </Pressable>
        </Link>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  list: { padding: 16, gap: 12 },
  row: { padding: 16, borderRadius: 12, backgroundColor: "#f2f2f2", gap: 4 },
  day: { fontSize: 12, color: "#888" },
  empty: { textAlign: "center", color: "#888", marginTop: 32 },
  error: { fontSize: 16, color: "#c0392b", textAlign: "center" },
});
