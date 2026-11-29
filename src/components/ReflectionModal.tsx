import { MAX_TEXT_LENGTH } from "@/lib/entries";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export type Reflection = {
  satisfied: boolean;
  reflectionMessage: string;
  messageForTomorrow: string;
};

type ReflectionModalProps = {
  visible: boolean;
  initial: Reflection | null;
  onSave: (reflection: Reflection) => Promise<void> | void;
  onClose: () => void;
};

export function ReflectionModal({ visible, initial, onSave, onClose }: ReflectionModalProps) {
  const [satisfied, setSatisfied] = useState<boolean | null>(null);
  const [reflectionMessage, setReflectionMessage] = useState("");
  const [messageForTomorrow, setMessageForTomorrow] = useState("");
  
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function loadDrafts() {
    setSatisfied(initial?.satisfied ?? null);
    setReflectionMessage(initial?.reflectionMessage ?? "");
    setMessageForTomorrow(initial?.messageForTomorrow ?? "");
    setSaveError(null);
  }

  const canSave = satisfied !== null && messageForTomorrow.trim() !== "" && !saving;

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    try {
      await onSave({
        satisfied: satisfied!,
        reflectionMessage: reflectionMessage.trim(),
        messageForTomorrow: messageForTomorrow.trim(),
      });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Couldn't save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onShow={loadDrafts}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.screen}>
        <KeyboardAvoidingView behavior="padding" style={styles.screen}>
          <View style={styles.header}>
            <Pressable onPress={onClose} hitSlop={8}>
              <Text style={styles.secondaryAction}>Cancel</Text>
            </Pressable>
            <Text style={styles.title}>Reflection</Text>
            <Pressable
              onPress={handleSave}
              disabled={!canSave}
              hitSlop={8}
            >
              <Text style={[styles.action, !canSave && styles.disabled]}>
                {saving ? "Saving…" : "Save"}
              </Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {saveError && <Text style={styles.error}>{saveError}</Text>}
            <Text style={styles.sectionTitle}>Are you satisfied?</Text>
            <View style={styles.choices}>
              <ChoiceButton
                label="Yes"
                selected={satisfied === true}
                onPress={() => setSatisfied(true)}
              />
              <ChoiceButton
                label="No"
                selected={satisfied === false}
                onPress={() => setSatisfied(false)}
              />
            </View>

            <Text style={styles.sectionTitle}>Reflection message for today (optional)</Text>
            <TextInput
              style={styles.input}
              value={reflectionMessage}
              onChangeText={setReflectionMessage}
              placeholder="Reflection on today..."
              multiline
              maxLength={MAX_TEXT_LENGTH}
              accessibilityLabel="Reflection on today"
            />

            <Text style={styles.sectionTitle}>Tomorrow&apos;s message</Text>
            <TextInput
              style={styles.input}
              value={messageForTomorrow}
              onChangeText={setMessageForTomorrow}
              placeholder="Write tomorrow's message..."
              multiline
              maxLength={MAX_TEXT_LENGTH}
              accessibilityLabel="Tomorrow's message"
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

type ChoiceButtonProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function ChoiceButton({ label, selected, onPress }: ChoiceButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.choice, selected && styles.choiceSelected]}
    >
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#ccc",
  },
  title: { fontSize: 17, fontWeight: "600" },
  action: { fontSize: 16, fontWeight: "600", color: "#2f6fde" },
  secondaryAction: { fontSize: 16, color: "#888" },
  disabled: { opacity: 0.4 },
  error: { fontSize: 14, color: "#c0392b" },
  content: { gap: 12, padding: 24 },
  sectionTitle: { fontSize: 14, color: "#888", textTransform: "uppercase" },
  choices: { flexDirection: "row", gap: 12, marginBottom: 20 },
  choice: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ccc",
    alignItems: "center",
  },
  choiceSelected: { backgroundColor: "#2f6fde", borderColor: "#2f6fde" },
  choiceText: { fontSize: 16, fontWeight: "600" },
  choiceTextSelected: { color: "#fff" },
  input: {
    minHeight: 140,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ccc",
    fontSize: 16,
    textAlignVertical: "top"
  },
});
