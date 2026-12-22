import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChurchMediaData, getChurchMedia } from "@/services/churchMediaService";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";

const formatDate = (value?: string | null) => value ? new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`)) : null;

export default function SermonsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [data, setData] = useState<ChurchMediaData>({ liveStream: null, sermons: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const load = () => getChurchMedia(30).then(setData);

  useEffect(() => { load().finally(() => setLoading(false)); }, []);
  const refresh = () => { setRefreshing(true); load().finally(() => setRefreshing(false)); };
  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.gold} /></View>;

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 120 }]} refreshControl={<RefreshControl colors={[colors.gold]} onRefresh={refresh} refreshing={refreshing} tintColor={colors.gold} />} style={styles.screen}>
      <View style={styles.topBar}><Pressable onPress={() => router.back()} style={styles.back}><Ionicons color={colors.text} name="arrow-back" size={22} /></Pressable><Text style={styles.topTitle}>Prédicas</Text></View>
      <View style={styles.hero}><Text style={styles.kicker}>MENSAJES PARA CRECER</Text><Text style={styles.heroTitle}>Una palabra para cada temporada.</Text><Text style={styles.heroBody}>Vuelve a escuchar las enseñanzas recientes de Iglesia Vendimia.</Text></View>

      {data.liveStream?.is_live && data.liveStream.stream_url ? (
        <Pressable onPress={() => Linking.openURL(data.liveStream!.stream_url!)} style={styles.liveCard}>
          <View style={styles.liveBadge}><View style={styles.liveDot} /><Text style={styles.liveBadgeText}>EN VIVO</Text></View>
          <View style={styles.liveCopy}><Text style={styles.liveTitle}>{data.liveStream.title}</Text>{data.liveStream.subtitle ? <Text style={styles.liveSubtitle}>{data.liveStream.subtitle}</Text> : null}</View>
          <Ionicons color="#FFFFFF" name="play-circle" size={42} />
        </Pressable>
      ) : null}

      <View style={styles.list}>
        {data.sermons.map((sermon) => (
          <Pressable key={sermon.id} onPress={() => Linking.openURL(sermon.video_url)} style={styles.card}>
            {sermon.thumbnail_url ? <Image source={{ uri: sermon.thumbnail_url }} style={styles.thumbnail} /> : <View style={styles.thumbnailFallback}><Ionicons color={colors.gold} name="play-circle-outline" size={38} /></View>}
            <View style={styles.cardCopy}><Text numberOfLines={2} style={styles.cardTitle}>{sermon.title}</Text>{sermon.speaker ? <Text style={styles.speaker}>{sermon.speaker}</Text> : null}{sermon.preached_at ? <Text style={styles.date}>{formatDate(sermon.preached_at)}</Text> : null}<View style={styles.watch}><Text style={styles.watchText}>Ver mensaje</Text><Ionicons color={colors.gold} name="arrow-forward" size={15} /></View></View>
          </Pressable>
        ))}
        {!data.sermons.length ? <View style={styles.empty}><Ionicons color={colors.gold} name="videocam-outline" size={30} /><Text style={styles.emptyTitle}>Próximamente encontrarás las prédicas aquí.</Text></View> : null}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }, content: { paddingHorizontal: 18, gap: 18 },
  topBar: { flexDirection: "row", alignItems: "center", gap: 12 }, back: { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line }, topTitle: { color: colors.text, fontSize: 25, fontFamily: fonts.black },
  hero: { minHeight: 230, borderRadius: 28, padding: 23, justifyContent: "flex-end", gap: 8, backgroundColor: "#292927" }, kicker: { color: "#FF9A55", fontSize: 10, letterSpacing: 1.3, fontFamily: fonts.extraBold }, heroTitle: { color: "#FFFFFF", fontSize: 32, lineHeight: 36, letterSpacing: -1, fontFamily: fonts.black }, heroBody: { color: "rgba(255,255,255,0.75)", fontSize: 13, lineHeight: 20, fontFamily: fonts.medium },
  liveCard: { minHeight: 118, padding: 18, borderRadius: 24, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.gold }, liveBadge: { position: "absolute", top: 12, left: 16, minHeight: 24, paddingHorizontal: 9, borderRadius: 999, flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(0,0,0,0.24)" }, liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#FFFFFF" }, liveBadgeText: { color: "#FFFFFF", fontSize: 8, letterSpacing: 1, fontFamily: fonts.black }, liveCopy: { flex: 1, gap: 3, paddingTop: 23 }, liveTitle: { color: "#FFFFFF", fontSize: 17, fontFamily: fonts.extraBold }, liveSubtitle: { color: "rgba(255,255,255,0.82)", fontSize: 11, lineHeight: 16, fontFamily: fonts.medium },
  list: { gap: 11 }, card: { minHeight: 132, padding: 9, borderRadius: 22, flexDirection: "row", gap: 12, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line }, thumbnail: { width: 118, minHeight: 114, borderRadius: 16, resizeMode: "cover" }, thumbnailFallback: { width: 118, minHeight: 114, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardGray }, cardCopy: { flex: 1, paddingVertical: 3, gap: 4 }, cardTitle: { color: colors.text, fontSize: 15, lineHeight: 19, fontFamily: fonts.extraBold }, speaker: { color: colors.textSecondary, fontSize: 11, fontFamily: fonts.semiBold }, date: { color: colors.textSecondary, fontSize: 10, textTransform: "capitalize", fontFamily: fonts.medium }, watch: { marginTop: "auto", flexDirection: "row", alignItems: "center", gap: 5 }, watchText: { color: colors.gold, fontSize: 10, fontFamily: fonts.extraBold }, empty: { minHeight: 150, borderRadius: 22, alignItems: "center", justifyContent: "center", gap: 9, padding: 22, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line }, emptyTitle: { color: colors.text, textAlign: "center", fontSize: 13, lineHeight: 19, fontFamily: fonts.bold }
});
