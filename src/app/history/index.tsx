import { useUserId } from "@/providers/AuthProvider";
import { listEntries, type Entry } from "@/lib/entries";
import { useSettings } from "@/providers/SettingsProvider";
import { addDays, daysBetween, formatLongDate, getAppDay } from "@/lib/dates";
import { useNow } from "@/hooks/useNow";
import { createThemedStyles, useAppTheme } from "@/hooks/useAppTheme";
import { Link, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";

const PAGE_SIZE = 14;

export default function History() {
  const userId = useUserId();

  const { reflectionEndHour } = useSettings();
  const yesterday = addDays(getAppDay(useNow(), reflectionEndHour), -1);

  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const loadedCount = useRef(0);

  const styles = useStyles();
  const { colors } = useAppTheme();

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      let cancelled = false;
      const limit = Math.max(PAGE_SIZE, loadedCount.current);
      listEntries({ throughDay: yesterday, limit })
        .then((data) => {
          if (cancelled) return;
          loadedCount.current = data.length;
          setEntries(data);
          setHasMore(data.length === limit);
          setError(null);
        })
        .catch((e: Error) => {
          if (!cancelled) setError(e.message);
        });
      return () => {
        cancelled = true;
      };
    }, [userId, yesterday])
  );

  async function loadMore() {
    if (!entries || entries.length === 0 || !hasMore || loadingMore) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const data = await listEntries({
        throughDay: yesterday,
        beforeDay: entries[entries.length - 1].day,
        limit: PAGE_SIZE,
      });
      setEntries((prev) => {
        const next = [...(prev ?? []), ...data];
        loadedCount.current = next.length;
        return next;
      });
      setHasMore(data.length === PAGE_SIZE);
    } catch (e) {
      setLoadMoreError((e as Error).message);
    } finally {
      setLoadingMore(false);
    }
  }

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
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      ListEmptyComponent={<Text style={styles.empty}>No entries yet</Text>}
      ListFooterComponent={
        loadingMore ? (
          <ActivityIndicator color={colors.textMuted} />
        ) : loadMoreError ? (
          <Pressable onPress={loadMore} accessibilityRole="button">
            <Text style={styles.error}>Couldn&apos;t load more. Tap to retry.</Text>
          </Pressable>
        ) : undefined
      }
      renderItem={({ item, index }) => {
        const older = entries[index + 1];
        const missingDays = older ? daysBetween(older.day, item.day) - 1 : 0;
        return (
          <View style={styles.item}>
            <EntryRow item={item} />
            {missingDays > 0 && (
              <View style={styles.gap} accessible accessibilityLabel={gapLabel(missingDays)}>
                <View style={styles.gapLine} />
                <Text style={styles.gapText}>{gapLabel(missingDays)}</Text>
                <View style={styles.gapLine} />
              </View>
            )}
          </View>
        );
      }}
    />
  );
}

function gapLabel(missingDays: number): string {
  return missingDays === 1 ? "1 day without an entry" : `${missingDays} days without entries`;
}

function EntryRow({ item }: { item: Entry }) {
  const styles = useStyles();

  return (
    <Link href={{ pathname: "/history/[day]", params: { day: item.day } }} asChild>
      <Pressable
        style={StyleSheet.flatten([
          styles.row,
          item.satisfied === true && styles.rowSatisfied,
          item.satisfied === false && styles.rowUnsatisfied,
          item.satisfied === null && !!item.message && styles.rowNotReflected,
        ])}
        accessibilityLabel={`${formatLongDate(item.day)}. ${item.message || "No message"}. ${
          item.satisfied === null
            ? "Not reflected on"
            : item.satisfied
              ? "Satisfied"
              : "Not satisfied"
        }`}
      >
        <Text style={styles.day}>{formatLongDate(item.day)}</Text>
        <Text style={[styles.rowText, !item.message && styles.noMessage]}>
          {item.message || "No message"}
        </Text>
      </Pressable>
    </Link>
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
  list: { ...t.readableWidth, padding: t.spacing.lg, gap: t.spacing.md },
  row: {
    padding: t.spacing.lg,
    borderRadius: t.radius.md,
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: t.colors.surface,
    gap: t.spacing.xs,
  },
  rowSatisfied: { borderColor: t.colors.primary },
  rowUnsatisfied: { borderColor: t.colors.danger },
  rowNotReflected: { borderColor: t.colors.textMuted },
  day: { fontSize: t.fontSize.caption, color: t.colors.textMuted },
  rowText: { color: t.colors.text },
  noMessage: { opacity: 0.4, fontStyle: "italic" },
  item: { gap: t.spacing.md },
  gap: { flexDirection: "row", alignItems: "center", gap: t.spacing.sm },
  gapLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: t.colors.textMuted },
  gapText: { fontSize: t.fontSize.caption, color: t.colors.textMuted },
  empty: { textAlign: "center", color: t.colors.textMuted, marginTop: t.spacing.xxl },
  error: { fontSize: t.fontSize.body, color: t.colors.danger, textAlign: "center" },
}));
