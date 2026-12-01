import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DiscipleshipData, getDiscipleshipData } from "@/services/discipleshipService";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";
import { runRefresh } from "@/utils/refresh";

export default function DiscipleshipScreen() {
  const insets = useSafeAreaInsets();
  const { colors, resolvedTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors, resolvedTheme), [colors, resolvedTheme]);
  const [data, setData] = useState<DiscipleshipData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => setData(await getDiscipleshipData());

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
      <View style={styles.topBar}><Text style={styles.topBarTitle}>Devocional</Text><View style={styles.topIcon}><Ionicons name="book-outline" color={colors.gold} size={22} /></View></View>
      <View style={styles.hero}>
        <View style={styles.heroOrb} /><Ionicons name="book-outline" color="#FFFFFF" size={38} />
        <Text style={styles.heroTitle}>{data?.header?.title || "Crece en la Palabra"}</Text>
        <Text style={styles.heroSubtitle}>{data?.header?.subtitle || "Recursos para caminar, aprender y crecer cada día."}</Text>
        <Ionicons name="leaf-outline" color="rgba(255,255,255,0.22)" size={145} style={styles.heroArt} />
      </View>

      <View style={styles.grid}>
        {data?.modules.map((item, index) => (
          <Pressable
            key={`${item.title}-${index}`}
            onPress={() => item.route && router.push(item.route as never)}
            style={({ pressed }) => [styles.moduleCard, pressed && styles.pressed]}
          >
            <View style={styles.iconBubble}>
              <Ionicons name={(item.icon_name ?? "book-outline") as keyof typeof Ionicons.glyphMap} color={colors.gold} size={26} />
            </View>
            <View style={styles.moduleCopy}>{item.title ? <Text style={styles.cardTitle}>{item.title}</Text> : null}{item.description ? <Text style={styles.body}>{item.description}</Text> : null}</View>
            <Ionicons name="chevron-forward" color={colors.gold} size={20} />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: AppColors, mode: "light" | "dark") => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: { paddingHorizontal: 18, gap: 18 },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, topBarTitle: { color: colors.text, fontSize: 25, fontFamily: fonts.black }, topIcon: { width: 45, height: 45, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.gold },
  hero: { minHeight: 180, marginHorizontal: -18, backgroundColor: mode === "dark" ? "#9C3714" : "#FF6512", paddingHorizontal: 24, paddingVertical: 24, overflow: "hidden" }, heroOrb: { position: "absolute", width: 340, height: 190, borderRadius: 170, backgroundColor: mode === "dark" ? "#CB541B" : "#FFAA35", right: -120, bottom: -95, transform: [{ rotate: "-8deg" }] }, heroTitle: { color: "#FFFFFF", fontSize: 28, lineHeight: 33, fontFamily: fonts.black, marginTop: 6, maxWidth: "80%" }, heroSubtitle: { color: "rgba(255,255,255,0.92)", fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, marginTop: 3, maxWidth: "72%" }, heroArt: { position: "absolute", right: 12, bottom: -35 },
  appLabel: { color: colors.gold, fontSize: 13, fontWeight: "700" },
  title: { color: colors.text, fontSize: 31, fontWeight: "900" },
  subtitle: { color: colors.textSecondary, fontSize: 15, lineHeight: 22 },
  grid: { gap: 12 },
  moduleCard: { minHeight: 96, borderRadius: 23, borderWidth: 1.5, borderColor: colors.gold, backgroundColor: colors.cardDark, padding: 15, gap: 13, flexDirection: "row", alignItems: "center", shadowColor: colors.gold, shadowOpacity: 0.07, shadowRadius: 12, elevation: 2 },
  iconBubble: { width: 54, height: 54, borderRadius: 18, backgroundColor: colors.orangeSoft, alignItems: "center", justifyContent: "center" }, moduleCopy: { flex: 1, gap: 4 },
  cardTitle: { color: colors.text, fontSize: 17, fontFamily: fonts.extraBold },
  body: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, fontFamily: fonts.regular }, pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] }
});
