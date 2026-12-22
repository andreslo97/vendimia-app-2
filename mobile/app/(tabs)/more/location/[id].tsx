import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChurchLocation, getChurchLocation } from "@/services/churchLocationsService";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";

export default function ChurchLocationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [location, setLocation] = useState<ChurchLocation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getChurchLocation(Number(id)).then(setLocation).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.gold} /></View>;
  if (!location) return <View style={styles.center}><Text style={styles.emptyTitle}>No encontramos esta sede.</Text></View>;

  const open = (url?: string | null) => url ? Linking.openURL(url) : undefined;
  const address = [location.address_line_1, location.address_line_2].filter(Boolean).join(", ");

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 120 }]} style={styles.screen}>
      <Pressable onPress={() => router.back()} style={styles.back}><Ionicons color="#FFFFFF" name="arrow-back" size={22} /></Pressable>
      <View style={styles.hero}>
        {location.hero_image_url ? <Image source={{ uri: location.hero_image_url }} style={styles.heroImage} /> : null}
        <View style={styles.heroScrim} />
        <View style={styles.heroCopy}>
          <Text style={styles.kicker}>IGLESIA VENDIMIA</Text>
          <Text style={styles.title}>{location.name || "Sede Vendimia"}</Text>
          {location.city ? <Text style={styles.city}>{location.city}</Text> : null}
        </View>
      </View>

      {location.short_description ? <Text style={styles.description}>{location.short_description}</Text> : null}

      <View style={styles.infoCard}>
        {location.leader_name ? <Info icon="person-outline" label="Responsable" value={location.leader_name} colors={colors} /> : null}
        {address ? <Info icon="location-outline" label="Ubicación" value={address} colors={colors} /> : null}
        {location.service_times ? <Info icon="time-outline" label="Horarios" value={location.service_times} colors={colors} /> : null}
        {location.phone ? <Info icon="call-outline" label="Teléfono" value={location.phone} colors={colors} /> : null}
        {location.email ? <Info icon="mail-outline" label="Correo" value={location.email} colors={colors} /> : null}
      </View>

      <View style={styles.actions}>
        {location.maps_url ? <Action icon="navigate-outline" label="Cómo llegar" onPress={() => open(location.maps_url)} primary colors={colors} /> : null}
        {location.whatsapp_url ? <Action icon="logo-whatsapp" label="WhatsApp" onPress={() => open(location.whatsapp_url)} colors={colors} /> : null}
        {location.live_url ? <Action icon="play-circle-outline" label="Ver transmisión" onPress={() => open(location.live_url)} colors={colors} /> : null}
      </View>
    </ScrollView>
  );
}

function Info({ icon, label, value, colors }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string; colors: AppColors }) {
  return <View style={[stylesBase.infoRow, { borderBottomColor: colors.line }]}><View style={[stylesBase.infoIcon, { backgroundColor: colors.orangeSoft }]}><Ionicons color={colors.gold} name={icon} size={20} /></View><View style={stylesBase.infoCopy}><Text style={[stylesBase.infoLabel, { color: colors.textSecondary }]}>{label}</Text><Text style={[stylesBase.infoValue, { color: colors.text }]}>{value}</Text></View></View>;
}

function Action({ icon, label, onPress, primary, colors }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; primary?: boolean; colors: AppColors }) {
  return <Pressable onPress={onPress} style={[stylesBase.action, { backgroundColor: primary ? colors.gold : colors.cardDark, borderColor: primary ? colors.gold : colors.line }]}><Ionicons color={primary ? "#FFFFFF" : colors.gold} name={icon} size={20} /><Text style={[stylesBase.actionText, { color: primary ? "#FFFFFF" : colors.text }]}>{label}</Text></Pressable>;
}

const stylesBase = StyleSheet.create({
  infoRow: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, paddingVertical: 10 },
  infoIcon: { width: 43, height: 43, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  infoCopy: { flex: 1, gap: 3 }, infoLabel: { fontSize: 10, fontFamily: fonts.bold, textTransform: "uppercase", letterSpacing: 0.7 },
  infoValue: { fontSize: 14, lineHeight: 20, fontFamily: fonts.semiBold },
  action: { minHeight: 52, paddingHorizontal: 17, borderRadius: 999, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1 },
  actionText: { fontSize: 12, fontFamily: fonts.extraBold }
});

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: { paddingHorizontal: 18, gap: 18 }, back: { position: "absolute", zIndex: 5, top: 58, left: 34, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.44)", borderWidth: 1, borderColor: "rgba(255,255,255,0.32)" },
  hero: { minHeight: 390, borderRadius: 30, overflow: "hidden", justifyContent: "flex-end", backgroundColor: "#242422" }, heroImage: { ...StyleSheet.absoluteFill, width: "100%", height: "100%", resizeMode: "cover" }, heroScrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(20,19,17,0.58)" },
  heroCopy: { padding: 24, gap: 5 }, kicker: { color: "#FF9A55", fontSize: 10, letterSpacing: 1.35, fontFamily: fonts.extraBold }, title: { color: "#FFFFFF", fontSize: 35, lineHeight: 39, letterSpacing: -1, fontFamily: fonts.black }, city: { color: "rgba(255,255,255,0.84)", fontSize: 14, fontFamily: fonts.semiBold },
  description: { color: colors.text, fontSize: 15, lineHeight: 24, fontFamily: fonts.medium }, infoCard: { paddingHorizontal: 17, borderRadius: 24, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line }, actions: { flexDirection: "row", flexWrap: "wrap", gap: 9 }, emptyTitle: { color: colors.text, fontSize: 18, fontFamily: fonts.bold }
});
