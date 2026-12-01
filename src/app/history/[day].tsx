import { useUserId } from "@/providers/AuthProvider";
import { getEntry, type Entry } from "@/lib/entries";
import { formatLongDate } from "@/lib/dates";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { createThemedStyles, useAppTheme } from "@/hooks/useAppTheme";
import { ActivityIndicator, ScrollView, Text } from "react-native";

export default function EntryDetail() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const userId = useUserId();

  const [entry, setEntry] = useState<Entry | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const styles = useStyles();
  const { colors } = useAppTheme();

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
      <Stack.Screen options={{ title: day ? formatLongDate(day) : "" }} />
      {error ? (
        <Text style={styles.error}>Couldn&apos;t load entry: {error}</Text>
      ) : entry === undefined ? (
        <ActivityIndicator color={colors.textMuted} />
      ) : entry === null ? (
        <Text style={styles.muted}>No entry for this day</Text>
      ) : (
        <>
          <Text style={[styles.message, !entry.message && styles.noMessage]}>
            {entry.message || "No message"}
          </Text>
          {entry.satisfied === null ? (
            <Text style={styles.muted}>Not reflected on</Text>
          ) : (
            <Text
              style={[
                styles.status,
                entry.satisfied ? styles.statusSatisfied : styles.statusUnsatisfied,
              ]}
            >
              {entry.satisfied ? "Satisfied" : "Not satisfied"}
            </Text>
          )}
          {entry.reflection ? <Text style={styles.reflection}>{entry.reflection}</Text> : null}
        </>
      )}
    </ScrollView>
  );
}

const useStyles = createThemedStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.colors.background },
  content: {
    ...t.readableWidth,
    alignItems: "center",
    gap: t.spacing.lg,
    paddingHorizontal: t.spacing.xl,
    paddingTop: t.spacing.xxl,
  },
  message: { fontSize: 22, fontWeight: "600", textAlign: "center", color: t.colors.text },
  noMessage: { opacity: 0.4, fontStyle: "italic" },
  status: {
    fontSize: t.fontSize.body,
    fontWeight: "600",
    paddingVertical: t.spacing.xs,
    paddingHorizontal: t.spacing.md,
    borderWidth: 2,
    borderRadius: t.radius.full,
    overflow: "hidden",
  },
  statusSatisfied: { color: t.colors.primary, borderColor: t.colors.primary },
  statusUnsatisfied: { color: t.colors.danger, borderColor: t.colors.danger },
  reflection: { fontSize: t.fontSize.body, color: t.colors.textSecondary, textAlign: "center" },
  muted: { fontSize: t.fontSize.body, color: t.colors.textMuted },
  error: { fontSize: t.fontSize.body, color: t.colors.danger, textAlign: "center" },
}));
