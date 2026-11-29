import { ReflectionModal, type Reflection } from "@/components/ReflectionModal";
import { useUserId } from "@/lib/auth";
import { getEntries, saveReflection, type Entry } from "@/lib/entries";
import { useSettings } from "@/lib/settings";
import { addDays, formatDay, getAppDay, isHourInWindow, useNow } from "@/lib/time";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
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
            <ActivityIndicator />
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

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    gap: 32,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
  },
  messageSection: { alignItems: "center", gap: 16 },
  date: { fontSize: 14, color: "#888", textTransform: "uppercase" },
  message: { fontSize: 24, fontWeight: "600", textAlign: "center" },
  noMessage: { opacity: 0.4, fontStyle: "italic" },
  error: { fontSize: 16, color: "#c0392b", textAlign: "center" },
  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 12 },
  reflection: { gap: 8, alignItems: "center" },
  reflectionAnswer: { fontSize: 16, fontWeight: "600" },
  reflectionMessage: { fontSize: 16, color: "#555" },
  reflectButton: {
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#2f6fde",
    alignItems: "center",
  },
  reflectButtonText: { fontSize: 16, fontWeight: "600", color: "#fff" },
});
