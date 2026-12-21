import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState, useMemo } from "react";
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChurchLocationsData, getChurchLocationsData } from "@/services/churchLocationsService";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { runRefresh } from "@/utils/refresh";
import { fonts } from "@/theme/fonts";

export default function ChurchLocationsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<ChurchLocationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => setData(await getChurchLocationsData());

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    await runRefresh(load).finally(() => setRefreshing(false));
  };

  const openMaps = async (url?: string | null) => {
    if (!url) return;
    await Linking.openURL(url);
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

      {data?.header ? (
        <View style={styles.header}>
          <View style={styles.headerIcon}><Ionicons color="#FFFFFF" name="location-outline" size={23} /></View>
          {data.header.menu_title ? <Text style={styles.kicker}>{data.header.menu_title.toUpperCase()}</Text> : null}
          {data.header.screen_title ? <Text style={styles.title}>{data.header.screen_title}</Text> : null}
          {data.header.subtitle ? <Text style={styles.subtitle}>{data.header.subtitle}</Text> : null}
        </View>
      ) : null}

      {data?.locations.length ? (
        <View style={styles.list}>
          {data.locations.map((location, index) => (
            <View key={location.id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.locationNumber}>{String(index + 1).padStart(2, "0")}</Text>
                <View style={styles.cardTitleWrap}>
                  {location.name ? <Text style={styles.cardTitle}>{location.name}</Text> : null}
                  {location.city ? <Text style={styles.city}>{location.city}</Text> : null}
                </View>
              </View>

              {location.address_line_1 || location.address_line_2 ? (
                <View style={styles.infoBlock}>
                  <Ionicons name="navigate" color={colors.textSecondary} size={17} />
                  <View style={styles.infoTextWrap}>
                    {location.address_line_1 ? <Text style={styles.infoText}>{location.address_line_1}</Text> : null}
                    {location.address_line_2 ? <Text style={styles.infoText}>{location.address_line_2}</Text> : null}
                  </View>
                </View>
              ) : null}

              {location.service_times ? (
                <View style={styles.infoBlock}>
                  <Ionicons name="time-outline" color={colors.gold} size={17} />
                  <Text style={styles.infoText}>{location.service_times}</Text>
                </View>
              ) : null}

              {location.maps_url ? (
                <Pressable onPress={() => openMaps(location.maps_url)} style={styles.mapButton}>
                  <Text style={styles.mapButtonText}>Cómo llegar</Text>
                  <Ionicons name="navigate-outline" color="#FFFFFF" size={17} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: { paddingHorizontal: 20, gap: 16 },
  backButton: { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.gold },
  header: { minHeight: 235, borderRadius: 27, backgroundColor: "#292927", padding: 22, justifyContent: "flex-end", gap: 7, overflow: "hidden" },
  headerIcon: { width: 48, height: 48, marginBottom: 10, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  kicker: { color: "#FF9A55", fontSize: 10, letterSpacing: 1.25, fontFamily: fonts.extraBold },
  title: { color: "#FFFFFF", fontSize: 34, lineHeight: 38, letterSpacing: -1, fontFamily: fonts.black },
  subtitle: { maxWidth: "92%", color: "rgba(255,255,255,0.76)", fontSize: 13, lineHeight: 20, fontFamily: fonts.medium },
  list: { gap: 12 },
  card: { borderRadius: 22, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 17, gap: 14 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  locationNumber: { width: 34, color: colors.gold, fontSize: 11, fontFamily: fonts.black },
  cardTitleWrap: { flex: 1 },
  cardTitle: { color: colors.text, fontSize: 19, lineHeight: 23, fontFamily: fonts.extraBold },
  city: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, fontFamily: fonts.medium, marginTop: 2 },
  infoBlock: { flexDirection: "row", alignItems: "flex-start", gap: 9 },
  infoTextWrap: { flex: 1, gap: 3 },
  infoText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 20, fontFamily: fonts.medium },
  mapButton: { minHeight: 43, alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.gold },
  mapButtonText: { color: "#FFFFFF", fontSize: 12, fontFamily: fonts.extraBold }
});
