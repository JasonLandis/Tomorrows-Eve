import { ReflectionModal, type Reflection } from "@/components/ReflectionModal";
import { useSettings } from "@/lib/settings";
import { formatDay, getAppDay, isHourInWindow, useNow } from "@/lib/time";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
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

  const message: string = "Write the first chapter.";

  const [reflection, setReflection] = useState<Reflection | null>(null);
  const [isReflecting, setIsReflecting] = useState(false);

  function saveReflection(value: Reflection) {
    setReflection(value);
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
          <Text style={[styles.message, message === "" && styles.noMessage]}>{message === "" ? "No message set for today" : message}</Text>
        </View>
  
        {reflection && (
          <View style={styles.reflection}>
            <Text style={styles.reflectionAnswer}>
              {reflection.satisfied ? "✅ Satisfied" : "❌ Not satisfied"}
            </Text>
            {reflection.reflectionMessage !== "" && (
              <Text style={styles.reflectionMessage}>{reflection.reflectionMessage}</Text>
            )}
            <Text style={styles.reflectionMessage}>
              {reflection.messageForTomorrow}
            </Text>
          </View>
        )}
      </ScrollView>

      {isReflectionTime && (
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
        onSave={saveReflection}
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
  noMessage: { opacity: 0.4, fontStyle: 'italic' },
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
