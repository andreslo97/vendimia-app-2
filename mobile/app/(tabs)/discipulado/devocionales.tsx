import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useRef, useState, useMemo } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, ScrollViewInstance, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/use-auth";
import {
  createDevotionalNote,
  deactivateDevotionalNote,
  DevotionalData,
  DevotionalNote,
  getDevotionalData,
  updateDevotionalNote
} from "@/services/devotionalService";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { runRefresh } from "@/utils/refresh";

export default function DevotionalsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { user } = useAuth();
  const [data, setData] = useState<DevotionalData | null>(null);
  const [passageReference, setPassageReference] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deactivatingId, setDeactivatingId] = useState<number | null>(null);

  const load = async () => {
    if (!user?.id) return;
    setData(await getDevotionalData(user.id));
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [user?.id]);

  const refresh = async () => {
    setRefreshing(true);
    await runRefresh(load).finally(() => setRefreshing(false));
  };

  const saveNote = async () => {
    if (!user?.id || !passageReference.trim() || !body.trim()) return;

    try {
      setSubmitting(true);
      if (editingId) {
        await updateDevotionalNote(user.id, editingId, passageReference, title, body);
      } else {
        await createDevotionalNote(user.id, passageReference, title, body);
      }
      setPassageReference("");
      setTitle("");
      setBody("");
      setEditingId(null);
      await load();
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "No fue posible guardar la nota.");
    } finally {
      setSubmitting(false);
    }
  };

  const editNote = (note: DevotionalNote) => {
    setEditingId(note.id);
    setPassageReference(note.passage_reference);
    setTitle(note.title ?? "");
    setBody(note.body);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setPassageReference("");
    setTitle("");
    setBody("");
  };

  const confirmDeactivate = (note: DevotionalNote) => {
    Alert.alert("Eliminar nota devocional", "La nota dejará de aparecer en la app, pero se conservará en la base de datos.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          if (!user?.id) return;
          try {
            setDeactivatingId(note.id);
            await deactivateDevotionalNote(user.id, note.id);
            if (editingId === note.id) cancelEditing();
            await load();
          } catch (error) {
            Alert.alert("Error", error instanceof Error ? error.message : "No fue posible eliminar la nota devocional.");
          } finally {
            setDeactivatingId(null);
          }
        }
      }
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.screen}>
      <ScrollView
        ref={scrollRef}
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 140 }]}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl colors={[colors.gold]} progressBackgroundColor={colors.cardDark} refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
        style={styles.screen}
      >
      <Pressable onPress={() => router.replace("/(tabs)/discipulado")} style={styles.backButton}>
        <Ionicons name="arrow-back" color={colors.text} size={22} />
      </Pressable>

      {data?.content ? (
        <View style={styles.header}>
          <View style={styles.headerIcon}><Ionicons name="sunny-outline" color={colors.gold} size={25} /></View>
          <Text style={styles.kicker}>TIEMPO CON DIOS</Text>
          {data.content.title ? <Text style={styles.title}>{data.content.title}</Text> : null}
          {data.content.subtitle ? <Text style={styles.subtitle}>{data.content.subtitle}</Text> : null}
        </View>
      ) : null}

      {data?.dailyDevotional ? (
        <View style={styles.dailyCard}>
          <View style={styles.dailyIcon}>
            <Ionicons name="sunny" color="#FFFFFF" size={22} />
          </View>
          <Text style={styles.dailyTitle}>{data.dailyDevotional.title}</Text>
          <Text style={styles.dailyVerse}>{data.dailyDevotional.verse}</Text>
          <Text style={styles.dailyBody}>{data.dailyDevotional.body}</Text>
        </View>
      ) : null}

      <View style={styles.formCard}>
        <TextInput
          onChangeText={setPassageReference}
          placeholder={data?.content?.reference_placeholder ?? undefined}
          placeholderTextColor={colors.textSecondary}
          style={styles.input}
          value={passageReference}
        />
        <TextInput
          onChangeText={setTitle}
          placeholder={data?.content?.title_placeholder ?? undefined}
          placeholderTextColor={colors.textSecondary}
          style={styles.input}
          value={title}
        />
        <TextInput
          multiline
          onChangeText={setBody}
          placeholder={data?.content?.note_placeholder ?? undefined}
          placeholderTextColor={colors.textSecondary}
          style={styles.textArea}
          textAlignVertical="top"
          value={body}
        />
        {data?.content?.save_button_text ? (
          <Pressable
            disabled={submitting || !passageReference.trim() || !body.trim()}
            onPress={saveNote}
            style={[styles.submitButton, (!passageReference.trim() || !body.trim() || submitting) && styles.disabledButton]}
          >
            {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitText}>{editingId ? "Guardar cambios" : data.content.save_button_text}</Text>}
          </Pressable>
        ) : null}
        {editingId ? (
          <Pressable onPress={cancelEditing} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancelar edición</Text>
          </Pressable>
        ) : null}
      </View>

      {data?.notes.length ? (
        data.notes.map((note) => (
          <View key={note.id} style={styles.noteCard}>
            <View style={styles.noteHeader}>
              <Text style={styles.reference}>{note.passage_reference}</Text>
              <Text style={styles.date}>{note.note_date}</Text>
            </View>
            {note.title ? <Text style={styles.noteTitle}>{note.title}</Text> : null}
            <Text style={styles.noteBody}>{note.body}</Text>
            <View style={styles.noteActions}>
              <Pressable accessibilityLabel="Editar nota devocional" onPress={() => editNote(note)} style={styles.editButton}>
                <Ionicons name="pencil" color={colors.gold} size={17} />
                <Text style={styles.editText}>Editar</Text>
              </Pressable>
              <Pressable accessibilityLabel="Eliminar nota devocional" disabled={deactivatingId === note.id} onPress={() => confirmDeactivate(note)} style={styles.deleteButton}>
                {deactivatingId === note.id ? <ActivityIndicator color={colors.danger} size="small" /> : <Ionicons name="trash-outline" color={colors.danger} size={17} />}
                <Text style={styles.deleteText}>Eliminar</Text>
              </Pressable>
            </View>
          </View>
        ))
      ) : data?.content?.empty_text ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{data.content.empty_text}</Text>
        </View>
      ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: { paddingHorizontal: 20, gap: 14 },
  backButton: { width: 44, height: 44, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  header: { borderRadius: 28, backgroundColor: "#242422", padding: 24, gap: 7 },
  headerIcon: { width: 48, height: 48, borderRadius: 18, backgroundColor: "#343431", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  kicker: { color: colors.gold, fontSize: 11, letterSpacing: 1.7, fontWeight: "800" },
  title: { color: "#FFFFFF", fontSize: 34, lineHeight: 38, fontWeight: "900" },
  subtitle: { color: "#D6D2C8", fontSize: 15, lineHeight: 22 },
  dailyCard: { borderRadius: 22, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 10 },
  dailyIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  dailyTitle: { color: colors.text, fontSize: 22, lineHeight: 28, fontWeight: "900" },
  dailyVerse: { color: colors.gold, fontSize: 15, lineHeight: 22, fontWeight: "800" },
  dailyBody: { color: colors.textSecondary, fontSize: 15, lineHeight: 23 },
  formCard: { borderRadius: 22, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 12 },
  input: { minHeight: 48, color: colors.text, fontSize: 15, borderBottomWidth: 1, borderBottomColor: colors.line },
  textArea: { minHeight: 120, color: colors.text, fontSize: 15, lineHeight: 22 },
  submitButton: { minHeight: 50, borderRadius: 25, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  disabledButton: { opacity: 0.55 },
  submitText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  cancelButton: { minHeight: 44, borderRadius: 18, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  cancelText: { color: colors.textSecondary, fontSize: 14, fontWeight: "700" },
  noteCard: { borderRadius: 22, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 8 },
  noteHeader: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  reference: { color: colors.gold, fontSize: 13, fontWeight: "800", flex: 1 },
  date: { color: colors.textSecondary, fontSize: 12 },
  noteTitle: { color: colors.text, fontSize: 18, fontWeight: "800" },
  noteBody: { color: colors.textSecondary, fontSize: 14, lineHeight: 21 },
  noteActions: { flexDirection: "row", gap: 10, marginTop: 8 },
  editButton: { flex: 1, minHeight: 42, borderRadius: 18, borderWidth: 1, borderColor: colors.line, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  editText: { color: colors.text, fontSize: 13, fontWeight: "700" },
  deleteButton: { flex: 1, minHeight: 42, borderRadius: 18, borderWidth: 1, borderColor: colors.danger, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  deleteText: { color: colors.danger, fontSize: 13, fontWeight: "700" },
  emptyCard: { borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 18, backgroundColor: colors.cardDark },
  emptyText: { color: colors.textSecondary, fontSize: 14, lineHeight: 21 }
});
