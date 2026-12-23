import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useState, useMemo } from "react";
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/use-auth";
import { AdminHomeContent, getAdminHomeContent, updateAdminHomeRow } from "@/services/adminService";
import { supabase } from "@/services/supabase";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { fonts } from "@/theme/fonts";

export default function AdminHomeScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [data, setData] = useState<AdminHomeContent | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);

  useEffect(() => { getAdminHomeContent().then(setData).catch(() => setData(null)); }, []);

  const save = async (section: "header" | "banner" | "dailyWord") => {
    if (!profile?.id || !data) return;
    const row = data[section];
    if (!row) return;

    const table = section === "header" ? "home_header" : section === "banner" ? "home_banners" : "daily_words";
    const { id, ...payload } = row;
    try {
      setSaving(section);
      await updateAdminHomeRow(profile.id, table, id, payload);
      Alert.alert("Contenido actualizado", "Los cambios ya están disponibles en Inicio.");
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "No fue posible actualizar.");
    } finally {
      setSaving(null);
    }
  };

  const attachImage = async (section: "header" | "banner" | "dailyWord") => {
    if (!profile?.id || !data) return;
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return Alert.alert("Permiso requerido", "Permite el acceso a tus fotos para adjuntar una imagen.");
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: section === "header" ? [1, 1] : [16, 9], quality: 0.86 });
      if (result.canceled || !result.assets[0]?.uri) return;
      setUploading(section);
      const response = await fetch(result.assets[0].uri);
      const body = await response.arrayBuffer();
      const storagePath = `${profile.id}/${section}-${Date.now()}.jpg`;
      const { error } = await supabase.storage.from("home-assets").upload(storagePath, body, { contentType: "image/jpeg", cacheControl: "3600", upsert: true });
      if (error) throw error;
      const imageUrl = supabase.storage.from("home-assets").getPublicUrl(storagePath).data.publicUrl;
      if (section === "header" && data.header) setData({ ...data, header: { ...data.header, image_url: imageUrl } });
      if (section === "banner" && data.banner) setData({ ...data, banner: { ...data.banner, image_url: imageUrl } });
      if (section === "dailyWord" && data.dailyWord) setData({ ...data, dailyWord: { ...data.dailyWord, image_url: imageUrl } });
    } catch (error) {
      Alert.alert("No fue posible adjuntar la imagen", error instanceof Error ? error.message : "Intenta nuevamente.");
    } finally { setUploading(null); }
  };

  if (profile?.role !== "super_admin") return <View style={styles.center}><Text style={styles.title}>Acceso restringido</Text></View>;
  if (!data) return <View style={styles.center}><ActivityIndicator color={colors.gold} /></View>;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.screen}>
      <ScrollView automaticallyAdjustKeyboardInsets contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 120 }]} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} style={styles.backButton}><Ionicons name="arrow-back" color={colors.text} size={22} /></Pressable>
        <View style={styles.header}><View style={styles.headerIcon}><Ionicons name="home-outline" color={colors.gold} size={24} /></View><Text style={styles.kicker}>CONTENIDO PRINCIPAL</Text><Text style={styles.title}>Contenido de Inicio</Text><Text style={styles.subtitle}>Edita los textos principales sin tocar la base de datos.</Text></View>

        {data.header ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Encabezado</Text>
            <Text style={styles.fieldLabel}>Nombre principal</Text>
            <TextInput onChangeText={(value) => setData({ ...data, header: { ...data.header!, app_label: value } })} placeholder="Ej.: Vendimia" style={styles.input} value={data.header.app_label ?? ""} />
            <Text style={styles.fieldLabel}>Nombre de la iglesia</Text>
            <TextInput onChangeText={(value) => setData({ ...data, header: { ...data.header!, title: value } })} placeholder="Ej.: Iglesia Vendimia Internacional" style={styles.input} value={data.header.title ?? ""} />
            <Text style={styles.fieldLabel}>Frase inferior</Text>
            <TextInput onChangeText={(value) => setData({ ...data, header: { ...data.header!, subtitle: value } })} placeholder="Ej.: Tu comunidad, siempre cerca" style={styles.input} value={data.header.subtitle ?? ""} />
            {data.header.image_url ? <Image source={{ uri: data.header.image_url }} style={styles.preview} /> : null}
            <Pressable disabled={uploading === "header"} onPress={() => attachImage("header")} style={styles.attachButton}>{uploading === "header" ? <ActivityIndicator color={colors.gold} /> : <><Ionicons name="image-outline" color={colors.gold} size={20} /><Text style={styles.attachText}>Adjuntar imagen del encabezado</Text></>}</Pressable>
            <SaveButton loading={saving === "header"} onPress={() => save("header")} />
          </View>
        ) : null}

        {data.banner ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Banner principal</Text>
            <TextInput onChangeText={(value) => setData({ ...data, banner: { ...data.banner!, title: value } })} placeholder="Título" style={styles.input} value={data.banner.title ?? ""} />
            <TextInput onChangeText={(value) => setData({ ...data, banner: { ...data.banner!, subtitle: value } })} placeholder="Subtítulo" style={styles.input} value={data.banner.subtitle ?? ""} />
            <TextInput onChangeText={(value) => setData({ ...data, banner: { ...data.banner!, badge_text: value } })} placeholder="Etiqueta" style={styles.input} value={data.banner.badge_text ?? ""} />
            <TextInput onChangeText={(value) => setData({ ...data, banner: { ...data.banner!, button_text: value } })} placeholder="Texto del botón" style={styles.input} value={data.banner.button_text ?? ""} />
            {data.banner.image_url ? <Image source={{ uri: data.banner.image_url }} style={styles.preview} /> : null}
            <Pressable disabled={uploading === "banner"} onPress={() => attachImage("banner")} style={styles.attachButton}>{uploading === "banner" ? <ActivityIndicator color={colors.gold} /> : <><Ionicons name="image-outline" color={colors.gold} size={20} /><Text style={styles.attachText}>Adjuntar imagen superior</Text></>}</Pressable>
            <SaveButton loading={saving === "banner"} onPress={() => save("banner")} />
          </View>
        ) : null}

        {data.dailyWord ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Palabra del día</Text>
            <TextInput multiline onChangeText={(value) => setData({ ...data, dailyWord: { ...data.dailyWord!, verse: value } })} placeholder="Versículo" style={[styles.input, styles.area]} value={data.dailyWord.verse ?? ""} />
            <TextInput onChangeText={(value) => setData({ ...data, dailyWord: { ...data.dailyWord!, reference: value } })} placeholder="Referencia" style={styles.input} value={data.dailyWord.reference ?? ""} />
            <TextInput multiline onChangeText={(value) => setData({ ...data, dailyWord: { ...data.dailyWord!, reflection: value } })} placeholder="Reflexión" style={[styles.input, styles.area]} value={data.dailyWord.reflection ?? ""} />
            {data.dailyWord.image_url ? <Image source={{ uri: data.dailyWord.image_url }} style={styles.preview} /> : null}
            <Pressable disabled={uploading === "dailyWord"} onPress={() => attachImage("dailyWord")} style={styles.attachButton}>{uploading === "dailyWord" ? <ActivityIndicator color={colors.gold} /> : <><Ionicons name="image-outline" color={colors.gold} size={20} /><Text style={styles.attachText}>Adjuntar imagen para Palabra del día</Text></>}</Pressable>
            <SaveButton loading={saving === "dailyWord"} onPress={() => save("dailyWord")} />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SaveButton({ loading, onPress }: { loading: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return <Pressable disabled={loading} onPress={onPress} style={styles.button}>{loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Guardar cambios</Text>}</Pressable>;
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 20, gap: 18 },
  backButton: { width: 44, height: 44, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  header: { borderRadius: 28, backgroundColor: "#242422", padding: 22, gap: 6 },
  headerIcon: { width: 46, height: 46, borderRadius: 17, backgroundColor: "#343431", alignItems: "center", justifyContent: "center", marginBottom: 12 },
  kicker: { color: colors.gold, fontSize: 10, letterSpacing: 1.5, fontFamily: fonts.extraBold },
  title: { color: "#FFFFFF", fontSize: 31, lineHeight: 35, fontFamily: fonts.black },
  subtitle: { color: "#D6D2C8", fontSize: 14, lineHeight: 20 },
  section: { padding: 16, gap: 11, borderRadius: 18, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  sectionTitle: { color: colors.text, fontSize: 18, fontFamily: fonts.extraBold },
  fieldLabel: { color: colors.textSecondary, fontSize: 12, fontFamily: fonts.bold, marginBottom: -5 },
  input: { minHeight: 50, borderRadius: 18, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.line, color: colors.text, paddingHorizontal: 13 },
  area: { minHeight: 90, paddingTop: 13 },
  preview: { width: "100%", height: 150, borderRadius: 16, resizeMode: "cover", borderWidth: 1, borderColor: colors.line },
  attachButton: { minHeight: 50, borderRadius: 16, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.orangeSoft, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  attachText: { color: colors.gold, fontSize: 13, fontFamily: fonts.extraBold },
  button: { minHeight: 50, borderRadius: 18, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  buttonText: { color: "#FFFFFF", fontFamily: fonts.extraBold }
});
