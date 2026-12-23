import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState, useMemo } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getLeadershipScheduleData, LeadershipScheduleData } from "@/services/leadershipScheduleService";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { runRefresh } from "@/utils/refresh";
import { fonts } from "@/theme/fonts";

export default function LeadershipScheduleScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<LeadershipScheduleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => setData(await getLeadershipScheduleData());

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

      {data?.header ? (
        <View style={styles.wrapper}>
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <View style={styles.headerIcon}><Ionicons name="people-outline" color={colors.gold} size={25} /></View>
              {data.header.menu_title ? <Text style={styles.kicker}>{data.header.menu_title}</Text> : null}
              {data.header.screen_title ? <Text style={styles.title}>{data.header.screen_title}</Text> : null}
              {data.header.subtitle ? <Text style={styles.subtitle}>{data.header.subtitle}</Text> : null}
            </View>
            {data.header.side_label ? (
              <View style={styles.dateChip}>
                <Ionicons name="calendar" color="#FFFFFF" size={16} />
                <Text style={styles.dateText}>{data.header.side_label}</Text>
              </View>
            ) : null}
          </View>

          {data.items.length ? (
            <View style={styles.list}>
              {data.items.map((item, index) => (
                <View key={`${item.title}-${index}`} style={styles.itemCard}>
                  <Text style={styles.itemNumberText}>{String(index + 1).padStart(2, "0")}</Text>
                  <View style={styles.itemCopy}>
                    {item.title ? <Text style={styles.itemTitle}>{item.title}</Text> : null}
                    {item.description ? <Text style={styles.itemDescription}>{item.description}</Text> : null}
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: { paddingHorizontal: 20, gap: 16 },
  backButton: { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  wrapper: { gap: 16 },
  header: { borderRadius: 28, backgroundColor: "#242422", padding: 24, gap: 16 },
  headerCopy: { gap: 5 },
  headerIcon: { width: 48, height: 48, borderRadius: 18, backgroundColor: "#343431", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  kicker: { color: colors.gold, fontSize: 12, letterSpacing: 1.7, fontFamily: fonts.extraBold },
  title: { color: "#FFFFFF", fontSize: 35, lineHeight: 39, fontFamily: fonts.black },
  subtitle: { color: "#D6D2C8", fontSize: 15, lineHeight: 22, fontFamily: fonts.medium },
  dateChip: { alignSelf: "flex-start", minHeight: 34, borderRadius: 999, backgroundColor: colors.gold, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 7 },
  dateText: { color: "#FFFFFF", fontSize: 13, fontFamily: fonts.black },
  list: { gap: 12 },
  itemCard: { borderRadius: 20, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 18, flexDirection: "row", alignItems: "flex-start", gap: 12 },
  itemNumberText: { width: 28, color: colors.gold, fontSize: 12, fontFamily: fonts.black, paddingTop: 4 },
  itemCopy: { flex: 1, gap: 3 },
  itemTitle: { color: colors.text, fontSize: 18, lineHeight: 22, fontFamily: fonts.extraBold },
  itemDescription: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: fonts.medium }
});
