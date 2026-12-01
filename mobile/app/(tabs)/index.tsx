import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, ImageBackground, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HomeSongPreview } from "@/components/HomeSongPreview";
import { useAuth } from "@/hooks/use-auth";
import { getHomeData, HomeData } from "@/services/homeService";
import { ChurchSocialLink, getChurchSocialLinks } from "@/services/socialLinksService";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";
import { runRefresh } from "@/utils/refresh";

const vendimiaLogo = require("@/assets/vendimia-logo-orange.png");

const socialBrand = (link: ChurchSocialLink, darkMode: boolean): { icon: keyof typeof Ionicons.glyphMap; color: string } => {
  const key = `${link.platform_key} ${link.label}`.toLowerCase();
  if (key.includes("instagram")) return { icon: "logo-instagram", color: "#E4405F" };
  if (key.includes("facebook")) return { icon: "logo-facebook", color: "#1877F2" };
  if (key.includes("youtube")) return { icon: "logo-youtube", color: "#FF0000" };
  if (key.includes("whatsapp")) return { icon: "logo-whatsapp", color: "#25D366" };
  if (key.includes("tiktok")) return { icon: "logo-tiktok", color: darkMode ? "#FFFFFF" : "#111111" };
  if (key.includes("x") || key.includes("twitter")) return { icon: "logo-twitter", color: "#1D9BF0" };
  return { icon: "globe-outline", color: "#FF620F" };
};

const modernQuickIcon = (label?: string | null): keyof typeof Ionicons.glyphMap => {
  const value = (label ?? "").toLowerCase();
  if (value.includes("devoc")) return "book-outline";
  if (value.includes("ora")) return "flame-outline";
  if (value.includes("event")) return "calendar-clear-outline";
  if (value.includes("grupo")) return "people-outline";
  if (value.includes("don")) return "heart-outline";
  if (value.includes("informa")) return "information-circle-outline";
  if (value.includes("discip")) return "school-outline";
  return "sparkles-outline";
};

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { colors, resolvedTheme } = useTheme();
  const { profile } = useAuth();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [data, setData] = useState<HomeData | null>(null);
  const [socialLinks, setSocialLinks] = useState<ChurchSocialLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const [homeData, links] = await Promise.all([getHomeData(), getChurchSocialLinks()]);
    setData(homeData);
    setSocialLinks(links);
  };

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

  const banner = data?.banners[0];
  const quickSection = data?.sections.find((item) => item.section_key === "quick_links");
  const dailyDevotionalSection = data?.sections.find((item) => item.section_key === "daily_devotional");
  const eventsSection = data?.sections.find((item) => item.section_key === "upcoming_events") ?? data?.sections.find((item) => item.section_key === "next_event");
  const openMaps = async (url?: string | null) => {
    if (!url) return;
    await Linking.openURL(url);
  };

  const openSocialLink = async (url: string) => {
    await Linking.openURL(url);
  };

  return (
    <ScrollView
      alwaysBounceVertical
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 96 }]}
      refreshControl={
        <RefreshControl
          colors={[colors.gold]}
          onRefresh={refresh}
          progressBackgroundColor={colors.cardDark}
          progressViewOffset={insets.top + 8}
          refreshing={refreshing}
          tintColor={colors.gold}
        />
      }
      style={styles.screen}
    >
      <View style={[styles.brandBar, { marginTop: -(insets.top + 16), paddingTop: insets.top + 8 }]}>
        <View pointerEvents="none" style={styles.brandGlowLarge} />
        <View pointerEvents="none" style={styles.brandGlowSmall} />
        <View style={styles.brandLogoShell}>
          <Image source={data?.header?.image_url ? { uri: data.header.image_url } : vendimiaLogo} style={styles.brandLogo} />
        </View>
        <View style={styles.brandCopy}>
          <View style={styles.brandTitleRow}>
            {data?.header?.app_label ? <Text style={styles.brandName}>{data.header.app_label}</Text> : null}
            <View style={styles.brandLiveDot} />
          </View>
          {data?.header?.title ? <Text style={styles.brandChurch}>{data.header.title}</Text> : null}
          {data?.header?.subtitle ? (
            <View style={styles.brandCommunityPill}>
              <Ionicons name="people" color="#FFFFFF" size={11} />
              <Text numberOfLines={1} style={styles.brandCommunityText}>{data.header.subtitle.toUpperCase()}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.heroHeader}>
        <Pressable onPress={() => router.push("/(tabs)/more/profile" as never)} style={styles.avatarWrap}>
          {profile?.avatar_url ? <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} /> : <Image source={vendimiaLogo} style={styles.avatarImage} />}
        </Pressable>
        <View style={styles.greetingCopy}>
          <Text style={styles.eyebrow}>QUÉ ALEGRÍA VERTE</Text>
          <Text numberOfLines={1} style={styles.welcome}>Hola, {profile?.full_name?.split(" ")[0] || "bienvenido"}</Text>
        </View>
        <Pressable onPress={() => router.push("/(tabs)/more/notifications" as never)} style={styles.notificationButton}>
          <Ionicons name="notifications-outline" color={colors.gold} size={23} />
          <View style={styles.notificationDot} />
        </Pressable>
      </View>

      {banner ? (
        <ImageBackground source={banner.image_url ? { uri: banner.image_url } : undefined} resizeMode="cover" style={[styles.featureCard, { backgroundColor: banner.background_color ?? colors.cardDark }]}>
          <View style={styles.featureScrim} />
          <View style={styles.featureContent}>
            <View style={styles.featureTop}>
              <Text style={styles.featureKicker}>ESTA SEMANA</Text>
              {banner.badge_text ? (
                <View style={[styles.badge, { backgroundColor: "rgba(0,0,0,0.32)" }]}>
                  <Text style={styles.badgeText}>{banner.badge_text}</Text>
                </View>
              ) : null}
            </View>
            {banner.title ? <Text style={styles.featureTitle}>{banner.title}</Text> : null}
            {banner.subtitle ? <Text style={styles.featureSubtitle}>{banner.subtitle}</Text> : null}
            {banner.button_text && banner.button_route ? (
              <Pressable onPress={() => router.push(banner.button_route as never)} style={[styles.featureButton, { backgroundColor: banner.accent_color ?? colors.gold }]}>
                <Text style={styles.featureButtonText}>{banner.button_text}</Text>
                <Ionicons name="arrow-forward" color="#FFFFFF" size={17} />
              </Pressable>
            ) : null}
          </View>
        </ImageBackground>
      ) : null}

      {data?.songPreview ? <HomeSongPreview song={data.songPreview} /> : null}

      {quickSection && data?.quickLinks.length ? (
        <View style={styles.section}>
          {quickSection.title ? <Text style={styles.sectionTitle}>{quickSection.title}</Text> : null}
          <View style={styles.quickGrid}>
            {data.quickLinks.map((link, index) => (
              <Pressable key={`${link.title}-${index}`} onPress={() => link.route && router.push(link.route as never)} style={styles.quickCard}>
                <View style={styles.quickIconShell}><Ionicons name={modernQuickIcon(link.title)} color={colors.gold} size={28} /></View>
                {link.title ? <Text numberOfLines={1} style={styles.quickText}>{link.title}</Text> : null}
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {data?.dailyDevotional ? (
        <View style={styles.section}>
          {dailyDevotionalSection?.title ? <Text style={styles.sectionTitle}>{dailyDevotionalSection.title}</Text> : null}
          <Pressable
            onPress={() => router.push("/(tabs)/discipulado/devocionales" as never)}
            style={({ pressed }) => [styles.devotionalCard, pressed && styles.cardPressed]}
          >
            <View style={styles.devotionalIcon}>
              <Ionicons name="sunny" color={colors.background} size={24} />
            </View>
            <View style={styles.devotionalContent}>
              <Text numberOfLines={1} style={styles.devotionalTitle}>{data.dailyDevotional.title}</Text>
              <Text numberOfLines={2} style={styles.devotionalVerse}>{data.dailyDevotional.verse}</Text>
            </View>
            <Ionicons name="chevron-forward" color={colors.gold} size={22} />
          </Pressable>
        </View>
      ) : null}

      {eventsSection && data?.upcomingEvents.length ? (
        <View style={styles.section}>
          {eventsSection.title ? <Text style={styles.sectionTitle}>{eventsSection.title}</Text> : null}
          <View style={styles.eventGrid}>
            {data.upcomingEvents.slice(0, 2).map((event, index) => (
              <Pressable key={`${event.id ?? event.title}-${index}`} disabled={!event.maps_url} onPress={() => openMaps(event.maps_url)} style={styles.eventPressable}>
                <ImageBackground source={event.image_url ? { uri: event.image_url } : undefined} resizeMode="cover" style={[styles.eventCard, { backgroundColor: event.background_color ?? colors.cardGray }]}>
                  <View style={styles.eventScrim} />
                  <View style={styles.eventContent}>
                    {event.event_date ? (
                      <View style={styles.datePill}>
                        <Ionicons name="calendar" color={colors.gold} size={14} />
                        <Text style={styles.dateText}>{event.event_date}</Text>
                      </View>
                    ) : null}
                    <View>
                      {event.title ? <Text style={styles.eventTitle}>{event.title}</Text> : null}
                      {event.event_time ? <Text style={styles.eventMeta}>{event.event_time}</Text> : null}
                      {event.location ? <Text style={styles.eventMeta}>{event.location}</Text> : null}
                    </View>
                  </View>
                </ImageBackground>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {data?.dailyWord ? (
        <ImageBackground source={data.dailyWord.image_url ? { uri: data.dailyWord.image_url } : undefined} resizeMode="cover" style={styles.wordCard} imageStyle={styles.wordImage}>
          <View style={styles.wordScrim} />
          <View style={styles.wordContent}>
          <View style={styles.wordLabel}><Ionicons name="book-outline" color="#FFFFFF" size={16} /><Text style={styles.wordLabelText}>PALABRA DEL DÍA</Text></View>
          {data.dailyWord.verse ? <Text style={styles.quote}>{data.dailyWord.verse}</Text> : null}
          {data.dailyWord.reference ? <Text style={styles.reference}>{data.dailyWord.reference}</Text> : null}
          {data.dailyWord.reflection ? <Text style={styles.body}>{data.dailyWord.reflection}</Text> : null}
          </View>
        </ImageBackground>
      ) : null}

      {socialLinks.length ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Redes sociales</Text>
          <View style={styles.socialRow}>
            {socialLinks.map((link) => {
              const brand = socialBrand(link, resolvedTheme === "dark");
              return (
              <Pressable key={link.id} onPress={() => openSocialLink(link.url)} style={styles.socialButton}>
                <View style={[styles.socialIconShell, { backgroundColor: `${brand.color}18` }]}><Ionicons name={brand.icon} color={brand.color} size={25} /></View>
                <Text numberOfLines={1} style={styles.socialText}>{link.label}</Text>
              </Pressable>
            );})}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: { paddingHorizontal: 18, gap: 22 },
  brandBar: { marginHorizontal: -18, minHeight: 136, paddingHorizontal: 20, paddingBottom: 18, flexDirection: "row", alignItems: "flex-end", gap: 12, backgroundColor: colors.gold, borderBottomLeftRadius: 34, borderBottomRightRadius: 34, overflow: "hidden", shadowColor: colors.gold, shadowOpacity: 0.28, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  brandGlowLarge: { position: "absolute", width: 190, height: 190, borderRadius: 95, backgroundColor: "rgba(255,255,255,0.12)", top: -105, right: -48 },
  brandGlowSmall: { position: "absolute", width: 90, height: 90, borderRadius: 45, backgroundColor: "rgba(122,45,0,0.10)", bottom: -46, left: 66 },
  brandLogoShell: { width: 62, height: 62, borderRadius: 20, padding: 4, alignSelf: "center", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.9)", shadowColor: "#8E3000", shadowOpacity: 0.22, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 5 },
  brandLogo: { width: 50, height: 50, borderRadius: 15, resizeMode: "cover" },
  brandCopy: { flex: 1, paddingBottom: 1, gap: 1 },
  brandTitleRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  brandName: { color: "#FFFFFF", fontSize: 24, lineHeight: 28, fontFamily: fonts.black, letterSpacing: -0.5 },
  brandLiveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#FFE3A1", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.7)" },
  brandChurch: { color: "rgba(255,255,255,0.94)", fontSize: 10, lineHeight: 14, fontFamily: fonts.medium },
  brandCommunityPill: { marginTop: 5, alignSelf: "flex-start", minHeight: 22, paddingHorizontal: 8, borderRadius: 999, flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(93,31,0,0.18)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" },
  brandCommunityText: { color: "#FFFFFF", fontSize: 7, letterSpacing: 0.65, fontFamily: fonts.extraBold },
  heroHeader: { width: "100%", flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  avatarWrap: { width: 58, height: 58, borderRadius: 29, overflow: "hidden", borderWidth: 3, borderColor: colors.orangeSoft, backgroundColor: colors.cardDark },
  avatarImage: { width: "100%", height: "100%", resizeMode: "cover" },
  greetingCopy: { flex: 1, gap: 2 },
  eyebrow: { color: colors.gold, fontSize: 9, letterSpacing: 1.1, fontFamily: fonts.extraBold },
  notificationButton: { width: 46, height: 46, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 10, elevation: 3 },
  notificationDot: { position: "absolute", top: 9, right: 9, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.gold, borderWidth: 1.5, borderColor: colors.cardDark },
  logoMark: { width: 72, height: 72, borderRadius: 24, alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  logoImage: { width: 68, height: 68, resizeMode: "cover" },
  brand: { width: "100%", color: colors.text, fontSize: 29, fontFamily: fonts.black, letterSpacing: 0, textAlign: "center" },
  welcome: { color: colors.text, fontSize: 25, lineHeight: 29, fontFamily: fonts.black, letterSpacing: -0.7 },
  subtitle: { width: "100%", color: colors.textSecondary, fontSize: 15, fontFamily: fonts.regular, textAlign: "center", lineHeight: 21 },
  featureCard: { minHeight: 205, borderRadius: 28, padding: 20, overflow: "hidden", borderWidth: 2, borderColor: colors.gold, justifyContent: "space-between", shadowColor: colors.gold, shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 5 },
  featureScrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(42,18,7,0.58)" },
  featureContent: { flex: 1, justifyContent: "space-between" },
  featureTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  featureKicker: { color: "#FFFFFF", fontSize: 10, letterSpacing: 1.2, fontFamily: fonts.extraBold },
  featureIcon: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  featureLogoImage: { width: 46, height: 46, resizeMode: "cover" },
  badge: { borderRadius: 999, paddingHorizontal: 12, minHeight: 26, justifyContent: "center" },
  badgeText: { color: "#FFFFFF", fontSize: 12, fontFamily: fonts.bold },
  featureTitle: { color: "#FFFFFF", fontSize: 30, lineHeight: 33, fontFamily: fonts.black, maxWidth: "82%" },
  featureSubtitle: { color: "rgba(255,255,255,0.92)", fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, maxWidth: "76%" },
  featureButton: { minHeight: 42, borderRadius: 999, alignSelf: "flex-end", paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 8 },
  featureButtonText: { color: "#FFFFFF", fontSize: 13, fontFamily: fonts.extraBold },
  section: { gap: 12 },
  sectionTitle: { color: colors.text, fontSize: 20, fontFamily: fonts.extraBold, letterSpacing: -0.4 },
  quickGrid: { flexDirection: "row", gap: 10 },
  quickCard: { flex: 1, minHeight: 116, borderRadius: 24, alignItems: "center", justifyContent: "center", gap: 10, borderWidth: 1.5, borderColor: colors.gold, backgroundColor: colors.cardDark, paddingHorizontal: 6, shadowColor: colors.gold, shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  quickIconShell: { width: 52, height: 52, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.orangeSoft },
  quickText: { color: colors.text, fontSize: 12, fontFamily: fonts.bold, maxWidth: "100%" },
  devotionalCard: { minHeight: 96, borderRadius: 22, backgroundColor: colors.cardDark, borderWidth: 1.5, borderColor: colors.gold, padding: 16, flexDirection: "row", alignItems: "center", gap: 13 },
  cardPressed: { opacity: 0.86 },
  devotionalIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  devotionalContent: { flex: 1, gap: 4 },
  devotionalTitle: { color: colors.text, fontSize: 16, fontFamily: fonts.extraBold },
  devotionalVerse: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: fonts.medium },
  eventGrid: { flexDirection: "row", gap: 12 },
  eventPressable: { flex: 1 },
  eventCard: { flex: 1, minHeight: 190, borderRadius: 22, padding: 14, overflow: "hidden", borderWidth: 2, borderColor: colors.gold, justifyContent: "space-between" },
  eventScrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.34)" },
  eventContent: { flex: 1, justifyContent: "space-between" },
  datePill: { alignSelf: "flex-start", borderRadius: 8, backgroundColor: colors.text, paddingHorizontal: 8, minHeight: 26, flexDirection: "row", alignItems: "center", gap: 5 },
  dateText: { color: colors.background, fontSize: 10, fontFamily: fonts.black },
  eventTitle: { color: "#FFFFFF", fontSize: 18, lineHeight: 20, fontFamily: fonts.black },
  eventMeta: { color: "rgba(255,255,255,0.86)", fontSize: 11, fontFamily: fonts.semiBold },
  wordCard: { minHeight: 210, borderRadius: 26, overflow: "hidden", borderWidth: 2, borderColor: colors.gold, backgroundColor: colors.cardGray },
  wordImage: { borderRadius: 24 },
  wordScrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(42,18,7,0.58)" },
  wordContent: { flex: 1, padding: 20, gap: 10, justifyContent: "center" },
  wordLabel: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,98,15,0.9)", borderRadius: 999, paddingHorizontal: 10, minHeight: 28 },
  wordLabelText: { color: "#FFFFFF", fontSize: 9, letterSpacing: 0.8, fontFamily: fonts.extraBold },
  quote: { color: "#FFFFFF", fontSize: 18, fontFamily: fonts.semiBold, lineHeight: 27 },
  reference: { color: "#FFB05B", fontSize: 13, fontFamily: fonts.extraBold },
  body: { color: "rgba(255,255,255,0.84)", fontSize: 13, lineHeight: 20 },
  socialRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  socialButton: {
    width: "31%",
    minHeight: 64,
    borderRadius: 16,
    backgroundColor: colors.cardDark,
    borderWidth: 1.5,
    borderColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8
  },
  socialIconShell: { width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  socialText: { color: colors.text, fontSize: 11, fontFamily: fonts.bold, maxWidth: "100%" }
});
