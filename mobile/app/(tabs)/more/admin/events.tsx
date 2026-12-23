import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useRef, useState, useMemo } from "react";
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/use-auth";
import { AdminEvent, getAdminEvents, saveAdminEvent } from "@/services/adminService";
import { ChurchLocation, getChurchLocationsData } from "@/services/churchLocationsService";
import { supabase } from "@/services/supabase";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { fonts } from "@/theme/fonts";

const emptyEvent = (): Omit<AdminEvent, "id"> => ({
  title: "",
  location_id: null,
  description: "",
  event_date: "",
  event_time: "",
  location: "",
  maps_url: "",
  image_url: "",
  show_on_home: false,
  home_sort_order: 0,
  is_active: true
});

export default function AdminEventsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { profile } = useAuth();
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [form, setForm] = useState<Omit<AdminEvent, "id"> & { id?: number }>(emptyEvent());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locations, setLocations] = useState<ChurchLocation[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);

  const load = async () => {
    const [eventRows, locationData] = await Promise.all([getAdminEvents(), getChurchLocationsData()]);
    setEvents(eventRows);
    setLocations(locationData.locations);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const edit = (event: AdminEvent) => {
    setForm(event);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const save = async () => {
    if (!profile?.id || !form.title?.trim() || !form.event_date) {
      Alert.alert("Campos requeridos", "Ingresa título y fecha.");
      return;
    }

    try {
      setSaving(true);
      await saveAdminEvent(profile.id, form);
      setForm(emptyEvent());
      await load();
      Alert.alert("Evento guardado", "Los cambios quedaron disponibles en la app.");
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "No fue posible guardar el evento.");
    } finally {
      setSaving(false);
    }
  };

  const attachImage = async () => {
    if (!profile?.id) return;
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return Alert.alert("Permiso requerido", "Permite el acceso a tus fotos para adjuntar la imagen del evento.");
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [16, 9], quality: 0.86 });
      if (result.canceled || !result.assets[0]?.uri) return;
      setUploadingImage(true);
      const response = await fetch(result.assets[0].uri);
      const body = await response.arrayBuffer();
      const storagePath = `${profile.id}/event-${form.id ?? "new"}-${Date.now()}.jpg`;
      const { error } = await supabase.storage.from("home-assets").upload(storagePath, body, { contentType: "image/jpeg", cacheControl: "3600", upsert: true });
      if (error) throw error;
      setForm({ ...form, image_url: supabase.storage.from("home-assets").getPublicUrl(storagePath).data.publicUrl });
    } catch (error) {
      Alert.alert("No fue posible adjuntar la imagen", error instanceof Error ? error.message : "Intenta nuevamente.");
    } finally {
      setUploadingImage(false);
    }
  };

  if (profile?.role !== "super_admin") return <View style={styles.center}><Text style={styles.title}>Acceso restringido</Text></View>;
  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.gold} /></View>;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.screen}>
      <ScrollView ref={scrollRef} automaticallyAdjustKeyboardInsets contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 120 }]} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} style={styles.backButton}><Ionicons name="arrow-back" color={colors.text} size={22} /></Pressable>
        <View style={styles.header}>
          <View style={styles.headerIcon}><Ionicons name="calendar-outline" color={colors.gold} size={24} /></View>
          <Text style={styles.kicker}>AGENDA DE LA IGLESIA</Text>
          <Text style={styles.title}>Eventos</Text>
          <Text style={styles.subtitle}>Crea, edita, destaca o desactiva eventos.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{form.id ? "Editar evento" : "Nuevo evento"}</Text>
          <TextInput onChangeText={(value) => setForm({ ...form, title: value })} placeholder="Título" style={styles.input} value={form.title ?? ""} />
          <TextInput multiline onChangeText={(value) => setForm({ ...form, description: value })} placeholder="Descripción" style={[styles.input, styles.mediumArea]} value={form.description ?? ""} />
          <View style={styles.row}>
            <TextInput onChangeText={(value) => setForm({ ...form, event_date: value })} placeholder="AAAA-MM-DD" style={[styles.input, styles.flex]} value={form.event_date ?? ""} />
            <TextInput onChangeText={(value) => setForm({ ...form, event_time: value })} placeholder="Hora" style={[styles.input, styles.flex]} value={form.event_time ?? ""} />
          </View>
          <Text style={styles.fieldLabel}>Sede del evento</Text>
          <View style={styles.locationOptions}>
            <Pressable onPress={() => setForm({ ...form, location_id: null })} style={[styles.locationOption, form.location_id == null && styles.locationOptionActive]}><Text style={[styles.locationOptionText, form.location_id == null && styles.locationOptionTextActive]}>Todas las sedes</Text></Pressable>
            {locations.map((location) => { const active = form.location_id === location.id; return <Pressable key={location.id} onPress={() => setForm({ ...form, location_id: location.id })} style={[styles.locationOption, active && styles.locationOptionActive]}><Text style={[styles.locationOptionText, active && styles.locationOptionTextActive]}>{location.name}</Text></Pressable>; })}
          </View>
          <TextInput onChangeText={(value) => setForm({ ...form, location: value })} placeholder="Ubicación" style={styles.input} value={form.location ?? ""} />
          <TextInput onChangeText={(value) => setForm({ ...form, maps_url: value })} placeholder="URL Google Maps" style={styles.input} value={form.maps_url ?? ""} />
          <TextInput onChangeText={(value) => setForm({ ...form, image_url: value })} placeholder="URL de imagen" style={styles.input} value={form.image_url ?? ""} />
          {form.image_url ? <Image source={{ uri: form.image_url }} style={styles.preview} /> : null}
          <Pressable disabled={uploadingImage} onPress={attachImage} style={styles.attachButton}>{uploadingImage ? <ActivityIndicator color={colors.gold} /> : <><Ionicons color={colors.gold} name="image-outline" size={20} /><Text style={styles.attachText}>Adjuntar imagen del evento</Text></>}</Pressable>
          <View style={styles.setting}><Text style={styles.settingText}>Mostrar en Inicio</Text><Switch onValueChange={(value) => setForm({ ...form, show_on_home: value })} thumbColor={colors.text} trackColor={{ false: colors.cardGray, true: colors.gold }} value={form.show_on_home} /></View>
          <View style={styles.setting}><Text style={styles.settingText}>Evento activo</Text><Switch onValueChange={(value) => setForm({ ...form, is_active: value })} thumbColor={colors.text} trackColor={{ false: colors.cardGray, true: colors.gold }} value={form.is_active} /></View>
          <Pressable disabled={saving} onPress={save} style={[styles.button, saving && styles.disabled]}>{saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Guardar evento</Text>}</Pressable>
          {form.id ? <Pressable onPress={() => setForm(emptyEvent())} style={styles.secondaryButton}><Text style={styles.secondaryText}>Cancelar edición</Text></Pressable> : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Eventos registrados</Text>
          {events.map((event) => (
            <Pressable key={event.id} onPress={() => edit(event)} style={styles.item}>
              <View style={styles.itemText}>
                <Text style={styles.itemTitle}>{event.title}</Text>
                <Text style={styles.itemMeta}>{event.event_date} · {event.event_time || "Sin hora"} · {event.location_id ? locations.find((location) => location.id === event.location_id)?.name ?? "Sede específica" : "Todas las sedes"} · {event.is_active ? "Activo" : "Inactivo"}</Text>
              </View>
              <Ionicons name="pencil" color={colors.gold} size={20} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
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
  subtitle: { color: "#D6D2C8", fontSize: 14, fontFamily: fonts.regular },
  section: { padding: 16, gap: 12, borderRadius: 18, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  sectionTitle: { color: colors.text, fontSize: 18, fontFamily: fonts.extraBold },
  fieldLabel: { color: colors.textSecondary, fontSize: 11, fontFamily: fonts.bold },
  locationOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  locationOption: { minHeight: 39, paddingHorizontal: 12, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: colors.background, borderWidth: 1, borderColor: colors.line },
  locationOptionActive: { backgroundColor: colors.gold },
  locationOptionText: { color: colors.text, fontSize: 10, fontFamily: fonts.bold },
  locationOptionTextActive: { color: "#FFFFFF" },
  input: { minHeight: 50, borderRadius: 18, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.line, color: colors.text, paddingHorizontal: 13 },
  mediumArea: { minHeight: 90, paddingTop: 13 },
  preview: { width: "100%", height: 170, borderRadius: 18, resizeMode: "cover", borderWidth: 1, borderColor: colors.line },
  attachButton: { minHeight: 49, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.orangeSoft, borderWidth: 1, borderColor: colors.line },
  attachText: { color: colors.text, fontSize: 12, fontFamily: fonts.bold },
  row: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  setting: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  settingText: { color: colors.text, fontFamily: fonts.semiBold },
  button: { minHeight: 52, borderRadius: 18, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.6 },
  buttonText: { color: "#FFFFFF", fontFamily: fonts.extraBold },
  secondaryButton: { minHeight: 46, borderRadius: 18, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  secondaryText: { color: colors.textSecondary, fontFamily: fonts.bold },
  item: { minHeight: 62, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  itemText: { flex: 1, gap: 3 },
  itemTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
  itemMeta: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11 }
});
