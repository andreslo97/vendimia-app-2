import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/use-auth";
import { ChurchLiveStream, ChurchSermon, getAdminChurchMedia } from "@/services/churchMediaService";
import { ChurchLocation, getChurchLocationsData } from "@/services/churchLocationsService";
import { supabase } from "@/services/supabase";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";

type SermonForm = Omit<ChurchSermon, "id"> & { id?: number };
const emptySermon = (): SermonForm => ({ title: "", speaker: "", preached_at: null, video_url: "", thumbnail_url: "", location_id: null, is_featured: false, sort_order: 0, is_active: true });

export default function AdminMediaScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { profile } = useAuth();
  const [live, setLive] = useState<ChurchLiveStream | null>(null);
  const [sermons, setSermons] = useState<ChurchSermon[]>([]);
  const [form, setForm] = useState<SermonForm>(emptySermon());
  const [locations, setLocations] = useState<ChurchLocation[]>([]);
  const [saving, setSaving] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [media, locationData] = await Promise.all([getAdminChurchMedia(), getChurchLocationsData()]);
    setLive(media.liveStream);
    setSermons(media.sermons);
    setLocations(locationData.locations);
  };
  useEffect(() => { load().catch(() => undefined).finally(() => setLoading(false)); }, []);

  const saveLive = async () => {
    if (!live) return;
    try {
      setSaving("live");
      const { id, ...payload } = live;
      const { error } = await supabase.from("church_live_stream").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
      Alert.alert("Transmisión actualizada");
    } catch (error) { Alert.alert("Error", error instanceof Error ? error.message : "No fue posible guardar."); }
    finally { setSaving(null); }
  };

  const saveSermon = async () => {
    if (!form.title.trim() || !form.video_url.trim()) return Alert.alert("Campos requeridos", "Ingresa el título y el enlace del video.");
    const payload = { ...form, title: form.title.trim(), speaker: form.speaker?.trim() || null, video_url: form.video_url.trim(), thumbnail_url: form.thumbnail_url?.trim() || null, preached_at: form.preached_at || null, updated_at: new Date().toISOString() };
    delete payload.id;
    try {
      setSaving("sermon");
      const result = form.id ? await supabase.from("church_sermons").update(payload).eq("id", form.id) : await supabase.from("church_sermons").insert(payload);
      if (result.error) throw result.error;
      setForm(emptySermon());
      await load();
    } catch (error) { Alert.alert("Error", error instanceof Error ? error.message : "No fue posible guardar la prédica."); }
    finally { setSaving(null); }
  };

  if (profile?.role !== "super_admin") return <View style={styles.center}><Text style={styles.title}>Acceso restringido</Text></View>;
  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.gold} /></View>;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.screen}>
      <ScrollView automaticallyAdjustKeyboardInsets contentContainerStyle={[styles.content, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 130 }]} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} style={styles.back}><Ionicons color={colors.text} name="arrow-back" size={22} /></Pressable>
        <View style={styles.header}><View style={styles.headerIcon}><Ionicons name="videocam-outline" color={colors.gold} size={24} /></View><Text style={styles.kicker}>CONTENIDO AUDIOVISUAL</Text><Text style={styles.title}>Prédicas y transmisión</Text><Text style={styles.subtitle}>Administra el contenido audiovisual que aparece en Inicio.</Text></View>

        {live ? <View style={styles.section}><Text style={styles.sectionTitle}>Transmisión</Text><TextInput onChangeText={(value) => setLive({ ...live, title: value })} placeholder="Título" style={styles.input} value={live.title} /><TextInput onChangeText={(value) => setLive({ ...live, subtitle: value })} placeholder="Descripción" style={styles.input} value={live.subtitle ?? ""} /><TextInput autoCapitalize="none" onChangeText={(value) => setLive({ ...live, stream_url: value })} placeholder="Enlace de YouTube o transmisión" style={styles.input} value={live.stream_url ?? ""} /><TextInput autoCapitalize="none" onChangeText={(value) => setLive({ ...live, image_url: value })} placeholder="URL de imagen opcional" style={styles.input} value={live.image_url ?? ""} /><Setting label="Transmitiendo ahora" onChange={(value) => setLive({ ...live, is_live: value })} value={live.is_live} colors={colors} /><Setting label="Visible" onChange={(value) => setLive({ ...live, is_active: value })} value={live.is_active} colors={colors} /><SaveButton loading={saving === "live"} label="Guardar transmisión" onPress={saveLive} colors={colors} /></View> : null}

        <View style={styles.section}><Text style={styles.sectionTitle}>{form.id ? "Editar prédica" : "Nueva prédica"}</Text><TextInput onChangeText={(value) => setForm({ ...form, title: value })} placeholder="Título" style={styles.input} value={form.title} /><TextInput onChangeText={(value) => setForm({ ...form, speaker: value })} placeholder="Pastor o predicador" style={styles.input} value={form.speaker ?? ""} /><TextInput onChangeText={(value) => setForm({ ...form, preached_at: value })} placeholder="Fecha YYYY-MM-DD" style={styles.input} value={form.preached_at ?? ""} /><TextInput autoCapitalize="none" onChangeText={(value) => setForm({ ...form, video_url: value })} placeholder="Enlace del video" style={styles.input} value={form.video_url} /><TextInput autoCapitalize="none" onChangeText={(value) => setForm({ ...form, thumbnail_url: value })} placeholder="URL de miniatura" style={styles.input} value={form.thumbnail_url ?? ""} /><Text style={styles.fieldLabel}>Sede</Text><View style={styles.chips}><Chip active={form.location_id == null} label="Todas" onPress={() => setForm({ ...form, location_id: null })} colors={colors} />{locations.map((location) => <Chip active={form.location_id === location.id} key={location.id} label={location.name ?? "Sede"} onPress={() => setForm({ ...form, location_id: location.id })} colors={colors} />)}</View><Setting label="Destacar en Inicio" onChange={(value) => setForm({ ...form, is_featured: value })} value={form.is_featured} colors={colors} /><Setting label="Visible" onChange={(value) => setForm({ ...form, is_active: value })} value={form.is_active} colors={colors} /><SaveButton loading={saving === "sermon"} label="Guardar prédica" onPress={saveSermon} colors={colors} />{form.id ? <Pressable onPress={() => setForm(emptySermon())} style={styles.cancel}><Text style={styles.cancelText}>Cancelar edición</Text></Pressable> : null}</View>

        <View style={styles.section}><Text style={styles.sectionTitle}>Mensajes publicados</Text>{sermons.map((sermon) => <Pressable key={sermon.id} onPress={() => setForm(sermon)} style={styles.item}><View style={styles.itemIcon}><Ionicons color={colors.gold} name="play-outline" size={20} /></View><View style={styles.itemCopy}><Text style={styles.itemTitle}>{sermon.title}</Text><Text style={styles.itemMeta}>{[sermon.speaker, sermon.preached_at, sermon.is_active ? "Visible" : "Oculta"].filter(Boolean).join(" · ")}</Text></View><Ionicons color={colors.textSecondary} name="pencil" size={18} /></Pressable>)}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Setting({ label, value, onChange, colors }: { label: string; value: boolean; onChange: (value: boolean) => void; colors: AppColors }) { return <View style={stylesBase.setting}><Text style={[stylesBase.settingText, { color: colors.text }]}>{label}</Text><Switch onValueChange={onChange} thumbColor="#FFFFFF" trackColor={{ false: colors.cardGray, true: colors.gold }} value={value} /></View>; }
function Chip({ label, active, onPress, colors }: { label: string; active: boolean; onPress: () => void; colors: AppColors }) { return <Pressable onPress={onPress} style={[stylesBase.chip, { backgroundColor: active ? colors.gold : colors.background, borderColor: colors.line }]}><Text style={[stylesBase.chipText, { color: active ? "#FFFFFF" : colors.text }]}>{label}</Text></Pressable>; }
function SaveButton({ label, loading, onPress, colors }: { label: string; loading: boolean; onPress: () => void; colors: AppColors }) { return <Pressable disabled={loading} onPress={onPress} style={[stylesBase.save, { backgroundColor: colors.gold }]}>{loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={stylesBase.saveText}>{label}</Text>}</Pressable>; }
const stylesBase = StyleSheet.create({ setting: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, settingText: { fontSize: 13, fontFamily: fonts.bold }, chip: { minHeight: 38, paddingHorizontal: 12, borderRadius: 999, alignItems: "center", justifyContent: "center", borderWidth: 1 }, chipText: { fontSize: 10, fontFamily: fonts.bold }, save: { minHeight: 50, borderRadius: 17, alignItems: "center", justifyContent: "center" }, saveText: { color: "#FFFFFF", fontSize: 13, fontFamily: fonts.extraBold } });
const createStyles = (colors: AppColors) => StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background }, center: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }, content: { paddingHorizontal: 18, gap: 18 }, back: { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line }, header: { borderRadius: 28, backgroundColor: "#242422", padding: 22, gap: 6 }, headerIcon: { width: 46, height: 46, borderRadius: 17, backgroundColor: "#343431", alignItems: "center", justifyContent: "center", marginBottom: 12 }, kicker: { color: colors.gold, fontSize: 10, letterSpacing: 1.5, fontFamily: fonts.extraBold }, title: { color: "#FFFFFF", fontSize: 31, lineHeight: 35, fontFamily: fonts.black }, subtitle: { color: "#D6D2C8", fontSize: 13, lineHeight: 20, marginTop: 2 }, section: { padding: 16, gap: 11, borderRadius: 22, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line }, sectionTitle: { color: colors.text, fontSize: 17, fontFamily: fonts.extraBold }, input: { minHeight: 49, paddingHorizontal: 13, borderRadius: 15, color: colors.text, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.line }, fieldLabel: { color: colors.textSecondary, fontSize: 11, fontFamily: fonts.bold }, chips: { flexDirection: "row", flexWrap: "wrap", gap: 7 }, cancel: { minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 15, borderWidth: 1, borderColor: colors.line }, cancelText: { color: colors.textSecondary, fontSize: 12, fontFamily: fonts.bold }, item: { minHeight: 60, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line, flexDirection: "row", alignItems: "center", gap: 10 }, itemIcon: { width: 38, height: 38, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: colors.orangeSoft }, itemCopy: { flex: 1, gap: 3 }, itemTitle: { color: colors.text, fontSize: 13, fontFamily: fonts.bold }, itemMeta: { color: colors.textSecondary, fontSize: 10, fontFamily: fonts.medium } });
