import { useUserId } from "@/lib/auth";
import { listEntries, type Entry } from "@/lib/entries";
import { useSettings } from "@/lib/settings";
import { getAppDay, useNow } from "@/lib/time";
import { createThemedStyles, useAppTheme } from "@/theme";
import { Link, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";

export default function History() {
  const userId = useUserId();
  
  const { dayEndHour } = useSettings();
  const today = getAppDay(useNow(), dayEndHour);

  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const styles = useStyles();
  const { colors } = useAppTheme();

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
        <ActivityIndicator color={colors.textMuted} />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      data={entries}
      keyExtractor={(item) => item.day}
      contentContainerStyle={styles.list}
      contentInsetAdjustmentBehavior="automatic"
      ListEmptyComponent={<Text style={styles.empty}>No entries yet</Text>}
      renderItem={({ item }) => (
        <Link href={{ pathname: "/history/[day]", params: { day: item.day } }} asChild>
          <Pressable style={styles.row}>
            <Text style={styles.day}>{item.day}</Text>
            <Text style={styles.rowText}>
              {item.satisfied === null ? "⏳" : item.satisfied ? "✅" : "❌"}{" "}
              {item.message || "No message"}
            </Text>
          </Pressable>
        </Link>
      )}
    />
  );
}

const useStyles = createThemedStyles((t) => ({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: t.spacing.xl,
    backgroundColor: t.colors.background,
  },
  screen: { flex: 1, backgroundColor: t.colors.background },
  list: { padding: t.spacing.lg, gap: t.spacing.md },
  row: {
    padding: t.spacing.lg,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.surface,
    gap: t.spacing.xs,
  },
  day: { fontSize: t.fontSize.caption, color: t.colors.textMuted },
  rowText: { color: t.colors.text },
  empty: { textAlign: "center", color: t.colors.textMuted, marginTop: t.spacing.xxl },
  error: { fontSize: t.fontSize.body, color: t.colors.danger, textAlign: "center" },
}));
