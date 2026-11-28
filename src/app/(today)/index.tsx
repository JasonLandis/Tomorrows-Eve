import { useSettings } from "@/lib/settings";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

export default function Index() {
  const { allowSameDayEdits } = useSettings();
  const [message, setMessage] = useState("Write the first chapter."); // TODO: This will need to be pulled from Supabase
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(message);

  function startEditing() {
    setDraft(message);
    setIsEditing(true);
  }

  function save() {
    setMessage(draft.trim());
    setIsEditing(false);
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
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
  noMessage: { opacity: 0.4 }
});
