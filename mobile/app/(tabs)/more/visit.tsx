import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChurchLocation, getChurchLocationsData } from "@/services/churchLocationsService";
import { getChurchSocialLinks } from "@/services/socialLinksService";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";

export default function PlanVisitScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [locations, setLocations] = useState<ChurchLocation[]>([]);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getChurchLocationsData(), getChurchSocialLinks()])
      .then(([locationData, socialLinks]) => {
        setLocations(locationData.locations);
        setWhatsappUrl(socialLinks.find((link) => `${link.platform_key} ${link.label}`.toLowerCase().includes("whatsapp"))?.url ?? null);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.gold} /></View>;

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 120 }]} style={styles.screen}>
      <Pressable onPress={() => router.back()} style={styles.back}><Ionicons color="#FFFFFF" name="arrow-back" size={22} /></Pressable>
      <View style={styles.hero}>
        <Text style={styles.kicker}>¿ES TU PRIMERA VEZ?</Text>
        <Text style={styles.heroTitle}>Nos alegrará recibirte.</Text>
        <Text style={styles.heroBody}>Elige la sede que tengas más cerca y encuentra todo lo necesario para llegar a casa.</Text>
      </View>

      <View style={styles.steps}>
        {[["01", "Elige una sede", "Conoce su ubicación y comunidad."], ["02", "Revisa el horario", "Encuentra el próximo servicio."], ["03", "Ven como eres", "Nuestro equipo estará feliz de recibirte."]].map(([number, title, body]) => (
          <View key={number} style={styles.step}><Text style={styles.stepNumber}>{number}</Text><View style={styles.stepCopy}><Text style={styles.stepTitle}>{title}</Text><Text style={styles.stepBody}>{body}</Text></View></View>
        ))}
      </View>

      <View style={styles.sectionHeading}><Text style={styles.sectionKicker}>NUESTRAS SEDES</Text><Text style={styles.sectionTitle}>Encuentra tu lugar</Text></View>
      <View style={styles.locationList}>
        {locations.map((location) => (
          <Pressable key={location.id} onPress={() => router.push(`/(tabs)/more/location/${location.id}` as never)} style={styles.locationCard}>
            <View style={styles.locationIcon}><Ionicons color={colors.gold} name="location-outline" size={23} /></View>
            <View style={styles.locationCopy}><Text style={styles.locationName}>{location.name}</Text>{location.city ? <Text style={styles.locationCity}>{location.city}</Text> : null}{location.service_times ? <Text numberOfLines={2} style={styles.locationTime}>{location.service_times}</Text> : null}</View>
            <Ionicons color={colors.textSecondary} name="chevron-forward" size={20} />
          </Pressable>
        ))}
      </View>

      <View style={styles.helpCard}><View style={styles.helpIcon}><Ionicons color="#FFFFFF" name="people-outline" size={23} /></View><Text style={styles.helpTitle}>No tienes que hacerlo solo</Text><Text style={styles.helpBody}>Podemos orientarte antes de tu visita o ayudarte a encontrar un grupo.</Text><View style={styles.helpActions}>{whatsappUrl ? <Pressable onPress={() => Linking.openURL(whatsappUrl)} style={styles.helpPrimary}><Ionicons color="#FFFFFF" name="logo-whatsapp" size={19} /><Text style={styles.helpPrimaryText}>Escríbenos</Text></Pressable> : null}<Pressable onPress={() => router.push("/(tabs)/more/group-contacts" as never)} style={styles.helpSecondary}><Text style={styles.helpSecondaryText}>Ver grupos</Text></Pressable></View></View>
    </ScrollView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }, content: { paddingHorizontal: 18, gap: 20 },
  back: { position: "absolute", zIndex: 2, top: 56, left: 34, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.38)", borderWidth: 1, borderColor: "rgba(255,255,255,0.28)" },
  hero: { minHeight: 330, borderRadius: 30, padding: 24, justifyContent: "flex-end", gap: 9, backgroundColor: "#292927" }, kicker: { color: "#FF9A55", fontSize: 10, letterSpacing: 1.4, fontFamily: fonts.extraBold }, heroTitle: { maxWidth: "94%", color: "#FFFFFF", fontSize: 37, lineHeight: 41, letterSpacing: -1.2, fontFamily: fonts.black }, heroBody: { maxWidth: "92%", color: "rgba(255,255,255,0.76)", fontSize: 13, lineHeight: 21, fontFamily: fonts.medium },
  steps: { borderRadius: 24, paddingHorizontal: 17, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line }, step: { minHeight: 82, paddingVertical: 13, flexDirection: "row", alignItems: "center", gap: 14, borderBottomWidth: 1, borderBottomColor: colors.line }, stepNumber: { width: 30, color: colors.gold, fontSize: 11, fontFamily: fonts.black }, stepCopy: { flex: 1, gap: 3 }, stepTitle: { color: colors.text, fontSize: 14, fontFamily: fonts.extraBold }, stepBody: { color: colors.textSecondary, fontSize: 11, lineHeight: 17, fontFamily: fonts.medium },
  sectionHeading: { gap: 3 }, sectionKicker: { color: colors.gold, fontSize: 9, letterSpacing: 1.1, fontFamily: fonts.extraBold }, sectionTitle: { color: colors.text, fontSize: 24, fontFamily: fonts.black }, locationList: { gap: 10 }, locationCard: { minHeight: 102, padding: 14, borderRadius: 21, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line }, locationIcon: { width: 48, height: 48, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.orangeSoft }, locationCopy: { flex: 1, gap: 2 }, locationName: { color: colors.text, fontSize: 15, fontFamily: fonts.extraBold }, locationCity: { color: colors.textSecondary, fontSize: 11, fontFamily: fonts.medium }, locationTime: { color: colors.gold, fontSize: 10, lineHeight: 14, fontFamily: fonts.bold },
  helpCard: { padding: 21, gap: 9, borderRadius: 27, backgroundColor: "#292927" }, helpIcon: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold }, helpTitle: { color: "#FFFFFF", fontSize: 21, fontFamily: fonts.black }, helpBody: { color: "rgba(255,255,255,0.74)", fontSize: 12, lineHeight: 19, fontFamily: fonts.medium }, helpActions: { marginTop: 4, flexDirection: "row", flexWrap: "wrap", gap: 9 }, helpPrimary: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "#25D366" }, helpPrimaryText: { color: "#FFFFFF", fontSize: 11, fontFamily: fonts.extraBold }, helpSecondary: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)" }, helpSecondaryText: { color: "#FFFFFF", fontSize: 11, fontFamily: fonts.bold }
});
