import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/use-auth";
import { SocialMediaFooter } from "@/components/SocialMediaFooter";
import { ChurchGroupContactsHeader, getChurchGroupContactsHeader } from "@/services/churchGroupContactsService";
import { ChurchLocationsHeader, getChurchLocationsHeader } from "@/services/churchLocationsService";
import { getGivingAccount, GivingAccount } from "@/services/givingAccountService";
import { getLeadershipScheduleHeader, LeadershipScheduleHeader } from "@/services/leadershipScheduleService";
import { getWeeklySongsHeader, WeeklySongsHeader } from "@/services/weeklySongsService";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";

const PRIVACY_POLICY_URL = "https://andreslo97.github.io/iglesia-vendimia-privacy/";

type MenuGroup = {
  title: string;
  rows: {
    title: string | null | undefined;
    icon: keyof typeof Ionicons.glyphMap;
    action: () => void;
    external?: boolean;
  }[];
};

export default function MoreScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { profile, user, signOut, updateProfileAvatar } = useAuth();
  const [scheduleHeader, setScheduleHeader] = useState<LeadershipScheduleHeader | null>(null);
  const [locationsHeader, setLocationsHeader] = useState<ChurchLocationsHeader | null>(null);
  const [songsHeader, setSongsHeader] = useState<WeeklySongsHeader | null>(null);
  const [groupContactsHeader, setGroupContactsHeader] = useState<ChurchGroupContactsHeader | null>(null);
  const [givingAccount, setGivingAccount] = useState<GivingAccount | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    getLeadershipScheduleHeader().then(setScheduleHeader).catch(() => setScheduleHeader(null));
    getChurchLocationsHeader().then(setLocationsHeader).catch(() => setLocationsHeader(null));
    getWeeklySongsHeader().then(setSongsHeader).catch(() => setSongsHeader(null));
    getChurchGroupContactsHeader().then(setGroupContactsHeader).catch(() => setGroupContactsHeader(null));
    getGivingAccount().then(setGivingAccount).catch(() => setGivingAccount(null));
  }, []);

  const closeSession = async () => {
    await signOut();
    router.replace("/auth/login");
  };

  const changeProfilePhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert("Permiso requerido", "Necesitamos acceso a tus fotos para actualizar tu foto de perfil.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        mediaTypes: ["images"],
        quality: 0.82
      });

      if (result.canceled || !result.assets[0]?.uri) return;

      setUploadingAvatar(true);
      await updateProfileAvatar(result.assets[0].uri);
      Alert.alert("Foto actualizada", "Tu foto de perfil fue actualizada correctamente.");
    } catch {
      Alert.alert("Error", "No fue posible actualizar tu foto de perfil.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 96 }]} style={styles.screen}>
      <View style={styles.profileCard}>
        <Pressable disabled={uploadingAvatar} onPress={changeProfilePhoto} style={styles.avatar}>
          {uploadingAvatar ? (
            <ActivityIndicator color={colors.gold} />
          ) : profile?.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
          ) : (
            <Ionicons name="person" color={colors.gold} size={24} />
          )}
          <View style={styles.avatarEditBadge}>
            <Ionicons name="camera" color={colors.background} size={12} />
          </View>
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.profileKicker}>MI ESPACIO VENDIMIA</Text>
          {profile?.full_name ? <Text style={styles.title}>{profile.full_name}</Text> : null}
          {profile?.email || user?.email ? <Text style={styles.body}>{profile?.email ?? user?.email}</Text> : null}
          {profile?.role ? <Text style={styles.role}>{profile.role}</Text> : null}
        </View>
      </View>

      {([
          { title: "Mi cuenta", rows: [
            { title: "Perfil y cuenta", icon: "person-circle-outline", action: () => router.push("/(tabs)/more/profile" as never) },
          ] },
          { title: "Iglesia", rows: [
            { title: "Información", icon: "information-circle-outline", action: () => router.push("/(tabs)/more/info" as never) },
            { title: "Prédicas y transmisión", icon: "play-circle-outline", action: () => router.push("/(tabs)/more/sermons" as never) },
            { title: "Planifica tu visita", icon: "heart-outline", action: () => router.push("/(tabs)/more/visit" as never) },
            { title: locationsHeader?.menu_title, icon: "location-outline", action: () => router.push("/(tabs)/more/locations" as never) },
          ] },
          { title: "Comunidad", rows: [
            { title: scheduleHeader?.menu_title, icon: "calendar-number-outline", action: () => router.push("/(tabs)/more/leadership-schedule" as never) },
            { title: songsHeader?.menu_title, icon: "musical-notes-outline", action: () => router.push("/(tabs)/more/weekly-songs" as never) },
            { title: groupContactsHeader?.menu_title, icon: "people-outline", action: () => router.push("/(tabs)/more/group-contacts" as never) },
            { title: givingAccount?.menu_title, icon: "qr-code-outline", action: () => router.push("/(tabs)/more/giving" as never) },
            { title: "Cita con el pastor", icon: "chatbubbles-outline", action: () => router.push("/(tabs)/more/appointments" as never) },
          ] },
          { title: "Gestión", rows: [
            { title: profile?.can_manage_appointments ? "Responder citas" : null, icon: "checkmark-done-circle-outline", action: () => router.push("/(tabs)/more/appointment-responses" as never) },
            { title: profile?.role === "super_admin" ? "Panel admin" : null, icon: "settings-outline", action: () => router.push("/(tabs)/more/admin" as never) },
          ] },
          { title: "Privacidad", rows: [
            { title: "Política de privacidad", icon: "shield-checkmark-outline", action: () => Linking.openURL(PRIVACY_POLICY_URL), external: true },
          ] },
      ] satisfies MenuGroup[]).map(({ title, rows }: MenuGroup) => {
        const visibleRows = rows.filter((row) => row.title);
        if (!visibleRows.length) return null;

        return (
          <View key={title} style={styles.menuGroup}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
            <View style={styles.menuCard}>
              {visibleRows.map((row, index) => (
                <Pressable
                  accessibilityRole={row.external ? "link" : "button"}
                  key={row.icon}
                  onPress={row.action}
                  style={({ pressed }) => [styles.menuItem, index > 0 && styles.menuDivider, pressed && styles.menuPressed]}
                >
                  <View style={styles.menuIcon}>
                    <Ionicons name={row.icon} color={colors.amber} size={21} />
                  </View>
                  <Text style={styles.menuTitle}>{row.title}</Text>
                  <Ionicons name={row.external ? "open-outline" : "chevron-forward"} color={colors.textSecondary} size={17} />
                </Pressable>
              ))}
            </View>
          </View>
        );
      })}

      <SocialMediaFooter />

      <Pressable onPress={closeSession} style={styles.signOut}>
        <Ionicons name="log-out-outline" color="#FFFFFF" size={20} />
        <Text style={styles.signOutText}>Cerrar sesión</Text>
      </Pressable>
    </ScrollView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 18, gap: 14 },
  profileCard: { borderRadius: 28, backgroundColor: "#242422", padding: 22, flexDirection: "row", gap: 16, alignItems: "center" },
  avatar: { width: 66, height: 66, borderRadius: 33, backgroundColor: "#343431", borderWidth: 2, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  avatarImage: { width: 62, height: 62, borderRadius: 31 },
  avatarEditBadge: { position: "absolute", right: -1, bottom: -1, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.cardDark },
  flex: { flex: 1 },
  profileKicker: { color: colors.gold, fontSize: 9, letterSpacing: 1.3, fontFamily: fonts.extraBold, marginBottom: 4 },
  title: { color: "#FFFFFF", fontSize: 22, fontFamily: fonts.extraBold },
  body: { color: "#D6D2C8", fontSize: 13, fontFamily: fonts.regular, marginTop: 4 },
  role: { color: colors.gold, fontSize: 12, fontFamily: fonts.bold, marginTop: 8 },
  menuGroup: { gap: 8, marginTop: 4 },
  sectionTitle: { color: colors.text, fontSize: 18, fontFamily: fonts.extraBold },
  menuCard: { borderRadius: 20, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, overflow: "hidden" },
  menuItem: { minHeight: 56, paddingHorizontal: 13, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 12 },
  menuDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  menuPressed: { backgroundColor: colors.cardGray },
  menuIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.orangeSoft, alignItems: "center", justifyContent: "center" },
  menuTitle: { flex: 1, color: colors.text, fontSize: 15, fontFamily: fonts.bold },
  signOut: { minHeight: 54, borderRadius: 27, backgroundColor: colors.gold, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  signOutText: { color: "#FFFFFF", fontSize: 16, fontFamily: fonts.extraBold }
});
