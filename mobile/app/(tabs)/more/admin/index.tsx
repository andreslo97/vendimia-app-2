import { useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/use-auth";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { fonts } from "@/theme/fonts";

type AdminOption = {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
};

const groups: { title: string; options: AdminOption[] }[] = [
  {
    title: "Contenido",
    options: [
      { title: "Inicio", subtitle: "Encabezado, banner y palabra del día", icon: "home", route: "/(tabs)/more/admin/home" },
      { title: "Canción de Inicio", subtitle: "Reproducción completa o con duración personalizada", icon: "play-circle", route: "/(tabs)/more/admin/home-song" },
      { title: "Devocional diario", subtitle: "Publicar y editar el contenido de hoy", icon: "sunny", route: "/(tabs)/more/admin/devotional" },
      { title: "Eventos", subtitle: "Crear, editar, destacar o desactivar", icon: "calendar", route: "/(tabs)/more/admin/events" },
      { title: "Prédicas y transmisión", subtitle: "En vivo, mensajes recientes y videos", icon: "videocam", route: "/(tabs)/more/admin/media" }
    ]
  },
  {
    title: "Comunidad",
    options: [
      { title: "Usuarios y roles", subtitle: "Roles y permisos para gestionar citas", icon: "people", route: "/(tabs)/more/admin/users" },
      { title: "Citas pastorales", subtitle: "Solicitudes y respuestas pendientes", icon: "chatbubbles", route: "/(tabs)/more/appointment-responses" },
      { title: "Cronograma liderazgo", subtitle: "Programación, responsables y orden del servicio", icon: "list", route: "/(tabs)/more/admin/leadership-schedule" },
      { title: "Canciones semanales", subtitle: "Repertorio, tonalidades y referencias", icon: "musical-notes", route: "/(tabs)/more/admin/weekly-songs" },
      { title: "Contactos de grupos", subtitle: "Responsables, correos y datos de contacto", icon: "people-circle", route: "/(tabs)/more/admin/group-contacts" },
      { title: "Sedes e información", subtitle: "Editar contenido institucional y ubicaciones", icon: "location", route: "/(tabs)/more/admin/church" }
    ]
  },
  {
    title: "Comunicación",
    options: [
      { title: "Notificaciones", subtitle: "Envíos, automatizaciones e historial", icon: "notifications", route: "/(tabs)/more/admin-notifications" }
    ]
  },
  {
    title: "Sistema",
    options: [
      { title: "Recuperar contraseñas", subtitle: "Verificar solicitudes y generar códigos temporales", icon: "key", route: "/(tabs)/more/admin/password-recovery" },
      { title: "Estado del sistema", subtitle: "Tokens, trabajos, eventos y pendientes", icon: "pulse", route: "/(tabs)/more/admin/system" }
    ]
  }
];

export default function AdminHubScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();

  if (profile?.role !== "super_admin") {
    return (
      <View style={styles.restricted}>
        <Ionicons name="lock-closed" color={colors.gold} size={30} />
        <Text style={styles.title}>Acceso restringido</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 110 }]} style={styles.screen}>
      <Pressable onPress={() => router.replace("/(tabs)/more" as never)} style={styles.backButton}>
        <Ionicons name="arrow-back" color={colors.text} size={22} />
      </Pressable>

      <View style={styles.header}>
        <View style={styles.headerIcon}><Ionicons name="settings-outline" color={colors.gold} size={25} /></View>
        <Text style={styles.kicker}>GESTIÓN VENDIMIA</Text>
        <Text style={styles.title}>Panel admin</Text>
        <Text style={styles.subtitle}>Administra el contenido y operación de la app desde módulos independientes.</Text>
      </View>

      {groups.map((group, groupIndex) => (
        <View key={group.title} style={styles.group}>
          <View style={styles.groupHeading}>
            <Text style={styles.groupNumber}>{String(groupIndex + 1).padStart(2, "0")}</Text>
            <Text style={styles.groupTitle}>{group.title}</Text>
          </View>
          {group.options.map((option, optionIndex) => (
            <Pressable key={option.title} onPress={() => router.push(option.route as never)} style={styles.option}>
              <Text style={styles.optionNumber}>{String(optionIndex + 1).padStart(2, "0")}</Text>
              <View style={styles.iconWrap}>
                <Ionicons name={option.icon} color={colors.gold} size={23} />
              </View>
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>{option.title}</Text>
                <Text style={styles.optionSubtitle}>{option.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" color={colors.textSecondary} size={20} />
            </Pressable>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  restricted: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", gap: 12 },
  content: { paddingHorizontal: 20, gap: 20 },
  backButton: { width: 44, height: 44, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  header: { borderRadius: 28, backgroundColor: "#242422", padding: 24, gap: 7 },
  headerIcon: { width: 48, height: 48, borderRadius: 18, backgroundColor: "#343431", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  kicker: { color: colors.gold, fontSize: 11, letterSpacing: 1.7, fontFamily: fonts.extraBold },
  title: { color: "#FFFFFF", fontSize: 35, lineHeight: 39, fontFamily: fonts.black },
  subtitle: { color: "#D6D2C8", fontSize: 14, lineHeight: 21, fontFamily: fonts.regular },
  group: { gap: 10, marginTop: 4 },
  groupHeading: { flexDirection: "row", alignItems: "center", gap: 10 },
  groupNumber: { color: colors.gold, fontSize: 11, fontFamily: fonts.extraBold },
  groupTitle: { color: colors.text, fontSize: 18, fontFamily: fonts.extraBold },
  option: { minHeight: 76, borderRadius: 20, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 13, flexDirection: "row", alignItems: "center", gap: 11 },
  optionNumber: { width: 20, color: colors.gold, fontSize: 9, fontFamily: fonts.extraBold },
  iconWrap: { width: 44, height: 44, borderRadius: 18, backgroundColor: colors.cardGray, alignItems: "center", justifyContent: "center" },
  optionText: { flex: 1, gap: 3 },
  optionTitle: { color: colors.text, fontSize: 15, fontFamily: fonts.bold },
  optionSubtitle: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, fontFamily: fonts.regular }
});
