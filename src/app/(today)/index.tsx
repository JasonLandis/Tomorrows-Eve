import { ReflectionModal, type Reflection } from "@/components/ReflectionModal";
import { useUserId } from "@/lib/auth";
import { getEntries, saveReflection, type Entry } from "@/lib/entries";
import { useSettings } from "@/lib/settings";
import { addDays, formatDay, getAppDay, isHourInWindow, useNow } from "@/lib/time";
import { createThemedStyles, useAppTheme } from "@/theme";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Index() {
  const { dayEndHour } = useSettings();
  const now = useNow();
  const day = getAppDay(now, dayEndHour);

  return <TodayScreen key={day} day={day} currentHour={now.getHours()} />;
}

type TodayScreenProps = {
  day: string;
  currentHour: number;
};

function TodayScreen({ day, currentHour }: TodayScreenProps) {
  const { reflectionStartHour, dayEndHour } = useSettings();
  const isReflectionTime = isHourInWindow(currentHour, reflectionStartHour, dayEndHour);
  const [isReflecting, setIsReflecting] = useState(false);

  const userId = useUserId();
  
  const tomorrow = addDays(day, 1);
  const [today, setToday] = useState<Entry | null>(null);
  const [next, setNext] = useState<Entry | null>(null);

  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const styles = useStyles();
  const { colors } = useAppTheme();

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    getEntries([day, tomorrow])
      .then((entries) => {
        if (cancelled) return;
        setToday(entries.find((e) => e.day === day) ?? null);
        setNext(entries.find((e) => e.day === tomorrow) ?? null);
        setLoadError(null);
        setLoaded(true);
      })
      .catch((error: Error) => {
        if (!cancelled) setLoadError(error.message);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, day, tomorrow]);

  const message = today?.message ?? "";
  const reflection: Reflection | null =
    today?.satisfied == null
      ? null
      : {
          satisfied: today.satisfied,
          reflectionMessage: today.reflection ?? "",
          messageForTomorrow: next?.message ?? "",
        };

  async function handleSave(value: Reflection) {
    if (!userId) throw new Error("Not signed in yet. Try again in a moment.");
    await saveReflection(userId, day, tomorrow, value);
    setToday((prev) => ({
      day,
      message: prev?.message ?? null,
      satisfied: value.satisfied,
      reflection: value.reflectionMessage || null,
    }));
    setNext((prev) => ({
      day: tomorrow,
      message: value.messageForTomorrow,
      satisfied: prev?.satisfied ?? null,
      reflection: prev?.reflection ?? null,
    }));
    setIsReflecting(false);
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.messageSection}>
          <Text style={styles.date}>{formatDay(day)}</Text>
          {loadError ? (
            <Text style={styles.error}>Couldn&apos;t load today: {loadError}</Text>
          ) : !loaded ? (
            <ActivityIndicator color={colors.textMuted} />
          ) : (
            <Text style={[styles.message, message === "" && styles.noMessage]}>
              {message === "" ? "No message set for today" : message}
            </Text>
          )}
        </View>

        {reflection && (
          <View style={styles.reflection}>
            <Text style={styles.reflectionAnswer}>
              {reflection.satisfied ? "✅ Satisfied" : "❌ Not satisfied"}
            </Text>
            {reflection.reflectionMessage !== "" && (
              <Text style={styles.reflectionMessage}>{reflection.reflectionMessage}</Text>
            )}
            <Text style={styles.reflectionMessage}>{reflection.messageForTomorrow}</Text>
          </View>
        )}
      </ScrollView>

      {isReflectionTime && loaded && (
        <SafeAreaView edges={["bottom"]} style={styles.footer}>
          <Pressable
            onPress={() => setIsReflecting(true)}
            accessibilityRole="button"
            style={styles.reflectButton}
          >
            <Text style={styles.reflectButtonText}>
              {reflection ? "Edit reflection" : "Start reflection"}
            </Text>
          </Pressable>
        </SafeAreaView>
      )}

      <ReflectionModal
        visible={isReflecting}
        initial={reflection}
        onSave={handleSave}
        onClose={() => setIsReflecting(false)}
      />
    </View>
  );
}

const useStyles = createThemedStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.colors.background },
  content: {
    gap: t.spacing.xxl,
    paddingHorizontal: t.spacing.xl,
    paddingTop: t.spacing.xxl,
    paddingBottom: t.spacing.xl,
  },
  messageSection: { alignItems: "center", gap: t.spacing.lg },
  date: { fontSize: t.fontSize.subhead, color: t.colors.textMuted, textTransform: "uppercase" },
  message: {
    fontSize: t.fontSize.largeTitle,
    fontWeight: "600",
    textAlign: "center",
    color: t.colors.text,
  },
  noMessage: { opacity: 0.4, fontStyle: "italic" },
  error: { fontSize: t.fontSize.body, color: t.colors.danger, textAlign: "center" },
  footer: {
    paddingHorizontal: t.spacing.xl,
    paddingVertical: t.spacing.md,
    backgroundColor: t.colors.background,
  },
  reflection: { gap: t.spacing.sm, alignItems: "center" },
  reflectionAnswer: { fontSize: t.fontSize.body, fontWeight: "600", color: t.colors.text },
  reflectionMessage: { fontSize: t.fontSize.body, color: t.colors.textSecondary },
  reflectButton: {
    paddingVertical: 14,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.primary,
    alignItems: "center",
  },
  reflectButtonText: { fontSize: t.fontSize.body, fontWeight: "600", color: t.colors.onPrimary },
}));
