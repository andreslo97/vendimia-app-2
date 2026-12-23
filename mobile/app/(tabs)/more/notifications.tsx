import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { supabase } from "@/services/supabase";
import { useAuth } from "@/hooks/use-auth";
import { getPreferredChurchLocation } from "@/services/churchPreferenceService";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";
import { formatColombiaDateTime } from "@/utils/colombiaDateTime";

type UserNotification = { id: number; title: string; body: string; notification_type: string; sent_at: string | null; created_at: string };

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { user } = useAuth();
  const [items, setItems] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const locationId = user?.id ? await getPreferredChurchLocation(user.id) : null;
    let current = supabase.from("notifications").select("id,title,body,notification_type,sent_at,created_at,location_id").not("sent_at", "is", null);
    if (locationId) current = current.or(`location_id.is.null,location_id.eq.${locationId}`);
    else current = current.is("location_id", null);
    const result = await current.order("sent_at", { ascending: false }).limit(10);
    if (!result.error) {
      setItems((result.data ?? []) as UserNotification[]);
      return;
    }
    const legacy = await supabase.from("notifications").select("id,title,body,notification_type,sent_at,created_at").not("sent_at", "is", null).order("sent_at", { ascending: false }).limit(10);
    if (legacy.error) throw legacy.error;
    setItems((legacy.data ?? []) as UserNotification[]);
  };

  useEffect(() => { load().catch(() => setItems([])).finally(() => setLoading(false)); }, []);
  const refresh = async () => { setRefreshing(true); await load().catch(() => undefined).finally(() => setRefreshing(false)); };

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.gold} /></View>;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 100 }]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} colors={[colors.gold]} />}>
      <View style={styles.topBar}><Pressable onPress={() => router.back()} style={styles.backButton}><Ionicons name="arrow-back" color={colors.text} size={22} /></Pressable><Text style={styles.topTitle}>Notificaciones</Text><View style={styles.topIcon}><Ionicons name="notifications-outline" color={colors.gold} size={22} /></View></View>
      <View style={styles.hero}><View style={styles.heroIcon}><Ionicons name="notifications-outline" color={colors.gold} size={26} /></View><Text style={styles.heroKicker}>COMUNIDAD VENDIMIA</Text><Text style={styles.heroTitle}>Mantente al día</Text><Text style={styles.heroText}>Estas son las últimas noticias enviadas por la iglesia.</Text></View>
      <View style={styles.list}>
        {items.length ? items.map((item) => <View key={item.id} style={styles.card}><View style={styles.cardIcon}><Ionicons name="notifications" color={colors.gold} size={21} /></View><View style={styles.cardCopy}><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.cardBody}>{item.body}</Text><Text style={styles.cardDate}>{formatColombiaDateTime(item.sent_at ?? item.created_at)}</Text></View></View>) : <View style={styles.empty}><Ionicons name="notifications-off-outline" color={colors.gold} size={30} /><Text style={styles.emptyTitle}>Aún no hay notificaciones</Text><Text style={styles.emptyBody}>Las novedades enviadas por la iglesia aparecerán aquí.</Text></View>}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }, content: { paddingHorizontal: 18, gap: 18 },
  topBar: { flexDirection: "row", alignItems: "center", gap: 12 }, backButton: { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1.5, borderColor: colors.line }, topTitle: { flex: 1, color: colors.text, fontSize: 24, fontFamily: fonts.black }, topIcon: { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1.5, borderColor: colors.line },
  hero: { minHeight: 190, borderRadius: 28, backgroundColor: "#242422", padding: 24, overflow: "hidden" }, heroIcon: { width: 48, height: 48, borderRadius: 18, backgroundColor: "#343431", alignItems: "center", justifyContent: "center", marginBottom: 18 }, heroKicker: { color: colors.gold, fontSize: 11, letterSpacing: 1.7, fontFamily: fonts.extraBold }, heroTitle: { color: "#FFFFFF", fontSize: 33, lineHeight: 38, fontFamily: fonts.black, marginTop: 5 }, heroText: { color: "#D6D2C8", fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, marginTop: 4, maxWidth: "86%" },
  list: { gap: 12 }, card: { borderRadius: 22, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.cardDark, padding: 15, flexDirection: "row", gap: 12 }, cardIcon: { width: 46, height: 46, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.orangeSoft }, cardCopy: { flex: 1, gap: 5 }, cardTitle: { color: colors.text, fontSize: 15, fontFamily: fonts.extraBold }, cardBody: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, fontFamily: fonts.regular }, cardDate: { color: colors.gold, fontSize: 10, fontFamily: fonts.bold, marginTop: 2 }, empty: { borderRadius: 22, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.cardDark, padding: 28, alignItems: "center", gap: 7 }, emptyTitle: { color: colors.text, fontSize: 16, fontFamily: fonts.bold }, emptyBody: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, textAlign: "center" }
});
