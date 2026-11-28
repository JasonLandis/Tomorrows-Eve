import { ReflectionModal, type Reflection } from "@/components/ReflectionModal";
import { useSettings } from "@/lib/settings";
import { isHourInWindow, useCurrentHour } from "@/lib/time";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Index() {
  const { allowSameDayEdits, reflectionStartHour, reflectionEndHour } = useSettings();
  const currentHour = useCurrentHour();
  const isReflectionTime = isHourInWindow(currentHour, reflectionStartHour, reflectionEndHour);

  const [message, setMessage] = useState("Write the first chapter.");
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(message);

  const [reflection, setReflection] = useState<Reflection | null>(null);
  const [isReflecting, setIsReflecting] = useState(false);

  function startEditing() {
    setDraft(message);
    setIsEditing(true);
  }

  function save() {
    setMessage(draft.trim());
    setIsEditing(false);
  }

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
          {isEditing && allowSameDayEdits ? (
            <>
              <TextInput
                style={[styles.message, styles.input]}
                value={draft}
                onChangeText={setDraft}
                multiline
                autoFocus
                accessibilityLabel="Today's message"
              />
              <View style={styles.actions}>
                <Pressable onPress={() => setIsEditing(false)} hitSlop={8}>
                  <Text style={styles.secondaryAction}>Cancel</Text>
                </Pressable>
                <Pressable onPress={save} hitSlop={8}>
                  <Text style={styles.action}>Save</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Text style={[styles.message, message === '' && styles.noMessage]}>{message === '' ? 'No message set for today' : message}</Text>
              {allowSameDayEdits && (
                <Pressable onPress={startEditing} hitSlop={8}>
                  <Text style={styles.action}>Edit</Text>
                </Pressable>
              )}
            </>
          )}
        </View>
  
        {reflection && (
          <View style={styles.summary}>
            <Text style={styles.summaryAnswer}>
              {reflection.satisfied ? "✅ Satisfied" : "❌ Not satisfied"}
            </Text>
            {reflection.reflectionMessage !== "" && (
              <Text style={styles.summaryMessage}>{reflection.reflectionMessage}</Text>
            )}
            <Text style={styles.summaryMessage}>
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
  message: { fontSize: 24, fontWeight: "600", textAlign: "center" },
  input: {
    alignSelf: "stretch",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ccc",
  },
  actions: { flexDirection: "row", gap: 32 },
  action: { fontSize: 16, fontWeight: "600", color: "#2f6fde" },
  secondaryAction: { fontSize: 16, color: "#888" },
  noMessage: { opacity: 0.4 },
  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 12 },
  summary: { gap: 8, alignItems: "center" },
  summaryAnswer: { fontSize: 16, fontWeight: "600" },
  summaryMessage: { fontSize: 16, color: "#555" },
  reflectButton: {
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#2f6fde",
    alignItems: "center",
  },
  reflectButtonText: { fontSize: 16, fontWeight: "600", color: "#fff" },
});
