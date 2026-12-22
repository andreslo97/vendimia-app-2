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

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionKicker}>CONECTA Y PARTICIPA</Text>
        <Text style={styles.sectionTitle}>Servicios para ti</Text>
      </View>

      <Pressable onPress={() => router.push("/(tabs)/more/profile" as never)} style={styles.menuItem}>
        <View style={styles.menuIcon}>
          <Ionicons name="person-circle" color={colors.gold} size={24} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.menuTitle}>Perfil y cuenta</Text>
        </View>
        <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
      </Pressable>

      <Pressable onPress={() => router.push("/(tabs)/more/info" as never)} style={styles.menuItem}>
        <View style={styles.menuIcon}>
          <Ionicons name="information-circle" color={colors.gold} size={24} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.menuTitle}>Información</Text>
        </View>
        <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
      </Pressable>

      <Pressable onPress={() => router.push("/(tabs)/more/sermons" as never)} style={styles.menuItem}>
        <View style={styles.menuIcon}>
          <Ionicons name="play-circle" color={colors.gold} size={24} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.menuTitle}>Prédicas y transmisión</Text>
        </View>
        <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
      </Pressable>

      <Pressable onPress={() => router.push("/(tabs)/more/visit" as never)} style={styles.menuItem}>
        <View style={styles.menuIcon}>
          <Ionicons name="heart" color={colors.gold} size={24} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.menuTitle}>Planifica tu visita</Text>
        </View>
        <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
      </Pressable>

      {scheduleHeader?.menu_title ? (
        <Pressable onPress={() => router.push("/(tabs)/more/leadership-schedule" as never)} style={styles.menuItem}>
          <View style={styles.menuIcon}>
            <Ionicons name="calendar-number" color={colors.gold} size={24} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.menuTitle}>{scheduleHeader.menu_title}</Text>
          </View>
          <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
        </Pressable>
      ) : null}

      {songsHeader?.menu_title ? (
        <Pressable onPress={() => router.push("/(tabs)/more/weekly-songs" as never)} style={styles.menuItem}>
          <View style={styles.menuIcon}>
            <Ionicons name="musical-notes" color={colors.gold} size={24} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.menuTitle}>{songsHeader.menu_title}</Text>
          </View>
          <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
        </Pressable>
      ) : null}

      {locationsHeader?.menu_title ? (
        <Pressable onPress={() => router.push("/(tabs)/more/locations" as never)} style={styles.menuItem}>
          <View style={styles.menuIcon}>
            <Ionicons name="location" color={colors.gold} size={24} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.menuTitle}>{locationsHeader.menu_title}</Text>
          </View>
          <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
        </Pressable>
      ) : null}

      {groupContactsHeader?.menu_title ? (
        <Pressable onPress={() => router.push("/(tabs)/more/group-contacts" as never)} style={styles.menuItem}>
          <View style={styles.menuIcon}>
            <Ionicons name="people" color={colors.gold} size={24} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.menuTitle}>{groupContactsHeader.menu_title}</Text>
          </View>
          <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
        </Pressable>
      ) : null}

      {givingAccount?.menu_title ? (
        <Pressable onPress={() => router.push("/(tabs)/more/giving" as never)} style={styles.menuItem}>
          <View style={styles.menuIcon}>
            <Ionicons name="qr-code" color={colors.gold} size={24} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.menuTitle}>{givingAccount.menu_title}</Text>
          </View>
          <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
        </Pressable>
      ) : null}

      <Pressable onPress={() => router.push("/(tabs)/more/appointments" as never)} style={styles.menuItem}>
        <View style={styles.menuIcon}>
          <Ionicons name="chatbubbles" color={colors.gold} size={24} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.menuTitle}>Cita con el pastor</Text>
        </View>
        <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
      </Pressable>

      {profile?.can_manage_appointments ? (
        <Pressable onPress={() => router.push("/(tabs)/more/appointment-responses" as never)} style={styles.menuItem}>
          <View style={styles.menuIcon}>
            <Ionicons name="checkmark-done-circle" color={colors.gold} size={24} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.menuTitle}>Responder citas</Text>
          </View>
          <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
        </Pressable>
      ) : null}

      {profile?.role === "super_admin" ? (
        <Pressable onPress={() => router.push("/(tabs)/more/admin" as never)} style={styles.adminItem}>
          <View style={styles.menuIcon}>
            <Ionicons name="settings" color="#FFFFFF" size={24} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.adminKicker}>SUPER ADMINISTRADOR</Text>
            <Text style={styles.adminTitle}>Panel admin</Text>
          </View>
          <Ionicons name="arrow-forward" color="#FFFFFF" size={20} />
        </Pressable>
      ) : null}

      <Pressable onPress={() => Linking.openURL(PRIVACY_POLICY_URL)} style={styles.menuItem}>
        <View style={styles.menuIcon}>
          <Ionicons name="shield-checkmark" color={colors.gold} size={24} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.menuTitle}>Política de privacidad</Text>
        </View>
        <Ionicons name="open-outline" color={colors.textSecondary} size={20} />
      </Pressable>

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
  sectionHeading: { gap: 3, marginTop: 6 },
  sectionKicker: { color: colors.gold, fontSize: 10, letterSpacing: 1.5, fontFamily: fonts.extraBold },
  sectionTitle: { color: colors.text, fontSize: 25, fontFamily: fonts.black },
  menuItem: { minHeight: 72, borderRadius: 20, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 13, flexDirection: "row", alignItems: "center", gap: 12 },
  menuIcon: { width: 46, height: 46, borderRadius: 16, backgroundColor: colors.orangeSoft, alignItems: "center", justifyContent: "center" },
  menuTitle: { color: colors.text, fontSize: 16, fontFamily: fonts.bold },
  adminItem: { minHeight: 82, borderRadius: 22, backgroundColor: "#242422", padding: 15, flexDirection: "row", alignItems: "center", gap: 12 },
  adminKicker: { color: colors.gold, fontSize: 9, letterSpacing: 1.2, fontFamily: fonts.extraBold },
  adminTitle: { color: "#FFFFFF", fontSize: 17, fontFamily: fonts.extraBold, marginTop: 3 },
  signOut: { minHeight: 54, borderRadius: 27, backgroundColor: colors.gold, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  signOutText: { color: "#FFFFFF", fontSize: 16, fontFamily: fonts.extraBold }
});
