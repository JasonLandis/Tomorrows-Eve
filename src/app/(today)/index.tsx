import { createThemedStyles, useAppTheme } from "@/hooks/useAppTheme";
import { useNow } from "@/hooks/useNow";
import { confirmAction } from "@/lib/confirm";
import { addDays, formatLongDate, getAppDay, isHourInWindow } from "@/lib/dates";
import { getEntries, MAX_TEXT_LENGTH, saveReflection, type Entry, type Reflection } from "@/lib/entries";
import { syncReminders } from "@/lib/reminders";
import { useSettings } from "@/providers/SettingsProvider";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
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

export default function Index() {
  const { reflectionEndHour } = useSettings();
  const now = useNow();
  const day = getAppDay(now, reflectionEndHour);

  return <TodayScreen key={day} day={day} currentHour={now.getHours()} />;
}

type TodayScreenProps = {
  day: string;
  currentHour: number;
};

function TodayScreen({ day, currentHour }: TodayScreenProps) {
  const nextDay = addDays(day, 1);

  const { reflectionStartHour, reflectionEndHour, reminderEnabled } = useSettings();
  const isReflectionTime = isHourInWindow(currentHour, reflectionStartHour, reflectionEndHour);
  const [isReflecting, setIsReflecting] = useState(false);

  const [today, setToday] = useState<Entry | null>(null);
  const [tomorrow, setTomorrow] = useState<Entry | null>(null);

  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const styles = useStyles();
  const { colors } = useAppTheme();

  useEffect(() => {
    let cancelled = false;
    getEntries([day, nextDay])
      .then((entries) => {
        if (cancelled) return;
        setToday(entries.find((e) => e.day === day) ?? null);
        setTomorrow(entries.find((e) => e.day === nextDay) ?? null);
        setLoadError(null);
        setLoaded(true);
      })
      .catch((error: Error) => {
        if (!cancelled) setLoadError(error.message);
      });
    return () => {
      cancelled = true;
    };
  }, [day, nextDay]);

  const message = today?.message ?? null;
  const reflection: Reflection | null =
    today?.satisfied == null
      ? null
      : {
          satisfied: today.satisfied,
          reflectionMessage: today.reflection ?? null,
          messageForTomorrow: tomorrow?.message ?? null,
        };

  async function handleSave(reflection: Reflection) {
    await saveReflection(day, nextDay, reflection);
    syncReminders({ enabled: reminderEnabled, reflectionEndHour });
    setToday((prev: Entry | null) => ({
      day,
      message: prev?.message ?? null,
      satisfied: reflection.satisfied,
      reflection: reflection.reflectionMessage,
    }));
    setTomorrow(() => ({
      day: nextDay,
      message: reflection.messageForTomorrow,
      satisfied: null,
      reflection: null,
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
          <Text style={styles.date}>{formatLongDate(day)}</Text>
          {loadError ? (
            <Text style={styles.error}>Couldn&apos;t load today: {loadError}</Text>
          ) : !loaded ? (
            <ActivityIndicator color={colors.textMuted} />
          ) : (
            <Text style={[styles.message, message === null && styles.noMessage]}>
              {message === null ? "No message set for today" : message}
            </Text>
          )}
        </View>
      </ScrollView>

      {isReflectionTime && loaded && (
        <SafeAreaView edges={["bottom"]} style={styles.footer}>
          <Pressable
            onPress={() => setIsReflecting(true)}
            accessibilityRole="button"
            style={[styles.reflectButton, reflection && styles.reflectButtonDone]}
          >
            <Text style={[styles.reflectButtonText, reflection && styles.reflectButtonTextDone]}>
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
  reflectButton: {
    paddingVertical: 14,
    borderRadius: t.radius.md,
    borderWidth: 2,
    borderColor: t.colors.primary,
    backgroundColor: t.colors.primary,
    alignItems: "center",
  },
  reflectButtonDone: { backgroundColor: "transparent" },
  reflectButtonText: { fontSize: t.fontSize.body, fontWeight: "600", color: t.colors.onPrimary },
  reflectButtonTextDone: { color: t.colors.primary },
}));

type ReflectionModalProps = {
  visible: boolean;
  initial: Reflection | null;
  onSave: (reflection: Reflection) => Promise<void> | void;
  onClose: () => void;
};

function ReflectionModal({ visible, initial, onSave, onClose }: ReflectionModalProps) {
  const [satisfied, setSatisfied] = useState<number | null>(null); // 1 or 0 or NULL
  const [reflectionMessage, setReflectionMessage] = useState<string | null>(null);
  const [messageForTomorrow, setMessageForTomorrow] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const styles = useReflectionModalStyles();
  const { colors, dark } = useAppTheme();

  function loadDrafts() {
    setSatisfied(initial?.satisfied ?? null);
    setReflectionMessage(initial?.reflectionMessage ?? null);
    setMessageForTomorrow(initial?.messageForTomorrow ?? null);
    setSaveError(null);
  }

  const canSave = satisfied !== null && !saving;

  const isDirty =
    satisfied !== (initial?.satisfied ?? null) ||
    normalizeText(reflectionMessage) !== normalizeText(initial?.reflectionMessage ?? null) ||
    normalizeText(messageForTomorrow) !== normalizeText(initial?.messageForTomorrow ?? null);

  function handleClose() {
    if (!isDirty) {
      onClose();
      return;
    }
    confirmAction("Discard changes?", "Your reflection won't be saved.", "Discard", () => {
      loadDrafts();
      onClose();
    });
  }

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    try {
      await onSave({
        satisfied: satisfied,
        reflectionMessage: normalizeText(reflectionMessage),
        messageForTomorrow: normalizeText(messageForTomorrow),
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
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.screen}>
        <KeyboardAvoidingView behavior="padding" style={styles.screen}>
          <View style={styles.header}>
            <Pressable onPress={handleClose} hitSlop={8}>
              <Text style={styles.secondaryAction}>Cancel</Text>
            </Pressable>
            <Text style={styles.title}>Reflection</Text>
            <Pressable onPress={handleSave} disabled={!canSave} hitSlop={8}>
              <Text style={[styles.action, !canSave && styles.disabled]}>
                {saving ? "Saving…" : "Save"}
              </Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {saveError && <Text style={styles.error}>{saveError}</Text>}
            <Text style={styles.sectionTitle}>Am I satisfied with how today went?</Text>
            <View style={styles.choices}>
              <ChoiceButton
                label="Yes"
                selected={satisfied === 1}
                onPress={() => setSatisfied(1)}
              />
              <ChoiceButton
                label="No"
                selected={satisfied === 0}
                onPress={() => setSatisfied(0)}
              />
            </View>

            <Text style={styles.sectionTitle}>How did today go?</Text>
            <TextInput
              style={styles.input}
              value={reflectionMessage ?? ""}
              onChangeText={setReflectionMessage}
              placeholderTextColor={colors.textMuted}
              keyboardAppearance={dark ? "dark" : "light"}
              multiline
              maxLength={MAX_TEXT_LENGTH}
              accessibilityLabel="Reflection on today"
            />

            <Text style={styles.sectionTitle}>What will I accomplish tomorrow?</Text>
            <TextInput
              style={styles.input}
              value={messageForTomorrow ?? ""}
              onChangeText={setMessageForTomorrow}
              placeholderTextColor={colors.textMuted}
              keyboardAppearance={dark ? "dark" : "light"}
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

function normalizeText(text: string | null): string | null {
  const trimmed = text?.trim();
  return trimmed ? trimmed : null;
}

type ChoiceButtonProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function ChoiceButton({ label, selected, onPress }: ChoiceButtonProps) {
  const styles = useReflectionModalStyles();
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

const useReflectionModalStyles = createThemedStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.colors.background },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: t.spacing.xl,
    paddingVertical: t.spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.colors.border,
  },
  title: { fontSize: t.fontSize.headline, fontWeight: "600", color: t.colors.text },
  action: { fontSize: t.fontSize.body, fontWeight: "600", color: t.colors.primary },
  secondaryAction: { fontSize: t.fontSize.body, color: t.colors.textMuted },
  disabled: { opacity: 0.4 },
  error: { fontSize: t.fontSize.subhead, color: t.colors.danger },
  content: { gap: t.spacing.md, padding: t.spacing.xl },
  sectionTitle: {
    fontSize: t.fontSize.subhead,
    color: t.colors.textMuted,
    textTransform: "uppercase",
  },
  choices: { flexDirection: "row", gap: t.spacing.md, marginBottom: 20 },
  choice: {
    flex: 1,
    paddingVertical: t.spacing.md,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.border,
    alignItems: "center",
  },
  choiceSelected: { backgroundColor: t.colors.primary, borderColor: t.colors.primary },
  choiceText: { fontSize: t.fontSize.body, fontWeight: "600", color: t.colors.text },
  choiceTextSelected: { color: t.colors.onPrimary },
  input: {
    minHeight: 140,
    padding: t.spacing.md,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.border,
    fontSize: t.fontSize.body,
    color: t.colors.text,
    textAlignVertical: "top",
    marginBottom: 20,
  },
}));
