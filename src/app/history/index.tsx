import { Link } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";

const ENTRIES = [ // TODO: This will need to be pulled from supabase
  { day: "2026-11-27", message: "Finish the auth setup", satisfied: true },
  { day: "2026-11-26", message: "Go for a run", satisfied: false },
  { day: "2026-11-25", message: "Read 30 pages", satisfied: true },
];

export default function History() {
  return (
    <FlatList
      data={ENTRIES}
      keyExtractor={(item) => item.day}
      contentContainerStyle={styles.list}
      contentInsetAdjustmentBehavior="automatic"
      renderItem={({ item }) => (
        <Link
          href={{ pathname: "/history/[day]", params: { day: item.day } }}
          asChild
        >
          <Pressable style={styles.row}>
            <Text style={styles.day}>{item.day}</Text>
            <Text>
              {item.satisfied ? "✅" : "❌"} {item.message}
            </Text>
          </Pressable>
        </Link>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  row: { padding: 16, borderRadius: 12, backgroundColor: "#f2f2f2", gap: 4 },
  day: { fontSize: 12, color: "#888" },
});
