import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState, useMemo } from "react";
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChurchInfo, getChurchInfo } from "@/services/churchInfoService";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { runRefresh } from "@/utils/refresh";
import { fonts } from "@/theme/fonts";

const vendimiaLogo = require("@/assets/vendimia-logo-orange.png");

export default function ChurchInfoScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const [info, setInfo] = useState<ChurchInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => setInfo(await getChurchInfo());

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    await runRefresh(load).finally(() => setRefreshing(false));
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 96 }]}
      refreshControl={<RefreshControl colors={[colors.gold]} progressBackgroundColor={colors.cardDark} refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
      style={styles.screen}
    >
      <Pressable onPress={() => router.replace("/(tabs)/more")} style={styles.backButton}>
        <Ionicons name="arrow-back" color={colors.text} size={22} />
      </Pressable>

      {info ? (
        <>
          <View style={styles.header}>
            <View style={styles.logoMark}>
              <Image source={vendimiaLogo} style={styles.logoImage} />
            </View>
            <Text style={styles.kicker}>NUESTRA IGLESIA</Text>
            {info.title ? <Text style={styles.title}>{info.title}</Text> : null}
            {info.subtitle ? <Text style={styles.subtitle}>{info.subtitle}</Text> : null}
          </View>

          <InfoSection number="01" title={info.who_title} body={info.who_body} icon="people-outline" />
          <InfoSection number="02" title={info.vision_title} body={info.vision_body} icon="eye-outline" />
          <InfoSection number="03" title={info.mission_title} body={info.mission_body} icon="navigate-outline" />

          <Pressable onPress={() => router.push("/(tabs)/more/locations")} style={styles.visitButton}>
            <View>
              <Text style={styles.visitKicker}>UNA IGLESIA, VARIAS CASAS</Text>
              <Text style={styles.visitTitle}>Planifica tu visita</Text>
            </View>
            <Ionicons name="arrow-forward" color="#FFFFFF" size={22} />
          </Pressable>
        </>
      ) : null}
    </ScrollView>
  );
}

function InfoSection({ number, title, body, icon }: { number: string; title: string | null; body: string | null; icon: keyof typeof Ionicons.glyphMap }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  if (!title && !body) return null;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardNumber}>{number}</Text>
        <View style={styles.iconBubble}>
          <Ionicons name={icon} color={colors.gold} size={22} />
        </View>
        {title ? <Text style={styles.sectionTitle}>{title}</Text> : null}
      </View>
      {body ? <Text style={styles.body}>{body}</Text> : null}
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: { paddingHorizontal: 20, gap: 16 },
  backButton: { width: 44, height: 44, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  header: { borderRadius: 28, backgroundColor: "#242422", padding: 24, gap: 7, overflow: "hidden" },
  logoMark: { width: 54, height: 54, borderRadius: 18, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", overflow: "hidden", marginBottom: 14 },
  logoImage: { width: 50, height: 50, resizeMode: "cover" },
  kicker: { color: colors.gold, fontSize: 12, letterSpacing: 2, fontFamily: fonts.extraBold },
  title: { color: "#FFFFFF", fontSize: 35, lineHeight: 39, fontFamily: fonts.black },
  subtitle: { color: "#D6D2C8", fontSize: 15, fontFamily: fonts.regular, lineHeight: 22 },
  card: { borderRadius: 20, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 12 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardNumber: { color: colors.gold, fontSize: 12, fontFamily: fonts.extraBold },
  iconBubble: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  sectionTitle: { color: colors.text, fontSize: 20, fontFamily: fonts.extraBold, flex: 1 },
  body: { color: colors.textSecondary, fontSize: 14, fontFamily: fonts.regular, lineHeight: 22 },
  visitButton: { minHeight: 92, borderRadius: 22, paddingHorizontal: 20, paddingVertical: 18, backgroundColor: colors.gold, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 },
  visitKicker: { color: "#FFFFFF", opacity: 0.82, fontSize: 10, letterSpacing: 1.2, fontFamily: fonts.extraBold },
  visitTitle: { color: "#FFFFFF", fontSize: 22, fontFamily: fonts.black, marginTop: 4 }
});
