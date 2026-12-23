import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, ImageBackground, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HomeSongPreview } from "@/components/HomeSongPreview";
import { SocialMediaFooter } from "@/components/SocialMediaFooter";
import { useAuth } from "@/hooks/use-auth";
import { ChurchInfo, getChurchInfo } from "@/services/churchInfoService";
import { ChurchLocation, getChurchLocationsData } from "@/services/churchLocationsService";
import { ChurchMediaData, getChurchMedia } from "@/services/churchMediaService";
import { getPreferredChurchLocation } from "@/services/churchPreferenceService";
import { getHomeData, HomeData } from "@/services/homeService";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";
import { runRefresh } from "@/utils/refresh";

const vendimiaLogo = require("@/assets/vendimia-logo-orange.png");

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
  const styles = useMemo(() => createStyles(colors, resolvedTheme), [colors, resolvedTheme]);
  const [data, setData] = useState<HomeData | null>(null);
  const [churchInfo, setChurchInfo] = useState<ChurchInfo | null>(null);
  const [locations, setLocations] = useState<ChurchLocation[]>([]);
  const [media, setMedia] = useState<ChurchMediaData>({ liveStream: null, sermons: [] });
  const [preferredLocationId, setPreferredLocationId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const [homeData, info, locationData, mediaData, locationPreference] = await Promise.all([
      getHomeData(),
      getChurchInfo(),
      getChurchLocationsData(),
      getChurchMedia(3),
      profile?.id ? getPreferredChurchLocation(profile.id) : Promise.resolve(null)
    ]);
    setData(homeData);
    setChurchInfo(info);
    setLocations(locationData.locations);
    setMedia(mediaData);
    setPreferredLocationId(locationPreference);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [profile?.id]);

  const orderedLocations = useMemo(() => [...locations].sort((left, right) => {
    if (left.id === preferredLocationId) return -1;
    if (right.id === preferredLocationId) return 1;
    return 0;
  }), [locations, preferredLocationId]);

  const visibleHomeEvents = useMemo(() => {
    const events = data?.upcomingEvents ?? [];
    if (!preferredLocationId) return events.slice(0, 2);
    return events.filter((event) => event.location_id == null || event.location_id === preferredLocationId).slice(0, 2);
  }, [data?.upcomingEvents, preferredLocationId]);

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
        <View style={styles.brandIdentity}>
          <View style={styles.brandLogoShell}>
            <Image source={data?.header?.image_url ? { uri: data.header.image_url } : vendimiaLogo} style={styles.brandLogo} />
          </View>
          <View style={styles.brandCopy}>
            <View style={styles.brandTitleRow}>
              {data?.header?.app_label ? <Text style={styles.brandName}>{data.header.app_label}</Text> : null}
              <View style={styles.brandLiveDot} />
            </View>
            {data?.header?.title ? <Text style={styles.brandChurch}>{data.header.title}</Text> : null}
          </View>
        </View>
        {data?.header?.subtitle ? (
          <View style={styles.brandCommunityPill}>
            <Ionicons name="people" color={resolvedTheme === "dark" ? "#FFFFFF" : colors.gold} size={11} />
            <Text adjustsFontSizeToFit minimumFontScale={0.55} numberOfLines={1} style={styles.brandCommunityText}>{data.header.subtitle.toUpperCase()}</Text>
          </View>
        ) : null}
        {data?.songPreview ? <HomeSongPreview song={data.songPreview} /> : null}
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

      <ImageBackground
        imageStyle={styles.identityImage}
        resizeMode="cover"
        source={banner?.image_url ? { uri: banner.image_url } : undefined}
        style={styles.identityCard}
      >
        <View style={styles.identityScrim} />
        <View style={styles.identityContent}>
          <Text style={styles.identityKicker}>BIENVENIDO A IGLESIA VENDIMIA</Text>
          <Text style={styles.identityTitle}>{churchInfo?.subtitle || "Mi casa es tu casa."}</Text>
          <Text numberOfLines={3} style={styles.identityBody}>
            {churchInfo?.who_body || "Somos una iglesia que cree en el discipulado personal, la restauración de las familias y una vida con propósito en Dios."}
          </Text>
          <View style={styles.identityActions}>
            <Pressable onPress={() => router.push("/(tabs)/more/info" as never)} style={styles.identityPrimary}>
              <Text style={styles.identityPrimaryText}>Conócenos</Text>
              <Ionicons color="#FFFFFF" name="arrow-forward" size={16} />
            </Pressable>
            <Pressable onPress={() => router.push("/(tabs)/more/visit" as never)} style={styles.identitySecondary}>
              <Ionicons color={resolvedTheme === "dark" ? "#FFFFFF" : colors.text} name="location-outline" size={16} />
              <Text style={styles.identitySecondaryText}>Planifica tu visita</Text>
            </Pressable>
          </View>
        </View>
      </ImageBackground>

      {churchInfo && (churchInfo.who_title || churchInfo.vision_title || churchInfo.mission_title) ? (
        <View style={styles.section}>
          <View style={styles.sectionHeadingCopy}><Text style={styles.sectionEyebrow}>NUESTRA IDENTIDAD</Text><Text style={styles.sectionTitle}>Una iglesia que vive su propósito</Text></View>
          <ScrollView contentContainerStyle={styles.identityPillarRail} horizontal showsHorizontalScrollIndicator={false}>
            {[
              ["01", churchInfo.who_title, churchInfo.who_body, "people-outline"],
              ["02", churchInfo.vision_title, churchInfo.vision_body, "eye-outline"],
              ["03", churchInfo.mission_title, churchInfo.mission_body, "navigate-outline"]
            ].filter((item) => item[1] || item[2]).map(([number, title, body, icon]) => (
              <Pressable key={String(number)} onPress={() => router.push("/(tabs)/more/info" as never)} style={styles.identityPillarCard}>
                <View style={styles.identityPillarTop}><Text style={styles.identityPillarNumber}>{number}</Text><Ionicons color={colors.gold} name={icon as keyof typeof Ionicons.glyphMap} size={23} /></View>
                {title ? <Text numberOfLines={2} style={styles.identityPillarTitle}>{title}</Text> : null}
                {body ? <Text numberOfLines={4} style={styles.identityPillarBody}>{body}</Text> : null}
                <Ionicons color={colors.textSecondary} name="arrow-forward" size={17} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {locations.length ? (
        <View style={styles.section}>
          <View style={styles.sectionHeadingRow}>
            <View style={styles.sectionHeadingCopy}>
              <Text style={styles.sectionEyebrow}>UNA IGLESIA, VARIAS CASAS</Text>
              <Text style={styles.sectionTitle}>Encuentra tu sede</Text>
            </View>
            <Pressable onPress={() => router.push("/(tabs)/more/locations" as never)}>
              <Text style={styles.sectionAction}>Ver todas</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.locationRail} horizontal showsHorizontalScrollIndicator={false}>
            {orderedLocations.map((location, index) => (
              <Pressable key={location.id} onPress={() => router.push(`/(tabs)/more/location/${location.id}` as never)} style={styles.locationCard}>
                <View style={styles.locationNumber}><Text style={styles.locationNumberText}>{String(index + 1).padStart(2, "0")}</Text></View>
                <View style={styles.locationCopy}>
                  {location.id === preferredLocationId ? <Text style={styles.preferredLocationLabel}>TU SEDE</Text> : null}
                  <Text numberOfLines={1} style={styles.locationName}>{location.name || "Sede Vendimia"}</Text>
                  {location.city ? <Text numberOfLines={1} style={styles.locationCity}>{location.city}</Text> : null}
                  {location.service_times ? <Text numberOfLines={2} style={styles.locationTime}>{location.service_times}</Text> : null}
                </View>
                <Ionicons color={colors.gold} name="arrow-forward-circle" size={23} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <View style={styles.firstVisitCard}>
        <View style={styles.firstVisitTop}>
          <View style={styles.firstVisitIcon}><Ionicons color={resolvedTheme === "dark" ? "#FFFFFF" : colors.gold} name="heart-outline" size={20} /></View>
          <View style={styles.firstVisitHeading}>
            <Text style={styles.firstVisitKicker}>¿ES TU PRIMERA VEZ?</Text>
            <Text style={styles.firstVisitTitle}>Bienvenido a casa.</Text>
          </View>
        </View>
        <Text style={styles.firstVisitBody}>Queremos ayudarte a elegir una sede, asistir a un servicio y encontrar una comunidad para crecer.</Text>
        <View style={styles.firstVisitSteps}>
          {[
            ["01", "Elige tu sede"],
            ["02", "Ven a un servicio"],
            ["03", "Encuentra tu grupo"]
          ].map(([number, label]) => (
            <View key={number} style={styles.firstVisitStep}>
              <Text style={styles.firstVisitNumber}>{number}</Text>
              <Text style={styles.firstVisitLabel}>{label}</Text>
            </View>
          ))}
        </View>
        <Pressable onPress={() => router.push("/(tabs)/more/visit" as never)} style={styles.firstVisitButton}>
          <Text style={styles.firstVisitButtonText}>Planifica tu visita</Text>
          <Ionicons color={resolvedTheme === "dark" ? "#292927" : "#FFFFFF"} name="arrow-forward" size={17} />
        </Pressable>
      </View>

      {banner ? (
        <View style={styles.featureFrame}>
          <ImageBackground source={banner.image_url ? { uri: banner.image_url } : undefined} resizeMode="cover" style={[styles.featureCard, { backgroundColor: banner.background_color ?? colors.cardDark }]}>
            <View style={styles.featureScrim} />
            <View style={styles.featureContent}>
              <View style={styles.featureTop}>
                <Text style={styles.featureKicker}>ESTA SEMANA</Text>
                {banner.badge_text ? (
                  <View style={styles.badge}>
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
        </View>
      ) : null}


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

      {eventsSection && visibleHomeEvents.length ? (
        <View style={styles.section}>
          {eventsSection.title ? <Text style={styles.sectionTitle}>{eventsSection.title}</Text> : null}
          <View style={styles.eventGrid}>
            {visibleHomeEvents.map((event, index) => (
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

      {media.liveStream?.is_live || media.sermons.length ? (
        <View style={styles.section}>
          <View style={styles.sectionHeadingRow}>
            <View style={styles.sectionHeadingCopy}><Text style={styles.sectionEyebrow}>PRÉDICAS</Text><Text style={styles.sectionTitle}>Mensajes recientes</Text></View>
            <Pressable onPress={() => router.push("/(tabs)/more/sermons" as never)}><Text style={styles.sectionAction}>Ver todos</Text></Pressable>
          </View>
          {media.liveStream?.is_live && media.liveStream.stream_url ? (
            <Pressable onPress={() => Linking.openURL(media.liveStream!.stream_url!)} style={styles.liveMediaCard}>
              <View style={styles.liveMediaBadge}><View style={styles.liveMediaDot} /><Text style={styles.liveMediaBadgeText}>EN VIVO</Text></View>
              <View style={styles.liveMediaCopy}><Text style={styles.liveMediaTitle}>{media.liveStream.title}</Text>{media.liveStream.subtitle ? <Text numberOfLines={2} style={styles.liveMediaSubtitle}>{media.liveStream.subtitle}</Text> : null}</View>
              <Ionicons color="#FFFFFF" name="play-circle" size={38} />
            </Pressable>
          ) : null}
          <ScrollView contentContainerStyle={styles.sermonRail} horizontal showsHorizontalScrollIndicator={false}>
            {media.sermons.map((sermon) => (
              <Pressable key={sermon.id} onPress={() => Linking.openURL(sermon.video_url)} style={styles.sermonCard}>
                {sermon.thumbnail_url ? <Image source={{ uri: sermon.thumbnail_url }} style={styles.sermonImage} /> : <View style={styles.sermonFallback}><Ionicons color={colors.gold} name="play-circle-outline" size={32} /></View>}
                <Text numberOfLines={2} style={styles.sermonTitle}>{sermon.title}</Text>
                {sermon.speaker ? <Text numberOfLines={1} style={styles.sermonSpeaker}>{sermon.speaker}</Text> : null}
              </Pressable>
            ))}
          </ScrollView>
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

      <SocialMediaFooter />

    </ScrollView>
  );
}

const createStyles = (colors: AppColors, mode: "light" | "dark") => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: { paddingHorizontal: 18, gap: 22 },
  brandBar: { marginHorizontal: -18, minHeight: 126, paddingHorizontal: 20, paddingBottom: 17, gap: 12, backgroundColor: mode === "dark" ? "#292927" : colors.cardDark, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, overflow: "hidden", shadowColor: "#000000", shadowOpacity: mode === "dark" ? 0.18 : 0.08, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  brandIdentity: { flexDirection: "row", alignItems: "center", gap: 12 },
  brandGlowLarge: { position: "absolute", width: 190, height: 190, borderRadius: 95, backgroundColor: mode === "dark" ? "rgba(255,255,255,0.12)" : colors.orangeSoft, top: -105, right: -48 },
  brandGlowSmall: { position: "absolute", width: 90, height: 90, borderRadius: 45, backgroundColor: "rgba(122,45,0,0.10)", bottom: -46, left: 66 },
  brandLogoShell: { width: 62, height: 62, borderRadius: 20, padding: 4, alignSelf: "center", alignItems: "center", justifyContent: "center", backgroundColor: mode === "dark" ? "rgba(255,255,255,0.16)" : "#FFFFFF", borderWidth: 1.5, borderColor: mode === "dark" ? "rgba(255,255,255,0.9)" : colors.line, shadowColor: "#8E3000", shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 5 },
  brandLogo: { width: 50, height: 50, borderRadius: 15, resizeMode: "cover" },
  brandCopy: { flex: 1, paddingBottom: 1, gap: 1 },
  brandTitleRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  brandName: { color: mode === "dark" ? "#FFFFFF" : colors.text, fontSize: 24, lineHeight: 28, fontFamily: fonts.black, letterSpacing: -0.5 },
  brandLiveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#FFE3A1", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.7)" },
  brandChurch: { color: mode === "dark" ? "rgba(255,255,255,0.94)" : colors.textSecondary, fontSize: 10, lineHeight: 14, fontFamily: fonts.medium },
  brandCommunityPill: { justifyContent: "center", minHeight: 22, paddingHorizontal: 8, borderRadius: 999, flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: mode === "dark" ? "rgba(93,31,0,0.18)" : colors.orangeSoft, borderWidth: 1, borderColor: mode === "dark" ? "rgba(255,255,255,0.18)" : colors.line },
  brandCommunityText: { color: mode === "dark" ? "#FFFFFF" : colors.text, flexShrink: 1, fontSize: 10, letterSpacing: 0, fontFamily: fonts.extraBold },
  identityCard: { minHeight: 330, marginTop: 2, marginHorizontal: -2, borderRadius: 30, overflow: "hidden", justifyContent: "flex-end", backgroundColor: colors.cardGray, borderWidth: 1, borderColor: colors.line },
  identityImage: { borderRadius: 29 },
  identityScrim: { ...StyleSheet.absoluteFill, backgroundColor: mode === "dark" ? "rgba(20,19,17,0.63)" : "rgba(251,250,246,0.88)" },
  identityContent: { padding: 24, gap: 10 },
  identityKicker: { color: colors.gold, fontSize: 10, letterSpacing: 1.45, fontFamily: fonts.extraBold },
  identityTitle: { maxWidth: "94%", color: mode === "dark" ? "#FFFFFF" : colors.text, fontSize: 38, lineHeight: 41, letterSpacing: -1.4, fontFamily: fonts.black },
  identityBody: { maxWidth: "94%", color: mode === "dark" ? "rgba(255,255,255,0.86)" : colors.textSecondary, fontSize: 13, lineHeight: 20, fontFamily: fonts.medium },
  identityActions: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginTop: 5 },
  identityPrimary: { minHeight: 44, paddingHorizontal: 17, borderRadius: 999, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.gold },
  identityPrimaryText: { color: "#FFFFFF", fontSize: 12, fontFamily: fonts.extraBold },
  identitySecondary: { minHeight: 44, paddingHorizontal: 15, borderRadius: 999, flexDirection: "row", alignItems: "center", gap: 7, borderWidth: 1, borderColor: mode === "dark" ? "rgba(255,255,255,0.72)" : colors.line, backgroundColor: mode === "dark" ? "rgba(0,0,0,0.18)" : "rgba(255,255,255,0.70)" },
  identitySecondaryText: { color: mode === "dark" ? "#FFFFFF" : colors.text, fontSize: 11, fontFamily: fonts.bold },
  identityPillarRail: { gap: 10, paddingRight: 18 },
  identityPillarCard: { width: 235, minHeight: 210, padding: 17, borderRadius: 23, gap: 10, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  identityPillarTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  identityPillarNumber: { color: colors.gold, fontSize: 10, fontFamily: fonts.black },
  identityPillarTitle: { color: colors.text, fontSize: 17, lineHeight: 21, fontFamily: fonts.extraBold },
  identityPillarBody: { flex: 1, color: colors.textSecondary, fontSize: 11, lineHeight: 17, fontFamily: fonts.medium },
  heroHeader: { width: "100%", flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  avatarWrap: { width: 58, height: 58, borderRadius: 29, overflow: "hidden", borderWidth: 3, borderColor: colors.line, backgroundColor: colors.cardDark },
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
  featureFrame: { borderRadius: 28, padding: 1, backgroundColor: colors.line, overflow: "hidden" },
  featureCard: { minHeight: 205, borderRadius: 27, padding: 20, overflow: "hidden", justifyContent: "space-between" },
  featureScrim: { ...StyleSheet.absoluteFill, backgroundColor: mode === "dark" ? "rgba(0,0,0,0.66)" : "rgba(251,250,246,0.88)" },
  featureContent: { flex: 1, justifyContent: "space-between" },
  featureTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  featureKicker: { color: mode === "dark" ? "#FFFFFF" : colors.gold, fontSize: 10, letterSpacing: 1.2, fontFamily: fonts.extraBold },
  featureIcon: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  featureLogoImage: { width: 46, height: 46, resizeMode: "cover" },
  badge: { borderRadius: 999, paddingHorizontal: 12, minHeight: 26, justifyContent: "center", backgroundColor: mode === "dark" ? "rgba(0,0,0,0.32)" : colors.orangeSoft },
  badgeText: { color: mode === "dark" ? "#FFFFFF" : colors.text, fontSize: 12, fontFamily: fonts.bold },
  featureTitle: { color: mode === "dark" ? "#FFFFFF" : colors.text, fontSize: 30, lineHeight: 33, fontFamily: fonts.black, maxWidth: "82%" },
  featureSubtitle: { color: mode === "dark" ? "rgba(255,255,255,0.92)" : colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, maxWidth: "76%" },
  featureButton: { minHeight: 42, borderRadius: 999, alignSelf: "flex-end", paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 8 },
  featureButtonText: { color: "#FFFFFF", fontSize: 13, fontFamily: fonts.extraBold },
  section: { gap: 12 },
  sectionHeadingRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  sectionHeadingCopy: { flex: 1, gap: 3 },
  sectionEyebrow: { color: colors.gold, fontSize: 9, letterSpacing: 1.1, fontFamily: fonts.extraBold },
  sectionAction: { color: colors.gold, fontSize: 11, fontFamily: fonts.extraBold },
  sectionTitle: { color: colors.text, fontSize: 20, fontFamily: fonts.extraBold, letterSpacing: -0.4 },
  locationRail: { gap: 11, paddingRight: 18 },
  locationCard: { width: 255, minHeight: 116, padding: 15, borderRadius: 22, flexDirection: "row", alignItems: "center", gap: 11, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  locationNumber: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: colors.orangeSoft },
  locationNumberText: { color: colors.gold, fontSize: 11, fontFamily: fonts.black },
  locationCopy: { flex: 1, gap: 3 },
  preferredLocationLabel: { color: colors.gold, fontSize: 8, letterSpacing: 0.8, fontFamily: fonts.black },
  locationName: { color: colors.text, fontSize: 15, fontFamily: fonts.extraBold },
  locationCity: { color: colors.textSecondary, fontSize: 11, fontFamily: fonts.medium },
  locationTime: { color: colors.gold, fontSize: 10, lineHeight: 14, fontFamily: fonts.bold },
  firstVisitCard: { padding: 21, gap: 15, borderRadius: 27, backgroundColor: mode === "dark" ? "#292927" : colors.cardDark, borderWidth: 1, borderColor: colors.line, overflow: "hidden" },
  firstVisitTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  firstVisitIcon: { width: 44, height: 44, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: mode === "dark" ? colors.gold : colors.orangeSoft },
  firstVisitHeading: { flex: 1, gap: 2 },
  firstVisitKicker: { color: "#FF9A55", fontSize: 9, letterSpacing: 1.1, fontFamily: fonts.extraBold },
  firstVisitTitle: { color: mode === "dark" ? "#FFFFFF" : colors.text, fontSize: 23, letterSpacing: -0.6, fontFamily: fonts.black },
  firstVisitBody: { color: mode === "dark" ? "rgba(255,255,255,0.76)" : colors.textSecondary, fontSize: 12, lineHeight: 19, fontFamily: fonts.medium },
  firstVisitSteps: { gap: 0, borderTopWidth: 1, borderTopColor: mode === "dark" ? "rgba(255,255,255,0.14)" : colors.line },
  firstVisitStep: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: mode === "dark" ? "rgba(255,255,255,0.14)" : colors.line },
  firstVisitNumber: { width: 28, color: colors.gold, fontSize: 10, fontFamily: fonts.black },
  firstVisitLabel: { color: mode === "dark" ? "#FFFFFF" : colors.text, fontSize: 12, fontFamily: fonts.bold },
  firstVisitButton: { minHeight: 44, paddingHorizontal: 17, alignSelf: "flex-start", borderRadius: 999, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: mode === "dark" ? "#FFFFFF" : colors.gold },
  firstVisitButtonText: { color: mode === "dark" ? "#292927" : "#FFFFFF", fontSize: 11, fontFamily: fonts.extraBold },
  quickGrid: { flexDirection: "row", gap: 10 },
  quickCard: { flex: 1, minHeight: 116, borderRadius: 24, alignItems: "center", justifyContent: "center", gap: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.cardDark, paddingHorizontal: 6 },
  quickIconShell: { width: 52, height: 52, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.orangeSoft },
  quickText: { color: colors.text, fontSize: 12, fontFamily: fonts.bold, maxWidth: "100%" },
  devotionalCard: { minHeight: 96, borderRadius: 22, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 16, flexDirection: "row", alignItems: "center", gap: 13 },
  cardPressed: { opacity: 0.86 },
  devotionalIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  devotionalContent: { flex: 1, gap: 4 },
  devotionalTitle: { color: colors.text, fontSize: 16, fontFamily: fonts.extraBold },
  devotionalVerse: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: fonts.medium },
  eventGrid: { flexDirection: "row", gap: 12 },
  eventPressable: { flex: 1 },
  eventCard: { flex: 1, minHeight: 190, borderRadius: 22, padding: 14, overflow: "hidden", borderWidth: 1, borderColor: colors.line, justifyContent: "space-between" },
  eventScrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.58)" },
  eventContent: { flex: 1, justifyContent: "space-between" },
  datePill: { alignSelf: "flex-start", borderRadius: 8, backgroundColor: colors.text, paddingHorizontal: 8, minHeight: 26, flexDirection: "row", alignItems: "center", gap: 5 },
  dateText: { color: colors.background, fontSize: 10, fontFamily: fonts.black },
  eventTitle: { color: "#FFFFFF", fontSize: 18, lineHeight: 20, fontFamily: fonts.black },
  eventMeta: { color: "rgba(255,255,255,0.86)", fontSize: 11, fontFamily: fonts.semiBold },
  liveMediaCard: { minHeight: 105, padding: 16, borderRadius: 23, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.gold },
  liveMediaBadge: { position: "absolute", top: 10, left: 14, minHeight: 22, paddingHorizontal: 8, borderRadius: 999, flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(0,0,0,0.22)" },
  liveMediaDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#FFFFFF" }, liveMediaBadgeText: { color: "#FFFFFF", fontSize: 8, letterSpacing: 0.8, fontFamily: fonts.black }, liveMediaCopy: { flex: 1, gap: 3, paddingTop: 20 }, liveMediaTitle: { color: "#FFFFFF", fontSize: 16, fontFamily: fonts.extraBold }, liveMediaSubtitle: { color: "rgba(255,255,255,0.82)", fontSize: 10, lineHeight: 15, fontFamily: fonts.medium },
  sermonRail: { gap: 10, paddingRight: 18 }, sermonCard: { width: 175, minHeight: 180, padding: 9, borderRadius: 21, gap: 7, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line }, sermonImage: { width: "100%", height: 100, borderRadius: 14, resizeMode: "cover" }, sermonFallback: { width: "100%", height: 100, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardGray }, sermonTitle: { color: colors.text, fontSize: 12, lineHeight: 16, fontFamily: fonts.extraBold }, sermonSpeaker: { color: colors.textSecondary, fontSize: 9, fontFamily: fonts.medium },
  wordCard: { minHeight: 210, borderRadius: 26, overflow: "hidden", borderWidth: 1, borderColor: colors.line, backgroundColor: colors.cardGray },
  wordImage: { borderRadius: 24 },
  wordScrim: { ...StyleSheet.absoluteFill, backgroundColor: mode === "dark" ? "rgba(0,0,0,0.72)" : "rgba(251,250,246,0.90)" },
  wordContent: { flex: 1, padding: 20, gap: 10, justifyContent: "center" },
  wordLabel: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,98,15,0.9)", borderRadius: 999, paddingHorizontal: 10, minHeight: 28 },
  wordLabelText: { color: "#FFFFFF", fontSize: 9, letterSpacing: 0.8, fontFamily: fonts.extraBold },
  quote: { color: mode === "dark" ? "#FFFFFF" : colors.text, fontSize: 18, fontFamily: fonts.semiBold, lineHeight: 27 },
  reference: { color: colors.gold, fontSize: 13, fontFamily: fonts.extraBold },
  body: { color: mode === "dark" ? "rgba(255,255,255,0.84)" : colors.textSecondary, fontSize: 13, lineHeight: 20 }
});
